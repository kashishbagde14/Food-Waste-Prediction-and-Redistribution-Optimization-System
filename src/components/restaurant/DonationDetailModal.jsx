import React from 'react';
import { X, Clock, MapPin, Building2, CheckCircle2, ShieldCheck, Utensils, AlertTriangle, FileText } from 'lucide-react';
import { formatKolkataTime, getFoodImage } from './ExpiringFoodDeck';
import { formatCoordinates, isValidCoordinates } from '../../lib/geoUtils';
import { getGoogleMapsDirectionsUrl } from '../../lib/routingService';

export default function DonationDetailModal({ donation, onClose, onActionClick }) {
  if (!donation) return null;

  const foodImg = getFoodImage(donation.category, donation.image_url);
  const formattedCreated = formatKolkataTime(donation.created_at);
  const formattedDeadline = formatKolkataTime(donation.available_until || donation.targetMs);

  return (
    <div className="modal-backdrop-overlay" onClick={onClose}>
      <div
        className="donation-detail-modal-box"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-modal-title"
      >
        {/* Header with image */}
        <div className="detail-modal-hero">
          <img src={foodImg} alt={donation.title} className="detail-hero-img" />
          <div className="detail-hero-gradient" />
          <button
            type="button"
            className="btn-close-detail"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={20} />
          </button>

          <div className="detail-hero-chips">
            <span className="category-chip">{donation.category || 'Kitchen Surplus'}</span>
            <span className={`status-pill status-${String(donation.status || 'available').toLowerCase()}`}>
              {donation.status}
            </span>
          </div>

          <h2 id="detail-modal-title" className="detail-hero-title">
            {donation.title}
          </h2>
        </div>

        {/* Content Body */}
        <div className="detail-modal-body">
          {/* Key Metrics Grid */}
          <div className="detail-metrics-grid">
            <div className="detail-metric-card">
              <span className="metric-label">Portion Size</span>
              <strong className="metric-num">
                {donation.portions} {donation.unit || 'portions'}
              </strong>
            </div>

            <div className="detail-metric-card">
              <span className="metric-label">Estimated GHG Diversion</span>
              <strong className="metric-num">
                {(Number(donation.portions || 0) * 1.12).toFixed(1)} kg CO2e
              </strong>
            </div>

            <div className="detail-metric-card">
              <span className="metric-label">Safe Window Deadline</span>
              <strong className="metric-num">{formattedDeadline}</strong>
            </div>
          </div>

          {/* Details breakdown */}
          <div className="detail-info-list">
            <div className="detail-info-item">
              <div className="info-icon"><Clock size={16} /></div>
              <div>
                <small>Logged Timestamp (Asia/Kolkata)</small>
                <span>{formattedCreated}</span>
              </div>
            </div>

            <div className="detail-info-item">
              <div className="info-icon"><MapPin size={16} /></div>
              <div>
                <small>Pickup Kitchen Bay</small>
                <span>{donation.pickup_address || 'Main Kitchen Receiving Bay'}</span>
                {isValidCoordinates(donation.lat, donation.lng) && (
                  <div style={{ marginTop: 4, fontSize: '0.76rem', color: '#5E6E67', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span>GPS: {formatCoordinates(donation.lat, donation.lng)}</span>
                    <a
                      href={getGoogleMapsDirectionsUrl(null, [donation.lat, donation.lng])}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#174C3C', fontWeight: 700, textDecoration: 'underline' }}
                    >
                      Open in Google Maps
                    </a>
                  </div>
                )}
              </div>
            </div>

            {donation.instructions && (
              <div className="detail-info-item">
                <div className="info-icon"><FileText size={16} /></div>
                <div>
                  <small>Handling &amp; Packaging Notes</small>
                  <span>{donation.instructions}</span>
                </div>
              </div>
            )}

            {/* Dietary tags */}
            {donation.dietary_tags && donation.dietary_tags.length > 0 && (
              <div className="detail-dietary-row">
                <small>Dietary Certifications:</small>
                <div className="tags-flex">
                  {donation.dietary_tags.map((t, idx) => (
                    <span key={idx} className="mini-tag">{t}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Safety notice */}
            <div className="hygiene-notice-card">
              <ShieldCheck size={16} color="#174C3C" />
              <span>
                Safety Verified: Stored in accordance with FSSAI cold/hot holding regulations.
              </span>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="detail-modal-footer">
            <button type="button" className="btn-modal-cancel" onClick={onClose}>
              Close Details
            </button>
            <button
              type="button"
              className="btn-print-dispatch"
              onClick={() => {
                window.print();
              }}
            >
              Print Kitchen Bay Docket
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
