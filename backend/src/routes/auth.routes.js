import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query, withTransaction } from '../db.js';
import { authenticate, signToken } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  changePasswordBody,
  idParam,
  loginBody,
  registerBody,
  savedAddressBody,
  savedAddressPatchBody,
  updateMeBody,
} from '../schemas.js';
import { badRequest, conflict, notFound, unauthorized } from '../utils/httpError.js';
import { notifyAdmins } from '../services/notifications.js';

const router = Router();

const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  address: u.address ?? null,
  avatarUrl: u.avatar_url ?? null,
  role: u.role,
});

// POST /api/auth/register — customers, cooks and delivery partners self-register. Admins are created by the seed script.
router.post('/register', validate({ body: registerBody }), async (req, res) => {
  const b = req.valid.body;
  const hash = await bcrypt.hash(b.password, 10);

  const user = await withTransaction(async (client) => {
    const exists = await client.query('SELECT 1 FROM users WHERE lower(email) = $1', [b.email]);
    if (exists.rowCount) throw conflict('An account with this email already exists');

    const { rows } = await client.query(
      `INSERT INTO users (name, email, password_hash, phone, address, role)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, name, email, phone, address, avatar_url, role`,
      [b.name, b.email, hash, b.phone ?? null, b.address ?? null, b.role],
    );
    const u = rows[0];

    if (b.role === 'cook') {
      await client.query(
        `INSERT INTO cook_profiles (user_id, kitchen_name, cuisines, is_veg, address_line, area, city)
         VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7, 'Ahmedabad'))`,
        [u.id, b.kitchenName, b.cuisines ?? [], b.isVeg ?? true, b.address ?? null, b.area ?? null, b.city ?? null],
      );
      await notifyAdmins(client, 'New cook awaiting approval', `${b.kitchenName} just signed up`, { userId: u.id });
    } else if (b.role === 'delivery') {
      await client.query(
        'INSERT INTO partner_profiles (user_id, vehicle_type, address) VALUES ($1, $2, $3)',
        [u.id, b.vehicleType ?? null, b.address ?? null],
      );
    }
    return u;
  });

  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

// POST /api/auth/login
router.post('/login', validate({ body: loginBody }), async (req, res) => {
  const { email, password } = req.valid.body;
  const { rows } = await query(
    'SELECT id, name, email, phone, address, avatar_url, role, password_hash, is_active FROM users WHERE lower(email) = $1',
    [email],
  );
  const u = rows[0];
  // Same message for unknown email / wrong password / disabled so we don't leak which accounts exist.
  const ok = u && u.is_active && (await bcrypt.compare(password, u.password_hash));
  if (!ok) throw unauthorized('Invalid email or password');

  res.json({ token: signToken(u), user: publicUser(u) });
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  const user = { ...req.user };
  const { rows: metaRows } = await query('SELECT created_at AS "createdAt" FROM users WHERE id = $1', [user.id]);
  if (metaRows[0]) user.createdAt = metaRows[0].createdAt;

  if (user.role === 'cook') {
    const { rows } = await query(
      `SELECT id AS "cookId", kitchen_name AS "kitchenName", is_approved AS "isApproved", is_open AS "isOpen"
         FROM cook_profiles WHERE user_id = $1`,
      [user.id],
    );
    user.cook = rows[0] ?? null;
  } else if (user.role === 'delivery') {
    const [{ rows }, { rows: statRows }] = await Promise.all([
      query(
        `SELECT vehicle_type AS "vehicleType", address, is_available AS "isAvailable"
           FROM partner_profiles WHERE user_id = $1`,
        [user.id],
      ),
      query(
        `SELECT COUNT(*) FILTER (WHERE status = 'delivered')::int AS "completedDeliveries",
                COUNT(*) FILTER (WHERE status NOT IN ('delivered','cancelled'))::int AS "activeDeliveries"
           FROM orders WHERE delivery_partner_id = $1`,
        [user.id],
      ),
    ]);
    if (rows[0]) {
      user.address = user.address ?? rows[0].address ?? null;
      user.partner = rows[0];
    }
    user.stats = statRows[0] ?? { completedDeliveries: 0, activeDeliveries: 0 };
  } else if (user.role === 'customer') {
    const [{ rows: oRows }, { rows: rRows }, { rows: wRows }, { rows: aRows }] = await Promise.all([
      query('SELECT COUNT(*)::int AS c FROM orders WHERE customer_id = $1', [user.id]),
      query('SELECT COUNT(*)::int AS c FROM reviews WHERE customer_id = $1', [user.id]),
      query('SELECT COUNT(*)::int AS c FROM wishlist_items WHERE user_id = $1', [user.id]),
      query('SELECT COUNT(*)::int AS c FROM saved_addresses WHERE user_id = $1', [user.id]),
    ]);
    user.stats = {
      ordersCount: oRows[0].c,
      reviewsCount: rRows[0].c,
      wishlistCount: wRows[0].c,
      addressesCount: aRows[0].c,
    };
  }
  res.json({ user });
});

// PATCH /api/auth/me
router.patch('/me', authenticate, validate({ body: updateMeBody }), async (req, res) => {
  const { name, phone, address, avatarUrl, vehicleType, isAvailable } = req.valid.body;
  const hasAddress = address !== undefined;
  const nextAddress = address ? address : null;
  const hasAvatar = avatarUrl !== undefined;

  const { rows } = await query(
    `UPDATE users
        SET name = COALESCE($2, name),
            phone = COALESCE($3, phone),
            address = CASE WHEN $5::boolean THEN $4 ELSE address END,
            avatar_url = CASE WHEN $7::boolean THEN $6 ELSE avatar_url END
      WHERE id = $1
      RETURNING id, name, email, phone, address, avatar_url, role, created_at AS "createdAt"`,
    [req.user.id, name ?? null, phone ?? null, nextAddress, hasAddress, avatarUrl ?? null, hasAvatar],
  );

  const user = { ...publicUser(rows[0]), createdAt: rows[0].createdAt };

  if (req.user.role === 'delivery') {
    const hasVehicle = vehicleType !== undefined;
    const hasAvail = isAvailable !== undefined;
    if (hasAddress || hasVehicle || hasAvail) {
      const { rows: pRows } = await query(
        `INSERT INTO partner_profiles (user_id, vehicle_type, address, is_available)
         VALUES ($1, $2, $3, COALESCE($4, true))
         ON CONFLICT (user_id) DO UPDATE SET
           vehicle_type = CASE WHEN $5::boolean THEN EXCLUDED.vehicle_type ELSE partner_profiles.vehicle_type END,
           address = CASE WHEN $6::boolean THEN EXCLUDED.address ELSE partner_profiles.address END,
           is_available = CASE WHEN $7::boolean THEN EXCLUDED.is_available ELSE partner_profiles.is_available END
         RETURNING vehicle_type AS "vehicleType", address, is_available AS "isAvailable"`,
        [
          req.user.id,
          vehicleType || null,
          nextAddress,
          isAvailable ?? true,
          hasVehicle,
          hasAddress,
          hasAvail,
        ],
      );
      user.partner = pRows[0];
    }
  }

  res.json({ user });
});

// POST /api/auth/change-password
router.post('/change-password', authenticate, validate({ body: changePasswordBody }), async (req, res) => {
  const { currentPassword, newPassword } = req.valid.body;
  const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
  const ok = rows[0] && (await bcrypt.compare(currentPassword, rows[0].password_hash));
  if (!ok) throw badRequest('Current password is incorrect');
  if (currentPassword === newPassword) throw badRequest('New password must be different from current password');

  const hash = await bcrypt.hash(newPassword, 10);
  await query('UPDATE users SET password_hash = $2 WHERE id = $1', [req.user.id, hash]);
  res.json({ message: 'Password updated successfully' });
});

// GET /api/auth/reviews — reviews written by the signed-in customer
router.get('/reviews', authenticate, async (req, res) => {
  const { rows } = await query(
    `SELECT r.id, r.order_id AS "orderId", o.order_code AS "orderCode",
            r.cook_id AS "cookId", cp.kitchen_name AS "cookName", cp.image_url AS "cookImage",
            r.rating, r.comment, r.created_at AS "createdAt"
       FROM reviews r
       JOIN cook_profiles cp ON cp.id = r.cook_id
       LEFT JOIN orders o ON o.id = r.order_id
      WHERE r.customer_id = $1
      ORDER BY r.created_at DESC`,
    [req.user.id],
  );
  res.json({ reviews: rows });
});

// ───────────── Saved Addresses (all roles — reusable by web & mobile) ─────────────
const ADDRESS_SELECT = `id, label, line, city, state, pincode, is_default AS "isDefault", created_at AS "createdAt"`;

router.get('/addresses', authenticate, async (req, res) => {
  const { rows } = await query(
    `SELECT ${ADDRESS_SELECT} FROM saved_addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at DESC`,
    [req.user.id],
  );
  res.json({ addresses: rows });
});

router.post('/addresses', authenticate, validate({ body: savedAddressBody }), async (req, res) => {
  const b = req.valid.body;
  const saved = await withTransaction(async (client) => {
    const countRes = await client.query('SELECT COUNT(*)::int AS c FROM saved_addresses WHERE user_id = $1', [req.user.id]);
    const shouldBeDefault = b.isDefault || countRes.rows[0].c === 0;
    if (shouldBeDefault) {
      await client.query('UPDATE saved_addresses SET is_default = false WHERE user_id = $1', [req.user.id]);
    }
    const { rows } = await client.query(
      `INSERT INTO saved_addresses (user_id, label, line, city, state, pincode, is_default)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING ${ADDRESS_SELECT}`,
      [req.user.id, b.label, b.line, b.city ?? null, b.state ?? null, b.pincode ?? null, shouldBeDefault],
    );
    if (shouldBeDefault) {
      const fullLine = [b.line, b.city, b.state, b.pincode].filter(Boolean).join(', ');
      await client.query('UPDATE users SET address = $2 WHERE id = $1', [req.user.id, fullLine]);
    }
    return rows[0];
  });
  res.status(201).json({ address: saved });
});

router.patch('/addresses/:id', authenticate, validate({ params: idParam, body: savedAddressPatchBody }), async (req, res) => {
  const b = req.valid.body;
  const updated = await withTransaction(async (client) => {
    const existing = await client.query('SELECT * FROM saved_addresses WHERE id = $1 AND user_id = $2', [
      req.valid.params.id,
      req.user.id,
    ]);
    if (!existing.rowCount) throw notFound('Saved address not found');

    if (b.isDefault) {
      await client.query('UPDATE saved_addresses SET is_default = false WHERE user_id = $1', [req.user.id]);
    }
    const cur = existing.rows[0];
    const nextLabel = b.label ?? cur.label;
    const nextLine = b.line ?? cur.line;
    const nextCity = b.city !== undefined ? (b.city || null) : cur.city;
    const nextState = b.state !== undefined ? (b.state || null) : cur.state;
    const nextPincode = b.pincode !== undefined ? (b.pincode || null) : cur.pincode;
    const nextDefault = b.isDefault !== undefined ? b.isDefault : cur.is_default;

    const { rows } = await client.query(
      `UPDATE saved_addresses
          SET label = $2, line = $3, city = $4, state = $5, pincode = $6, is_default = $7
        WHERE id = $1
        RETURNING ${ADDRESS_SELECT}`,
      [cur.id, nextLabel, nextLine, nextCity, nextState, nextPincode, nextDefault],
    );
    if (nextDefault) {
      const fullLine = [nextLine, nextCity, nextState, nextPincode].filter(Boolean).join(', ');
      await client.query('UPDATE users SET address = $2 WHERE id = $1', [req.user.id, fullLine]);
    }
    return rows[0];
  });
  res.json({ address: updated });
});

router.delete('/addresses/:id', authenticate, validate({ params: idParam }), async (req, res) => {
  const { rowCount } = await query('DELETE FROM saved_addresses WHERE id = $1 AND user_id = $2', [
    req.valid.params.id,
    req.user.id,
  ]);
  if (!rowCount) throw notFound('Saved address not found');
  res.status(204).end();
});

export default router;
