import React, { useState, useEffect, useContext, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import './Profile.css';
import { StoreContext } from '../../context/StoreContext';
import { assets } from '../../assets/assets';
import { imageUrl } from '../../api/client.js';
import { uploadImage } from '../../api/uploads.js';
import {
  changePassword,
  createAddress,
  deleteAddress,
  getAddresses,
  getMyReviews,
  updateAddress,
} from '../../api/auth.js';
import { formatDateTime } from '../../utils/format.js';

const ROLE_LABELS = {
  customer: 'Customer',
  cook: 'Home Cook',
  delivery: 'Delivery Partner',
  admin: 'Administrator',
};

const VALID_TABS = ['overview', 'edit', 'addresses', 'reviews', 'security'];

const EMPTY_ADDR_FORM = {
  label: 'Home',
  line: '',
  city: 'Ahmedabad',
  state: 'Gujarat',
  pincode: '',
  isDefault: false,
};

const Profile = () => {
  const { user, updateProfile, refreshProfile, showToast, cartData } = useContext(StoreContext);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const paramTab = searchParams.get('tab');
  const activeTab = VALID_TABS.includes(paramTab) ? paramTab : 'overview';

  const setTab = (tab) => {
    if (tab === 'overview') {
      setSearchParams({});
    } else {
      setSearchParams({ tab });
    }
  };

  // Profile edit form
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [vehicleType, setVehicleType] = useState(user?.partner?.vehicleType || '');
  const [isAvailable, setIsAvailable] = useState(user?.partner?.isAvailable ?? true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Saved addresses
  const [addresses, setAddresses] = useState([]);
  const [addrLoading, setAddrLoading] = useState(false);
  const [addrForm, setAddrForm] = useState(EMPTY_ADDR_FORM);
  const [savingAddr, setSavingAddr] = useState(false);
  const [addrBusyId, setAddrBusyId] = useState(null);

  // My reviews (customer)
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  // Security / change password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
    setAddress(user?.address || '');
    setAvatarUrl(user?.avatarUrl || '');
    setVehicleType(user?.partner?.vehicleType || '');
    setIsAvailable(user?.partner?.isAvailable ?? true);
  }, [user]);

  const loadAddresses = useCallback(async () => {
    setAddrLoading(true);
    try {
      const data = await getAddresses();
      setAddresses(data?.addresses || []);
    } catch (err) {
      showToast(err.message || 'Could not load saved addresses.', 'error');
    } finally {
      setAddrLoading(false);
    }
  }, [showToast]);

  const loadReviews = useCallback(async () => {
    if (user?.role !== 'customer') return;
    setReviewsLoading(true);
    try {
      const data = await getMyReviews();
      setReviews(data?.reviews || []);
    } catch (err) {
      showToast(err.message || 'Could not load reviews.', 'error');
    } finally {
      setReviewsLoading(false);
    }
  }, [user?.role, showToast]);

  useEffect(() => {
    refreshProfile().catch(() => {});
    loadAddresses();
    if (user?.role === 'customer') {
      loadReviews();
    }
  }, [refreshProfile, loadAddresses, loadReviews, user?.role]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const res = await uploadImage(file, 'avatar');
      setAvatarUrl(res.url);
      await updateProfile({ avatarUrl: res.url });
      showToast('Profile photo updated!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not upload profile photo.', 'error');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    setUploadingAvatar(true);
    try {
      await updateProfile({ avatarUrl: '' });
      setAvatarUrl('');
      showToast('Profile photo removed.', 'neutral');
    } catch (err) {
      showToast(err.message || 'Could not remove profile photo.', 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim() || undefined,
        address: address.trim(),
      };
      if (user?.role === 'delivery') {
        payload.vehicleType = vehicleType.trim();
        payload.isAvailable = isAvailable;
      }
      await updateProfile(payload);
      await refreshProfile().catch(() => {});
      showToast('Profile updated successfully!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setSavingAddr(true);
    try {
      await createAddress({
        label: addrForm.label.trim() || 'Home',
        line: addrForm.line.trim(),
        city: addrForm.city.trim() || undefined,
        state: addrForm.state.trim() || undefined,
        pincode: addrForm.pincode.trim() || undefined,
        isDefault: addrForm.isDefault,
      });
      setAddrForm(EMPTY_ADDR_FORM);
      await Promise.all([loadAddresses(), refreshProfile().catch(() => {})]);
      showToast('Address saved!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not save address.', 'error');
    } finally {
      setSavingAddr(false);
    }
  };

  const handleSetDefaultAddress = async (addrId) => {
    setAddrBusyId(addrId);
    try {
      await updateAddress(addrId, { isDefault: true });
      await Promise.all([loadAddresses(), refreshProfile().catch(() => {})]);
      showToast('Default address updated.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not set default address.', 'error');
    } finally {
      setAddrBusyId(null);
    }
  };

  const handleDeleteAddress = async (addrId) => {
    setAddrBusyId(addrId);
    try {
      await deleteAddress(addrId);
      await Promise.all([loadAddresses(), refreshProfile().catch(() => {})]);
      showToast('Address deleted.', 'neutral');
    } catch (err) {
      showToast(err.message || 'Could not delete address.', 'error');
    } finally {
      setAddrBusyId(null);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError('');
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password changed successfully!', 'success');
    } catch (err) {
      setPasswordError(err.message || 'Could not change password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const resolvedAvatar = avatarUrl ? imageUrl(avatarUrl) : assets.profile_icon;
  const cartCount = (cartData?.items || []).reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="profile-page">
      <div className="mobile-back-bar">
        <button type="button" className="mobile-back-btn" onClick={() => navigate(-1)} aria-label="Go back">←</button>
        <h2 className="mobile-back-title">Profile</h2>
      </div>
      {/* Zomato-inspired Cover Banner */}
      <div className="profile-banner">
        <div className="profile-banner-overlay" />
        <div className="profile-banner-content">
          <div className="profile-avatar-wrap">
            <img
              src={resolvedAvatar}
              alt={user?.name || 'Profile'}
              className="profile-avatar-img"
              onError={(e) => { e.currentTarget.src = assets.profile_icon; }}
            />
            <label className="profile-avatar-upload" title="Change profile photo">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                disabled={uploadingAvatar}
                hidden
              />
              {uploadingAvatar ? '...' : 'Edit'}
            </label>
          </div>

          <div className="profile-banner-info">
            <div className="profile-title-row">
              <h1>{user?.name || 'DailyDibba User'}</h1>
              <span className="profile-role-badge">{ROLE_LABELS[user?.role] || user?.role}</span>
            </div>
            <p className="profile-subline">
              {user?.email}
              {user?.phone ? ` • ${user.phone}` : ''}
            </p>
            {user?.address && (
              <p className="profile-subline">{user.address}</p>
            )}
          </div>

          {/* Summary Stats */}
          <div className="profile-banner-stats">
            {user?.role === 'customer' && (
              <>
                <div className="profile-stat">
                  <strong>{user?.stats?.ordersCount ?? 0}</strong>
                  <span>Orders</span>
                </div>
                <div className="profile-stat">
                  <strong>{user?.stats?.reviewsCount ?? reviews.length}</strong>
                  <span>Reviews</span>
                </div>
                <div className="profile-stat">
                  <strong>{addresses.length}</strong>
                  <span>Addresses</span>
                </div>
                <div className="profile-stat">
                  <strong>{user?.stats?.wishlistCount ?? 0}</strong>
                  <span>Wishlist</span>
                </div>
              </>
            )}
            {user?.role === 'delivery' && (
              <>
                <div className="profile-stat">
                  <strong>{user?.stats?.completedDeliveries ?? 0}</strong>
                  <span>Delivered</span>
                </div>
                <div className="profile-stat">
                  <strong>{user?.stats?.activeDeliveries ?? 0}</strong>
                  <span>Active</span>
                </div>
                <div className="profile-stat">
                  <strong>{(user?.partner?.isAvailable ?? true) ? 'On Duty' : 'Off Duty'}</strong>
                  <span>Status</span>
                </div>
              </>
            )}
            {user?.role === 'cook' && (
              <>
                <div className="profile-stat">
                  <strong>{user?.cook?.isApproved ? 'Approved' : 'Pending'}</strong>
                  <span>Kitchen</span>
                </div>
                <div className="profile-stat">
                  <strong>{user?.cook?.isOpen ? 'Open' : 'Closed'}</strong>
                  <span>Today</span>
                </div>
              </>
            )}
            {user?.role === 'admin' && (
              <div className="profile-stat">
                <strong>Admin</strong>
                <span>Full Access</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main 2-column Layout */}
      <div className="profile-layout">
        <aside className="profile-sidebar">
          <div className="profile-nav-group">
            <p className="profile-nav-heading">Account</p>
            <button
              type="button"
              className={activeTab === 'overview' ? 'active' : ''}
              onClick={() => setTab('overview')}
            >
              Overview
            </button>
            <button
              type="button"
              className={activeTab === 'edit' ? 'active' : ''}
              onClick={() => setTab('edit')}
            >
              Edit Profile
            </button>
            <button
              type="button"
              className={activeTab === 'addresses' ? 'active' : ''}
              onClick={() => setTab('addresses')}
            >
              My Addresses
            </button>
            {user?.role === 'customer' && (
              <button
                type="button"
                className={activeTab === 'reviews' ? 'active' : ''}
                onClick={() => setTab('reviews')}
              >
                My Reviews
              </button>
            )}
            <button
              type="button"
              className={activeTab === 'security' ? 'active' : ''}
              onClick={() => setTab('security')}
            >
              Security
            </button>
          </div>

          <div className="profile-nav-group">
            <p className="profile-nav-heading">Quick Links</p>
            {user?.role === 'customer' && (
              <>
                <Link to="/orders" className="profile-nav-link">Order History</Link>
                <Link to="/wishlist" className="profile-nav-link">Saved Wishlist</Link>
                <Link to="/pickup" className="profile-nav-link">Home Pick Up</Link>
                <Link to="/cart" className="profile-nav-link">Cart ({cartCount})</Link>
              </>
            )}
            {user?.role === 'cook' && (
              <>
                <Link to="/cook" className="profile-nav-link">Kitchen Profile &amp; Stats</Link>
                <Link to="/cook/menu" className="profile-nav-link">Manage Menu</Link>
                <Link to="/cook/orders" className="profile-nav-link">Kitchen Orders</Link>
              </>
            )}
            {user?.role === 'delivery' && (
              <>
                <Link to="/delivery/pickups" className="profile-nav-link">Home Pickups</Link>
                <Link to="/delivery/deliveries" className="profile-nav-link">Meal Deliveries</Link>
              </>
            )}
            {user?.role === 'admin' && (
              <>
                <Link to="/admin" className="profile-nav-link">Admin Dashboard</Link>
                <Link to="/admin/cooks" className="profile-nav-link">Manage Cooks</Link>
                <Link to="/admin/orders" className="profile-nav-link">All Orders</Link>
              </>
            )}
          </div>
        </aside>

        <main className="profile-main">
          {activeTab === 'overview' && (
            <div className="profile-card">
              <div className="profile-card-head">
                <div>
                  <h2>Profile Overview</h2>
                  <p className="profile-muted">Your account information across web and mobile.</p>
                </div>
                <button type="button" className="profile-primary-btn" onClick={() => setTab('edit')}>
                  Edit Profile
                </button>
              </div>

              <div className="profile-info-grid">
                <div className="profile-info-item">
                  <span>Full Name</span>
                  <strong>{user?.name || '—'}</strong>
                </div>
                <div className="profile-info-item">
                  <span>Email</span>
                  <strong>{user?.email || '—'}</strong>
                </div>
                <div className="profile-info-item">
                  <span>Phone Number</span>
                  <strong>{user?.phone || 'Not added yet'}</strong>
                </div>
                <div className="profile-info-item">
                  <span>Account Role</span>
                  <strong>{ROLE_LABELS[user?.role] || user?.role}</strong>
                </div>
                <div className="profile-info-item profile-info-wide">
                  <span>Primary Address</span>
                  <strong>{user?.address || 'No primary address saved'}</strong>
                </div>
                {user?.createdAt && (
                  <div className="profile-info-item">
                    <span>Member Since</span>
                    <strong>{formatDateTime(user.createdAt)}</strong>
                  </div>
                )}
                {user?.role === 'delivery' && (
                  <>
                    <div className="profile-info-item">
                      <span>Vehicle Type</span>
                      <strong>{user?.partner?.vehicleType || 'Not specified'}</strong>
                    </div>
                    <div className="profile-info-item">
                      <span>Duty Status</span>
                      <strong>{(user?.partner?.isAvailable ?? true) ? 'Available for orders' : 'Off Duty'}</strong>
                    </div>
                  </>
                )}
                {user?.role === 'cook' && user?.cook && (
                  <div className="profile-info-item profile-info-wide">
                    <span>Kitchen</span>
                    <strong>
                      {user.cook.kitchenName} ({user.cook.isApproved ? 'Approved' : 'Pending Approval'})
                    </strong>
                  </div>
                )}
              </div>

              <div className="profile-quick-cards">
                <button type="button" className="profile-quick-card" onClick={() => setTab('addresses')}>
                  <strong>{addresses.length} Saved Address{addresses.length === 1 ? '' : 'es'}</strong>
                  <span>Manage delivery &amp; pickup locations</span>
                </button>
                {user?.role === 'customer' && (
                  <button type="button" className="profile-quick-card" onClick={() => setTab('reviews')}>
                    <strong>{reviews.length} Review{reviews.length === 1 ? '' : 's'}</strong>
                    <span>See your ratings for home cooks</span>
                  </button>
                )}
                <button type="button" className="profile-quick-card" onClick={() => setTab('security')}>
                  <strong>Password &amp; Security</strong>
                  <span>Update your login password</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'edit' && (
            <div className="profile-card">
              <div className="profile-card-head">
                <div>
                  <h2>Edit Profile</h2>
                  <p className="profile-muted">Changes sync immediately across DailyDibba web and mobile.</p>
                </div>
              </div>

              <div className="profile-photo-row">
                <img
                  src={resolvedAvatar}
                  alt={user?.name || 'Avatar'}
                  className="profile-photo-preview"
                  onError={(e) => { e.currentTarget.src = assets.profile_icon; }}
                />
                <div className="profile-photo-actions">
                  <label className="profile-secondary-btn">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleAvatarUpload}
                      disabled={uploadingAvatar}
                      hidden
                    />
                    {uploadingAvatar ? 'Uploading...' : 'Upload New Photo'}
                  </label>
                  {avatarUrl && (
                    <button
                      type="button"
                      className="profile-ghost-btn"
                      onClick={handleRemoveAvatar}
                      disabled={uploadingAvatar}
                    >
                      Remove Photo
                    </button>
                  )}
                  <small>JPG, PNG or WebP up to 3 MB.</small>
                </div>
              </div>

              <form onSubmit={handleProfileSave} className="profile-form">
                <div className="profile-form-grid">
                  <label className="profile-field">
                    <span>Full Name</span>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      minLength={2}
                      maxLength={100}
                      required
                    />
                  </label>

                  <label className="profile-field">
                    <span>Email (read-only)</span>
                    <input type="email" value={user?.email || ''} disabled />
                  </label>

                  <label className="profile-field">
                    <span>Phone Number</span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. 9876543210"
                    />
                  </label>

                  {user?.role === 'delivery' && (
                    <label className="profile-field">
                      <span>Vehicle Type</span>
                      <input
                        type="text"
                        value={vehicleType}
                        onChange={(e) => setVehicleType(e.target.value)}
                        placeholder="e.g. Scooter, Bike, Cycle"
                        maxLength={50}
                      />
                    </label>
                  )}
                </div>

                <label className="profile-field">
                  <span>{user?.role === 'delivery' ? 'Base / Service Address' : 'Primary Address'}</span>
                  <textarea
                    rows={3}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House / Flat no., Society, Area, City"
                    maxLength={300}
                  />
                </label>

                {user?.role === 'delivery' && (
                  <label className="profile-checkbox">
                    <input
                      type="checkbox"
                      checked={isAvailable}
                      onChange={(e) => setIsAvailable(e.target.checked)}
                    />
                    <span>Available on duty (show me as available for new delivery assignments)</span>
                  </label>
                )}

                {user?.role === 'cook' && (
                  <div className="profile-inline-note">
                    Want to update your kitchen name, cuisines, photo, or open/closed status?{' '}
                    <Link to="/cook">Go to Kitchen Profile &amp; Stats</Link>
                  </div>
                )}

                <div className="profile-form-actions">
                  <button type="submit" className="profile-primary-btn" disabled={savingProfile}>
                    {savingProfile ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'addresses' && (
            <div className="profile-card">
              <div className="profile-card-head">
                <div>
                  <h2>My Addresses</h2>
                  <p className="profile-muted">Save Home, Office, or Hostel addresses for 1-tap checkout and pickup.</p>
                </div>
              </div>

              {addrLoading ? (
                <p className="profile-muted">Loading addresses...</p>
              ) : addresses.length === 0 ? (
                <div className="profile-empty-box">
                  No saved addresses yet. Add one below to reuse it during checkout and home pick-ups.
                </div>
              ) : (
                <div className="profile-address-list">
                  {addresses.map((a) => (
                    <div key={a.id} className={`profile-address-card ${a.isDefault ? 'is-default' : ''}`}>
                      <div className="profile-address-card-top">
                        <div className="profile-address-badges">
                          <span className="profile-label-pill">{a.label}</span>
                          {a.isDefault && <span className="profile-default-pill">Default</span>}
                        </div>
                        <div className="profile-address-card-actions">
                          {!a.isDefault && (
                            <button
                              type="button"
                              disabled={addrBusyId === a.id}
                              onClick={() => handleSetDefaultAddress(a.id)}
                            >
                              Set Default
                            </button>
                          )}
                          <button
                            type="button"
                            className="danger"
                            disabled={addrBusyId === a.id}
                            onClick={() => handleDeleteAddress(a.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      <p className="profile-address-line">{a.line}</p>
                      <p className="profile-address-meta">
                        {[a.city, a.state, a.pincode].filter(Boolean).join(', ')}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <hr className="profile-divider" />

              <h3 className="profile-section-title">Add New Address</h3>
              <form onSubmit={handleAddAddress} className="profile-form">
                <div className="profile-form-grid">
                  <label className="profile-field">
                    <span>Label</span>
                    <input
                      type="text"
                      value={addrForm.label}
                      onChange={(e) => setAddrForm((p) => ({ ...p, label: e.target.value }))}
                      placeholder="Home, Office, Hostel..."
                      maxLength={40}
                      required
                    />
                  </label>
                  <label className="profile-field">
                    <span>Pincode</span>
                    <input
                      type="text"
                      value={addrForm.pincode}
                      onChange={(e) => setAddrForm((p) => ({ ...p, pincode: e.target.value }))}
                      placeholder="380009"
                      maxLength={20}
                    />
                  </label>
                </div>

                <label className="profile-field">
                  <span>Street / Flat / Landmark</span>
                  <input
                    type="text"
                    value={addrForm.line}
                    onChange={(e) => setAddrForm((p) => ({ ...p, line: e.target.value }))}
                    placeholder="e.g. 18 Meghdhanushya-2, Sector 16"
                    minLength={3}
                    maxLength={300}
                    required
                  />
                </label>

                <div className="profile-form-grid">
                  <label className="profile-field">
                    <span>City</span>
                    <input
                      type="text"
                      value={addrForm.city}
                      onChange={(e) => setAddrForm((p) => ({ ...p, city: e.target.value }))}
                      placeholder="Ahmedabad"
                      maxLength={100}
                    />
                  </label>
                  <label className="profile-field">
                    <span>State</span>
                    <input
                      type="text"
                      value={addrForm.state}
                      onChange={(e) => setAddrForm((p) => ({ ...p, state: e.target.value }))}
                      placeholder="Gujarat"
                      maxLength={100}
                    />
                  </label>
                </div>

                <label className="profile-checkbox">
                  <input
                    type="checkbox"
                    checked={addrForm.isDefault}
                    onChange={(e) => setAddrForm((p) => ({ ...p, isDefault: e.target.checked }))}
                  />
                  <span>Set as my primary default address</span>
                </label>

                <div className="profile-form-actions">
                  <button type="submit" className="profile-primary-btn" disabled={savingAddr}>
                    {savingAddr ? 'Saving...' : 'Add Address'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'reviews' && user?.role === 'customer' && (
            <div className="profile-card">
              <div className="profile-card-head">
                <div>
                  <h2>My Reviews</h2>
                  <p className="profile-muted">Ratings you have shared for home cooks after delivery.</p>
                </div>
              </div>

              {reviewsLoading ? (
                <p className="profile-muted">Loading reviews...</p>
              ) : reviews.length === 0 ? (
                <div className="profile-empty-box">
                  You haven&apos;t reviewed any tiffins yet. Rate a delivered order from <Link to="/orders">My Orders</Link>!
                </div>
              ) : (
                <div className="profile-reviews-list">
                  {reviews.map((r) => (
                    <div key={r.id} className="profile-review-card">
                      <div className="profile-review-head">
                        <div>
                          <Link to={`/cooks/${r.cookId}`} className="profile-review-cook">{r.cookName}</Link>
                          {r.orderCode && <span className="profile-review-order">Order #{r.orderCode}</span>}
                        </div>
                        <span className="profile-stars" aria-label={`${r.rating} out of 5 stars`}>
                          {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}
                        </span>
                      </div>
                      {r.comment && <p className="profile-review-comment">{r.comment}</p>}
                      <span className="profile-review-date">{formatDateTime(r.createdAt)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'security' && (
            <div className="profile-card">
              <div className="profile-card-head">
                <div>
                  <h2>Password &amp; Security</h2>
                  <p className="profile-muted">Change your account password anytime.</p>
                </div>
              </div>

              <form onSubmit={handleChangePassword} className="profile-form" style={{ maxWidth: 460 }}>
                <label className="profile-field">
                  <span>Current Password</span>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                </label>

                <label className="profile-field">
                  <span>New Password (min. 8 characters)</span>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    minLength={8}
                    maxLength={72}
                    autoComplete="new-password"
                    required
                  />
                </label>

                <label className="profile-field">
                  <span>Confirm New Password</span>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    minLength={8}
                    maxLength={72}
                    autoComplete="new-password"
                    required
                  />
                </label>

                {passwordError && <p className="profile-error">{passwordError}</p>}

                <div className="profile-form-actions">
                  <button type="submit" className="profile-primary-btn" disabled={savingPassword}>
                    {savingPassword ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Profile;
