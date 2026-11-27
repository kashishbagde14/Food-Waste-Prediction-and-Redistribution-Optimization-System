import React, { useState } from 'react';
import {
  Navigation,
  Utensils,
  HeartHandshake,
  Clock,
  Info,
  Bike,
} from 'lucide-react';

const LOCATIONS = [
  {
    id: 'loc-1',
    name: 'Artisan Green Bakery',
    type: 'restaurant',
    coords: { x: 28, y: 35 },
    details: '42 Fresh Multigrain Loaves & Pastries',
    status: 'Ready for Pickup',
    eta: '5 mins to rider arrival',
  },
  {
    id: 'loc-2',
    name: 'Olive & Sage Trattoria',
    type: 'restaurant',
    coords: { x: 42, y: 68 },
    details: '65 Gourmet Pasta & Salad Portions',
    status: 'Packed in thermal totes',
    eta: '12 mins to rider arrival',
  },
  {
    id: 'loc-3',
    name: 'Hope Harbor Family Shelter',
    type: 'ngo',
    coords: { x: 74, y: 28 },
    details: 'Distribution team of 8 ready for dinner service',
    status: 'Awaiting Delivery',
    eta: 'Estimated delivery 18:30',
  },
  {
    id: 'loc-4',
    name: 'Sunrise Youth Care Center',
    type: 'ngo',
    coords: { x: 80, y: 72 },
    details: 'Warm soup & bread drive for 50 residents',
    status: 'Destination Confirmed',
    eta: 'Estimated delivery 19:15',
  },
];

