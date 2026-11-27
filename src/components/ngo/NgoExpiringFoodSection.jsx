import React, { useState, useEffect } from 'react';
import {
  Clock,
  AlertTriangle,
  Flame,
  ShieldAlert,
  ChevronRight,
  ShoppingBag,
  MapPin,
  CheckCircle2,
  Sparkles,
  Info,
  ShieldCheck,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { CATEGORY_IMAGES, getFoodImage, formatKolkataTime } from '../restaurant/ExpiringFoodDeck';
import { useCinematicReveal } from '../../lib/useCinematicMotion';

/**
 * Calculates remaining time in milliseconds, human readable label, and urgency tier:
 * - 'critical': < 2 hours (crimson badge, urgent rescue)
 * - 'urgent': 2 - 4 hours (amber badge, high priority)
 * - 'normal': > 4 hours (sage green, stable)
 * - 'expired': <= 0 (quarantined, non-consumable)
 */
function calculateExpiryData(donation, now) {
  let targetMs = null;
  if (donation.available_until) {
    const p = new Date(donation.available_until).getTime();
    if (!isNaN(p)) targetMs = p;
  }

  if (!targetMs) {
    const createdMs = donation.created_at ? new Date(donation.created_at).getTime() : now;
    if (donation.expiry_window) {
      const matchHours = String(donation.expiry_window).match(/(\d+)\s*(?:hour|hr|h)/i);
      const matchMins = String(donation.expiry_window).match(/(\d+)\s*(?:minute|min|m)/i);
      if (matchHours) {
        targetMs = createdMs + parseInt(matchHours[1], 10) * 3600 * 1000;
      } else if (matchMins) {
        targetMs = createdMs + parseInt(matchMins[1], 10) * 60 * 1000;
      }
    }
    // Default safe fallback if not set: 3.5 hours from creation
    if (!targetMs) {
      targetMs = createdMs + 3.5 * 3600 * 1000;
    }
  }

  const diffMs = targetMs - now;

  if (diffMs <= 0) {
    return {
      status: 'expired',
      remainingText: 'Expired (Safe window closed)',
      hoursLeft: 0,
      urgencyBadge: 'Quarantined / Expired',
      urgencyClass: 'badge-expired',
      targetDate: new Date(targetMs),
    };
  }

  const hours = Math.floor(diffMs / (3600 * 1000));
  const minutes = Math.floor((diffMs % (3600 * 1000)) / (60 * 1000));
  const remainingText = hours > 0 ? `${hours}h ${minutes}m remaining` : `${minutes}m remaining`;

  if (diffMs < 2 * 3600 * 1000) {
    return {
      status: 'critical',
      remainingText,
      hoursLeft: hours + minutes / 60,
      urgencyBadge: 'Critical (< 2h left)',
      urgencyClass: 'badge-critical',
      targetDate: new Date(targetMs),
    };
  } else if (diffMs < 4 * 3600 * 1000) {
    return {
      status: 'urgent',
      remainingText,
      hoursLeft: hours + minutes / 60,
      urgencyBadge: 'Urgent (2 - 4h left)',
      urgencyClass: 'badge-urgent',
      targetDate: new Date(targetMs),
    };
  } else {
    return {
      status: 'normal',
      remainingText,
      hoursLeft: hours + minutes / 60,
      urgencyBadge: 'Normal (> 4h safe)',
      urgencyClass: 'badge-normal',
      targetDate: new Date(targetMs),
    };
  }
}

// No hardcoded seed items — when no Supabase data, show empty state

export default function NgoExpiringFoodSection({
  availableDonations = [],
  claimedIds = [],
  onClaimDonation,
}) {
  const [now, setNow] = useState(Date.now());
  const [showQuarantinedDrawer, setShowQuarantinedDrawer] = useState(false);
  const [claimedLocal, setClaimedLocal] = useState([]);
  const [claimErrorMsg, setClaimErrorMsg] = useState('');
  const [claimingId, setClaimingId] = useState(null);

  // Cinematic reveal for expiring cards grid
  const expiringGridRef = useCinematicReveal({ selector: '.ngo-expiring-card', stagger: 0.08, duration: 0.88, y: 20 });

  // Live timer tick every 30 seconds for countdown freshness
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  // Merge live Supabase donations with Pune seed surplus if database has few records
  const allItems = availableDonations;

  // Process items and calculate remaining time
  const processedItems = allItems.map((item) => {
    const expiryData = calculateExpiryData(item, now);
    return {
      ...item,
      expiryData,
    };
  });

  // SAFETY REQUIREMENT: NEVER recommend expired food!
  // Consumable items MUST have status !== 'expired'
  const consumableExpiringItems = processedItems
    .filter((item) => item.expiryData.status !== 'expired')
    .sort((a, b) => a.expiryData.hoursLeft - b.expiryData.hoursLeft);

  // Quarantined items (expired safe window) displayed completely separately
  const quarantinedItems = processedItems.filter(
    (item) => item.expiryData.status === 'expired'
  );

  const handleClaim = async (item) => {
    setClaimErrorMsg('');
    setClaimingId(item.id);
    try {
      if (onClaimDonation) {
        const res = await onClaimDonation(item.id, item);
        if (res && res.success === false) {
          setClaimErrorMsg(res.error || 'Could not claim this donation.');
          return;
        }
      }
      setClaimedLocal((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <section className="ngo-expiring-food-section" aria-labelledby="expiring-food-heading">
      <div className="section-header-row">
        <div>
          <div className="section-pill-tag tag-urgent">
            <Flame size={14} className="tag-flame-icon" />
            <span>Time-Critical Surplus</span>
          </div>
          <h2 id="expiring-food-heading" className="section-main-title">
            Food Expiring Soon &bull; Priority Rescue Deck
          </h2>
          <p className="section-main-subtitle">
            Surplus batches nearing their recommended consumption window. Prompt claim triggers instant EV courier dispatch.
          </p>
        </div>

        <div className="safety-guarantee-pill">
          <ShieldCheck size={16} />
          <span>FSSAI Quality &amp; Safety Monitored</span>
        </div>
      </div>

      {claimErrorMsg && (
        <div
          role="alert"
          style={{
            marginBottom: 14,
            padding: '10px 14px',
            borderRadius: 12,
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            color: '#991B1B',
            fontSize: '0.84rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <AlertTriangle size={16} />
          <span>{claimErrorMsg}</span>
        </div>
      )}

      {/* CONSUMABLE EXPIRING ITEMS CARDS */}
      {consumableExpiringItems.length === 0 ? (
        <div className="expiring-empty-state">
          <div className="empty-shield-icon">
            <ShieldCheck size={36} />
          </div>
          <h3>All Surplus Is Safe &amp; Fresh</h3>
          <p>
            There are currently no urgent food expirations in your immediate rescue perimeter.
            Check back shortly or explore the smart matching feed for regular surplus.
          </p>
        </div>
      ) : (
        <div className="expiring-food-grid" ref={expiringGridRef}>
          {consumableExpiringItems.map((item) => {
            const isClaimed = claimedIds.includes(item.id) || claimedLocal.includes(item.id);
            const foodImg = getFoodImage(item.category, item.image_url);
            const isCritical = item.expiryData.status === 'critical';

            return (
              <div
                key={item.id}
                className={`ngo-expiring-card ${isCritical ? 'is-critical-alert' : ''} ${isClaimed ? 'is-claimed' : ''}`}
              >
                {/* Visual Image / Badge Top */}
                <div className="expiring-card-media">
                  <img
                    src={foodImg}
                    alt={item.title}
                    className="expiring-card-img"
                    loading="lazy"
                  />
                  <div className="media-gradient-overlay" />

                  {/* Urgency Badge */}
                  <div className={`urgency-floating-badge ${item.expiryData.urgencyClass}`}>
                    {isCritical ? (
                      <Flame size={13} className="pulse-icon" />
                    ) : (
                      <Clock size={13} />
                    )}
                    <span>{item.expiryData.urgencyBadge}</span>
                  </div>

                  {/* Portion Chip */}
                  <div className="media-portion-chip">
                    <strong>{item.portions}</strong>
                    <span>Meals</span>
                  </div>
                </div>

                {/* Card Content Body */}
                <div className="expiring-card-body">
                  <div className="expiring-donor-row">
                    <span className="expiring-donor-name">{item.donor_name || item.restaurant || 'Pune Food Partner'}</span>
                    {item.dietary_tags && item.dietary_tags[0] && (
                      <span className="dietary-micro-tag">{item.dietary_tags[0]}</span>
                    )}
                  </div>

                  <h3 className="expiring-food-title">{item.title || item.item}</h3>

                  <div className="expiring-location-info">
                    <MapPin size={13} className="pin-icon" />
                    <span className="location-text">
                      {item.pickup_address || item.address || 'Central Pune Kitchen'}
                    </span>
                  </div>

                  {/* Live Remaining Time Bar */}
                  <div className="remaining-time-box">
                    <div className="remaining-time-labels">
                      <span className="time-caption">Safe Consumption Window</span>
                      <strong className={`remaining-countdown ${isCritical ? 'pulse-text' : ''}`}>
                        {item.expiryData.remainingText}
                      </strong>
                    </div>

                    <div className="remaining-bar-track">
                      <div
                        className={`remaining-bar-fill ${item.expiryData.urgencyClass}`}
                        style={{
                          width: `${Math.min(100, Math.max(15, (item.expiryData.hoursLeft / 4) * 100))}%`,
                        }}
                      />
                    </div>

                    <div className="expiry-exact-time">
                      <Clock size={12} />
                      <span>Recommended by: {formatKolkataTime(item.expiryData.targetDate)}</span>
                    </div>
                  </div>

                  {/* Claim Button */}
                  <div className="expiring-action-row">
                    {isClaimed ? (
                      <div className="claimed-success-banner">
                        <CheckCircle2 size={16} />
                        <span>Claimed! Courier Assigned for Pickup</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className={`btn-claim-expiring ${isCritical ? 'btn-critical-claim' : ''}`}
                        onClick={() => handleClaim(item)}
                        disabled={claimingId === item.id}
                      >
                        <ShoppingBag size={16} />
                        <span>{claimingId === item.id ? 'Claiming...' : 'Claim for Shelter Now'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 
        SAFETY COMPLIANCE DRAWER:
        Separates expired / quarantined surplus for composting & biogas.
        Guarantees that expired food is never mixed with edible donations.
      */}
      {quarantinedItems.length > 0 && (
        <div className="quarantined-safety-drawer">
          <div
            className="quarantined-drawer-toggle"
            onClick={() => setShowQuarantinedDrawer((prev) => !prev)}
            role="button"
            tabIndex={0}
          >
            <div className="drawer-title-group">
              <ShieldAlert size={18} className="shield-amber" />
              <div>
                <strong>Quarantined / Expired Surplus Stream ({quarantinedItems.length} batches)</strong>
                <p>Strictly quarantined for eco-composting &amp; bio-gas. Not available for human consumption.</p>
              </div>
            </div>
            <button type="button" className="btn-drawer-expand">
              {showQuarantinedDrawer ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              <span>{showQuarantinedDrawer ? 'Hide Details' : 'View Quarantined Log'}</span>
            </button>
          </div>

          {showQuarantinedDrawer && (
            <div className="quarantined-list">
              {quarantinedItems.map((item) => (
                <div key={item.id} className="quarantined-row-item">
                  <div>
                    <span className="quarantined-title">{item.title}</span>
                    <small className="quarantined-sub">
                      From: {item.donor_name} &bull; Safe window closed at {formatKolkataTime(item.expiryData.targetDate)}
                    </small>
                  </div>
                  <span className="quarantined-status-badge">
                    Routed to Waste-to-Energy Unit
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
