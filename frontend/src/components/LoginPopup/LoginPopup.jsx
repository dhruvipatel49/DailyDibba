import React, { useState, useContext, useEffect } from 'react';
import './LoginPopup.css';
import { StoreContext } from '../../context/StoreContext';
import { useNavigate } from 'react-router-dom';
import promo01 from '../../assets/promo_01.png';
import promo02 from '../../assets/promo_02.png';
import promo03 from '../../assets/promo_03.png';
import promo04 from '../../assets/promo_04.png';

const ROLE_REDIRECT = {
  customer: '/',
  cook: '/cook',
  delivery: '/delivery/pickups',
  admin: '/admin',
};

const COOK_CUISINE_OPTIONS = ['Gujarati', 'Punjabi', 'South Indian', 'Jain', 'Diet Food'];

const PROMO_SLIDES = [
  {
    image: promo03,
    type: 'framed',
    eyebrow: 'Sign up now to join the club of',
    headline: '10,000+ Happy Foodies',
  },
  {
    image: promo04,
    type: 'offers',
    title: 'Sign up now to get',
    items: [
      {
        icon: 'offer',
        bold: 'FLAT 20% OFF*',
        sub: 'On Your First Tiffin Order',
      },
      {
        icon: 'meal',
        bold: 'FREE DELIVERY*',
        sub: 'On Weekly & Monthly Plans',
      },
      {
        icon: 'spark',
        bold: 'Zero Packaging Fee*',
        sub: 'On Local Home Kitchens',
      },
    ],
    coupon: 'COUPON CODE: WELCOMEDIBBA',
  },
  {
    image: promo02,
    type: 'features',
    title: 'Sign up/Login now to',
    items: [
      {
        icon: 'home',
        text: 'Order fresh meals from verified local home cooks',
      },
      {
        icon: 'calendar',
        text: 'Pause, skip, or customize daily tiffins anytime',
      },
      {
        icon: 'shield',
        text: 'Hygienic homestyle food delivered hot to your door',
      },
    ],
  },
  {
    image: promo01,
    type: 'framed',
    eyebrow: 'Ma ke haath ka khana',
    headline: 'Fresh Homemade Meals, Every Day',
  },
];

const SlideIcon = ({ type }) => {
  switch (type) {
    case 'offer':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M9 15L15 9" />
          <circle cx="9.5" cy="9.5" r="1" fill="currentColor" />
          <circle cx="14.5" cy="14.5" r="1" fill="currentColor" />
          <path d="M12 2l2.4 2.4 3.4-.3.9 3.3 3 1.7-1.4 3.1 1.4 3.1-3 1.7-.9 3.3-3.4-.3L12 22l-2.4-2.4-3.4.3-.9-3.3-3-1.7 1.4-3.1-1.4-3.1 3-1.7.9-3.3 3.4.3L12 2z" />
        </svg>
      );
    case 'meal':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 13h16a8 8 0 0 1-16 0z" />
          <path d="M12 5a2 2 0 0 1 2 2v1h-4V7a2 2 0 0 1 2-2z" />
          <path d="M3 13h18" />
        </svg>
      );
    case 'spark':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4L12 3z" />
          <path d="M18 16l.8 2.2L21 19l-2.2.8L18 22l-.8-2.2L15 19l2.2-.8L18 16z" />
        </svg>
      );
    case 'home':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5 9.5V20h14V9.5" />
          <path d="M9.5 20v-6h5v6" />
        </svg>
      );
    case 'calendar':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
          <path d="M9 15l2 2 4-4" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      );
  }
};

