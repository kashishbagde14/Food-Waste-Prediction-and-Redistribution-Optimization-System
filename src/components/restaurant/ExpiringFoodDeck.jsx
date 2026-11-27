import React, { useState, useEffect, useRef } from 'react';
import { Clock, AlertCircle, ChevronLeft, ChevronRight, Sparkles, MapPin, CheckCircle, Info } from 'lucide-react';

// Curated high quality food photography mapped by category
export const CATEGORY_IMAGES = {
  'Rice & Biryani': 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=600&q=80',
  'Curries & Gravies': 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?auto=format&fit=crop&w=600&q=80',
  'Artisan Breads & Bakery': 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80',
  'Sandwiches & Wraps': 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80',
  'Fresh Produce & Salads': 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80',
  'Desserts & Sweets': 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=600&q=80',
  'Standard Mixed': 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
  'Vegetarian': 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80',
  'Vegan': 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80',
};

// Fallback helper to get image
export function getFoodImage(category, customUrl) {
  if (customUrl && (customUrl.startsWith('http') || customUrl.startsWith('data:'))) {
    return customUrl;
  }
  return CATEGORY_IMAGES[category] || CATEGORY_IMAGES['Standard Mixed'];
}

// Format date in Asia/Kolkata timezone
export function formatKolkataTime(dateInput) {
  if (!dateInput) return 'Today IST';
  try {
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return dateInput;
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(d);
  } catch {
    return dateInput;
  }
}

