import React from 'react';
import { Eye, ArrowRight, Clock, Building2, CheckCircle2, AlertTriangle, Truck, Check } from 'lucide-react';
import { formatKolkataTime, getFoodImage } from './ExpiringFoodDeck';

export default function RecentDonations({ donations = [], onViewDetails, onViewAllClick }) {
  // Display latest donations first (up to 5 recent)
  const recentList = [...donations]
    .sort((a, b) => new Date(b.created_at || Date.now()) - new Date(a.created_at || Date.now()))
    .slice(0, 5);

  const getStatusBadge = (status) => {
    const s = String(status).toLowerCase();
    switch (s) {
      case 'available':
        return { label: 'Available', className: 'status-tag-available', icon: Clock };
      case 'matched':
      case 'accepted':
        return { label: 'Accepted by NGO', className: 'status-tag-accepted', icon: Building2 };
      case 'assigned':
        return { label: 'Courier Assigned', className: 'status-tag-assigned', icon: Truck };
      case 'in_transit':
      case 'in transit':
        return { label: 'In Transit', className: 'status-tag-transit', icon: Truck };
      case 'delivered':
      case 'completed':
        return { label: 'Completed', className: 'status-tag-completed', icon: CheckCircle2 };
      case 'expired':
        return { label: 'Expired', className: 'status-tag-expired', icon: AlertTriangle };
      default:
        return { label: status, className: 'status-tag-default', icon: Check };
    }
  };

  return (
    <section className="recent-donations-section" aria-labelledby="recent-donations-heading">
      <div className="section-header-flex">
        <div>
          <h3 id="recent-donations-heading" className="section-main-title">
            Recent Food Donations
          </h3>
          <p className="section-main-subtitle">
            Your latest kitchen dispatches and community redistribution status.
          </p>
        </div>

        <button
          type="button"
          className="btn-view-all-donations"
          onClick={onViewAllClick}
        >
          <span>View All Donations</span>
          <ArrowRight size={16} />
        </button>
      </div>

      {recentList.length === 0 ? (
        <div className="empty-recent-box">
          <p>No recent donation batches logged yet. Your latest food contributions will appear here.</p>
        </div>
      ) : (
        <div className="recent-donations-list">
          {recentList.map((item) => {
            const badge = getStatusBadge(item.status);
            const BadgeIcon = badge.icon;
            const foodImg = getFoodImage(item.category, item.image_url);
            const formattedDate = formatKolkataTime(item.created_at);

            return (
              <div key={item.id} className="recent-donation-row-card">
                {/* Thumbnail */}
                <div className="recent-food-thumb">
                  <img
                    src={foodImg}
                    alt={item.title}
                    loading="lazy"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = getFoodImage('Standard Mixed');
                    }}
                  />
                </div>

                {/* Main Details */}
                <div className="recent-item-main">
                  <div className="recent-title-row">
                    <h4 className="recent-food-name">{item.title}</h4>
                    <span className="recent-category-tag">{item.category || 'Standard'}</span>
                  </div>
                  <div className="recent-sub-meta">
                    <span className="recent-portions-chip">
                      <strong>{item.portions}</strong> {item.unit || 'portions'}
                    </span>
                    <span className="recent-date-stamp">
                      Logged: {formattedDate}
                    </span>
                  </div>
                </div>

                {/* NGO & Courier status */}
                <div className="recent-ngo-cell">
                  {item.claimed_by_ngo_id ? (
                    <span className="ngo-assigned-chip" title="Claimed by verified partner NGO">
                      <Building2 size={13} />
                      <span>Partner NGO Claimed</span>
                    </span>
                  ) : (
                    <span className="ngo-pending-chip">
                      <span>Open for Pickup</span>
                    </span>
                  )}
                </div>

                {/* Status Badge */}
                <div className="recent-status-cell">
                  <span className={`status-badge-pill ${badge.className}`}>
                    <BadgeIcon size={13} />
                    <span>{badge.label}</span>
                  </span>
                </div>

                {/* Action */}
                <div className="recent-action-cell">
                  <button
                    type="button"
                    className="btn-row-details"
                    onClick={() => onViewDetails(item)}
                    title="Inspect batch details"
                  >
                    <Eye size={15} />
                    <span>Details</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
