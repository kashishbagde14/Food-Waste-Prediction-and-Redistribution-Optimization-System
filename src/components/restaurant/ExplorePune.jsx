import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search,
  MapPin,
  Filter,
  Star,
  ShieldCheck,
  Map as MapIcon,
  Grid,
  ExternalLink,
  Utensils,
  Info,
  ChevronLeft,
  ChevronRight,
  Compass,
  ArrowUpDown,
  Navigation,
  Database,
  ArrowRight
} from 'lucide-react';
import {
  getRestaurants,
  PUNE_RESTAURANTS_DATA,
  PUNE_CENTER_COORDS,
  calculateDistanceKm
} from '../../lib/restaurantsService';
import RestaurantDetailPage from './RestaurantDetailPage';

const LOCALITIES = ['All', 'FC Road', 'Koregaon Park', 'Camp', 'Baner', 'Kothrud'];
const CUISINE_CATEGORIES = [
  'All',
  'South Indian & Fast Food',
  'Bakery & European Cafe',
  'Mughlai & Biryani',
  'Maharashtrian',
  'Irani Cafe & Bakery',
  'Pan-Asian',
  'Modern Indian',
  'European Bistro & Patisserie',
  'Healthy Organic & Vegan',
];

export default function ExplorePune({ selectedRestaurantId = null, onSelectRestaurant }) {
  // Navigation / Detail view state
  const [activeRestaurantId, setActiveRestaurantId] = useState(() => {
    if (selectedRestaurantId) return selectedRestaurantId;
    const hash = window.location.hash || '';
    const match = hash.match(/restaurant[=/]([a-zA-Z0-9_-]+)/);
    return match ? match[1] : null;
  });

  // Query & filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocality, setSelectedLocality] = useState('All');
  const [selectedCuisine, setSelectedCuisine] = useState('All');
  const [sortBy, setSortBy] = useState('rating'); // 'rating' | 'distance' | 'name'
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'map'
  const [activePin, setActivePin] = useState(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;

  // Data fetching state
  const [restaurants, setRestaurants] = useState([]);
  const [totalCount, setTotalCount] = useState(12);
  const [allRecordsCount, setAllRecordsCount] = useState(12);
  const [totalPages, setTotalPages] = useState(2);
  const [loading, setLoading] = useState(true);
  const [isFromSupabase, setIsFromSupabase] = useState(false);

  // User location for distance sorting
  const [userCoords, setUserCoords] = useState(PUNE_CENTER_COORDS);
  const [locationStatus, setLocationStatus] = useState('pune-center'); // 'pune-center' | 'live'

  // Request actual geolocation if supported
  const requestUserLocation = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setLocationStatus('live');
          setSortBy('distance');
        },
        () => {
          setUserCoords(PUNE_CENTER_COORDS);
          setLocationStatus('pune-center');
        }
      );
    }
  };

  // Fetch data
  const loadRestaurants = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getRestaurants({
        page: currentPage,
        pageSize,
        searchQuery,
        selectedLocality,
        selectedCuisine,
        userCoords,
        sortBy,
      });

      setRestaurants(res.items);
      setTotalCount(res.totalCount);
      setAllRecordsCount(res.allRecordsCount);
      setTotalPages(res.totalPages);
      setIsFromSupabase(res.isFromSupabase);
    } catch (err) {
      console.error('Failed to load Pune restaurants:', err);
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, searchQuery, selectedLocality, selectedCuisine, userCoords, sortBy]);

  useEffect(() => {
    loadRestaurants();
  }, [loadRestaurants]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedLocality, selectedCuisine, sortBy]);

  // Handle URL hash changes for direct URL navigation
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash || '';
      const match = hash.match(/restaurant[=/]([a-zA-Z0-9_-]+)/);
      if (match) {
        setActiveRestaurantId(match[1]);
      }
    };
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const handleOpenDetail = (id) => {
    setActiveRestaurantId(id);
    window.location.hash = `#restaurant/${id}`;
    if (onSelectRestaurant) onSelectRestaurant(id);
  };

  const handleBackToDirectory = () => {
    setActiveRestaurantId(null);
    window.location.hash = '#dashboard';
    if (onSelectRestaurant) onSelectRestaurant(null);
  };

  // If a restaurant is selected, show detail page
  if (activeRestaurantId) {
    return (
      <RestaurantDetailPage
        restaurantId={activeRestaurantId}
        onBack={handleBackToDirectory}
      />
    );
  }

  return (
    <div className="explore-pune-page">
      {/* Page Header */}
      <div className="page-title-banner">
        <div>
          <span className="pune-city-pill">
            <MapPin size={13} />
            <span>Pune Food Ecosystem &bull; Maharashtra</span>
          </span>
          <h2 className="page-heading">Explore Pune Restaurants</h2>
          <p className="page-subheading">
            Discover verified Pune restaurants, explore community rescue kitchens, and review surplus food availability.
          </p>
        </div>

        {/* Action Controls */}
        <div className="header-actions-wrap">
          {/* Data source chip */}
          <div className="db-sync-tag" title="Database status">
            <Database size={13} />
            <span>
              {isFromSupabase
                ? 'Supabase Live Connected'
                : `Verified Pune Dataset (${allRecordsCount})`}
            </span>
          </div>

          {/* View Toggle */}
          <div className="view-mode-toggle">
            <button
              type="button"
              className={`btn-mode ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
            >
              <Grid size={15} />
              <span>Grid ({totalCount})</span>
            </button>
            <button
              type="button"
              className={`btn-mode ${viewMode === 'map' ? 'active' : ''}`}
              onClick={() => setViewMode('map')}
            >
              <MapIcon size={15} />
              <span>Map View</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mandatory Public Directory Notice */}
      <div className="directory-disclaimer-card">
        <Info size={18} className="disclaimer-icon" />
        <div className="disclaimer-text">
          <strong>Public Restaurant Directory &amp; Surplus Hub:</strong>
          <span>
            These listings represent verified culinary establishments across Pune. Badges marked{' '}
            <strong className="partner-highlight">FeedForward Verified Partner</strong> indicate active food donation partners registered in our rescue grid. Click any card to view available surplus meals and donation history.
          </span>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="explore-filters-bar">
        {/* Search Input */}
        <div className="search-box-wrap">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search by restaurant name, locality (e.g. Koregaon Park, FC Road, Camp), or cuisine..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="btn-clear-search"
              onClick={() => setSearchQuery('')}
            >
              Clear
            </button>
          )}
        </div>

        {/* Sorting Dropdown & Geolocation */}
        <div className="sort-controls-row">
          <div className="sort-select-wrap">
            <ArrowUpDown size={14} />
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="rating">Sort by Rating (Highest First)</option>
              <option value="distance">Sort by Distance (Nearest First)</option>
              <option value="name">Sort by Name (A-Z)</option>
            </select>
          </div>

          <button
            type="button"
            className={`btn-locate-me ${locationStatus === 'live' ? 'active' : ''}`}
            onClick={requestUserLocation}
            title="Use current location to calculate distance"
          >
            <Navigation size={13} />
            <span>{locationStatus === 'live' ? 'GPS Active' : 'Sort Nearest to Me'}</span>
          </button>
        </div>

        {/* Locality Pills */}
        <div className="filter-pills-row">
          <span className="filter-pill-label">Locality:</span>
          {LOCALITIES.map((loc) => (
            <button
              type="button"
              key={loc}
              className={`filter-chip ${selectedLocality === loc ? 'active' : ''}`}
              onClick={() => setSelectedLocality(loc)}
            >
              {loc}
            </button>
          ))}
        </div>

        {/* Cuisine Filter Pills */}
        <div className="filter-pills-row cuisine-pills">
          <span className="filter-pill-label">Cuisine:</span>
          {CUISINE_CATEGORIES.map((cat) => (
            <button
              type="button"
              key={cat}
              className={`filter-chip ${selectedCuisine === cat ? 'active' : ''}`}
              onClick={() => setSelectedCuisine(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Results Count & Active Filters Indicator */}
      <div className="results-summary-row">
        <span>
          Showing <strong>{restaurants.length}</strong> of <strong>{totalCount}</strong> Pune restaurants
          {selectedLocality !== 'All' && ` in ${selectedLocality}`}
          {selectedCuisine !== 'All' && ` (${selectedCuisine})`}
        </span>

        {/* Pagination Navigation top */}
        {totalPages > 1 && (
          <div className="mini-pagination">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="btn-page-nav"
            >
              <ChevronLeft size={14} />
            </button>
            <span>
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="btn-page-nav"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>

      {/* Content: Grid or Interactive Map */}
      {viewMode === 'grid' ? (
        <>
          <div className="pune-restaurants-grid">
            {loading ? (
              // Loading Skeleton Cards
              Array.from({ length: pageSize }).map((_, idx) => (
                <div key={idx} className="pune-resto-card skeleton-card">
                  <div className="skeleton-img-box" />
                  <div className="skeleton-body-box">
                    <div className="skeleton-bar title" />
                    <div className="skeleton-bar sub" />
                    <div className="skeleton-bar text" />
                  </div>
                </div>
              ))
            ) : restaurants.length > 0 ? (
              restaurants.map((resto) => (
                <div
                  key={resto.id}
                  className="pune-resto-card clickable-resto-card"
                  onClick={() => handleOpenDetail(resto.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleOpenDetail(resto.id);
                    }
                  }}
                  title={`View surplus food and details for ${resto.name}`}
                >
                  <div className="pune-resto-img-wrap">
                    <img src={resto.image} alt={resto.name} loading="lazy" />
                    <div className="resto-img-gradient" />

                    {/* Verified Badge */}
                    {resto.isPartner ? (
                      <span className="partner-status-tag verified">
                        <ShieldCheck size={12} />
                        <span>Verified Partner</span>
                      </span>
                    ) : (
                      <span className="partner-status-tag public">
                        <span>Public Listing</span>
                      </span>
                    )}

                    <span className="rating-badge">
                      <Star size={12} fill="#F4D98B" stroke="#F4D98B" />
                      <span>{resto.rating}</span>
                    </span>

                    {/* Distance Tag */}
                    {resto.distanceKm !== null && (
                      <span className="distance-badge">
                        <Compass size={11} />
                        <span>{resto.distanceKm} km</span>
                      </span>
                    )}
                  </div>

                  <div className="pune-resto-body">
                    <div className="resto-name-row">
                      <h3 className="resto-name">{resto.name}</h3>
                      <span className="locality-tag">{resto.locality}</span>
                    </div>

                    <div className="cuisine-line">
                      <Utensils size={13} />
                      <span>{resto.cuisine}</span>
                    </div>

                    <p className="resto-desc">{resto.description}</p>

                    <div className="resto-address-row">
                      <MapPin size={13} />
                      <span>{resto.address}</span>
                    </div>

                    {/* View Details Link Action */}
                    <div className="resto-card-footer-action">
                      <span className="action-hint">View Surplus Food &amp; Details</span>
                      <ArrowRight size={14} className="action-arrow" />
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-pune-results">
                <div className="empty-bowl-icon">🍲</div>
                <h3>No restaurants match your filters</h3>
                <p>Try searching another keyword or reset locality and cuisine filters.</p>
                <button
                  type="button"
                  className="btn-reset-filters"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedLocality('All');
                    setSelectedCuisine('All');
                  }}
                >
                  Reset All Filters
                </button>
              </div>
            )}
          </div>

          {/* Full Pagination Controls */}
          {totalPages > 1 && (
            <div className="pune-pagination-container">
              <button
                type="button"
                className="btn-pagination-nav"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={16} />
                <span>Previous</span>
              </button>

              <div className="page-numbers-list">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                  <button
                    type="button"
                    key={num}
                    className={`page-num-btn ${currentPage === num ? 'active' : ''}`}
                    onClick={() => setCurrentPage(num)}
                  >
                    {num}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="btn-pagination-nav"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              >
                <span>Next</span>
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      ) : (
        /* Interactive Map View with Pune Coordinates & Pulsing Markers */
        <div className="pune-interactive-map-card">
          <div className="map-sidebar-list">
            <h4>Pune Food Hubs ({totalCount})</h4>
            <p className="map-sidebar-hint">Click any pin or item to inspect</p>
            <div className="map-list-scroll">
              {restaurants.map((r) => (
                <div
                  key={r.id}
                  className={`map-list-item ${activePin?.id === r.id ? 'active' : ''}`}
                  onClick={() => setActivePin(r)}
                >
                  <div className="map-item-title-row">
                    <strong>{r.name}</strong>
                    {r.isPartner && (
                      <span className="mini-partner-dot" title="Verified FeedForward Partner" />
                    )}
                  </div>
                  <small>{r.locality} &bull; {r.cuisine}</small>
                  {r.distanceKm !== null && (
                    <span className="map-item-dist">{r.distanceKm} km away</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="map-visual-pane">
            <div className="pune-map-canvas">
              <div className="map-grid-layer" />

              {/* Major Pune Landmarks */}
              <div className="map-landmark river-mutha">
                <span>Mula-Mutha River</span>
              </div>
              <div className="map-landmark deccan-hub">
                <span>Deccan Gymkhana Hub</span>
              </div>

              {/* Pulsing Pins on canvas */}
              {restaurants.map((r) => {
                // Pune bounding box: Lat 18.50 to 18.58, Lng 73.76 to 73.91
                const xPercent = ((r.lng - 73.76) / (73.91 - 73.76)) * 82 + 9;
                const yPercent = (1 - (r.lat - 18.50) / (18.58 - 18.50)) * 75 + 12;

                return (
                  <button
                    type="button"
                    key={r.id}
                    className={`pune-map-marker ${activePin?.id === r.id ? 'active' : ''} ${
                      r.isPartner ? 'partner-marker' : ''
                    }`}
                    style={{ left: `${xPercent}%`, top: `${yPercent}%` }}
                    onClick={() => setActivePin(r)}
                    title={`${r.name} (${r.locality})`}
                  >
                    <div className="marker-beacon-pulse" />
                    <div className="marker-pin">
                      <Utensils size={12} />
                    </div>
                    <span className="marker-label">{r.name}</span>
                  </button>
                );
              })}

              {/* Selected Pin Info Popover */}
              {activePin && (
                <div className="map-pin-popover">
                  <button
                    type="button"
                    className="btn-popover-close"
                    onClick={() => setActivePin(null)}
                  >
                    &times;
                  </button>
                  <div className="popover-content">
                    <img src={activePin.image} alt={activePin.name} className="popover-img" />
                    <div className="popover-text">
                      <div className="popover-badge-row">
                        {activePin.isPartner ? (
                          <span className="partner-status-tag verified">
                            <ShieldCheck size={10} />
                            <span>Verified Partner</span>
                          </span>
                        ) : (
                          <span className="partner-status-tag public">
                            <span>Public Listing</span>
                          </span>
                        )}
                        <span className="rating-tag">★ {activePin.rating}</span>
                      </div>
                      <h5>{activePin.name}</h5>
                      <small className="popover-cuisine">{activePin.cuisine}</small>
                      <p className="popover-address">{activePin.address}</p>
                      <button
                        type="button"
                        className="btn-popover-open-detail"
                        onClick={() => handleOpenDetail(activePin.id)}
                      >
                        <span>View Full Details &amp; Surplus</span>
                        <ArrowRight size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
