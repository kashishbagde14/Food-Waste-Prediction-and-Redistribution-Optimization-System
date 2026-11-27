import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Bike,
  Navigation,
  CheckCircle2,
  ShieldCheck,
  MapPin,
  ArrowRight,
  BatteryCharging,
  Award,
  Database,
  Clock,
  Play,
  Pause,
  RotateCcw,
  FastForward,
  Check,
  X,
  AlertTriangle,
  Sparkles,
  Search,
  Filter,
  Eye,
  SlidersHorizontal,
  CloudSun,
  Flame,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  DELIVERY_STAGES,
  PUNE_CENTERS,
  fetchLiveWeather,
  fetchDeliveryPartnerProfile,
  fetchAvailableDeliveryRequests,
  acceptDeliveryRequest,
  rejectDeliveryRequest,
  advanceDeliveryStage,
  trigger5MinuteArrivalAlert,
  fetchCourierActiveDeliveries,
  fetchCourierHistory,
  calculateCourierStats,
} from '../../lib/deliveryService';
import DeliveryLiveMap from '../../components/delivery/DeliveryLiveMap';
import DeliveryProfileModal from '../../components/delivery/DeliveryProfileModal';
import DeliveryHandoverModal from '../../components/delivery/DeliveryHandoverModal';
import './DeliveryDashboard.css';

// Realistic Waypoints for Pune Delivery Simulation (Koregaon Park -> FC Road -> Camp)
const SIMULATION_WAYPOINTS = [
  { lat: 18.5362, lng: 73.8940, stage: 'courier_assigned', label: 'Accepted at Hub (Lane 5, Koregaon Park)' },
  { lat: 18.5340, lng: 73.8820, stage: 'heading_to_pickup', label: 'Navigating Bund Garden Bridge' },
  { lat: 18.5280, lng: 73.8600, stage: 'heading_to_pickup', label: 'Approaching Shivajinagar Junction (5m ETA)', is5MinRestAlert: true },
  { lat: 18.5246, lng: 73.8415, stage: 'arrived_at_pickup', label: 'Arrived at Vaishali Kitchen (FC Road)' },
  { lat: 18.5246, lng: 73.8415, stage: 'picked_up', label: 'Food Box Thermal Sealed (68°C)' },
  { lat: 18.5220, lng: 73.8480, stage: 'departed_pickup', label: 'Departed FC Road towards Camp' },
  { lat: 18.5190, lng: 73.8650, stage: 'in_transit', label: 'Crossing Pune Station Underpass' },
  { lat: 18.5180, lng: 73.8740, stage: 'approaching_dropoff', label: 'Entering MG Road Sector (5m NGO ETA)', is5MinNgoAlert: true },
  { lat: 18.5173, lng: 73.8783, stage: 'arrived_at_dropoff', label: 'Arrived at Hope Harbor Shelter (Camp)' },
  { lat: 18.5173, lng: 73.8783, stage: 'handover_confirmed', label: 'Handover Verified with Shelter Nutrition Lead' },
];

