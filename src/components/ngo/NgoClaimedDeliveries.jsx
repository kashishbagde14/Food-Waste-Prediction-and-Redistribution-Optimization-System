import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  PackageCheck,
  Truck,
  Clock,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Phone,
  ShieldCheck,
  RotateCcw,
  ExternalLink,
  ChevronRight,
  Info,
  X,
  Compass,
  Radio,
  Sparkles,
  Utensils,
  Building2,
  Check,
  AlertCircle,
  Calendar,
  UserCheck,
  Navigation,
  FileText,
  Eye,
  Thermometer,
  BatteryCharging
} from 'lucide-react';
import { getFoodImage } from '../restaurant/ExpiringFoodDeck';
import {
  fetchNgoAllDeliveries,
  updateDeliveryStatus,
  schedulePickup,
  assignCourier,
  confirmDeliveryReceipt,
  cancelClaim,
  calculateActiveDeliveryStats,
  WORKFLOW_STAGES,
  PUNE_VERIFIED_COURIERS
} from '../../lib/deliveryHistoryService';
import { useCinematicReveal } from '../../lib/useCinematicMotion';
import './NgoClaimedDeliveries.css';

export default function NgoClaimedDeliveries({
  client,
  user,
  profile,
  onDeliveryCompleted,
  onNavigateTab,
}) {
  const [loading, setLoading] = useState(true);
  const [deliveries, setDeliveries] = useState([]);
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'awaiting', 'pickups', 'active', 'delivered'

  // Cinematic reveal on the deliveries list
  const deliveriesListRef = useCinematicReveal({ selector: '.active-deliv-card', stagger: 0.07, duration: 0.85, y: 16 });

  // Modals state
  const [detailsModalItem, setDetailsModalItem] = useState(null);
  const [trackingModalItem, setTrackingModalItem] = useState(null);
  const [scheduleModalItem, setScheduleModalItem] = useState(null);
  const [assignModalItem, setAssignModalItem] = useState(null);
  const [confirmModalItem, setConfirmModalItem] = useState(null);
  const [cancelModalItem, setCancelModalItem] = useState(null);

  // Form states for modals
  const [pickupDate, setPickupDate] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [selectedCourierId, setSelectedCourierId] = useState(PUNE_VERIFIED_COURIERS[0]?.id);
  const [receivedPortions, setReceivedPortions] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);
  const [notification, setNotification] = useState(null);

  // Load All Deliveries (Active + Delivered) from Supabase
  const loadDeliveries = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchNgoAllDeliveries(client, user);
      setDeliveries(data);
    } catch (err) {
      console.warn('loadDeliveries notice:', err);
    } finally {
      setLoading(false);
    }
  }, [client, user]);

  useEffect(() => {
    loadDeliveries();
  }, [loadDeliveries]);

  // Real-time Supabase subscription
  useEffect(() => {
    if (!client) return;

    const channel = client
      .channel('claimed-deliveries-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'food_donations' },
        () => {
          loadDeliveries();
        }
      )
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, [client, loadDeliveries]);

  // Calculate 6 Summary Stats strictly per user specification
  const stats = useMemo(() => {
    return calculateActiveDeliveryStats(deliveries);
  }, [deliveries]);

  // 5 Filter Tabs logic
  const filteredDeliveries = useMemo(() => {
    if (activeTab === 'all') {
      return deliveries;
    }
    if (activeTab === 'awaiting') {
      return deliveries.filter((d) =>
        ['claim_submitted', 'awaiting_confirmation', 'matched'].includes(String(d.status || '').toLowerCase())
      );
    }
    if (activeTab === 'pickups') {
      return deliveries.filter((d) =>
        ['confirmed', 'pickup_scheduling', 'pickup_scheduled'].includes(String(d.status || '').toLowerCase())
      );
    }
    if (activeTab === 'active') {
      return deliveries.filter((d) =>
        ['courier_assigned', 'assigned', 'courier_dispatched', 'picked_up', 'in_transit'].includes(
          String(d.status || '').toLowerCase()
        )
      );
    }
    if (activeTab === 'delivered') {
      return deliveries.filter((d) =>
        ['delivered', 'completed', 'collected'].includes(String(d.status || '').toLowerCase())
      );
    }
    return deliveries;
  }, [deliveries, activeTab]);

  // Map status to 10-step progress number (1-10)
  const getWorkflowStepNumber = (status) => {
    const s = String(status || '').toLowerCase().trim();
    if (['delivered', 'completed', 'collected'].includes(s)) return 10;
    if (s === 'in_transit') return 9;
    if (s === 'picked_up') return 8;
    if (s === 'courier_dispatched') return 7;
    if (['courier_assigned', 'assigned'].includes(s)) return 6;
    if (s === 'pickup_scheduled') return 5;
    if (s === 'pickup_scheduling') return 4;
    if (s === 'confirmed') return 3;
    if (s === 'awaiting_confirmation') return 2;
    return 1; // claim_submitted or matched
  };

  // Status Badge UI configuration
  const getStatusBadge = (status) => {
    const s = String(status || '').toLowerCase().trim();
    if (['delivered', 'completed', 'collected'].includes(s)) {
      return { label: 'Delivered', className: 'status-delivered', icon: CheckCircle2 };
    }
    if (['picked_up', 'in_transit'].includes(s)) {
      return { label: 'In Transit', className: 'status-in_transit', icon: Truck };
    }
    if (['courier_dispatched'].includes(s)) {
      return { label: 'Courier Dispatched', className: 'status-courier_dispatched', icon: Compass };
    }
    if (['courier_assigned', 'assigned'].includes(s)) {
      return { label: 'Courier Assigned', className: 'status-courier_assigned', icon: UserCheck };
    }
    if (['pickup_scheduled'].includes(s)) {
      return { label: 'Pickup Scheduled', className: 'status-pickup_scheduled', icon: Calendar };
    }
    if (['confirmed', 'pickup_scheduling'].includes(s)) {
      return { label: 'Confirmed by Restaurant', className: 'status-confirmed', icon: CheckCircle2 };
    }
    if (['cancelled', 'claim_cancelled'].includes(s)) {
      return { label: 'Claim Cancelled', className: 'status-cancelled', icon: AlertTriangle };
    }
    if (['rejected', 'claim_rejected'].includes(s)) {
      return { label: 'Claim Rejected', className: 'status-cancelled', icon: AlertTriangle };
    }
    return { label: 'Awaiting Restaurant Confirmation', className: 'status-awaiting', icon: Clock };
  };

  // Handler: Schedule Pickup Date & Time
  const handleSchedulePickup = async (e) => {
    e.preventDefault();
    if (!scheduleModalItem) return;
    setSubmittingAction(true);

    try {
      const scheduledDateTime = `${pickupDate || 'Today'} at ${pickupTime || '04:00 PM'}`;
      const res = await schedulePickup(client, user, scheduleModalItem.id, scheduledDateTime);

      if (res.success) {
        setDeliveries((prev) =>
          prev.map((d) =>
            d.id === scheduleModalItem.id
              ? {
                  ...d,
                  status: 'pickup_scheduled',
                  pickup_scheduled: scheduledDateTime,
                  pickup_scheduled_at: new Date().toISOString(),
                }
              : d
          )
        );
        setNotification({
          type: 'success',
          title: 'Pickup Scheduled Successfully',
          message: `Pickup for ${scheduleModalItem.title} scheduled for ${scheduledDateTime}.`,
        });
        setScheduleModalItem(null);
      } else {
        throw new Error(res.error || 'Failed to schedule pickup');
      }
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Scheduling Failed',
        message: err.message,
      });
    } finally {
      setSubmittingAction(false);
    }
  };

  // Handler: Assign Courier
  const handleAssignCourier = async (e) => {
    e.preventDefault();
    if (!assignModalItem) return;
    setSubmittingAction(true);

    const courier = PUNE_VERIFIED_COURIERS.find((c) => c.id === selectedCourierId) || PUNE_VERIFIED_COURIERS[0];

    try {
      const res = await assignCourier(client, user, assignModalItem.id, courier);

      if (res.success) {
        setDeliveries((prev) =>
          prev.map((d) =>
            d.id === assignModalItem.id
              ? {
                  ...d,
                  status: 'courier_assigned',
                  courier: {
                    name: courier.name,
                    phone: courier.phone,
                    vehicle: courier.vehicle,
                    temperature_verified: courier.temperature_verified,
                    rating: courier.rating,
                    battery: courier.battery,
                  },
                }
              : d
          )
        );
        setNotification({
          type: 'success',
          title: 'Courier Assigned',
          message: `${courier.name} (${courier.vehicle}) assigned to delivery batch.`,
        });
        setAssignModalItem(null);
      } else {
        throw new Error(res.error || 'Failed to assign courier');
      }
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Assignment Failed',
        message: err.message,
      });
    } finally {
      setSubmittingAction(false);
    }
  };

  // Handler: Confirm Food Received
  const handleConfirmReceived = async () => {
    if (!confirmModalItem) return;
    setSubmittingAction(true);

    try {
      const portions = Number(receivedPortions) || confirmModalItem.portions;
      const res = await confirmDeliveryReceipt(client, user, confirmModalItem.id, portions);

      if (res.success) {
        // Update local state to delivered
        setDeliveries((prev) =>
          prev.map((d) =>
            d.id === confirmModalItem.id
              ? { ...d, status: 'delivered', delivered_at: new Date().toISOString() }
              : d
          )
        );
        setNotification({
          type: 'success',
          title: 'Food Donation Safely Received!',
          message: `${portions} portions from ${confirmModalItem.donor_name} marked as delivered. Record has been added to Rescue History.`,
        });

        if (onDeliveryCompleted) {
          onDeliveryCompleted({ ...confirmModalItem, portions });
        }
        setConfirmModalItem(null);
      } else {
        throw new Error(res.error || 'Could not update delivery status.');
      }
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Confirmation Error',
        message: err.message,
      });
    } finally {
      setSubmittingAction(false);
    }
  };

  // Handler: Cancel Active Claim
  const handleCancelClaim = async () => {
    if (!cancelModalItem) return;
    setSubmittingAction(true);

    try {
      const res = await cancelClaim(
        client,
        user,
        cancelModalItem.id,
        cancelReason || 'Cancelled by shelter operations'
      );

      if (res.success) {
        setDeliveries((prev) => prev.filter((d) => d.id !== cancelModalItem.id));
        setNotification({
          type: 'info',
          title: 'Claim Cancelled',
          message: `Claim for ${cancelModalItem.title} cancelled and archived in Rescue History.`,
        });
        setCancelModalItem(null);
        setCancelReason('');
      } else {
        throw new Error(res.error || 'Failed to cancel claim.');
      }
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Cancellation Notice',
        message: err.message,
      });
    } finally {
      setSubmittingAction(false);
    }
  };

  // Format Date & Time cleanly
  const formatDateTime = (isoString) => {
    if (!isoString) return 'Pending';
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString('en-IN', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return String(isoString);
    }
  };

  return (
    <div className="ngo-claimed-deliveries-container">
      {/* 1. DASHBOARD OVERVIEW & SUMMARY STATISTICS */}
      <div className="deliv-header-card">
        <div className="deliv-header-top-row">
          <div>
            <div className="deliv-title-pill">
              <Truck size={14} />
              <span>Operational Logistics &bull; In-Flight Dispatches</span>
            </div>
            <h2 className="deliv-main-heading">Claimed Deliveries Management</h2>
            <p className="deliv-sub-heading">
              Manage claimed food donations in real time from claim submission through kitchen confirmation, EV courier dispatch, transit, and shelter receipt.
            </p>
          </div>

          <div className="deliv-live-sync-pill">
            <span className="live-pulse-dot" />
            <span>Pune Relief Grid Telemetry Active</span>
          </div>
        </div>

        {/* Top 6 Summary Cards matching user requirements */}
        <div className="deliv-stats-grid">
          {/* Card 1: Total Active Claims */}
          <div className="deliv-stat-card">
            <div className="deliv-stat-icon-wrap active">
              <PackageCheck size={18} />
            </div>
            <div>
              <span className="deliv-stat-num">{stats.totalActive}</span>
              <span className="deliv-stat-lbl">Total Active Claims</span>
            </div>
          </div>

          {/* Card 2: Awaiting Restaurant Confirmation */}
          <div className="deliv-stat-card">
            <div className="deliv-stat-icon-wrap awaiting">
              <Clock size={18} />
            </div>
            <div>
              <span className="deliv-stat-num">{stats.awaitingConfirmation}</span>
              <span className="deliv-stat-lbl">Awaiting Confirmation</span>
            </div>
          </div>

          {/* Card 3: Pickup Scheduled */}
          <div className="deliv-stat-card">
            <div className="deliv-stat-icon-wrap scheduled">
              <Calendar size={18} />
            </div>
            <div>
              <span className="deliv-stat-num">{stats.pickupScheduled}</span>
              <span className="deliv-stat-lbl">Pickup Scheduled</span>
            </div>
          </div>

          {/* Card 4: Courier Assigned */}
          <div className="deliv-stat-card">
            <div className="deliv-stat-icon-wrap dispatched">
              <UserCheck size={18} />
            </div>
            <div>
              <span className="deliv-stat-num">{stats.courierAssigned}</span>
              <span className="deliv-stat-lbl">Courier Assigned</span>
            </div>
          </div>

          {/* Card 5: In Transit */}
          <div className="deliv-stat-card">
            <div className="deliv-stat-icon-wrap transit">
              <Truck size={18} />
            </div>
            <div>
              <span className="deliv-stat-num">{stats.inTransit}</span>
              <span className="deliv-stat-lbl">In Transit</span>
            </div>
          </div>

          {/* Card 6: Successfully Delivered */}
          <div className="deliv-stat-card">
            <div className="deliv-stat-icon-wrap delivered">
              <CheckCircle2 size={18} />
            </div>
            <div>
              <span className="deliv-stat-num">{stats.successfullyDelivered}</span>
              <span className="deliv-stat-lbl">Successfully Delivered</span>
            </div>
          </div>
        </div>
      </div>

      {/* FEEDBACK / NOTIFICATION BANNER */}
      {notification && (
        <div className={`ngo-feedback-banner ${notification.type}`}>
          {notification.type === 'success' ? (
            <CheckCircle2 size={18} />
          ) : (
            <AlertCircle size={18} />
          )}
          <div>
            <strong>{notification.title}</strong>
            <p style={{ margin: '2px 0 0', fontSize: '0.84rem' }}>{notification.message}</p>
          </div>
          <button
            type="button"
            className="feedback-close"
            onClick={() => setNotification(null)}
          >
            &times;
          </button>
        </div>
      )}

      {/* 2. DELIVERY MANAGEMENT TABS (5 Specific Tabs) */}
      <div className="deliv-filter-bar">
        <div className="deliv-status-tabs" role="tablist">
          {/* Tab A: All Deliveries */}
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'all'}
            className={`btn-deliv-tab ${activeTab === 'all' ? 'active' : ''}`}
            onClick={() => setActiveTab('all')}
          >
            <span>All Deliveries</span>
            <span className="deliv-tab-count">{deliveries.length}</span>
          </button>

          {/* Tab B: Awaiting Confirmation */}
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'awaiting'}
            className={`btn-deliv-tab ${activeTab === 'awaiting' ? 'active' : ''}`}
            onClick={() => setActiveTab('awaiting')}
          >
            <Clock size={13} />
            <span>Awaiting Confirmation</span>
            <span className="deliv-tab-count">{stats.awaitingConfirmation}</span>
          </button>

          {/* Tab C: Upcoming Pickups */}
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pickups'}
            className={`btn-deliv-tab ${activeTab === 'pickups' ? 'active' : ''}`}
            onClick={() => setActiveTab('pickups')}
          >
            <Calendar size={13} />
            <span>Upcoming Pickups</span>
            <span className="deliv-tab-count">{stats.pickupScheduled}</span>
          </button>

          {/* Tab D: Active Deliveries */}
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'active'}
            className={`btn-deliv-tab ${activeTab === 'active' ? 'active' : ''}`}
            onClick={() => setActiveTab('active')}
          >
            <Truck size={13} />
            <span>Active Deliveries</span>
            <span className="deliv-tab-count">{stats.courierAssigned + stats.inTransit}</span>
          </button>

          {/* Tab E: Delivered */}
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'delivered'}
            className={`btn-deliv-tab ${activeTab === 'delivered' ? 'active' : ''}`}
            onClick={() => setActiveTab('delivered')}
          >
            <CheckCircle2 size={13} />
            <span>Delivered</span>
            <span className="deliv-tab-count">{stats.successfullyDelivered}</span>
          </button>
        </div>
      </div>

      {/* 3. DELIVERIES CARDS STACK */}
      {loading ? (
        <div className="matching-loading-card">
          <div className="btn-spinner" style={{ width: 28, height: 28, borderColor: '#174C3C', borderRightColor: 'transparent' }} />
          <p style={{ marginTop: 12, color: '#174C3C', fontWeight: 600 }}>Loading active delivery dispatches...</p>
        </div>
      ) : filteredDeliveries.length > 0 ? (
        <div className="deliv-cards-stack" ref={deliveriesListRef}>
          {filteredDeliveries.map((item) => {
            const statusInfo = getStatusBadge(item.status);
            const stepNum = getWorkflowStepNumber(item.status);
            const foodImg = getFoodImage(item.category, item.image_url);
            const isDelivered = ['delivered', 'completed', 'collected'].includes(String(item.status || '').toLowerCase());
            const isConfirmed = ['confirmed', 'pickup_scheduling'].includes(String(item.status || '').toLowerCase());
            const isScheduledWithoutCourier = item.status === 'pickup_scheduled' && !item.courier?.name;

            return (
              <div key={item.id} className="active-deliv-card">
                {/* Top Row: Donor Restaurant & Status Badge */}
                <div className="deliv-card-top-row">
                  <div className="deliv-donor-info-col">
                    <div className="deliv-restaurant-avatar">
                      <Building2 size={24} />
                    </div>
                    <div className="deliv-donor-text">
                      <h3>{item.donor_name}</h3>
                      <div className="deliv-loc-row">
                        <MapPin size={13} />
                        <span>{item.pickup_address}</span>
                      </div>
                    </div>
                  </div>

                  <div className={`deliv-status-pill ${statusInfo.className}`}>
                    <statusInfo.icon size={13} />
                    <span>{statusInfo.label}</span>
                  </div>
                </div>

                {/* 10-Step Visual Workflow Progress Bar */}
                <div className="deliv-workflow-strip">
                  {[
                    { step: 1, label: 'Submitted' },
                    { step: 3, label: 'Confirmed' },
                    { step: 5, label: 'Scheduled' },
                    { step: 7, label: 'Dispatched' },
                    { step: 9, label: 'In Transit' },
                    { step: 10, label: 'Delivered' },
                  ].map((st, idx) => {
                    const isDone = stepNum >= st.step;
                    const isCurrent = stepNum === st.step || (stepNum > st.step && (idx === 5 || stepNum < [1,3,5,7,9,10][idx + 1]));

                    return (
                      <React.Fragment key={st.step}>
                        <div
                          className={`workflow-step-node ${isCurrent ? 'active' : isDone ? 'complete' : ''}`}
                        >
                          <div className="node-icon-circle">
                            {isDone && !isCurrent ? (
                              <Check size={11} />
                            ) : (
                              <span>{idx + 1}</span>
                            )}
                          </div>
                          <span className="step-label-text">{st.label}</span>
                        </div>
                        {idx < 5 && (
                          <div
                            className={`step-connector-line ${stepNum >= [1,3,5,7,9,10][idx + 1] ? 'complete' : ''}`}
                          />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>

                {/* Middle Grid: Food Details & Courier Details */}
                <div className="deliv-card-middle-grid">
                  {/* Food Item Box */}
                  <div className="deliv-food-box">
                    <img
                      src={foodImg}
                      alt={item.title}
                      className="deliv-food-img"
                      loading="lazy"
                    />
                    <div className="deliv-food-text">
                      <h4>{item.title}</h4>
                      <div className="deliv-food-meta-row">
                        <span className="deliv-meta-tag category">{item.category}</span>
                        <span className="deliv-meta-tag portions">
                          <strong>{item.portions}</strong> {item.unit || 'meals'} ({item.weight_kg} kg)
                        </span>
                      </div>
                      <div className="deliv-timestamps-row">
                        <div className="deliv-time-item">
                          <span className="time-lbl">Claimed:</span>
                          <span className="time-val">{formatDateTime(item.claim_date)}</span>
                        </div>
                        <div className="deliv-time-item">
                          <span className="time-lbl">Scheduled:</span>
                          <span className="time-val">{item.pickup_scheduled || 'Pending confirmation'}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Courier Card Box */}
                  <div className="deliv-courier-box">
                    {item.courier?.name ? (
                      <>
                        <div className="deliv-courier-info">
                          <div className="courier-bike-avatar">
                            <Truck size={18} />
                          </div>
                          <div className="courier-text-col">
                            <div className="courier-title-line">
                              <strong>{item.courier.name}</strong>
                              <span className="courier-rating-tag">★ {item.courier.rating || '4.9'}</span>
                            </div>
                            <small>{item.courier.vehicle || 'Ather 450X Green EV'}</small>
                            <span className="courier-temp-pill">
                              <Thermometer size={11} />
                              <span>{item.courier.temperature_verified || 'Insulated thermal container'}</span>
                            </span>
                          </div>
                        </div>

                        <a
                          href={`tel:${item.courier.phone || '+919822012345'}`}
                          className="btn-call-courier"
                          title="Call Assigned Delivery Partner"
                        >
                          <Phone size={12} />
                          <span>Call Courier ({item.courier.phone})</span>
                        </a>
                      </>
                    ) : (
                      <div className="courier-unassigned-card">
                        <div className="unassigned-icon-wrap">
                          <Clock size={16} />
                        </div>
                        <div>
                          <strong>Courier Not Yet Assigned</strong>
                          <p style={{ margin: '2px 0 0', fontSize: '0.76rem', color: '#6B7280' }}>
                            {isConfirmed
                              ? 'Schedule pickup first to assign EV rider'
                              : 'Waiting for kitchen confirmation'}
                          </p>
                        </div>
                        {item.status === 'pickup_scheduled' && (
                          <button
                            type="button"
                            className="btn-assign-courier-quick"
                            onClick={() => setAssignModalItem(item)}
                          >
                            <UserCheck size={12} />
                            <span>Assign Courier</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions Row */}
                <div className="deliv-card-actions-row">
                  <div className="deliv-actions-left">
                    {/* View Details */}
                    <button
                      type="button"
                      className="btn-deliv-action view-details"
                      onClick={() => setDetailsModalItem(item)}
                    >
                      <Eye size={14} />
                      <span>View Details</span>
                    </button>

                    {/* Track Delivery */}
                    <button
                      type="button"
                      className="btn-deliv-action track"
                      onClick={() => setTrackingModalItem(item)}
                    >
                      <Compass size={14} />
                      <span>Track Delivery</span>
                    </button>

                    {/* View on Map */}
                    <button
                      type="button"
                      className="btn-deliv-action map-view"
                      onClick={() => {
                        if (onNavigateTab) {
                          onNavigateTab('pune-network');
                        }
                      }}
                      title="View restaurant and relief route on Pune Rescue Grid"
                    >
                      <Navigation size={14} />
                      <span>View on Map</span>
                    </button>

                    {/* Contact Restaurant */}
                    <a
                      href={`tel:${item.donor_phone || '+912025531244'}`}
                      className="btn-deliv-action contact-donor"
                      title="Call Donor Restaurant Kitchen"
                    >
                      <Phone size={14} />
                      <span>Contact Restaurant</span>
                    </a>
                  </div>

                  <div className="deliv-actions-right">
                    {/* Contextual Action: Schedule Pickup */}
                    {isConfirmed && (
                      <button
                        type="button"
                        className="btn-deliv-action schedule-action"
                        onClick={() => {
                          setScheduleModalItem(item);
                          setPickupDate('Today');
                          setPickupTime('04:30 PM');
                        }}
                      >
                        <Calendar size={14} />
                        <span>Schedule Pickup</span>
                      </button>
                    )}

                    {/* Contextual Action: Assign Courier */}
                    {isScheduledWithoutCourier && (
                      <button
                        type="button"
                        className="btn-deliv-action assign-action"
                        onClick={() => setAssignModalItem(item)}
                      >
                        <UserCheck size={14} />
                        <span>Assign Courier</span>
                      </button>
                    )}

                    {/* Contextual Action: Confirm Food Received */}
                    {!isDelivered && (
                      <button
                        type="button"
                        className="btn-deliv-action confirm-received"
                        onClick={() => {
                          setConfirmModalItem(item);
                          setReceivedPortions(item.portions);
                        }}
                      >
                        <CheckCircle2 size={15} />
                        <span>Confirm Food Received</span>
                      </button>
                    )}

                    {/* Cancel Claim button (only if not already delivered) */}
                    {!isDelivered && (
                      <button
                        type="button"
                        className="btn-deliv-action cancel-claim"
                        onClick={() => setCancelModalItem(item)}
                      >
                        <span>Cancel Claim</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="matching-empty-state-card">
          <div className="empty-state-icon-box">
            <PackageCheck size={32} />
          </div>
          <h3 className="empty-title">No Deliveries in this Tab</h3>
          <p className="empty-sub">
            There are currently no deliveries matching the <strong>{activeTab.replace('_', ' ')}</strong> view. Claim fresh surplus food in <strong>Smart Matching</strong> to initiate new delivery workflows.
          </p>
          <button
            type="button"
            className="btn-ngo-primary"
            onClick={() => onNavigateTab && onNavigateTab('matching')}
          >
            <Sparkles size={15} />
            <span>Browse Smart Matching Recommendations</span>
          </button>
        </div>
      )}

      {/* 4. MODAL: CLAIM DETAILS & 10-STEP TIMELINE */}
      {detailsModalItem && (
        <div className="ngo-modal-backdrop" onClick={() => setDetailsModalItem(null)}>
          <div
            className="ngo-modal-window details-modal-window"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ngo-modal-head">
              <div className="modal-head-title">
                <FileText size={18} className="sparkle-gold" />
                <h3>Claim & Delivery Dispatch Details</h3>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setDetailsModalItem(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="ngo-modal-body">
              {/* Batch Code Banner */}
              <div className="details-header-banner">
                <div>
                  <span className="details-batch-pill">Batch Code: {detailsModalItem.delivery_code}</span>
                  <h4 style={{ margin: '6px 0 2px', fontSize: '1.15rem', color: '#174C3C' }}>
                    {detailsModalItem.title}
                  </h4>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: '#556B5D' }}>
                    Donated by <strong>{detailsModalItem.donor_name}</strong> &bull; {detailsModalItem.category}
                  </p>
                </div>
                <div className={`deliv-status-pill ${getStatusBadge(detailsModalItem.status).className}`}>
                  <span>{getStatusBadge(detailsModalItem.status).label}</span>
                </div>
              </div>

              {/* 3-Column Info Overview */}
              <div className="details-grid-overview">
                <div className="details-info-card">
                  <h5>Donor Restaurant</h5>
                  <p><strong>{detailsModalItem.donor_name}</strong></p>
                  <p className="sub-text">{detailsModalItem.pickup_address}</p>
                  <a href={`tel:${detailsModalItem.donor_phone}`} className="phone-link">
                    <Phone size={11} /> {detailsModalItem.donor_phone}
                  </a>
                </div>

                <div className="details-info-card">
                  <h5>Food Package</h5>
                  <p><strong>{detailsModalItem.portions} meals</strong> ({detailsModalItem.weight_kg} kg)</p>
                  <p className="sub-text">Category: {detailsModalItem.category}</p>
                  <span className="badge-hygiene">Hygiene & Quality Certified</span>
                </div>

                <div className="details-info-card">
                  <h5>Destination Shelter</h5>
                  <p><strong>{profile?.organization_name || 'Hope Harbor Community Shelter'}</strong></p>
                  <p className="sub-text">{detailsModalItem.destination_address}</p>
                  <p className="sub-text">Delivery Contact: {profile?.contact_phone || '+91 98220 77889'}</p>
                </div>
              </div>

              {/* 10-Step Timeline History */}
              <div className="details-timeline-section">
                <h5 className="timeline-title">Complete 10-Step Delivery Workflow Timeline</h5>
                <div className="timeline-steps-container">
                  {WORKFLOW_STAGES.map((st) => {
                    const currentStep = getWorkflowStepNumber(detailsModalItem.status);
                    const isDone = currentStep >= st.step;
                    const isCurrent = currentStep === st.step;

                    return (
                      <div
                        key={st.key}
                        className={`timeline-step-row ${isCurrent ? 'current' : isDone ? 'done' : 'pending'}`}
                      >
                        <div className="timeline-marker">
                          {isDone ? <Check size={12} /> : <span>{st.step}</span>}
                        </div>
                        <div className="timeline-content">
                          <div className="timeline-header-line">
                            <strong>{st.label}</strong>
                            <span className="timeline-status-tag">
                              {isCurrent ? 'In Progress' : isDone ? 'Completed' : 'Pending'}
                            </span>
                          </div>
                          <p className="timeline-desc">
                            {st.step === 1 && `Claim submitted on ${formatDateTime(detailsModalItem.claim_date)}`}
                            {st.step === 2 && 'Kitchen received order notification and is confirming surplus availability'}
                            {st.step === 3 && 'Donor kitchen confirmed batch reservation for shelter pickup'}
                            {st.step === 4 && 'Selecting optimal logistics window and EV courier route'}
                            {st.step === 5 && `Pickup scheduled for ${detailsModalItem.pickup_scheduled || 'coordinated slot'}`}
                            {st.step === 6 && (detailsModalItem.courier ? `Assigned to ${detailsModalItem.courier.name} (${detailsModalItem.courier.vehicle})` : 'Awaiting courier assignment')}
                            {st.step === 7 && 'EV courier dispatched towards donor kitchen'}
                            {st.step === 8 && 'Food inspected, packed in isothermal containers, and sealed'}
                            {st.step === 9 && 'En route across Pune Relief Grid to shelter destination'}
                            {st.step === 10 && (isDone ? `Safely delivered & verified on ${formatDateTime(detailsModalItem.delivered_at)}` : 'Handover verification and receipt confirmation pending')}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="match-modal-footer">
                <button
                  type="button"
                  className="btn-ngo-secondary"
                  onClick={() => setDetailsModalItem(null)}
                >
                  Close Details
                </button>
                <button
                  type="button"
                  className="btn-ngo-primary"
                  onClick={() => {
                    const item = detailsModalItem;
                    setDetailsModalItem(null);
                    setTrackingModalItem(item);
                  }}
                >
                  <Compass size={14} />
                  <span>Open Live Telemetry</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. MODAL: SCHEDULE PICKUP */}
      {scheduleModalItem && (
        <div className="ngo-modal-backdrop" onClick={() => !submittingAction && setScheduleModalItem(null)}>
          <div
            className="ngo-modal-window"
            style={{ maxWidth: '480px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ngo-modal-head">
              <div className="modal-head-title">
                <Calendar size={18} className="sparkle-gold" />
                <h3>Schedule Food Pickup</h3>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => !submittingAction && setScheduleModalItem(null)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSchedulePickup} className="ngo-modal-body">
              <p style={{ fontSize: '0.88rem', color: '#556B5D', margin: 0 }}>
                Set the confirmed pickup time slot for <strong>{scheduleModalItem.portions} meals</strong> at <strong>{scheduleModalItem.donor_name}</strong>.
              </p>

              <div className="form-group-field" style={{ marginTop: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#174C3C', marginBottom: '6px' }}>
                  Pickup Day
                </label>
                <select
                  value={pickupDate}
                  onChange={(e) => setPickupDate(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid rgba(23,76,60,0.2)' }}
                >
                  <option value="Today">Today (Immediate Rescue)</option>
                  <option value="Tomorrow Morning">Tomorrow Morning</option>
                  <option value="Custom Scheduled">Coordinated Slot</option>
                </select>
              </div>

              <div className="form-group-field" style={{ marginTop: '12px' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#174C3C', marginBottom: '6px' }}>
                  Pickup Time Slot
                </label>
                <select
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid rgba(23,76,60,0.2)' }}
                >
                  <option value="03:30 PM">03:30 PM (Next available)</option>
                  <option value="04:15 PM">04:15 PM (Recommended)</option>
                  <option value="05:00 PM">05:00 PM (Dinner prep)</option>
                  <option value="06:30 PM">06:30 PM (Evening slot)</option>
                </select>
              </div>

              <div className="match-modal-footer">
                <button
                  type="button"
                  className="btn-ngo-secondary"
                  onClick={() => setScheduleModalItem(null)}
                  disabled={submittingAction}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-ngo-primary"
                  disabled={submittingAction}
                >
                  {submittingAction ? 'Saving...' : 'Confirm Pickup Slot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. MODAL: ASSIGN COURIER */}
      {assignModalItem && (
        <div className="ngo-modal-backdrop" onClick={() => !submittingAction && setAssignModalItem(null)}>
          <div
            className="ngo-modal-window"
            style={{ maxWidth: '520px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ngo-modal-head">
              <div className="modal-head-title">
                <UserCheck size={18} className="sparkle-gold" />
                <h3>Assign Verified EV Courier</h3>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => !submittingAction && setAssignModalItem(null)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAssignCourier} className="ngo-modal-body">
              <p style={{ fontSize: '0.88rem', color: '#556B5D', margin: 0 }}>
                Select an active green EV partner from the Pune Food Rescue fleet to dispatch for <strong>{assignModalItem.title}</strong>:
              </p>

              <div className="couriers-selection-list" style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {PUNE_VERIFIED_COURIERS.map((c) => {
                  const isSelected = selectedCourierId === c.id;
                  return (
                    <label
                      key={c.id}
                      className={`courier-option-row ${isSelected ? 'selected' : ''}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 14px',
                        borderRadius: '12px',
                        border: isSelected ? '2px solid #174C3C' : '1px solid rgba(23,76,60,0.15)',
                        background: isSelected ? '#FAF9F2' : '#FFFFFF',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <input
                          type="radio"
                          name="courierSelection"
                          value={c.id}
                          checked={isSelected}
                          onChange={() => setSelectedCourierId(c.id)}
                        />
                        <div>
                          <strong style={{ fontSize: '0.9rem', color: '#174C3C' }}>{c.name}</strong>
                          <span style={{ fontSize: '0.78rem', color: '#556B5D', display: 'block' }}>
                            {c.vehicle} &bull; Battery {c.battery}%
                          </span>
                        </div>
                      </div>
                      <span style={{ fontSize: '0.74rem', background: 'rgba(23,76,60,0.08)', padding: '3px 8px', borderRadius: '6px', color: '#174C3C', fontWeight: 600 }}>
                        ★ {c.rating}
                      </span>
                    </label>
                  );
                })}
              </div>

              <div className="match-modal-footer">
                <button
                  type="button"
                  className="btn-ngo-secondary"
                  onClick={() => setAssignModalItem(null)}
                  disabled={submittingAction}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-ngo-primary"
                  disabled={submittingAction}
                >
                  {submittingAction ? 'Assigning...' : 'Dispatch Courier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. MODAL: LIVE DELIVERY TRACKING */}
      {trackingModalItem && (
        <div className="ngo-modal-backdrop" onClick={() => setTrackingModalItem(null)}>
          <div
            className="ngo-modal-window tracking-modal-window"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ngo-modal-head">
              <div className="modal-head-title">
                <Radio size={18} className="sparkle-gold" />
                <h3>Live Delivery Courier Tracking</h3>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setTrackingModalItem(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="ngo-modal-body">
              {/* Mascot Animated Banner */}
              <div className="tracking-modal-mascot-box">
                <span className="tracking-radar-tag">
                  <Radio size={12} />
                  <span>Pune Rescue Grid Telemetry Active</span>
                </span>

                <svg
                  viewBox="0 0 120 90"
                  width="110"
                  height="80"
                  className="scooter-svg-animated"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <ellipse cx="60" cy="80" rx="46" ry="6" fill="#103B30" opacity="0.32" />
                  <circle cx="28" cy="68" r="16" fill="#1C1F1E" stroke="#E2E8F0" strokeWidth="2.5" />
                  <circle cx="28" cy="68" r="9" fill="#475569" />
                  <circle cx="94" cy="68" r="16" fill="#1C1F1E" stroke="#E2E8F0" strokeWidth="2.5" />
                  <circle cx="94" cy="68" r="9" fill="#475569" />
                  <path d="M28 68 L48 68 L58 58 L82 58 L86 42 L94 68" stroke="#103B30" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  <rect x="52" y="55" width="28" height="8" rx="4" fill="#174C3C" />
                  <rect x="14" y="26" width="30" height="34" rx="6" fill="#FAF9F2" stroke="#174C3C" strokeWidth="2.5" />
                  <rect x="12" y="24" width="34" height="6" rx="3" fill="#174C3C" />
                  <circle cx="29" cy="45" r="7.5" fill="#F4D98B" stroke="#174C3C" strokeWidth="1" />
                  <path d="M50 44 L58 43 L64 56 L74 58" stroke="#103B30" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  <path d="M46 38 Q56 34 62 42 Q60 52 50 50 Z" fill="#174C3C" stroke="#103B30" strokeWidth="2" />
                  <circle cx="62" cy="18" r="11" fill="#FDE68A" stroke="#174C3C" strokeWidth="1.5" />
                  <path d="M51 18 C51 7, 72 7, 72 18 C70 21, 53 21, 51 18 Z" fill="#174C3C" stroke="#103B30" strokeWidth="2" />
                  <path d="M58 17 L72 17" stroke="#F4D98B" strokeWidth="3" strokeLinecap="round" />
                </svg>

                <h4 style={{ margin: '8px 0 2px 0', fontSize: '1.05rem', color: '#FAF9F2' }}>
                  {trackingModalItem.courier?.name || 'Rohan Shinde'} en route
                </h4>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#A8C5A0' }}>
                  {trackingModalItem.courier?.vehicle || 'Ather 450X Green EV'} &bull; Insulated Thermal Container &bull; Active Transit
                </p>
              </div>

              {/* Transit Stops */}
              <div className="tracking-route-strip">
                <div className="route-stop-row">
                  <span className="stop-bullet origin">A</span>
                  <div>
                    <strong style={{ fontSize: '0.88rem', color: '#174C3C' }}>
                      Pickup Bay: {trackingModalItem.donor_name}
                    </strong>
                    <p style={{ margin: 0, fontSize: '0.78rem', color: '#556B5D' }}>
                      {trackingModalItem.pickup_address}
                    </p>
                  </div>
                </div>

                <div className="route-line-connector" />

                <div className="route-stop-row">
                  <span className="stop-bullet dest">B</span>
                  <div>
                    <strong style={{ fontSize: '0.88rem', color: '#2E7D32' }}>
                      Destination Shelter: Your Facility
                    </strong>
                    <p style={{ margin: 0, fontSize: '0.78rem', color: '#556B5D' }}>
                      {trackingModalItem.destination_address}
                    </p>
                  </div>
                </div>
              </div>

              {/* Live Telemetry Sensors */}
              <div className="telemetry-sensor-strip">
                <div className="telemetry-sensor-card">
                  <BatteryCharging size={16} />
                  <div>
                    <span className="sens-val">{trackingModalItem.courier?.battery || 92}%</span>
                    <span className="sens-lbl">EV Battery</span>
                  </div>
                </div>
                <div className="telemetry-sensor-card">
                  <Thermometer size={16} />
                  <div>
                    <span className="sens-val">65°C</span>
                    <span className="sens-lbl">Holding Temp</span>
                  </div>
                </div>
                <div className="telemetry-sensor-card">
                  <ShieldCheck size={16} />
                  <div>
                    <span className="sens-val">Intact</span>
                    <span className="sens-lbl">Hygiene Seal</span>
                  </div>
                </div>
              </div>

              <div className="match-modal-footer">
                <button
                  type="button"
                  className="btn-ngo-secondary"
                  onClick={() => setTrackingModalItem(null)}
                >
                  Close Tracking
                </button>
                <button
                  type="button"
                  className="btn-ngo-primary"
                  onClick={() => {
                    const item = trackingModalItem;
                    setTrackingModalItem(null);
                    setConfirmModalItem(item);
                  }}
                >
                  <CheckCircle2 size={15} />
                  <span>Confirm Food Received</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 8. MODAL: CONFIRM FOOD RECEIVED */}
      {confirmModalItem && (
        <div className="ngo-modal-backdrop" onClick={() => !submittingAction && setConfirmModalItem(null)}>
          <div
            className="ngo-modal-window"
            style={{ maxWidth: '480px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ngo-modal-head">
              <div className="modal-head-title">
                <CheckCircle2 size={18} className="text-emerald" />
                <h3>Confirm Food Receipt</h3>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => !submittingAction && setConfirmModalItem(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="ngo-modal-body">
              <p style={{ fontSize: '0.9rem', color: '#2C3E35', margin: 0, lineHeight: 1.5 }}>
                Verify physical receipt of <strong>{confirmModalItem.title}</strong> from <strong>{confirmModalItem.donor_name}</strong>:
              </p>

              <div className="form-group-field" style={{ marginTop: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#174C3C', marginBottom: '6px' }}>
                  Verified Portions Received
                </label>
                <input
                  type="number"
                  min="1"
                  value={receivedPortions}
                  onChange={(e) => setReceivedPortions(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid rgba(23,76,60,0.2)', fontSize: '0.95rem' }}
                />
              </div>

              <div className="claim-modal-summary" style={{ background: '#FAF9F2', padding: '14px', borderRadius: '12px', marginTop: '14px' }}>
                <div className="claim-summary-row">
                  <span>Batch Delivery Code:</span>
                  <strong>{confirmModalItem.delivery_code}</strong>
                </div>
                <div className="claim-summary-row">
                  <span>Hygiene Seal:</span>
                  <strong style={{ color: '#2E7D32' }}>Verified Intact</strong>
                </div>
                <div className="claim-summary-row">
                  <span>Destination:</span>
                  <span>{confirmModalItem.destination_address}</span>
                </div>
              </div>

              <div className="match-modal-footer">
                <button
                  type="button"
                  className="btn-ngo-secondary"
                  onClick={() => setConfirmModalItem(null)}
                  disabled={submittingAction}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-ngo-primary"
                  onClick={handleConfirmReceived}
                  disabled={submittingAction}
                >
                  {submittingAction ? (
                    <>
                      <div className="btn-spinner" />
                      <span>Saving Receipt...</span>
                    </>
                  ) : (
                    <>
                      <Check size={16} />
                      <span>Yes, Food Received</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 9. MODAL: CANCEL CLAIM */}
      {cancelModalItem && (
        <div className="ngo-modal-backdrop" onClick={() => !submittingAction && setCancelModalItem(null)}>
          <div
            className="ngo-modal-window"
            style={{ maxWidth: '480px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ngo-modal-head">
              <div className="modal-head-title">
                <AlertTriangle size={18} style={{ color: '#DC2626' }} />
                <h3>Cancel Active Claim</h3>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => !submittingAction && setCancelModalItem(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="ngo-modal-body">
              <p style={{ fontSize: '0.88rem', color: '#556B5D', margin: 0 }}>
                Please specify a reason for cancelling the claim for <strong>{cancelModalItem.title}</strong>. This record will be archived into your Rescue History as cancelled.
              </p>

              <textarea
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. Shelter received emergency community donation; kitchen notified."
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1.5px solid rgba(23,76,60,0.2)',
                  fontSize: '0.88rem',
                  fontFamily: 'inherit',
                  marginTop: '12px',
                }}
              />

              <div className="match-modal-footer">
                <button
                  type="button"
                  className="btn-ngo-secondary"
                  onClick={() => setCancelModalItem(null)}
                  disabled={submittingAction}
                >
                  Back
                </button>
                <button
                  type="button"
                  className="btn-deliv-action cancel-claim"
                  onClick={handleCancelClaim}
                  disabled={submittingAction}
                >
                  {submittingAction ? 'Cancelling...' : 'Confirm Cancellation'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
