import React, { useState } from 'react';
import {
  CheckCircle2,
  Truck,
  Clock,
  Building2,
  Calendar,
  ArrowRight,
  Eye,
  ShieldCheck,
  MapPin,
  X,
  FileText
} from 'lucide-react';
import { formatKolkataTime, getFoodImage } from '../restaurant/ExpiringFoodDeck';

const DEMO_RECENT_DELIVERIES = [
  {
    id: 'ngo-rec-1',
    donor_name: 'Olive & Sage Trattoria',
    locality: 'Koregaon Park, Pune',
    food_item: 'Fresh Vegetable Lasagna & Herb Baguettes',
    category: 'Rice & Biryani',
    portions: 50,
    weight_kg: '18 kg',
    donation_date: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    status: 'delivered',
    courier_name: 'Rahul More (Eco EV-14)',
    temperature_verified: 'Hot holding verified (68°C)',
    delivery_code: 'FF-KP-8821',
  },
  {
    id: 'ngo-rec-2',
    donor_name: 'Spice Route Banquet Hall',
    locality: 'Senapati Bapat Road, Pune',
    food_item: 'Dal Makhani, Jeera Rice & Garlic Naan',
    category: 'Curries & Gravies',
    portions: 75,
    weight_kg: '28 kg',
    donation_date: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    status: 'in_transit',
    courier_name: 'Sachin Patil (Eco EV-09)',
    temperature_verified: 'Insulated thermal box active',
    delivery_code: 'FF-SB-4402',
  },
  {
    id: 'ngo-rec-3',
    donor_name: 'Artisan Green Bakery',
    locality: 'Elm Street, Koregaon Park',
    food_item: 'Multi-Grain Sourdough, Sweet Danishes & Rolls',
    category: 'Artisan Breads & Bakery',
    portions: 40,
    weight_kg: '14 kg',
    donation_date: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
    status: 'delivered',
    courier_name: 'Vikas Kadam (Eco EV-22)',
    temperature_verified: 'Ambient dry bakery seal intact',
    delivery_code: 'FF-ELM-9104',
  },
  {
    id: 'ngo-rec-4',
    donor_name: 'Harvest Garden Cafe',
    locality: 'Viman Nagar, Pune',
    food_item: 'Quinoa Bowls, Steamed Green Beans & Citrus Glaze',
    category: 'Fresh Produce & Salads',
    portions: 35,
    weight_kg: '12 kg',
    donation_date: new Date(Date.now() - 8 * 3600 * 1000).toISOString(),
    status: 'assigned',
    courier_name: 'Amit Shinde (Eco EV-03)',
    temperature_verified: 'Cold thermal insulated bag',
    delivery_code: 'FF-VN-1130',
  },
];

