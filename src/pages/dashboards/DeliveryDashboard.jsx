import React, { useState } from 'react';
import { Bike, Navigation, CheckCircle2, ShieldCheck, MapPin, ArrowRight, BatteryCharging, Award, Database } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function DeliveryDashboard() {
  const { client, user } = useAuth();
  const [dbNotice, setDbNotice] = useState('');

  const [activeTask] = useState({
    id: 'dispatch-402',
    pickup: 'Artisan Green Bakery (18 Elm St)',
    dropoff: 'Hope Harbor Family Shelter (402 Haven Ave)',
    portions: '45 Fresh Baguettes & Meals',
    distance: '2.8 km total',
    status: 'In Transit',
    thermalCheck: true,
    hygieneSeal: true,
  });

  const [stepComplete, setStepComplete] = useState(false);

  const handleCompleteHandover = async () => {
    setStepComplete(true);

    if (client && user?.id) {
      try {
        const { error } = await client
          .from('food_donations')
          .update({
            status: 'delivered',
            assigned_courier_id: user.id,
          })
          .eq('status', 'matched');

        if (!error) {
          setDbNotice('Delivery confirmed in Supabase database! Carbon reward tokens granted.');
        }
      } catch (err) {
        console.warn('Delivery handover update notice:', err);
      }
    }
  };

  return (
    <div className="dash-container">
      {/* Header */}
      <div className="dash-header-row">
        <div>
          <h1 className="dash-page-title">Green Courier Dispatch Terminal</h1>
          <p className="dash-page-subtitle">
            Turn surplus into dinner with thermal safety and eco-friendly navigation.
          </p>
        </div>

        <div className="courier-status-badge">
          <span className="live-dot" />
          <span>Status: On Duty (EV Two-Wheeler)</span>
        </div>
      </div>

      {dbNotice && (
        <div className="dash-db-status-bar">
          <Database size={16} />
          <span>{dbNotice}</span>
        </div>
      )}

      {/* Courier Stats */}
      <div className="dash-metrics-grid">
        <div className="dash-metric-card">
          <div className="metric-icon-wrap forest-bg">
            <Bike size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Rescues Delivered Today</span>
            <strong className="metric-val">{stepComplete ? '9 Missions' : '8 Missions'}</strong>
            <span className="metric-sub">385 meals redirected</span>
          </div>
        </div>

        <div className="dash-metric-card">
          <div className="metric-icon-wrap sage-bg">
            <BatteryCharging size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Zero-Emission Kilometers</span>
            <strong className="metric-val">31.2 km</strong>
            <span className="metric-sub">Carbon-neutral transport</span>
          </div>
        </div>

        <div className="dash-metric-card">
          <div className="metric-icon-wrap yellow-bg">
            <Award size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Earned Green Tokens</span>
            <strong className="metric-val">{stepComplete ? '470 Pts' : '420 Pts'}</strong>
            <span className="metric-sub">Redeemable for EV charging</span>
          </div>
        </div>
      </div>

      {/* Active Mission Card */}
      <div className="active-mission-card">
        <div className="mission-card-header">
          <div className="mission-title-box">
            <span className="mission-badge">Active Dispatch #{activeTask.id}</span>
            <h2>Pickup &amp; Delivery Mission</h2>
          </div>
          <span className="mission-eta-pill">
            <Navigation size={14} />
            ETA to Dropoff: 9 mins
          </span>
        </div>

        <div className="mission-route-visual">
          <div className="route-stop">
            <div className="stop-marker start"><MapPin size={16} /></div>
            <div className="stop-text">
              <span className="stop-type">Origin (Pickup)</span>
              <strong>{activeTask.pickup}</strong>
              <small>Status: Collected &bull; Thermal Pouch Sealed</small>
            </div>
          </div>

          <div className="route-arrow-connector">
            <div className="route-line-dashed" />
            <ArrowRight size={20} className="route-arrow-icon" />
          </div>

          <div className="route-stop">
            <div className="stop-marker end"><MapPin size={16} /></div>
            <div className="stop-text">
              <span className="stop-type">Destination (Drop-off)</span>
              <strong>{activeTask.dropoff}</strong>
              <small>Cargo: {activeTask.portions}</small>
            </div>
          </div>
        </div>

        {/* Safety checklist */}
        <div className="safety-checklist-bar">
          <div className="check-item verified">
            <CheckCircle2 size={16} />
            <span>Thermal Bag Temperature Verified (&lt; 4&deg;C / &gt; 65&deg;C)</span>
          </div>
          <div className="check-item verified">
            <CheckCircle2 size={16} />
            <span>Tamper-evident Hygiene Seal Intact</span>
          </div>
        </div>

        <div className="mission-card-footer">
          {stepComplete ? (
            <div className="mission-done-alert">
              <CheckCircle2 size={20} />
              <span>Mission Successfully Completed! Thank you for feeding the community.</span>
            </div>
          ) : (
            <button
              type="button"
              className="btn-complete-mission"
              onClick={handleCompleteHandover}
            >
              <ShieldCheck size={18} />
              <span>Confirm Delivery Handover at Shelter</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