export default function MapShowcase() {
  const [selectedLocation, setSelectedLocation] = useState(LOCATIONS[0]);
  const [activeTab, setActiveTab] = useState('all');

  const filteredLocations = LOCATIONS.filter((loc) => {
    if (activeTab === 'restaurants') return loc.type === 'restaurant';
    if (activeTab === 'ngos') return loc.type === 'ngo';
    return true;
  });

  return (
    <section id="map-showcase" className="map-showcase-section" aria-labelledby="map-heading">
      <div className="map-showcase-container">
        {/* Header */}
        <div className="section-header">
          <div className="section-pill">
            <Navigation size={16} className="pill-icon" />
            <span>Interactive Logistics Preview</span>
          </div>
          <h2 id="map-heading" className="section-title">
            Connecting Supply &amp; Need Across Cities
          </h2>
          <p className="section-subtitle">
            See how FeedForward coordinates pickups and drop-offs in real time. Click on any
            marker to inspect donor parcels and delivery routes.
          </p>

          <div className="map-filter-pills">
            <button
              type="button"
              className={`map-filter-btn ${activeTab === 'all' ? 'active' : ''}`}
              onClick={() => setActiveTab('all')}
            >
              All Hubs ({LOCATIONS.length})
            </button>
            <button
              type="button"
              className={`map-filter-btn ${activeTab === 'restaurants' ? 'active' : ''}`}
              onClick={() => setActiveTab('restaurants')}
            >
              Restaurants &amp; Cafes (2)
            </button>
            <button
              type="button"
              className={`map-filter-btn ${activeTab === 'ngos' ? 'active' : ''}`}
              onClick={() => setActiveTab('ngos')}
            >
              NGO Hubs (2)
            </button>
          </div>
        </div>

        {/* Map Canvas Card */}
        <div className="map-canvas-card">
          {/* Simulated Map SVG Background */}
          <div className="map-display-area" role="img" aria-label="Simulated City Map of Food Rescue Telemetry">
            <svg
              className="map-vector-canvas"
              viewBox="0 0 1000 550"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                {/* City Blocks Pattern */}
                <pattern id="cityGrid" width="60" height="60" patternUnits="userSpaceOnUse">
                  <path d="M 60 0 L 0 0 0 60" fill="none" stroke="#E6E3D1" strokeWidth="1.5" />
                </pattern>
                {/* River Gradient */}
                <linearGradient id="riverGrad" x1="0" y1="0" x2="1000" y2="550" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#D2E8E4" />
                  <stop offset="0.5" stopColor="#BCE0DA" />
                  <stop offset="1" stopColor="#A8D6CD" />
                </linearGradient>
              </defs>

              {/* Map Land Base */}
              <rect width="1000" height="550" rx="20" fill="#FAF9F2" />
              <rect width="1000" height="550" rx="20" fill="url(#cityGrid)" opacity="0.6" />

              {/* Park Green Areas */}
              <path
                d="M 80 180 Q 150 140 240 180 T 300 320 Q 200 380 90 320 Z"
                fill="#E1ECD8"
                opacity="0.8"
              />
              <path
                d="M 650 340 Q 750 300 880 340 T 920 480 Q 820 540 680 480 Z"
                fill="#E1ECD8"
                opacity="0.8"
              />

              {/* Stylized River cutting across */}
              <path
                d="M 520 -10 C 480 150 560 220 530 350 C 510 440 440 500 420 560"
                stroke="url(#riverGrad)"
                strokeWidth="52"
                strokeLinecap="round"
                fill="none"
              />

              {/* Major Roads */}
              <path
                d="M 0 250 L 1000 250"
                stroke="#EAE6D6"
                strokeWidth="24"
              />
              <path
                d="M 380 0 L 380 550"
                stroke="#EAE6D6"
                strokeWidth="24"
              />
              <path
                d="M 680 0 L 680 550"
                stroke="#EAE6D6"
                strokeWidth="20"
              />

              {/* ACTIVE ROUTE 1: From Restaurant (280, 192) to NGO (740, 154) */}
              <path
                d="M 280 192 C 340 192 380 250 520 250 C 620 250 680 180 740 154"
                stroke="#174C3C"
                strokeWidth="4"
                strokeDasharray="8 6"
                strokeLinecap="round"
                fill="none"
                className="animated-route-path"
              />

              {/* ACTIVE ROUTE 2: From Trattoria (420, 374) to Sunrise (800, 396) */}
              <path
                d="M 420 374 C 470 374 530 320 620 320 C 720 320 750 370 800 396"
                stroke="#A8C5A0"
                strokeWidth="3.5"
                strokeDasharray="6 6"
                strokeLinecap="round"
                fill="none"
              />

              {/* LIVE SIMULATED DELIVERY SCOOTER COURIER ON ROUTE 1 */}
              <g className="live-courier-marker" transform="translate(480, 240)">
                <circle cx="0" cy="0" r="22" fill="#F4D98B" opacity="0.3" className="courier-ping" />
                <circle cx="0" cy="0" r="14" fill="#174C3C" stroke="#FAF9F2" strokeWidth="2.5" />
                <Bike x="-8" y="-8" size={16} color="#FAF9F2" />
              </g>

              {/* LIVE SIMULATED DELIVERY SCOOTER COURIER ON ROUTE 2 */}
              <g className="live-courier-marker-2" transform="translate(620, 320)">
                <circle cx="0" cy="0" r="18" fill="#A8C5A0" opacity="0.3" className="courier-ping" />
                <circle cx="0" cy="0" r="12" fill="#103B30" stroke="#FAF9F2" strokeWidth="2" />
                <Bike x="-7" y="-7" size={14} color="#FAF9F2" />
              </g>
            </svg>

            {/* Interactive HTML Markers over SVG */}
            {filteredLocations.map((loc) => {
              const isSelected = selectedLocation.id === loc.id;
              const isRestaurant = loc.type === 'restaurant';

              return (
                <div
                  key={loc.id}
                  className={`map-html-marker ${isRestaurant ? 'is-restaurant' : 'is-ngo'} ${
                    isSelected ? 'is-active-marker' : ''
                  }`}
                  style={{
                    left: `${loc.coords.x}%`,
                    top: `${loc.coords.y}%`,
                  }}
                  onClick={() => setSelectedLocation(loc)}
                  role="button"
                  tabIndex={0}
                  aria-label={`${loc.name} (${loc.type})`}
                >
                  <div className="marker-pin-head">
                    {isRestaurant ? <Utensils size={14} /> : <HeartHandshake size={14} />}
                  </div>
                  <div className="marker-label-tag">
                    <span>{loc.name}</span>
                  </div>
                </div>
              );
            })}

            {/* Map Legend Overlay */}
            <div className="map-legend-card">
              <span className="legend-title">Map Key</span>
              <div className="legend-items">
                <div className="legend-item">
                  <span className="legend-dot dot-restaurant" />
                  <span>Surplus Donors</span>
                </div>
                <div className="legend-item">
                  <span className="legend-dot dot-ngo" />
                  <span>NGO Distribution Hubs</span>
                </div>
                <div className="legend-item">
                  <span className="legend-dot dot-courier" />
                  <span>Active Couriers (Simulated)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Selected Location Information Card */}
          <div className="map-info-panel">
            <div className="info-panel-badge">
              <span className="badge-tag">
                {selectedLocation.type === 'restaurant' ? 'Food Donor Partner' : 'NGO Welfare Center'}
              </span>
              <span className="badge-live-pulse">
                <span className="live-pulse-dot" />
                Active Mission
              </span>
            </div>

            <h3 className="info-panel-title">{selectedLocation.name}</h3>

            <div className="info-details-box">
              <div className="info-row">
                <Utensils size={16} className="info-icon" />
                <div>
                  <strong>Consignment Details:</strong>
                  <p>{selectedLocation.details}</p>
                </div>
              </div>

              <div className="info-row">
                <Clock size={16} className="info-icon" />
                <div>
                  <strong>Status &amp; Schedule:</strong>
                  <p>{selectedLocation.status} &bull; {selectedLocation.eta}</p>
                </div>
              </div>
            </div>

            <div className="info-panel-actions">
              <button
                type="button"
                className="btn-inspect-route"
                onClick={() => alert(`Simulated Route Info: Inspecting telemetry for ${selectedLocation.name}`)}
              >
                <span>Inspect Dispatch Log</span>
                <Navigation size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Prototype Clarification Banner as required */}
        <div className="prototype-disclaimer-banner map-disclaimer">
          <Info size={18} className="disclaimer-icon" />
          <p>
            <strong>Simulated Map Preview:</strong> This interactive preview demonstrates how
            FeedForward matches and routes donations. Real live GPS tracking and OpenStreetMap/Google
            Maps SDK integration will be activated upon production release.
          </p>
        </div>
      </div>
    </section>
  );
}
