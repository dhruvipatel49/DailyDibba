import React, { useState, useEffect } from 'react'
import './Cooks.css'
import { assets } from '../../assets/assets'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getCooks } from '../../api/cooks.js'
import { imageUrl } from '../../api/client.js'

const FILTER_CHIPS = ['All', 'Pure Veg', 'Gujarati', 'Punjabi', 'South Indian', 'Jain', 'Diet Food'];
const CUISINE_OPTIONS = ['Gujarati', 'Punjabi', 'South Indian', 'Jain', 'Diet Food', 'North Indian', 'Swaminarayan', 'Healthy'];

const Cooks = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';

  const [searchInput, setSearchInput] = useState(initialQ);
  const [debouncedQ, setDebouncedQ] = useState(initialQ);
  const [vegFilter, setVegFilter] = useState('all'); // 'all' | 'veg' | 'nonveg'
  const [cuisine, setCuisine] = useState('');
  const [under100, setUnder100] = useState(false);

  const [cooks, setCooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const urlQ = searchParams.get('q') || '';
    setSearchInput(urlQ);
    setDebouncedQ(urlQ);
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchInput.trim();
      setDebouncedQ(trimmed);
      const currentQ = searchParams.get('q') || '';
      if (trimmed !== currentQ) {
        const next = new URLSearchParams(searchParams);
        if (trimmed) next.set('q', trimmed);
        else next.delete('q');
        setSearchParams(next, { replace: true });
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput, searchParams, setSearchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = {};
    if (vegFilter === 'veg') params.veg = true;
    if (vegFilter === 'nonveg') params.veg = false;
    if (cuisine) params.cuisine = cuisine;
    if (under100) params.maxPrice = 100;
    if (debouncedQ) params.q = debouncedQ;

    getCooks(params)
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data) ? data : (data?.cooks || []);
        setCooks(list);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Could not load cooks.');
        setCooks([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [vegFilter, cuisine, under100, debouncedQ]);

  const handleChipClick = (chip) => {
    if (chip === 'All') {
      setVegFilter('all');
      setCuisine('');
      setUnder100(false);
      setSearchInput('');
    } else if (chip === 'Pure Veg') {
      setVegFilter((prev) => (prev === 'veg' ? 'all' : 'veg'));
    } else {
      setCuisine((prev) => (prev === chip ? '' : chip));
    }
  };

  const isChipActive = (chip) => {
    if (chip === 'All') return vegFilter === 'all' && !cuisine && !under100 && !debouncedQ;
    if (chip === 'Pure Veg') return vegFilter === 'veg';
    return cuisine === chip;
  };

  return (
    <div className='cooks-page'>
      <div className="cooks-header">
        <h2>Our Local Home Chefs</h2>
        <p>Discover the talented home cooks in your neighborhood crafting delicious, healthy, and hygienic daily dibbas.</p>
      </div>

      {/* Responsive Search Bar */}
      <form
        className="cooks-search-bar"
        onSubmit={(e) => {
          e.preventDefault();
          setDebouncedQ(searchInput.trim());
        }}
      >
        <img src={assets.search_icon} alt="" className="cooks-search-icon" />
        <input
          type="text"
          placeholder="Search cooks, cuisines, or area..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          maxLength={100}
          aria-label="Search cooks, cuisines, or area"
        />
        {searchInput && (
          <button
            type="button"
            className="cooks-search-clear"
            onClick={() => setSearchInput('')}
            aria-label="Clear search"
          >
            ×
          </button>
        )}
      </form>

      {/* Filter Chips */}
      <div className="cooks-filter-bar">
        {FILTER_CHIPS.map((filterName) => (
          <button
            key={filterName}
            type="button"
            className={`filter-chip ${isChipActive(filterName) ? 'active' : ''}`}
            onClick={() => handleChipClick(filterName)}
          >
            {filterName}
          </button>
        ))}
      </div>

      {/* Planned Extra Filters: Veg/Non-Veg toggle, Cuisine dropdown, Price under ₹100 */}
      <div className="cooks-extra-filters">
        <div className="cooks-veg-toggle" role="group" aria-label="Dietary preference">
          <button
            type="button"
            className={vegFilter === 'all' ? 'active' : ''}
            onClick={() => setVegFilter('all')}
          >
            All
          </button>
          <button
            type="button"
            className={vegFilter === 'veg' ? 'active' : ''}
            onClick={() => setVegFilter('veg')}
          >
            Pure Veg
          </button>
          <button
            type="button"
            className={vegFilter === 'nonveg' ? 'active' : ''}
            onClick={() => setVegFilter('nonveg')}
          >
            Non-Veg
          </button>
        </div>

        <select
          className="cooks-select"
          value={cuisine}
          onChange={(e) => setCuisine(e.target.value)}
          aria-label="Filter by cuisine"
        >
          <option value="">All Cuisines</option>
          {CUISINE_OPTIONS.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <button
          type="button"
          className={`filter-chip ${under100 ? 'active' : ''}`}
          onClick={() => setUnder100((v) => !v)}
        >
          Under ₹100
        </button>
      </div>

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#808080' }}>Loading chefs…</div>
      ) : error ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#e53e3e' }}>{error}</div>
      ) : (
        <div className="cooks-grid">
          {cooks.map((cook) => {
            const locationText = [cook.area, cook.address, cook.city].filter(Boolean).join(', ');
            const ratingDisplay = Number(cook.rating) > 0 ? cook.rating : 'New';
            const cuisineText = cook.cuisine || (Array.isArray(cook.cuisines) ? cook.cuisines.join(', ') : '') || 'Homestyle Kitchen';
            return (
              <div key={cook.id} className="cook-card">
                <div className="cook-img-container">
                  <img src={imageUrl(cook.image) || assets.food_1} alt={cook.cookName} className="cook-img" />
                  {cook.isVeg && <span className="veg-badge">Pure Veg</span>}
                </div>

                <div className="cook-info">
                  <div className="cook-name-rating">
                    <h3>{cook.cookName}</h3>
                    <div className="rating">
                      <p>{ratingDisplay}</p>
                      <img src={assets.rating_starts} alt="rating stars" />
                    </div>
                  </div>
                  <p className="cook-cuisine">{cuisineText}</p>
                  <p className="cook-address">📍 {locationText || 'Ahmedabad'}</p>

                  <button onClick={() => navigate(`/cooks/${cook.id}`)} className="view-menu-btn">
                    View Menu
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && !error && cooks.length === 0 && (
        <div className="no-cooks-found">
          <p>No chefs found for this filter. Check back soon!</p>
        </div>
      )}
    </div>
  );
};

export default Cooks;
