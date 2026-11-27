import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  MapPin,
  Star,
  ShieldCheck,
  Phone,
  Clock,
  Utensils,
  ExternalLink,
  Calendar,
  AlertCircle,
  Package,
  History,
  CheckCircle2,
  Truck,
  HeartHandshake,
  Share2,
  Check
} from 'lucide-react';
import { getRestaurantById, getSurplusFoodByRestaurant, calculateDistanceKm, PUNE_CENTER_COORDS } from '../../lib/restaurantsService';
import { formatKolkataTime, getFoodImage } from './ExpiringFoodDeck';

export default function RestaurantDetailPage({ restaurantId, onBack, onNavigateTab }) {
  const [restaurant, setRestaurant] = useState(null);
  const [surplusDonations, setSurplusDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('surplus'); // 'surplus' | 'history' | 'about'
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      setLoading(true);
      try {
        const resto = await getRestaurantById(restaurantId);
        if (resto && isMounted) {
          setRestaurant(resto);
          // Query real food donations from Supabase
          const donations = await getSurplusFoodByRestaurant(resto.name, resto.id);
          if (isMounted) {
            setSurplusDonations(donations || []);
          }
        }
      } catch (err) {
        console.error('Error loading restaurant details:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, [restaurantId]);

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  if (loading) {
    return (
      <div className="restaurant-detail-page loading-state">
        <button type="button" className="btn-back-link" onClick={onBack}>
          <ArrowLeft size={16} />
          <span>Back to Restaurant Directory</span>
        </button>
        <div className="detail-skeleton-card">
          <div className="skeleton-banner" />
          <div className="skeleton-content">
            <div className="skeleton-line title" />
            <div className="skeleton-line subtitle" />
            <div className="skeleton-line meta" />
          </div>
        </div>
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="restaurant-detail-page not-found-state">
        <button type="button" className="btn-back-link" onClick={onBack}>
          <ArrowLeft size={16} />
          <span>Back to Restaurant Directory</span>
        </button>
        <div className="empty-pune-results">
          <h3>Restaurant not found</h3>
          <p>The requested restaurant record does not exist in the Pune directory database.</p>
        </div>
      </div>
    );
  }

  // Filter actual donations by status
  const activeSurplus = surplusDonations.filter(
    (d) => d.status === 'available' || d.status === 'matched' || d.status === 'in_transit'
  );
  const donationHistory = surplusDonations.filter(
    (d) => d.status === 'delivered' || d.status === 'completed'
  );

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'available':
        return { label: 'Available for Rescue', className: 'status-tag-available', icon: Clock };
      case 'matched':
      case 'reserved':
      case 'accepted':
        return { label: 'Claimed by NGO', className: 'status-tag-accepted', icon: HeartHandshake };
      case 'in_transit':
      case 'in transit':
        return { label: 'Courier En Route', className: 'status-tag-transit', icon: Truck };
      case 'delivered':
      case 'collected':
      case 'completed':
        return { label: 'Collected & Distributed', className: 'status-tag-completed', icon: CheckCircle2 };
      default:
        return { label: status || 'Pending', className: 'status-tag-default', icon: Package };
    }
  };

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${restaurant.name}, ${restaurant.address}`
  )}`;

  return (
    <div className="restaurant-detail-page">
      {/* Top Navigation Row */}
      <div className="detail-nav-header">
        <button type="button" className="btn-back-link" onClick={onBack}>
          <ArrowLeft size={16} />
          <span>Back to Explore Pune</span>
        </button>

        <button type="button" className="btn-share-link" onClick={handleShare}>
          {copiedLink ? <Check size={14} color="#174C3C" /> : <Share2 size={14} />}
          <span>{copiedLink ? 'Link Copied!' : 'Share'}</span>
        </button>
      </div>

      {/* Hero Banner Section */}
      <div className="resto-detail-hero-card">
        <div className="resto-hero-image-wrap">
          <img src={restaurant.image} alt={restaurant.name} className="resto-hero-img" />
          <div className="resto-hero-gradient" />

          {/* Badges Overlay */}
          <div className="hero-top-badges">
            {restaurant.isPartner ? (
              <span className="partner-status-tag verified">
                <ShieldCheck size={14} />
                <span>Verified FeedForward Partner</span>
              </span>
            ) : (
              <span className="partner-status-tag public">
                <span>Public Pune Listing</span>
              </span>
            )}

            <span className="rating-badge large">
              <Star size={15} fill="#F4D98B" stroke="#F4D98B" />
              <span>{restaurant.rating}</span>
            </span>
          </div>

          <div className="hero-bottom-info">
            <span className="resto-hero-locality">{restaurant.locality}, Pune</span>
            <h1 className="resto-hero-name">{restaurant.name}</h1>
            <p className="resto-hero-cuisine">{restaurant.cuisine}</p>
          </div>
        </div>

        {/* Quick Meta Ribbon */}
        <div className="resto-meta-ribbon">
          <div className="meta-ribbon-item">
            <MapPin size={18} className="meta-icon" />
            <div>
              <small>Location &amp; Address</small>
              <strong>{restaurant.address}</strong>
            </div>
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-open-gmaps"
              title="Open in Google Maps"
            >
              <span>View Map</span>
              <ExternalLink size={13} />
            </a>
          </div>

          <div className="meta-ribbon-item">
            <Clock size={18} className="meta-icon" />
            <div>
              <small>Operating Hours</small>
              <strong>{restaurant.openingHours}</strong>
            </div>
          </div>

          <div className="meta-ribbon-item">
            <Phone size={18} className="meta-icon" />
            <div>
              <small>Contact Kitchen</small>
              <strong>{restaurant.phone}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Detail Content Tabs */}
      <div className="resto-detail-tabs-bar">
        <button
          type="button"
          className={`detail-tab-btn ${activeTab === 'surplus' ? 'active' : ''}`}
          onClick={() => setActiveTab('surplus')}
        >
          <Package size={16} />
          <span>Available Surplus Food ({activeSurplus.length})</span>
        </button>

        <button
          type="button"
          className={`detail-tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <History size={16} />
          <span>Donation History ({donationHistory.length})</span>
        </button>

        <button
          type="button"
          className={`detail-tab-btn ${activeTab === 'about' ? 'active' : ''}`}
          onClick={() => setActiveTab('about')}
        >
          <Utensils size={16} />
          <span>About Restaurant</span>
        </button>
      </div>

      {/* Tab Panel Content */}
      <div className="resto-tab-panel">
        {/* TAB 1: AVAILABLE SURPLUS FOOD */}
        {activeTab === 'surplus' && (
          <div className="surplus-food-tab-pane">
            {activeSurplus.length === 0 ? (
              <div className="empty-surplus-notice-card">
                <div className="empty-bowl-icon">🥣</div>
                <h3>No active surplus batches right now</h3>
                <p>
                  {restaurant.name} currently has no leftover food batches pending rescue.
                  When surplus food is posted to Supabase, it will display live here with preparation times, portions, and collection deadlines.
                </p>
                <div className="real-data-disclaimer">
                  <AlertCircle size={15} />
                  <span>Real records only: We do not invent fictional surplus donations.</span>
                </div>
              </div>
            ) : (
              <div className="surplus-cards-grid">
                {activeSurplus.map((item) => {
                  const badge = getStatusBadge(item.status);
                  const BadgeIcon = badge.icon;
                  const foodImg = getFoodImage(item.category, item.image_url);

                  return (
                    <div key={item.id} className="surplus-item-card">
                      <div className="surplus-img-wrap">
                        <img src={foodImg} alt={item.title} loading="lazy" />
                        <span className={`surplus-status-chip ${badge.className}`}>
                          <BadgeIcon size={12} />
                          <span>{badge.label}</span>
                        </span>
                      </div>

                      <div className="surplus-body">
                        <h4 className="surplus-title">{item.title}</h4>
                        <div className="surplus-category-row">
                          <span className="category-chip">{item.category}</span>
                          <span className="portions-chip">
                            <strong>{item.portions}</strong> {item.unit || 'portions'}
                          </span>
                        </div>

                        {/* Timing Details */}
                        <div className="surplus-timing-info">
                          <div className="timing-row">
                            <Calendar size={13} />
                            <span>Logged: {formatKolkataTime(item.created_at)}</span>
                          </div>
                          {item.available_until && (
                            <div className="timing-row deadline">
                              <Clock size={13} />
                              <span>Must Collect By: {formatKolkataTime(item.available_until)}</span>
                            </div>
                          )}
                        </div>

                        {/* Dietary Tags */}
                        {item.dietary_tags && item.dietary_tags.length > 0 && (
                          <div className="dietary-tags-row">
                            {item.dietary_tags.map((tag, idx) => (
                              <span key={idx} className="diet-tag">
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: DONATION HISTORY */}
        {activeTab === 'history' && (
          <div className="history-tab-pane">
            {donationHistory.length === 0 ? (
              <div className="empty-surplus-notice-card">
                <div className="empty-bowl-icon">🌱</div>
                <h3>No completed donation records found in database</h3>
                <p>
                  As {restaurant.name} contributes surplus food and local NGOs confirm delivery in Supabase, the full audit trail and rescued meal count will be preserved here.
                </p>
              </div>
            ) : (
              <div className="history-timeline-list">
                {donationHistory.map((item) => (
                  <div key={item.id} className="history-timeline-card">
                    <div className="history-icon-badge">
                      <CheckCircle2 size={18} color="#174C3C" />
                    </div>
                    <div className="history-details">
                      <strong>{item.title}</strong>
                      <p>
                        {item.portions} {item.unit || 'portions'} &bull; {item.category} &bull; Delivered successfully
                      </p>
                      <small>Completed on: {formatKolkataTime(item.created_at)}</small>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: ABOUT RESTAURANT */}
        {activeTab === 'about' && (
          <div className="about-restaurant-pane">
            <div className="about-card">
              <h3>Culinary Heritage &amp; Community Role</h3>
              <p>{restaurant.description}</p>

              <div className="about-details-table">
                <div className="about-row">
                  <span className="label">Locality:</span>
                  <span className="val">{restaurant.locality}, Pune, Maharashtra</span>
                </div>
                <div className="about-row">
                  <span className="label">Address:</span>
                  <span className="val">{restaurant.address}</span>
                </div>
                <div className="about-row">
                  <span className="label">Coordinates:</span>
                  <span className="val">
                    Latitude {restaurant.lat.toFixed(4)}, Longitude {restaurant.lng.toFixed(4)}
                  </span>
                </div>
                <div className="about-row">
                  <span className="label">Cuisine Speciality:</span>
                  <span className="val">{restaurant.cuisine}</span>
                </div>
                <div className="about-row">
                  <span className="label">Food Rescue Partner:</span>
                  <span className="val">{restaurant.isPartner ? 'Verified Active Kitchen' : 'Public Directory Listing'}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