const LoginPopup = ({ setShowLogin }) => {
  const { login, register } = useContext(StoreContext);
  const navigate = useNavigate();

  const [currState, setCurrState] = useState('Login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState('');
  const [kitchenName, setKitchenName] = useState('');
  const [cuisines, setCuisines] = useState(['Gujarati']);
  const [area, setArea] = useState('');
  const [isVeg, setIsVeg] = useState(true);
  const [vehicleType, setVehicleType] = useState('');

  // Carousel state
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return undefined;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % PROMO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isPaused]);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') setShowLogin(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [setShowLogin]);

  const changeState = (state) => {
    setCurrState(state);
    setError('');
  };

  const goPrevSlide = () => {
    setActiveSlide((prev) => (prev - 1 + PROMO_SLIDES.length) % PROMO_SLIDES.length);
  };

  const goNextSlide = () => {
    setActiveSlide((prev) => (prev + 1) % PROMO_SLIDES.length);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let user;

      if (currState === 'Login') {
        user = await login(email, password);
      } else if (currState === 'Sign Up') {
        user = await register({
          name,
          email,
          password,
          role: 'customer',
          address: address.trim() || undefined,
        });
      } else if (currState === 'Cook Sign Up') {
        if (!kitchenName.trim()) {
          setError('Kitchen name is required.');
          setLoading(false);
          return;
        }
        if (cuisines.length === 0) {
          setError('Select at least one cuisine type.');
          setLoading(false);
          return;
        }

        user = await register({
          name,
          email,
          password,
          role: 'cook',
          kitchenName: kitchenName.trim(),
          cuisines,
          isVeg,
          address: address.trim() || undefined,
          area: area.trim() || undefined,
        });
      } else if (currState === 'Delivery Sign Up') {
        user = await register({
          name,
          email,
          password,
          role: 'delivery',
          address: address.trim() || undefined,
          vehicleType: vehicleType.trim() || undefined,
        });
      }

      setShowLogin(false);
      navigate(ROLE_REDIRECT[user?.role] || '/');
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const isSignUp = currState !== 'Login';
  const currentSlide = PROMO_SLIDES[activeSlide];

  return (
    <div
      className="login-popup"
      onClick={(e) => {
        if (e.target === e.currentTarget) setShowLogin(false);
      }}
    >
      <div className="mmt-modal-wrapper">
        {/* FLOATING CLOSE BUTTON (MakeMyTrip style) */}
        <button
          type="button"
          className="mmt-close-btn"
          onClick={() => setShowLogin(false)}
          aria-label="Close login popup"
        >
          ×
        </button>

        {/* LEFT PROMO CAROUSEL CARD */}
        <div
          className="mmt-promo-card"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {/* Crossfading background layers */}
          {PROMO_SLIDES.map((slide, idx) => (
            <div
              key={idx}
              className={`mmt-slide-bg ${idx === activeSlide ? 'active' : ''}`}
              style={{ backgroundImage: `url(${slide.image})` }}
            />
          ))}
          <div className="mmt-slide-scrim" />

          {/* Active slide foreground content */}
          <div className="mmt-promo-body" key={activeSlide}>
            {currentSlide.type === 'framed' && (
              <div className="mmt-framed-box">
                <p className="mmt-framed-eyebrow">{currentSlide.eyebrow}</p>
                <h2>{currentSlide.headline}</h2>
              </div>
            )}

            {currentSlide.type === 'offers' && (
              <div className="mmt-list-slide">
                <h3>{currentSlide.title}</h3>
                <ul className="mmt-perk-list">
                  {currentSlide.items.map((item, idx) => (
                    <li key={idx}>
                      <span className="mmt-perk-icon">
                        <SlideIcon type={item.icon} />
                      </span>
                      <div className="mmt-perk-copy">
                        <strong>{item.bold}</strong>
                        <span>{item.sub}</span>
                      </div>
                    </li>
                  ))}
                </ul>
                {currentSlide.coupon && (
                  <div className="mmt-coupon-line">{currentSlide.coupon}</div>
                )}
              </div>
            )}

            {currentSlide.type === 'features' && (
              <div className="mmt-list-slide">
                <h3>{currentSlide.title}</h3>
                <ul className="mmt-perk-list mmt-feature-list">
                  {currentSlide.items.map((item, idx) => (
                    <li key={idx}>
                      <span className="mmt-perk-icon">
                        <SlideIcon type={item.icon} />
                      </span>
                      <p className="mmt-feature-text">{item.text}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Bottom Carousel Controls: < • • • • > */}
          <div className="mmt-carousel-controls">
            <button
              type="button"
              className="mmt-carousel-arrow"
              onClick={goPrevSlide}
              aria-label="Previous slide"
            >
              ‹
            </button>

            <div className="mmt-carousel-dots">
              {PROMO_SLIDES.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`mmt-dot ${idx === activeSlide ? 'active' : ''}`}
                  onClick={() => setActiveSlide(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                />
              ))}
            </div>

            <button
              type="button"
              className="mmt-carousel-arrow"
              onClick={goNextSlide}
              aria-label="Next slide"
            >
              ›
            </button>
          </div>
        </div>

        {/* RIGHT OVERLAPPING WHITE FORM CARD */}
        <div className="mmt-form-card">
          {/* Segmented Pill Switcher */}
          <div className="mmt-tab-switcher" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={!isSignUp}
              className={!isSignUp ? 'active' : ''}
              onClick={() => changeState('Login')}
            >
              SIGN IN
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isSignUp}
              className={isSignUp ? 'active' : ''}
              onClick={() => changeState('Sign Up')}
            >
              CREATE ACCOUNT
            </button>
          </div>

          {/* Role chips when creating an account */}
          {isSignUp && (
            <div className="mmt-role-chips">
              <button
                type="button"
                className={currState === 'Sign Up' ? 'active' : ''}
                onClick={() => changeState('Sign Up')}
              >
                Customer
              </button>
              <button
                type="button"
                className={currState === 'Cook Sign Up' ? 'active' : ''}
                onClick={() => changeState('Cook Sign Up')}
              >
                Home Cook
              </button>
              <button
                type="button"
                className={currState === 'Delivery Sign Up' ? 'active' : ''}
                onClick={() => changeState('Delivery Sign Up')}
              >
                Delivery Partner
              </button>
            </div>
          )}

          <form className="mmt-form" onSubmit={handleSubmit}>
            <div className="mmt-inputs">
              {isSignUp && (
                <div className="mmt-field">
                  <label htmlFor="dd-name">Full Name</label>
                  <input
                    id="dd-name"
                    type="text"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    minLength={2}
                    autoComplete="name"
                    required
                  />
                </div>
              )}

              <div className="mmt-field">
                <label htmlFor="dd-email">Email</label>
                <input
                  id="dd-email"
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>

              <div className="mmt-field">
                <label htmlFor="dd-password">Password</label>
                <input
                  id="dd-password"
                  type="password"
                  placeholder={isSignUp ? 'Create password (min. 8 chars)' : 'Enter your password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={isSignUp ? 8 : 1}
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  required
                />
              </div>

              {isSignUp && (
                <div className="mmt-field">
                  <label htmlFor="dd-address">
                    {currState === 'Cook Sign Up'
                      ? 'Kitchen Street Address (Optional)'
                      : currState === 'Delivery Sign Up'
                        ? 'Base / Service Address (Optional)'
                        : 'Delivery Address (Optional)'}
                  </label>
                  <input
                    id="dd-address"
                    type="text"
                    placeholder={
                      currState === 'Delivery Sign Up'
                        ? 'e.g. Navrangpura / West Ahmedabad'
                        : 'e.g. 12B, Sunrise Flats, Navrangpura'
                    }
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    maxLength={300}
                    autoComplete="street-address"
                  />
                </div>
              )}

              {currState === 'Cook Sign Up' && (
                <>
                  <div className="mmt-field">
                    <label htmlFor="dd-kitchen">Kitchen / Tiffin Service Name</label>
                    <input
                      id="dd-kitchen"
                      type="text"
                      placeholder="e.g. Annapurna Home Kitchen"
                      value={kitchenName}
                      onChange={(e) => setKitchenName(e.target.value)}
                      minLength={2}
                      required
                    />
                    <small className="mmt-field-note">
                      Your kitchen becomes visible to customers after admin approval.
                    </small>
                  </div>

                  <div className="mmt-field">
                    <label>Cuisines You Cook</label>
                    <div className="mmt-cuisine-chips">
                      {COOK_CUISINE_OPTIONS.map((c) => {
                        const selected = cuisines.includes(c);
                        return (
                          <button
                            key={c}
                            type="button"
                            className={`mmt-cuisine-chip ${selected ? 'active' : ''}`}
                            onClick={() =>
                              setCuisines((prev) =>
                                prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c],
                              )
                            }
                          >
                            {c}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mmt-field">
                    <label htmlFor="dd-area">Area / Neighbourhood (Optional)</label>
                    <input
                      id="dd-area"
                      type="text"
                      placeholder="e.g. Navrangpura"
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                    />
                  </div>

                  <label className="mmt-condition" style={{ marginTop: 0 }}>
                    <input
                      type="checkbox"
                      checked={isVeg}
                      onChange={(e) => setIsVeg(e.target.checked)}
                    />
                    <span>Pure Veg Kitchen</span>
                  </label>
                </>
              )}

              {currState === 'Delivery Sign Up' && (
                <div className="mmt-field">
                  <label htmlFor="dd-vehicle">Vehicle Type (Optional)</label>
                  <input
                    id="dd-vehicle"
                    type="text"
                    placeholder="e.g. Bike, Scooter, Cycle"
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                  />
                </div>
              )}
            </div>

            {error && <p className="mmt-error">{error}</p>}

            {isSignUp && (
              <label className="mmt-condition">
                <input type="checkbox" required />
                <span>I agree to the DailyDibba Terms of Use and Privacy Policy.</span>
              </label>
            )}

            <button type="submit" className="mmt-submit-btn" disabled={loading}>
              {loading
                ? 'PLEASE WAIT...'
                : currState === 'Login'
                  ? 'CONTINUE'
                  : 'CREATE ACCOUNT'}
            </button>
          </form>

          {/* Secondary Action Link (MakeMyTrip style) */}
          <div className="mmt-secondary-action">
            <button
              type="button"
              onClick={() => changeState(isSignUp ? 'Login' : 'Sign Up')}
            >
              {isSignUp
                ? 'Already have an account? Sign in'
                : 'New to DailyDibba? Create Account'}
            </button>
          </div>

          {/* Partner Quick Switcher on Login */}
          {!isSignUp && (
            <>
              <div className="mmt-divider">
                <span>Or Partner With Us</span>
              </div>

              <div className="mmt-partner-row">
                <button
                  type="button"
                  className="mmt-partner-pill"
                  onClick={() => changeState('Cook Sign Up')}
                >
                  Home Cook
                </button>
                <button
                  type="button"
                  className="mmt-partner-pill"
                  onClick={() => changeState('Delivery Sign Up')}
                >
                  Delivery Partner
                </button>
              </div>
            </>
          )}

          <p className="mmt-legal-footer">
            By proceeding, you agree to DailyDibba&apos;s{' '}
            <span>Privacy Policy</span>, <span>User Agreement</span> and{' '}
            <span>T&amp;Cs</span>.
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPopup;