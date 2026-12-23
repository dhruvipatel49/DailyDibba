import React, { useState, useEffect, useContext } from 'react'
import { Link } from 'react-router-dom'
import { StoreContext } from '../../context/StoreContext'
import { getCookStats, getCookOrders, getCookProfile, updateCookProfile } from '../../api/cook-portal.js'
import { uploadImage } from '../../api/uploads.js'
import { imageUrl } from '../../api/client.js'
import { assets } from '../../assets/assets'
import { formatDateTime } from '../../utils/format.js'

const CUISINE_OPTIONS = ['Gujarati', 'Punjabi', 'South Indian', 'Jain', 'Diet Food', 'North Indian', 'Swaminarayan', 'Healthy'];

const inputStyle = {
  padding: '10px 12px',
  borderRadius: 8,
  border: '1px solid #d9d9d9',
  fontSize: 14,
  width: '100%',
  fontFamily: 'inherit',
};

const CookPortal = () => {
  const { user, showToast } = useContext(StoreContext);
  const [stats, setStats] = useState(null);
  const [profile, setProfile] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [togglingOpen, setTogglingOpen] = useState(false);

  // Kitchen profile editor state
  const [profileForm, setProfileForm] = useState({
    kitchenName: '',
    cuisines: [],
    isVeg: true,
    area: '',
    address: '',
    city: 'Ahmedabad',
    bio: '',
    imageUrl: '',
  });
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      getCookStats(),
      getCookOrders('history'),
      getCookProfile(),
    ])
      .then(([s, ordersRes, profRes]) => {
        if (!active) return;
        setStats(s?.stats || s);
        const list = Array.isArray(ordersRes) ? ordersRes : (ordersRes?.orders || []);
        setRecentOrders(list);
        const prof = profRes?.profile || profRes;
        setProfile(prof);
        if (prof) {
          setProfileForm({
            kitchenName: prof.kitchenName || '',
            cuisines: Array.isArray(prof.cuisines) ? prof.cuisines : [],
            isVeg: prof.isVeg ?? true,
            area: prof.area || '',
            address: prof.address || '',
            city: prof.city || 'Ahmedabad',
            bio: prof.bio || '',
            imageUrl: prof.imageUrl || '',
          });
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Failed to load kitchen dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const handleToggleOpen = async () => {
    if (!profile) return;
    setTogglingOpen(true);
    try {
      const res = await updateCookProfile({ isOpen: !profile.isOpen });
      setProfile(res?.profile || { ...profile, isOpen: !profile.isOpen });
      showToast(
        profile.isOpen ? 'Kitchen marked closed' : 'Kitchen is now open for orders!',
        profile.isOpen ? 'warning' : 'success',
      );
    } catch (err) {
      showToast(err.message || 'Could not update kitchen status.', 'error');
    } finally {
      setTogglingOpen(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const { url } = await uploadImage(file);
      setProfileForm((prev) => ({ ...prev, imageUrl: url }));
      showToast('Kitchen photo uploaded! Click Save Profile to publish it.', 'success');
    } catch (err) {
      showToast(`Photo upload failed: ${err.message}`, 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!profileForm.kitchenName.trim()) {
      showToast('Kitchen name is required.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await updateCookProfile({
        kitchenName: profileForm.kitchenName.trim(),
        cuisines: profileForm.cuisines,
        isVeg: profileForm.isVeg,
        area: profileForm.area.trim() || undefined,
        address: profileForm.address.trim() || undefined,
        city: profileForm.city.trim() || undefined,
        bio: profileForm.bio.trim() || undefined,
        imageUrl: profileForm.imageUrl || undefined,
      });
      const updated = res?.profile || res;
      if (updated) setProfile(updated);
      showToast('Kitchen profile updated!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not save kitchen profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const toggleCuisine = (c) => {
    setProfileForm((prev) => ({
      ...prev,
      cuisines: prev.cuisines.includes(c)
        ? prev.cuisines.filter((x) => x !== c)
        : [...prev.cuisines, c],
    }));
  };

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', padding: '32px 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <div>
          <h2 style={{ color: '#49557e', marginBottom: 4 }}>
            {profile?.kitchenName || `Welcome, ${user?.name}`}
          </h2>
          <p style={{ color: '#808080', fontSize: 14 }}>Your kitchen dashboard</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {profile && (
            <button
              type="button"
              disabled={togglingOpen}
              onClick={handleToggleOpen}
              style={{
                padding: '8px 18px',
                borderRadius: 50,
                border: '1px solid #ddd',
                background: profile.isOpen ? '#e8f5e9' : '#fff5f5',
                color: profile.isOpen ? '#2e7d32' : '#c53030',
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              {togglingOpen ? 'Updating…' : profile.isOpen ? '● Open for Orders' : '● Closed'}
            </button>
          )}
          <Link
            to="/cook/menu"
            style={{ padding: '8px 18px', borderRadius: 50, background: 'tomato', color: '#fff', fontSize: 13, fontWeight: 600 }}
          >
            Manage Menu
          </Link>
          <Link
            to="/cook/orders"
            style={{ padding: '8px 18px', borderRadius: 50, border: '1px solid #49557e', color: '#49557e', fontSize: 13, fontWeight: 600 }}
          >
            Order Queue
          </Link>
        </div>
      </div>

      {profile && !profile.isApproved && (
        <div style={{ background: '#fff8e1', border: '1px solid #ffe082', color: '#8d6e00', borderRadius: 10, padding: '12px 16px', marginBottom: 24, fontSize: 14 }}>
          ⏳ Your kitchen is pending admin approval and is currently hidden from customers.
        </div>
      )}

      {error && <p style={{ color: '#e53e3e', marginBottom: 16, fontSize: 14 }}>{error}</p>}

      {loading ? (
        <p style={{ color: '#808080' }}>Loading stats…</p>
      ) : (
        <>
          {stats && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16, marginBottom: 32 }}>
              {[
                { label: 'Active Orders', val: stats.activeOrders ?? 0 },
                { label: 'Delivered Today', val: stats.deliveredToday ?? 0 },
                { label: 'Total Delivered', val: stats.deliveredOrders ?? 0 },
                { label: 'Total Earnings', val: `₹${stats.earnings ?? 0}` },
              ].map((card) => (
                <div key={card.label} style={{ background: '#fff8f0', borderRadius: 12, padding: '20px 16px', textAlign: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
                  <p style={{ fontSize: 28, fontWeight: 700, color: 'tomato' }}>{card.val}</p>
                  <p style={{ fontSize: 13, color: '#808080', marginTop: 4 }}>{card.label}</p>
                </div>
              ))}
            </div>
          )}

          {/* Kitchen Profile & Photo Editor */}
          <form onSubmit={handleProfileSave} style={{ background: '#fff', border: '1px solid #eee', borderRadius: 12, padding: 24, marginBottom: 36, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
            <h3 style={{ color: '#49557e', marginBottom: 16 }}>Kitchen Profile &amp; Photo</h3>
            <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
              <img
                src={imageUrl(profileForm.imageUrl) || assets.food_1}
                alt={profileForm.kitchenName || 'Kitchen'}
                style={{ width: 90, height: 90, borderRadius: 12, objectFit: 'cover', border: '1px solid #eee' }}
              />
              <div>
                <label style={{ display: 'block', fontSize: 13, color: '#666', marginBottom: 6 }}>
                  Kitchen Profile Photo (shown on Cooks page):
                </label>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoUpload} style={{ fontSize: 13 }} />
                {uploadingPhoto && <span style={{ marginLeft: 8, fontSize: 12, color: '#808080' }}>Uploading…</span>}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <input
                style={inputStyle}
                type="text"
                placeholder="Kitchen Name"
                value={profileForm.kitchenName}
                onChange={(e) => setProfileForm((p) => ({ ...p, kitchenName: e.target.value }))}
                minLength={2}
                required
              />
              <input
                style={inputStyle}
                type="text"
                placeholder="Area (e.g. Navrangpura)"
                value={profileForm.area}
                onChange={(e) => setProfileForm((p) => ({ ...p, area: e.target.value }))}
              />
              <input
                style={inputStyle}
                type="text"
                placeholder="City (e.g. Ahmedabad)"
                value={profileForm.city}
                onChange={(e) => setProfileForm((p) => ({ ...p, city: e.target.value }))}
              />
              <input
                style={inputStyle}
                type="text"
                placeholder="Street Address (optional)"
                value={profileForm.address}
                onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
              />
            </div>

            <div style={{ marginTop: 14 }}>
              <p style={{ fontSize: 13, color: '#49557e', fontWeight: 600, marginBottom: 8 }}>Cuisines</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {CUISINE_OPTIONS.map((c) => {
                  const active = profileForm.cuisines.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggleCuisine(c)}
                      style={{
                        padding: '6px 14px',
                        borderRadius: 50,
                        border: `1px solid ${active ? '#ff4c24' : '#d9d9d9'}`,
                        background: active ? '#fff4f2' : '#f9f9f9',
                        color: active ? '#ff4c24' : '#49557e',
                        fontSize: 13,
                        fontWeight: active ? 600 : 500,
                        cursor: 'pointer',
                      }}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>

            <textarea
              style={{ ...inputStyle, marginTop: 14, minHeight: 72, resize: 'vertical' }}
              placeholder="Short bio about your kitchen (optional)"
              value={profileForm.bio}
              onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
              maxLength={1000}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginTop: 14 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
                <input
                  type="checkbox"
                  checked={profileForm.isVeg}
                  onChange={(e) => setProfileForm((p) => ({ ...p, isVeg: e.target.checked }))}
                />
                Pure Veg Kitchen
              </label>

              <button
                type="submit"
                disabled={savingProfile || uploadingPhoto}
                style={{
                  padding: '10px 24px',
                  background: 'tomato',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 50,
                  cursor: 'pointer',
                  fontSize: 14,
                  fontWeight: 600,
                  opacity: savingProfile || uploadingPhoto ? 0.65 : 1,
                }}
              >
                {savingProfile ? 'Saving…' : 'Save Kitchen Profile'}
              </button>
            </div>
          </form>

          <h3 style={{ color: '#49557e', marginBottom: 16 }}>Past Orders</h3>
          {recentOrders.length === 0 ? (
            <p style={{ color: '#808080' }}>No past orders yet.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead>
                  <tr style={{ background: '#f9f9f9', borderBottom: '2px solid #eee' }}>
                    <th style={{ padding: '10px', textAlign: 'left' }}>Order</th>
                    <th style={{ padding: '10px', textAlign: 'left' }}>Customer</th>
                    <th style={{ padding: '10px', textAlign: 'left' }}>Items</th>
                    <th style={{ padding: '10px', textAlign: 'left' }}>Amount</th>
                    <th style={{ padding: '10px', textAlign: 'left' }}>Date</th>
                    <th style={{ padding: '10px', textAlign: 'left' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((o) => (
                    <tr key={o.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                      <td style={{ padding: '10px', fontWeight: 600 }}>#{o.orderCode || o.id?.slice(0, 8)}</td>
                      <td style={{ padding: '10px' }}>{o.contactName || '—'}</td>
                      <td style={{ padding: '10px' }}>
                        {(o.items || []).map((i) => `${i.name} × ${i.quantity}`).join(', ')}
                      </td>
                      <td style={{ padding: '10px' }}>₹{o.totalAmount}</td>
                      <td style={{ padding: '10px', color: '#808080' }}>{formatDateTime(o.placedAt)}</td>
                      <td style={{ padding: '10px' }}>
                        <span style={{ color: o.status === 'delivered' ? '#28a745' : '#e53e3e', fontWeight: 600 }}>
                          {o.statusLabel || o.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default CookPortal;