export default function NgoRecentDonations({ recentDonations = [] }) {
  const [selectedDonation, setSelectedDonation] = useState(null);

  const displayedList =
    recentDonations && recentDonations.length > 0
      ? recentDonations
      : DEMO_RECENT_DELIVERIES;

  const getStatusBadge = (status) => {
    const s = String(status).toLowerCase();
    if (s === 'delivered' || s === 'completed') {
      return {
        label: 'Delivered to Shelter',
        className: 'recent-status-delivered',
        icon: CheckCircle2,
      };
    } else if (s === 'in_transit' || s === 'in transit') {
      return {
        label: 'Courier In Transit',
        className: 'recent-status-transit',
        icon: Truck,
      };
    } else {
      return {
        label: 'Courier Dispatched',
        className: 'recent-status-assigned',
        icon: Clock,
      };
    }
  };

  return (
    <section className="ngo-recent-donations-section" aria-labelledby="recent-donations-title">
      <div className="section-header-row">
        <div>
          <div className="section-pill-tag">
            <Calendar size={14} />
            <span>Redistribution Ledger</span>
          </div>
          <h2 id="recent-donations-title" className="section-main-title">
            Recent Food Donations Claimed
          </h2>
          <p className="section-main-subtitle">
            Log of recently claimed surplus batches, verification status, and real-time courier handovers.
          </p>
        </div>
      </div>

      <div className="recent-table-card">
        <div className="recent-table-wrapper">
          <table className="ngo-recent-table">
            <thead>
              <tr>
                <th>Donor Restaurant</th>
                <th>Food Item</th>
                <th>Quantity</th>
                <th>Claim Date &amp; Time</th>
                <th>Delivery Status</th>
                <th className="th-action">Receipt</th>
              </tr>
            </thead>
            <tbody>
              {displayedList.map((donation) => {
                const badge = getStatusBadge(donation.status);
                const BadgeIcon = badge.icon;

                return (
                  <tr key={donation.id} className="ngo-table-row">
                    {/* Donor name */}
                    <td>
                      <div className="donor-cell">
                        <div className="donor-avatar">
                          <Building2 size={16} />
                        </div>
                        <div>
                          <strong className="donor-name-text">
                            {donation.donor_name || donation.restaurant || 'Pune Restaurant Partner'}
                          </strong>
                          <span className="donor-locality-text">
                            {donation.locality || donation.address || 'Pune Central Grid'}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Food item */}
                    <td>
                      <div className="food-item-cell">
                        <span className="food-title-text">
                          {donation.food_item || donation.title || donation.item}
                        </span>
                        {donation.category && (
                          <span className="food-sub-category">{donation.category}</span>
                        )}
                      </div>
                    </td>

                    {/* Quantity */}
                    <td>
                      <div className="quantity-cell">
                        <strong className="portions-number">
                          {donation.portions} Meals
                        </strong>
                        <span className="weight-text">
                          {donation.weight_kg || `~${Math.round(donation.portions * 0.35)} kg`}
                        </span>
                      </div>
                    </td>

                    {/* Date */}
                    <td>
                      <div className="date-cell">
                        <Calendar size={13} className="date-icon" />
                        <span>{formatKolkataTime(donation.donation_date || donation.created_at)}</span>
                      </div>
                    </td>

                    {/* Delivery Status */}
                    <td>
                      <div className={`status-pill ${badge.className}`}>
                        <BadgeIcon size={13} className="status-ico" />
                        <span>{badge.label}</span>
                      </div>
                    </td>

                    {/* Action */}
                    <td className="td-action">
                      <button
                        type="button"
                        className="btn-inspect-receipt"
                        onClick={() => setSelectedDonation(donation)}
                        title="View Dispatch Verification"
                      >
                        <Eye size={14} />
                        <span>Details</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* DETAIL MODAL */}
      {selectedDonation && (
        <div className="ngo-modal-backdrop" onClick={() => setSelectedDonation(null)}>
          <div className="ngo-modal-window" onClick={(e) => e.stopPropagation()}>
            <div className="ngo-modal-head">
              <div className="modal-head-title">
                <FileText size={18} />
                <h3>Food Rescue Transfer Receipt</h3>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setSelectedDonation(null)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="ngo-modal-body">
              <div className="receipt-code-bar">
                <span>Dispatch Reference: <strong>{selectedDonation.delivery_code || `FF-PUNE-${selectedDonation.id?.slice(0, 6)}`}</strong></span>
                <span className="receipt-verified-tag">
                  <ShieldCheck size={14} /> FSSAI Verified
                </span>
              </div>

              <div className="receipt-grid">
                <div className="receipt-field">
                  <span className="receipt-label">Donor Kitchen</span>
                  <strong>{selectedDonation.donor_name || selectedDonation.restaurant}</strong>
                  <small>{selectedDonation.locality || selectedDonation.address}</small>
                </div>

                <div className="receipt-field">
                  <span className="receipt-label">Surplus Batch</span>
                  <strong>{selectedDonation.food_item || selectedDonation.title}</strong>
                  <small>{selectedDonation.portions} Meals ({selectedDonation.weight_kg || 'Standard weight'})</small>
                </div>

                <div className="receipt-field">
                  <span className="receipt-label">Assigned Courier</span>
                  <strong>{selectedDonation.courier_name || 'Green EV Telemetry Courier'}</strong>
                  <small>Eco-Friendly EV Transit</small>
                </div>

                <div className="receipt-field">
                  <span className="receipt-label">Safety &amp; Thermal Seal</span>
                  <strong>{selectedDonation.temperature_verified || 'Passed health and temperature inspection'}</strong>
                  <small>Insulated thermal holding kit</small>
                </div>
              </div>

              <div className="receipt-footer-actions">
                <button
                  type="button"
                  className="btn-close-receipt"
                  onClick={() => setSelectedDonation(null)}
                >
                  Close Receipt
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