// Compute urgency tier and remaining seconds
export function calculateRemaining(donation, nowTime) {
  let targetMs = null;

  if (donation.available_until) {
    const parsed = new Date(donation.available_until).getTime();
    if (!isNaN(parsed)) targetMs = parsed;
  }

  // If no explicit available_until timestamp, derive from expiry_window or created_at
  if (!targetMs) {
    const createdMs = donation.created_at ? new Date(donation.created_at).getTime() : nowTime;
    // Check if expiry_window is e.g. "In 4 hours" or ISO
    if (donation.expiry_window) {
      const matchHours = String(donation.expiry_window).match(/(\d+)\s*(?:hour|hr|h)/i);
      const matchMins = String(donation.expiry_window).match(/(\d+)\s*(?:minute|min|m)/i);
      if (matchHours) {
        targetMs = createdMs + parseInt(matchHours[1], 10) * 3600 * 1000;
      } else if (matchMins) {
        targetMs = createdMs + parseInt(matchMins[1], 10) * 60 * 1000;
      } else {
        const parsedWindow = new Date(donation.expiry_window).getTime();
        if (!isNaN(parsedWindow)) targetMs = parsedWindow;
      }
    }
    // Default 4 hours if still unset
    if (!targetMs) {
      targetMs = createdMs + 4 * 3600 * 1000;
    }
  }

  const diffMs = targetMs - nowTime;
  const totalDurationMs = 6 * 3600 * 1000; // 6-hour base scale for progress bar
  const percentRemaining = Math.max(0, Math.min(100, (diffMs / totalDurationMs) * 100));

  if (diffMs <= 0) {
    return {
      tier: 'expired',
      label: 'Expired',
      formattedCountdown: '00h 00m 00s',
      diffMs: 0,
      percentRemaining: 0,
      targetMs,
    };
  }

  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);

  const formattedCountdown = `${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;

  if (hours >= 6) {
    return { tier: 'available', label: 'Available', formattedCountdown, diffMs, percentRemaining, targetMs };
  } else if (hours >= 2) {
    return { tier: 'attention', label: 'Attention Needed', formattedCountdown, diffMs, percentRemaining, targetMs };
  } else {
    return { tier: 'urgent', label: 'Urgent', formattedCountdown, diffMs, percentRemaining, targetMs };
  }
}

export default function ExpiringFoodDeck({ donations = [], onViewDetails, onDonateClick }) {
  const [nowTime, setNowTime] = useState(Date.now());
  const scrollContainerRef = useRef(null);

  // Live 1-second countdown ticker
  useEffect(() => {
    const timer = setInterval(() => {
      setNowTime(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Filter only active donations awaiting rescue (status 'available')
  // Expiry logic applies only to available donations without mutating DB records
  const activeDonations = donations
    .filter((d) => d.status === 'available')
    .map((d) => {
      const calc = calculateRemaining(d, nowTime);
      return { ...d, ...calc };
    })
    // Sort nearest deadline first
    .sort((a, b) => a.targetMs - b.targetMs);

  const scroll = (direction) => {
    if (scrollContainerRef.current) {
      const offset = direction === 'left' ? -340 : 340;
      scrollContainerRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  // 3D card tilt effect handler
  const handleMouseMove = (e) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -7;
    const rotateY = ((x - centerX) / centerX) * 7;
    card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
  };

  const handleMouseLeave = (e) => {
    e.currentTarget.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0)';
  };

  return (
    <section className="expiring-section-wrapper" aria-labelledby="expiring-soon-title">
      <div className="section-header-flex">
        <div>
          <div className="urgent-badge-pill">
            <span className="live-pulsing-dot" />
            <span>Time-Sensitive Food Batches</span>
          </div>
          <h2 id="expiring-soon-title" className="section-main-title">
            Rescue Before It's Too Late!
          </h2>
          <p className="section-main-subtitle">
            Your available food donations waiting to be rescued. Timers update in real-time (Asia/Kolkata).
          </p>
        </div>

        {activeDonations.length > 0 && (
          <div className="carousel-nav-controls">
            <button
              type="button"
              className="carousel-arrow-btn"
              onClick={() => scroll('left')}
              title="Scroll left"
              aria-label="Scroll left"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="carousel-arrow-btn"
              onClick={() => scroll('right')}
              title="Scroll right"
              aria-label="Scroll right"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>

      {/* Empty State when no active food is pending rescue */}
      {activeDonations.length === 0 ? (
        <div className="empty-expiring-state">
          <div className="empty-cute-illustration">
            <svg width="110" height="110" viewBox="0 0 110 110" fill="none">
              <circle cx="55" cy="55" r="48" fill="#E5EFE3" />
              {/* Happy Bento Bowl */}
              <ellipse cx="55" cy="72" rx="36" ry="12" fill="#174C3C" opacity="0.2" />
              <path d="M25 54 C25 76, 85 76, 85 54 Z" fill="#174C3C" />
              <ellipse cx="55" cy="54" rx="30" ry="10" fill="#FAF9F2" />
              {/* Fresh vegetables inside bowl */}
              <circle cx="45" cy="50" r="8" fill="#81C784" />
              <circle cx="62" cy="49" r="7" fill="#FF7043" />
              <circle cx="53" cy="46" r="6" fill="#F4D98B" />
              {/* Happy smile on bowl */}
              <path d="M48 64 Q55 70 62 64" stroke="#FAF9F2" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              {/* Happy eyes */}
              <circle cx="43" cy="60" r="2.5" fill="#FAF9F2" />
              <circle cx="67" cy="60" r="2.5" fill="#FAF9F2" />
              {/* Sparkle */}
              <path d="M82 28 L84 34 L90 36 L84 38 L82 44 L80 38 L74 36 L80 34 Z" fill="#F4D98B" />
            </svg>
          </div>
          <h3>No food is waiting to be rescued right now!</h3>
          <p>All your surplus batches are either claimed, distributed, or fresh! Want to log a new kitchen surplus?</p>
          <button
            type="button"
            className="btn-empty-donate"
            onClick={onDonateClick}
          >
            <Sparkles size={16} />
            <span>+ Donate Surplus Food</span>
          </button>
        </div>
      ) : (
        /* Horizontal Scrolling Card Deck */
        <div
          className="expiring-cards-deck"
          ref={scrollContainerRef}
          role="region"
          aria-label="Expiring Food Batches Deck"
        >
          {activeDonations.map((item) => {
            const urgencyClass = `urgency-${item.tier}`;
            const foodImg = getFoodImage(item.category, item.image_url);
            const unitLabel = item.unit || 'Portions';
            const deadlineFormatted = formatKolkataTime(item.targetMs);

            return (
              <article
                key={item.id}
                className={`expiring-card-3d ${urgencyClass}`}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
              >
                {/* Food Image with Category Chip & Live Urgency Tag */}
                <div className="card-image-wrap">
                  <img
                    src={foodImg}
                    alt={item.title}
                    className="card-food-img"
                    loading="lazy"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = CATEGORY_IMAGES['Standard Mixed'];
                    }}
                  />
                  <div className="card-image-overlay" />

                  {/* Urgency Badge */}
                  <span className={`urgency-pill ${urgencyClass}`}>
                    <span className="dot" />
                    {item.label}
                  </span>

                  {/* Category Chip */}
                  <span className="category-chip">
                    {item.category || 'Kitchen Surplus'}
                  </span>
                </div>

                {/* Card Content Body */}
                <div className="card-content-body">
                  <div className="card-title-row">
                    <h3 className="card-food-title" title={item.title}>
                      {item.title}
                    </h3>
                  </div>

                  {/* Quantity and Location */}
                  <div className="card-meta-row">
                    <span className="quantity-badge">
                      <strong>{item.portions}</strong> {unitLabel}
                    </span>
                    <span className="location-chip" title={item.pickup_address || 'Kitchen Bay'}>
                      <MapPin size={12} />
                      <span>{item.pickup_address ? item.pickup_address.split(',')[0] : 'Main Bay'}</span>
                    </span>
                  </div>

                  {/* Live Countdown Timer Block */}
                  <div className={`countdown-box ${urgencyClass}`}>
                    <div className="countdown-label-row">
                      <span className="timer-title">
                        <Clock size={13} />
                        <span>Remaining Time</span>
                      </span>
                      <span className="deadline-time-text">
                        Until {deadlineFormatted}
                      </span>
                    </div>

                    <div className="timer-digits-row">
                      <span className="digits">{item.formattedCountdown}</span>
                    </div>

                    {/* Animated Progress Bar */}
                    <div className="timer-progress-track">
                      <div
                        className="timer-progress-fill"
                        style={{ width: `${item.percentRemaining}%` }}
                      />
                    </div>
                  </div>

                  {/* View Details Action Button */}
                  <div className="card-actions-row">
                    <button
                      type="button"
                      className="btn-view-details"
                      onClick={() => onViewDetails(item)}
                    >
                      <span>View Details</span>
                      <Info size={14} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