export default function DeliveryDashboard() {
  const { client, user, profile } = useAuth();

  // Tab state: 'requests' | 'active' | 'history' | 'profile'
  const [activeTab, setActiveTab] = useState('requests');

  // Partner Profile & Status
  const [partnerProfile, setPartnerProfile] = useState(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [handoverModalItem, setHandoverModalItem] = useState(null);

  // Operational Data
  const [availableRequests, setAvailableRequests] = useState([]);
  const [activeDeliveries, setActiveDeliveries] = useState([]);
  const [deliveryHistory, setDeliveryHistory] = useState([]);
  const [historyFilter, setHistoryFilter] = useState('all');
  const [searchHistoryQuery, setSearchHistoryQuery] = useState('');
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bannerNotice, setBannerNotice] = useState('');

  // Simulation Mode State (Requirement 10)
  const [isSimulationMode, setIsSimulationMode] = useState(false);
  const [simPlaying, setSimPlaying] = useState(false);
  const [simStepIndex, setSimStepIndex] = useState(0);
  const [simSpeed, setSimSpeed] = useState(1); // 1x, 2x, 4x, 8x

  // Live Location
  const [currentCoords, setCurrentCoords] = useState({
    lat: PUNE_CENTERS.koregaon_park.lat,
    lng: PUNE_CENTERS.koregaon_park.lng,
  });

  // Load Partner Profile & Operational Records
  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      // 1. Fetch Profile
      const pProfile = await fetchDeliveryPartnerProfile(client, user);
      setPartnerProfile(pProfile);
      if (pProfile.current_lat && pProfile.current_lng) {
        setCurrentCoords({ lat: pProfile.current_lat, lng: pProfile.current_lng });
      }

      // 2. Fetch Live Weather
      const weather = await fetchLiveWeather();
      setWeatherData(weather);

      // 3. Fetch Available Requests
      const requests = await fetchAvailableDeliveryRequests(client, user, {
        lat: pProfile.current_lat || PUNE_CENTERS.koregaon_park.lat,
        lng: pProfile.current_lng || PUNE_CENTERS.koregaon_park.lng,
      });
      setAvailableRequests(requests);

      // 4. Fetch Active Deliveries
      const active = await fetchCourierActiveDeliveries(client, user);
      setActiveDeliveries(active);

      // If active deliveries exist, set tab to 'active' automatically
      if (active.length > 0 && activeTab === 'requests') {
        setActiveTab('active');
      }

      // 5. Fetch Delivery History
      const hist = await fetchCourierHistory(client, user, historyFilter);
      setDeliveryHistory(hist);
    } catch (err) {
      console.warn('loadDashboardData notice:', err);
    } finally {
      setLoading(false);
    }
  }, [client, user, historyFilter]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Real-time Supabase Subscription
  useEffect(() => {
    if (!client) return;

    const channel = client
      .channel('delivery-dashboard-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'food_donations' }, () => {
        loadDashboardData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'deliveries' }, () => {
        loadDashboardData();
      })
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, [client, loadDashboardData]);

  // Derived Operational Stats
  const stats = useMemo(() => {
    return calculateCourierStats(deliveryHistory, activeDeliveries);
  }, [deliveryHistory, activeDeliveries]);

  // Active Mission (Selected or First active)
  const currentMission = activeDeliveries[0] || null;

  // Handle Accept Delivery
  const handleAcceptDelivery = async (donation) => {
    setBannerNotice('Claiming delivery mission...');
    const res = await acceptDeliveryRequest(client, user, partnerProfile, donation);

    if (res.success) {
      setBannerNotice(`Delivery accepted! Code: ${res.deliveryCode}. Real-time tracking enabled.`);
      await loadDashboardData();
      setActiveTab('active');
    } else {
      setBannerNotice(res.error || 'Could not accept delivery.');
    }
    setTimeout(() => setBannerNotice(''), 5000);
  };

  // Handle Reject Delivery
  const handleRejectDelivery = async (donationId) => {
    await rejectDeliveryRequest(client, user, donationId, 'Courier passed mission');
    setAvailableRequests(prev => prev.filter(r => r.id !== donationId));
    setBannerNotice('Delivery dismissed from your queue. Kept open for other partners.');
    setTimeout(() => setBannerNotice(''), 4000);
  };

  // Handle Advance Stage in Active Mission
  const handleAdvanceStage = async (newStage) => {
    if (!currentMission) return;
    setBannerNotice(`Advancing stage to: ${newStage}...`);

    const res = await advanceDeliveryStage(
      client,
      user,
      currentMission.delivery_id,
      currentMission.id,
      newStage,
      {
        donorId: currentMission.donor_id,
        ngoId: currentMission.claimed_by_ngo_id,
        donationTitle: currentMission.title,
        lat: currentCoords.lat,
        lng: currentCoords.lng,
      }
    );

    if (res.success) {
      // Trigger 5-min ETA alert if entering approaching stage
      if (newStage === 'approaching_dropoff') {
        await trigger5MinuteArrivalAlert(client, currentMission.claimed_by_ngo_id, 'Relief Shelter');
        setBannerNotice('5-Minute Arrival Alert sent to NGO shelter team.');
      } else if (newStage === 'heading_to_pickup') {
        await trigger5MinuteArrivalAlert(client, currentMission.donor_id, 'Kitchen Reception');
        setBannerNotice('ETA notification sent to restaurant kitchen.');
      }
      await loadDashboardData();
    }
  };

  // Simulation Timer Hook (Requirement 10)
  useEffect(() => {
    let timerId = null;
    if (isSimulationMode && simPlaying) {
      const stepIntervalMs = Math.max(800, 3200 / simSpeed);

      timerId = setInterval(() => {
        setSimStepIndex((prev) => {
          const next = prev + 1;
          if (next >= SIMULATION_WAYPOINTS.length) {
            setSimPlaying(false);
            return prev;
          }

          const wp = SIMULATION_WAYPOINTS[next];
          setCurrentCoords({ lat: wp.lat, lng: wp.lng });

          // Trigger simulated 5m alerts
          if (wp.is5MinRestAlert) {
            setBannerNotice('[DEMO] 5-minute kitchen arrival notification triggered.');
          } else if (wp.is5MinNgoAlert) {
            setBannerNotice('[DEMO] 5-minute shelter arrival notification triggered.');
          }

          return next;
        });
      }, stepIntervalMs);
    }

    return () => {
      if (timerId) clearInterval(timerId);
    };
  }, [isSimulationMode, simPlaying, simSpeed]);

  // Current simulation waypoint
  const currentSimWaypoint = SIMULATION_WAYPOINTS[simStepIndex] || SIMULATION_WAYPOINTS[0];

  // Coords for Map
  const mapCourierCoords = isSimulationMode
    ? { lat: currentSimWaypoint.lat, lng: currentSimWaypoint.lng }
    : currentCoords;

  const mapRestCoords = currentMission
    ? { lat: currentMission.lat || 18.5246, lng: currentMission.lng || 73.8415 }
    : { lat: 18.5246, lng: 73.8415 };

  const mapNgoCoords = currentMission
    ? { lat: currentMission.delivery_lat || 18.5173, lng: currentMission.delivery_lng || 73.8783 }
    : { lat: 18.5173, lng: 73.8783 };

  // Filtered History List
  const filteredHistory = useMemo(() => {
    return deliveryHistory.filter((item) => {
      const query = searchHistoryQuery.trim().toLowerCase();
      if (!query) return true;
      return (
        item.title?.toLowerCase().includes(query) ||
        item.donor_name?.toLowerCase().includes(query) ||
        item.claimed_by_ngo_name?.toLowerCase().includes(query) ||
        item.delivery_code?.toLowerCase().includes(query)
      );
    });
  }, [deliveryHistory, searchHistoryQuery]);

  return (
    <div className="delivery-dash-container">
      {/* 1. Header Row */}
      <div className="delivery-dash-header">
        <div>
          <h1 className="delivery-hero-title">Green Courier Logistics Terminal</h1>
          <p className="delivery-hero-subtitle">
            Zero-emission food rescue dispatch connecting commercial kitchens with verified Pune relief shelters.
          </p>
        </div>

        <div className="delivery-header-actions">
          {/* Availability Pill */}
          <button
            type="button"
            className="availability-switch-btn"
            onClick={() => setIsProfileModalOpen(true)}
            title="Click to change fleet availability"
          >
            <span className={`availability-indicator-dot ${partnerProfile?.availability_status || 'available'}`} />
            <span>
              {partnerProfile?.availability_status === 'available'
                ? 'On Duty &bull; Ready for Claims'
                : partnerProfile?.availability_status === 'paused'
                ? 'On Break &bull; Paused'
                : 'Standby &bull; Fleet Settings'}
            </span>
          </button>

          {/* Simulation Toggle */}
          <button
            type="button"
            className={`btn-sim-control ${isSimulationMode ? 'active' : ''}`}
            onClick={() => {
              setIsSimulationMode(!isSimulationMode);
              setSimPlaying(false);
              setSimStepIndex(0);
            }}
          >
            <Sparkles size={14} />
            <span>{isSimulationMode ? 'Exit Demo Sim' : 'Launch Demo Sim'}</span>
          </button>
        </div>
      </div>

      {/* Banner Notice */}
      {bannerNotice && (
        <div style={{
          marginBottom: '1.5rem',
          padding: '12px 18px',
          borderRadius: '12px',
          background: 'rgba(23, 76, 60, 0.08)',
          border: '1px solid rgba(23, 76, 60, 0.2)',
          color: '#174C3C',
          fontSize: '13px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
        }}>
          <Database size={16} />
          <span>{bannerNotice}</span>
        </div>
      )}

      {/* Demo Simulation Controls Panel (Requirement 10) */}
      {isSimulationMode && (
        <div className="simulation-mode-banner">
          <div className="sim-banner-info">
            <span className="sim-tag-pill">DEMO SIMULATION</span>
            <div>
              <strong style={{ fontSize: '13px', display: 'block' }}>
                Simulating Live Telemetry: {currentSimWaypoint.label}
              </strong>
              <small style={{ fontSize: '11px', color: '#557063' }}>
                Virtual testing route with milestone triggers &amp; 5m arrival alerts.
              </small>
            </div>
          </div>

          <div className="sim-banner-controls">
            <button
              type="button"
              className="btn-sim-control"
              onClick={() => setSimPlaying(!simPlaying)}
            >
              {simPlaying ? <Pause size={14} /> : <Play size={14} />}
              <span>{simPlaying ? 'Pause' : 'Resume'}</span>
            </button>

            <button
              type="button"
              className="btn-sim-control"
              onClick={() => {
                setSimStepIndex(0);
                setCurrentCoords({ lat: SIMULATION_WAYPOINTS[0].lat, lng: SIMULATION_WAYPOINTS[0].lng });
              }}
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>

            {/* Speed Multipliers */}
            {[1, 2, 4, 8].map((s) => (
              <button
                key={s}
                type="button"
                className={`btn-sim-control ${simSpeed === s ? 'active' : ''}`}
                onClick={() => setSimSpeed(s)}
                style={{ padding: '6px 9px' }}
              >
                <span>{s}x</span>
              </button>
            ))}

            {/* Jump Milestones */}
            <button
              type="button"
              className="btn-sim-control"
              onClick={() => {
                setSimStepIndex(3);
                setCurrentCoords({ lat: SIMULATION_WAYPOINTS[3].lat, lng: SIMULATION_WAYPOINTS[3].lng });
              }}
            >
              <span>Skip to Rest</span>
            </button>

            <button
              type="button"
              className="btn-sim-control"
              onClick={() => {
                setSimStepIndex(8);
                setCurrentCoords({ lat: SIMULATION_WAYPOINTS[8].lat, lng: SIMULATION_WAYPOINTS[8].lng });
              }}
            >
              <span>Skip to NGO</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. Operational Metrics Grid (Requirement 4 - Real DB Data) */}
      <div className="delivery-metrics-grid">
        <div className="delivery-metric-card">
          <div className="delivery-metric-icon-box emerald">
            <CheckCircle2 size={20} />
          </div>
          <div className="delivery-metric-info">
            <span className="delivery-metric-label">Rescues Completed</span>
            <strong className="delivery-metric-value">{stats.deliveriesCompleted}</strong>
            <span className="delivery-metric-subtext">Verified handovers</span>
          </div>
        </div>

        <div className="delivery-metric-card">
          <div className="delivery-metric-icon-box">
            <Navigation size={20} />
          </div>
          <div className="delivery-metric-info">
            <span className="delivery-metric-label">Active Missions</span>
            <strong className="delivery-metric-value">{stats.activeDeliveriesCount}</strong>
            <span className="delivery-metric-subtext">Currently en route</span>
          </div>
        </div>

        <div className="delivery-metric-card">
          <div className="delivery-metric-icon-box gold">
            <Clock size={20} />
          </div>
          <div className="delivery-metric-info">
            <span className="delivery-metric-label">Pending Requests</span>
            <strong className="delivery-metric-value">{availableRequests.length}</strong>
            <span className="delivery-metric-subtext">Awaiting courier claim</span>
          </div>
        </div>

        <div className="delivery-metric-card">
          <div className="delivery-metric-icon-box">
            <Award size={20} />
          </div>
          <div className="delivery-metric-info">
            <span className="delivery-metric-label">Meals Delivered</span>
            <strong className="delivery-metric-value">{stats.totalMealsDelivered.toLocaleString()}</strong>
            <span className="delivery-metric-subtext">Dignified portions</span>
          </div>
        </div>

        <div className="delivery-metric-card">
          <div className="delivery-metric-icon-box emerald">
            <BatteryCharging size={20} />
          </div>
          <div className="delivery-metric-info">
            <span className="delivery-metric-label">Carbon Avoided</span>
            <strong className="delivery-metric-value">{stats.carbonSavedKg} kg</strong>
            <span className="delivery-metric-subtext">EV route telemetry</span>
          </div>
        </div>
      </div>

      {/* 3. Navigation Tabs */}
      <div className="delivery-tabs-ribbon">
        <button
          type="button"
          className={`delivery-tab-btn ${activeTab === 'requests' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('requests')}
        >
          <span>Available Delivery Requests</span>
          <span className={`tab-badge-pill ${activeTab === 'requests' ? 'active' : ''}`}>
            {availableRequests.length}
          </span>
        </button>

        <button
          type="button"
          className={`delivery-tab-btn ${activeTab === 'active' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('active')}
        >
          <span>Active Mission &amp; Live Tracking</span>
          {activeDeliveries.length > 0 && (
            <span className="tab-badge-pill active">{activeDeliveries.length}</span>
          )}
        </button>

        <button
          type="button"
          className={`delivery-tab-btn ${activeTab === 'history' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <span>Delivery History</span>
          <span className="tab-badge-pill">{deliveryHistory.length}</span>
        </button>

        <button
          type="button"
          className={`delivery-tab-btn ${activeTab === 'profile' ? 'is-active' : ''}`}
          onClick={() => setIsProfileModalOpen(true)}
        >
          <SlidersHorizontal size={14} />
          <span>Fleet Profile &amp; Settings</span>
        </button>
      </div>

      {/* 4. TAB 1: Available Requests (Requirement 5 & 7) */}
      {activeTab === 'requests' && (
        <div>
          {/* Weather Telemetry Strip */}
          {weatherData && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#FAF9F2',
              padding: '10px 18px',
              borderRadius: '12px',
              border: '1px solid rgba(23, 76, 60, 0.1)',
              marginBottom: '1.5rem',
              fontSize: '13px',
              flexWrap: 'wrap',
              gap: '10px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CloudSun size={18} color="#D4AF37" />
                <span>Pune Met: <strong>{weatherData.condition}</strong> ({weatherData.temperatureC}°C, Humidity {weatherData.humidity}%)</span>
              </div>
              <div style={{ fontSize: '11px', color: '#557063' }}>
                Riding Conditions: <strong style={{ color: weatherData.isRainy ? '#D97706' : '#059669' }}>{weatherData.riskLevel}</strong> (Speed factor 100%)
              </div>
            </div>
          )}

          {availableRequests.length === 0 ? (
            <div className="empty-state-box">
              <div className="empty-state-icon">
                <Bike size={32} />
              </div>
              <h3>No Delivery Requests Right Now</h3>
              <p>
                When verified partner NGOs claim surplus meals from commercial kitchens in Pune, dispatch requests will appear here with feasibility scores.
              </p>
              <button
                type="button"
                className="btn-sim-control"
                onClick={() => {
                  setIsSimulationMode(true);
                  setActiveTab('active');
                }}
              >
                <span>Launch Interactive Demo Mission</span>
              </button>
            </div>
          ) : (
            <div className="requests-grid">
              {availableRequests.map((req) => {
                const f = req.feasibility;
                return (
                  <div key={req.id} className="request-card">
                    {/* Head */}
                    <div className="request-card-head">
                      <div className="request-title-area">
                        <span className="request-category-pill">{req.category || 'Surplus Meals'}</span>
                        <h3>{req.title}</h3>
                        <span style={{ fontSize: '12px', color: '#557063' }}>
                          Batch: <strong>{req.portions} Portions</strong> &bull; Code: {req.delivery_code || 'Pending'}
                        </span>
                      </div>

                      {/* Feasibility Score */}
                      <div className="feasibility-score-box">
                        <span className={`feasibility-score-number ${f.tierClass}`}>
                          {f.score}<small style={{ fontSize: '13px' }}>/100</small>
                        </span>
                        <span className={`feasibility-tier-label ${f.tierClass}`}>{f.tierLabel}</span>
                      </div>
                    </div>

                    {/* Route Stops */}
                    <div className="request-route-stops">
                      <div className="route-stop-item">
                        <span className="stop-marker-dot rest" />
                        <div className="stop-text-meta">
                          <strong>{req.restaurant_name}</strong>
                          <span>{req.restaurant_address} &bull; ~{f.etaPartnerToRestMins}m from you</span>
                        </div>
                      </div>

                      <div className="route-stop-item">
                        <span className="stop-marker-dot ngo" />
                        <div className="stop-text-meta">
                          <strong>{req.ngo_name}</strong>
                          <span>{req.ngo_address} &bull; ~{f.etaRestToNgoMins}m from kitchen</span>
                        </div>
                      </div>
                    </div>

                    {/* Freshness & Conditions Bar */}
                    <div className="request-conditions-bar">
                      <span className={`freshness-tag ${f.freshness.badgeColor}`}>
                        <Flame size={14} />
                        <span>{f.freshness.freshnessStatus} (~{f.freshness.headroomMinutes}m safe window)</span>
                      </span>

                      <span style={{ color: '#64748B' }}>
                        Total: <strong>{f.totalDistanceKm} km</strong> (~{f.totalTravelMins}m)
                      </span>
                    </div>

                    {/* Decision Factors */}
                    <ul style={{ paddingLeft: '1.2rem', margin: '0', fontSize: '12px', color: '#557063', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                      {f.factors.slice(0, 2).map((fac, idx) => (
                        <li key={idx}>{fac}</li>
                      ))}
                    </ul>

                    {/* Actions: Accept or Reject */}
                    <div className="request-actions-row">
                      <button
                        type="button"
                        className="btn-reject-delivery"
                        onClick={() => handleRejectDelivery(req.id)}
                      >
                        Pass
                      </button>

                      <button
                        type="button"
                        className="btn-accept-delivery"
                        onClick={() => handleAcceptDelivery(req)}
                      >
                        <Check size={16} />
                        <span>Accept Delivery Mission</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 5. TAB 2: Active Mission & Live Tracking (Requirements 8, 9 & 10) */}
      {activeTab === 'active' && (
        <div>
          {!currentMission && !isSimulationMode ? (
            <div className="empty-state-box">
              <div className="empty-state-icon">
                <Navigation size={32} />
              </div>
              <h3>No Active Mission Underway</h3>
              <p>
                Accept an available delivery request above, or launch Demo Simulation mode to experience live stage tracking, telemetry, and 5-minute arrival alerts.
              </p>
              <button
                type="button"
                className="btn-accept-delivery"
                style={{ maxWidth: '280px', margin: '0 auto' }}
                onClick={() => {
                  setIsSimulationMode(true);
                  setSimPlaying(true);
                }}
              >
                <Play size={16} />
                <span>Simulate Complete Rescue Route</span>
              </button>
            </div>
          ) : (
            <div className="active-mission-view">
              {/* Left Column: Mission Timeline & Stage Controls */}
              <div className="mission-left-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                  <div>
                    <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700, color: '#D4AF37' }}>
                      Active Dispatch #{currentMission?.delivery_code || 'FF-SIM-8841'}
                    </span>
                    <h2 style={{ fontSize: '1.4rem', fontFamily: 'Playfair Display, serif', margin: '4px 0 0' }}>
                      {currentMission?.title || 'Artisan Bakery & Fresh Surplus Batch'}
                    </h2>
                    <span style={{ fontSize: '13px', color: '#557063' }}>
                      {currentMission?.portions || 45} Meals &bull; {currentMission?.category || 'Bakery & Grains'}
                    </span>
                  </div>

                  <span style={{
                    padding: '4px 10px',
                    borderRadius: '20px',
                    background: 'rgba(23, 76, 60, 0.1)',
                    color: '#174C3C',
                    fontSize: '12px',
                    fontWeight: 700,
                  }}>
                    {isSimulationMode ? 'Simulated Telemetry' : 'Live Fleet Active'}
                  </span>
                </div>

                {/* 10-Stage Timeline Stepper */}
                <div className="timeline-stepper">
                  {DELIVERY_STAGES.map((st, idx) => {
                    const currentStageKey = isSimulationMode
                      ? currentSimWaypoint.stage
                      : (currentMission?.status || 'courier_assigned');

                    const currentStageIndex = DELIVERY_STAGES.findIndex(s => s.key === currentStageKey);
                    const isCompleted = idx < currentStageIndex;
                    const isActive = idx === currentStageIndex;

                    return (
                      <div key={st.key} className="timeline-step-item">
                        {idx < DELIVERY_STAGES.length - 1 && (
                          <div className={`timeline-step-line ${isCompleted ? 'completed' : ''}`} />
                        )}

                        <div className={`step-node-bubble ${isActive ? 'active' : isCompleted ? 'completed' : ''}`}>
                          {isCompleted ? <Check size={14} /> : st.step}
                        </div>

                        <div className="step-content">
                          <strong style={{ color: isActive ? '#174C3C' : isCompleted ? '#2D6A4F' : '#64748B' }}>
                            {st.label}
                          </strong>
                          <small>
                            {isActive ? 'Current Active Milestone' : isCompleted ? 'Verified' : 'Pending'}
                          </small>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Next Stage Progression Button */}
                <div style={{ marginTop: '1.5rem', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-accept-delivery"
                    onClick={() => {
                      const currentKey = currentMission?.status || 'courier_assigned';
                      const currIdx = DELIVERY_STAGES.findIndex(s => s.key === currentKey);
                      const nextStage = DELIVERY_STAGES[currIdx + 1];

                      if (nextStage?.key === 'handover_confirmed' || nextStage?.key === 'delivered') {
                        setHandoverModalItem(currentMission);
                      } else if (nextStage) {
                        handleAdvanceStage(nextStage.key);
                      }
                    }}
                  >
                    <ArrowRight size={16} />
                    <span>Advance to Next Delivery Stage</span>
                  </button>

                  <button
                    type="button"
                    className="btn-reject-delivery"
                    onClick={() => setHandoverModalItem(currentMission || { id: 'sim-donation', title: 'Simulated Batch', portions: 45 })}
                  >
                    <CheckCircle2 size={16} />
                    <span>Complete Handover</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Live Leaflet Route Map */}
              <div>
                <DeliveryLiveMap
                  courierCoords={mapCourierCoords}
                  restaurantCoords={mapRestCoords}
                  ngoCoords={mapNgoCoords}
                  restaurantName={currentMission?.donor_name || 'Vaishali Restaurant'}
                  ngoName={currentMission?.claimed_by_ngo_name || 'Hope Harbor Shelter'}
                  currentStage={isSimulationMode ? currentSimWaypoint.stage : currentMission?.status}
                  isSimulation={isSimulationMode}
                  height="440px"
                />

                {/* Telemetry Stats Card */}
                <div style={{
                  marginTop: '1rem',
                  background: '#FAF9F2',
                  padding: '1rem 1.4rem',
                  borderRadius: '14px',
                  border: '1px solid rgba(23, 76, 60, 0.12)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '13px',
                }}>
                  <div>
                    <span style={{ fontSize: '11px', color: '#64748B', display: 'block' }}>Rider Location</span>
                    <strong>{mapCourierCoords.lat.toFixed(4)}, {mapCourierCoords.lng.toFixed(4)}</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '11px', color: '#64748B', display: 'block' }}>Thermal Seal</span>
                    <strong style={{ color: '#059669' }}>Verified (&lt; 4°C / &gt; 65°C)</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '11px', color: '#64748B', display: 'block' }}>ETA to Destination</span>
                    <strong>~12 mins</strong>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 6. TAB 3: Delivery History (Requirement 15) */}
      {activeTab === 'history' && (
        <div>
          {/* History Search & Filters */}
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '260px', position: 'relative' }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#64748B' }} />
              <input
                type="text"
                value={searchHistoryQuery}
                onChange={(e) => setSearchHistoryQuery(e.target.value)}
                placeholder="Search history by donor, shelter, or code..."
                style={{
                  width: '100%',
                  padding: '10px 14px 10px 36px',
                  borderRadius: '10px',
                  border: '1px solid #CBD5E1',
                  fontSize: '13px',
                  background: '#FFFFFF',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              {['all', 'completed', 'cancelled'].map((flt) => (
                <button
                  key={flt}
                  type="button"
                  className={`btn-sim-control ${historyFilter === flt ? 'active' : ''}`}
                  onClick={() => setHistoryFilter(flt)}
                >
                  <span style={{ textTransform: 'capitalize' }}>{flt}</span>
                </button>
              ))}
            </div>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="empty-state-box">
              <div className="empty-state-icon">
                <Clock size={32} />
              </div>
              <h3>No Delivery Records in History</h3>
              <p>
                When you accept, transport, and complete food rescue missions for Pune shelters, your immutable delivery receipts will appear here.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {filteredHistory.map((item) => (
                <div
                  key={item.id}
                  style={{
                    background: '#FAF9F2',
                    border: '1px solid rgba(23, 76, 60, 0.12)',
                    borderRadius: '14px',
                    padding: '14px 18px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                  }}
                >
                  <div>
                    <strong style={{ fontSize: '15px', color: '#174C3C', display: 'block' }}>{item.title}</strong>
                    <span style={{ fontSize: '12px', color: '#64748B' }}>
                      From: <strong>{item.donor_name || 'Partner Kitchen'}</strong> &rarr; To: <strong>{item.claimed_by_ngo_name || 'Shelter'}</strong>
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <div style={{ textAlign: 'right', fontSize: '12px' }}>
                      <span style={{ color: '#557063', display: 'block' }}>{item.portions || 30} Meals</span>
                      <small style={{ color: '#94A3B8' }}>{new Date(item.created_at || Date.now()).toLocaleDateString()}</small>
                    </div>

                    <span style={{
                      padding: '4px 12px',
                      borderRadius: '20px',
                      fontSize: '11px',
                      fontWeight: 700,
                      background: item.status === 'delivered' || item.status === 'completed' ? '#D1FAE5' : '#FEE2E2',
                      color: item.status === 'delivered' || item.status === 'completed' ? '#065F46' : '#991B1B',
                    }}>
                      {item.status === 'delivered' || item.status === 'completed' ? 'Delivered' : 'Cancelled'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <DeliveryProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        partnerProfile={partnerProfile}
        client={client}
        user={user}
        onProfileUpdated={(updated) => {
          setPartnerProfile(updated);
          loadDashboardData();
        }}
      />

      <DeliveryHandoverModal
        isOpen={Boolean(handoverModalItem)}
        onClose={() => setHandoverModalItem(null)}
        deliveryItem={handoverModalItem}
        client={client}
        user={user}
        userRole="courier"
        onHandoverCompleted={() => {
          setBannerNotice('Delivery successfully completed! Rescue record archived.');
          loadDashboardData();
          setActiveTab('history');
        }}
      />
    </div>
  );
}
