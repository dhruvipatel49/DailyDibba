import React, { useState, useContext, useRef, useEffect } from 'react'
import './Navbar.css'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import logo from '../../assets/logo.png'
import notificationIcon from '../../assets/notification.png'
import { assets } from '../../assets/assets'
import { imageUrl } from '../../api/client.js'
import { getCooks } from '../../api/cooks.js'
import { getMenu } from '../../api/menu.js'
import { StoreContext } from '../../context/StoreContext'

const Navbar = () => {
  const { isLoggedIn, user, logout, unreadCount, notifications, markNotificationsRead, setShowLogin, cartData } =
    useContext(StoreContext);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState({ cooks: [], items: [] });
  const profileRef = useRef(null);
  const notifRef = useRef(null);
  const searchRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifMenu(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSearch(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowSearch(false);
    };
    document.addEventListener('mousedown', handler);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (showSearch) {
      setTimeout(() => searchInputRef.current?.focus(), 20);
    }
  }, [showSearch]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!showSearch || !q) {
      setSearchResults({ cooks: [], items: [] });
      setSearchLoading(false);
      return undefined;
    }

    let active = true;
    setSearchLoading(true);
    const timer = setTimeout(async () => {
      try {
        const [cooksRes, menuRes] = await Promise.all([
          getCooks({ q }),
          getMenu({ q }),
        ]);
        if (!active) return;
        const cooks = Array.isArray(cooksRes) ? cooksRes : (cooksRes?.cooks || []);
        const items = Array.isArray(menuRes) ? menuRes : (menuRes?.items || menuRes?.menu || []);
        setSearchResults({ cooks: cooks.slice(0, 5), items: items.slice(0, 6) });
      } catch {
        if (!active) return;
        setSearchResults({ cooks: [], items: [] });
      } finally {
        if (active) setSearchLoading(false);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery, showSearch]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setShowSearch(false);
    navigate(q ? `/cooks?q=${encodeURIComponent(q)}` : '/cooks');
  };

  const handleLogout = () => {
    logout();
    setShowProfileMenu(false);
    navigate('/');
  };

  const handleBell = () => {
    const opening = !showNotifMenu;
    setShowNotifMenu(opening);
    if (opening && unreadCount > 0) {
      markNotificationsRead();
    }
  };

  const cartCount = (cartData?.items || []).reduce((sum, i) => sum + i.quantity, 0);

  const isActive = (path) => (path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`));

  const renderNavLinks = () => {
    if (!isLoggedIn || user?.role === 'customer') {
      return (
        <>
          <Link to='/' className={isActive('/') ? 'active' : ''}>Home</Link>
          <Link to='/cooks' className={isActive('/cooks') ? 'active' : ''}>Cooks</Link>
          <Link to='/pickup' className={isActive('/pickup') ? 'active' : ''}>Pick Up</Link>
          <Link to='/orders' className={isActive('/orders') ? 'active' : ''}>Orders</Link>
          <Link to='/wishlist' className={isActive('/wishlist') ? 'active' : ''}>Wishlist</Link>
        </>
      );
    }

    if (user?.role === 'cook') {
      return (
        <>
          <Link to='/' className={pathname === '/' ? 'active' : ''}>Home</Link>
          <Link to='/cook' className={pathname === '/cook' ? 'active' : ''}>My Kitchen</Link>
          <Link to='/cook/menu' className={isActive('/cook/menu') ? 'active' : ''}>My Menu</Link>
          <Link to='/cook/orders' className={isActive('/cook/orders') ? 'active' : ''}>Orders</Link>
        </>
      );
    }

    if (user?.role === 'delivery') {
      return (
        <>
          <Link to='/delivery/pickups' className={isActive('/delivery/pickups') ? 'active' : ''}>Pickups</Link>
          <Link to='/delivery/deliveries' className={isActive('/delivery/deliveries') ? 'active' : ''}>Deliveries</Link>
        </>
      );
    }

    if (user?.role === 'admin') {
      return (
        <>
          <Link to='/admin' className={pathname === '/admin' ? 'active' : ''}>Dashboard</Link>
          <Link to='/admin/cooks' className={isActive('/admin/cooks') ? 'active' : ''}>Cooks</Link>
          <Link to='/admin/orders' className={isActive('/admin/orders') ? 'active' : ''}>Orders</Link>
        </>
      );
    }

    return null;
  };

  return (
    <div className='navbar'>
      <Link to='/'><img src={logo} alt="logo" className="logo" /></Link>

      <ul className="navbar-menu">
        {renderNavLinks()}
      </ul>

      <div className="navbar-right">
        <div className="navbar-search-wrap" ref={searchRef}>
          <button
            type="button"
            className="navbar-search-trigger"
            aria-label="Toggle search"
            aria-expanded={showSearch}
            onClick={() => {
              setShowNotifMenu(false);
              setShowProfileMenu(false);
              setShowSearch((v) => !v);
            }}
          >
            <img src={assets.search_icon} alt="search" style={{ width: 28, height: 28, display: 'block' }} />
          </button>

          {showSearch && (
            <div className="navbar-search-panel" role="dialog" aria-label="Search cooks and dibbas">
              <form className="navbar-search-form" onSubmit={handleSearchSubmit}>
                <img src={assets.search_icon} alt="" className="navbar-search-input-icon" />
                <input
                  ref={searchInputRef}
                  type="text"
                  className="navbar-search-input"
                  placeholder="Search cooks, cuisines, areas, or dibbas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  maxLength={100}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="navbar-search-clear"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                  >
                    ×
                  </button>
                )}
                <button type="submit" className="navbar-search-submit">Search</button>
              </form>

              {searchQuery.trim() && (
                <div className="navbar-search-results">
                  {searchLoading ? (
                    <p className="navbar-search-status">Searching...</p>
                  ) : searchResults.cooks.length === 0 && searchResults.items.length === 0 ? (
                    <p className="navbar-search-status">No matching cooks or dibbas found.</p>
                  ) : (
                    <>
                      {searchResults.cooks.length > 0 && (
                        <div className="navbar-search-group">
                          <p className="navbar-search-heading">Home Cooks</p>
                          {searchResults.cooks.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              className="navbar-search-row"
                              onClick={() => {
                                setShowSearch(false);
                                navigate(`/cooks/${c.id}`);
                              }}
                            >
                              <img src={imageUrl(c.image) || assets.food_1} alt="" onError={(e) => { e.currentTarget.src = assets.food_1; }} />
                              <div>
                                <strong>{c.cookName}</strong>
                                <span>{[c.cuisine, c.area].filter(Boolean).join(' • ') || 'Home Kitchen'}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.items.length > 0 && (
                        <div className="navbar-search-group">
                          <p className="navbar-search-heading">Dibbas</p>
                          {searchResults.items.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              className="navbar-search-row"
                              onClick={() => {
                                setShowSearch(false);
                                navigate(`/cooks/${item.cookId}`);
                              }}
                            >
                              <img src={imageUrl(item.image) || assets.food_1} alt="" onError={(e) => { e.currentTarget.src = assets.food_1; }} />
                              <div>
                                <strong>{item.name}</strong>
                                <span>₹{item.price} • {item.cookName}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Cart icon — shown for guests and customers */}
        {(!isLoggedIn || user?.role === 'customer') && (
          <div className="navbar-search-icon">
            <Link to='/cart'><img src={assets.basket_icon} alt="cart" style={{ width: 30, height: 30 }} /></Link>
            {cartCount > 0 && (
              <div
                className="dot"
                style={{ minWidth: 16, minHeight: 16, fontSize: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}
              >
                {cartCount}
              </div>
            )}
          </div>
        )}

        {/* Notifications bell — only when logged in */}
        {isLoggedIn && (
          <div className="navbar-bell-wrap" ref={notifRef}>
            <button type="button" className="bell-btn" onClick={handleBell} title="Notifications">
              <img src={notificationIcon} alt="notifications" style={{ width: 30, height: 30, display: 'block' }} />
              {unreadCount > 0 && <span className="bell-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
            </button>

            {showNotifMenu && (
              <div className="notif-dropdown">
                {notifications.length === 0 ? (
                  <p className="notif-empty">No notifications</p>
                ) : (
                  notifications.slice(0, 6).map((n) => (
                    <div key={n.id} className={`notif-item ${n.read ? '' : 'notif-unread'}`}>
                      <p>{n.title}</p>
                      {n.body && <p style={{ fontSize: 12, color: '#666', fontWeight: 400, marginTop: 2 }}>{n.body}</p>}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* Auth button / profile dropdown */}
        {isLoggedIn ? (
          <div className="navbar-profile" ref={profileRef}>
            <img
              src={user?.avatarUrl ? imageUrl(user.avatarUrl) : assets.profile_icon}
              alt="profile"
              className="profile-icon-img"
              onClick={() => setShowProfileMenu((v) => !v)}
              onError={(e) => { e.currentTarget.src = assets.profile_icon; }}
            />
            {showProfileMenu && (
              <div className="profile-dropdown">
                <div className="profile-dropdown-header">
                  <img
                    src={user?.avatarUrl ? imageUrl(user.avatarUrl) : assets.profile_icon}
                    alt=""
                    onError={(e) => { e.currentTarget.src = assets.profile_icon; }}
                  />
                  <div>
                    <p className="profile-name">{user?.name}</p>
                    <p className="profile-role">{user?.role}</p>
                  </div>
                </div>
                <hr />
                <button type="button" className="profile-menu-item" onClick={() => { setShowProfileMenu(false); navigate('/profile'); }}>
                  Profile
                </button>
                <button type="button" className="profile-menu-item" onClick={() => { setShowProfileMenu(false); navigate('/profile?tab=edit'); }}>
                  Edit Profile &amp; Settings
                </button>
                <button type="button" className="profile-menu-item" onClick={() => { setShowProfileMenu(false); navigate('/profile?tab=addresses'); }}>
                  My Addresses
                </button>
                {user?.role === 'customer' && (
                  <>
                    <button type="button" className="profile-menu-item" onClick={() => { setShowProfileMenu(false); navigate('/profile?tab=reviews'); }}>
                      Reviews
                    </button>
                    <button type="button" className="profile-menu-item" onClick={() => { setShowProfileMenu(false); navigate('/orders'); }}>
                      Order History
                    </button>
                  </>
                )}
                {user?.role === 'cook' && (
                  <button type="button" className="profile-menu-item" onClick={() => { setShowProfileMenu(false); navigate('/cook'); }}>
                    My Kitchen
                  </button>
                )}
                {user?.role === 'delivery' && (
                  <button type="button" className="profile-menu-item" onClick={() => { setShowProfileMenu(false); navigate('/delivery/pickups'); }}>
                    Delivery Board
                  </button>
                )}
                {user?.role === 'admin' && (
                  <button type="button" className="profile-menu-item" onClick={() => { setShowProfileMenu(false); navigate('/admin'); }}>
                    Admin Dashboard
                  </button>
                )}
                <hr />
                <button type="button" onClick={handleLogout} className="logout-btn">
                  <img src={assets.logout_icon} alt="logout" style={{ width: 16, marginRight: 6 }} />
                  Logout
                </button>
              </div>
            )}
          </div>
        ) : (
          <button type="button" onClick={() => setShowLogin(true)}>sign in</button>
        )}
      </div>
    </div>
  );
};

export default Navbar;
