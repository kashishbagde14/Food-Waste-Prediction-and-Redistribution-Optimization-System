import React, { useState } from 'react';
import { X, Bike, MapPin, ShieldCheck, CheckCircle2, BatteryCharging, Navigation, AlertCircle } from 'lucide-react';
import { VEHICLE_CONFIGS, PUNE_CENTERS, saveDeliveryPartnerProfile } from '../../lib/deliveryService';

export default function DeliveryProfileModal({
  isOpen,
  onClose,
  partnerProfile,
  client,
  user,
  onProfileUpdated,
}) {
  const [fullName, setFullName] = useState(partnerProfile?.full_name || user?.user_metadata?.full_name || '');
  const [phone, setPhone] = useState(partnerProfile?.phone || user?.phone || '');
  const [vehicleType, setVehicleType] = useState(partnerProfile?.vehicle_type || 'escooter');
  const [vehicleNumber, setVehicleNumber] = useState(partnerProfile?.vehicle_number || '');
  const [capacityKg, setCapacityKg] = useState(partnerProfile?.delivery_capacity_kg || 30);
  const [preferredArea, setPreferredArea] = useState(partnerProfile?.preferred_area || 'Shivajinagar & Koregaon Park');
  const [availability, setAvailability] = useState(partnerProfile?.availability_status || 'available');
  const [gpsStatus, setGpsStatus] = useState('idle'); // 'idle' | 'requesting' | 'granted' | 'denied'
  const [locationCoords, setLocationCoords] = useState({
    lat: partnerProfile?.current_lat || PUNE_CENTERS.koregaon_park.lat,
    lng: partnerProfile?.current_lng || PUNE_CENTERS.koregaon_park.lng,
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  if (!isOpen) return null;

  const handleRequestGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('denied');
      setFeedback({ type: 'warning', text: 'Geolocation is not supported by your browser. Please select a Pune area manually.' });
      return;
    }

    setGpsStatus('requesting');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setLocationCoords({ lat: latitude, lng: longitude });
        setGpsStatus('granted');
        setFeedback({ type: 'success', text: `GPS Verified: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}` });
      },
      (err) => {
        setGpsStatus('denied');
        setFeedback({ type: 'warning', text: `Location permission denied (${err.message}). Using manual zone location.` });
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleSelectPredefinedArea = (areaKey) => {
    const center = PUNE_CENTERS[areaKey];
    if (center) {
      setLocationCoords({ lat: center.lat, lng: center.lng });
      setPreferredArea(center.name);
      setGpsStatus('manual');
      setFeedback({ type: 'info', text: `Location set manually to ${center.name}.` });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const payload = {
      full_name: fullName,
      phone,
      vehicle_type: vehicleType,
      vehicle_number: vehicleNumber,
      delivery_capacity_kg: Number(capacityKg),
      preferred_area: preferredArea,
      availability_status: availability,
      current_lat: locationCoords.lat,
      current_lng: locationCoords.lng,
      last_location_update: new Date().toISOString(),
    };

    const res = await saveDeliveryPartnerProfile(client, user, payload);
    setSaving(false);

    if (res.success) {
      setFeedback({ type: 'success', text: 'Partner profile saved successfully!' });
      if (onProfileUpdated) onProfileUpdated({ ...partnerProfile, ...payload });
      setTimeout(() => {
        onClose();
      }, 900);
    } else {
      setFeedback({ type: 'error', text: res.error || 'Failed to save profile' });
    }
  };

  return (
    <div className="ff-modal-backdrop" style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(16, 59, 48, 0.65)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2000,
      padding: '1rem',
    }}>
      <div className="ff-modal-card" style={{
        background: '#FAF9F2',
        borderRadius: '20px',
        maxWidth: '560px',
        width: '100%',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 24px 60px rgba(0,0,0,0.25)',
        border: '1px solid rgba(23, 76, 60, 0.15)',
        color: '#174C3C',
      }}>
        {/* Header */}
        <div style={{
          padding: '1.5rem',
          borderBottom: '1px solid rgba(23, 76, 60, 0.1)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <div>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700, color: '#2D6A4F' }}>
              Green Fleet Onboarding
            </span>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 700, fontFamily: 'Playfair Display, serif', margin: '2px 0 0' }}>
              Delivery Partner Profile
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#174C3C', padding: '6px' }}
          >
            <X size={20} />
          </button>
        </div>

        {feedback && (
          <div style={{
            margin: '1rem 1.5rem 0',
            padding: '10px 14px',
            borderRadius: '10px',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: feedback.type === 'success' ? '#D1FAE5' : feedback.type === 'error' ? '#FEE2E2' : '#FEF3C7',
            color: feedback.type === 'success' ? '#065F46' : feedback.type === 'error' ? '#991B1B' : '#92400E',
          }}>
            {feedback.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{feedback.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
          {/* Row 1: Name and Phone */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Rider Name"
                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '14px', background: '#FFFFFF' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>Phone Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98220 XXXXX"
                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '14px', background: '#FFFFFF' }}
              />
            </div>
          </div>

          {/* Row 2: Vehicle Type & Reg Number */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>Vehicle Class</label>
              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '14px', background: '#FFFFFF' }}
              >
                <option value="escooter">Electric Scooter (EV)</option>
                <option value="ebicycle">Electric Bicycle</option>
                <option value="bicycle">Standard Bicycle</option>
                <option value="other">Light Green EV / Van</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>Registration / ID</label>
              <input
                type="text"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                placeholder="MH-12-EV-4402"
                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '14px', background: '#FFFFFF' }}
              />
            </div>
          </div>

          {/* Row 3: Capacity and Duty Status */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>Max Capacity (kg)</label>
              <input
                type="number"
                min="5"
                max="100"
                value={capacityKg}
                onChange={(e) => setCapacityKg(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '14px', background: '#FFFFFF' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>Availability</label>
              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '14px', background: '#FFFFFF' }}
              >
                <option value="available">🟢 Available for Deliveries</option>
                <option value="online">🟡 Online (Standby)</option>
                <option value="delivering">🔵 Currently Delivering</option>
                <option value="paused">⏸️ Paused (On Break)</option>
                <option value="offline">⚪ Offline</option>
              </select>
            </div>
          </div>

          {/* Location & GPS Section */}
          <div style={{ background: 'rgba(23, 76, 60, 0.04)', padding: '1rem', borderRadius: '12px', border: '1px dashed rgba(23, 76, 60, 0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <MapPin size={16} color="#174C3C" />
                <span style={{ fontSize: '13px', fontWeight: 700 }}>Dispatch Base &amp; Location</span>
              </div>
              <span style={{ fontSize: '11px', color: gpsStatus === 'granted' ? '#059669' : '#64748B', fontWeight: 600 }}>
                {gpsStatus === 'granted' ? '● Live GPS Active' : '● Manual Reference'}
              </span>
            </div>

            <p style={{ fontSize: '12px', color: '#475569', margin: '0 0 10px' }}>
              We use verified coordinates to calculate travel time and dispatch realistic relief missions.
            </p>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
              <button
                type="button"
                onClick={handleRequestGps}
                disabled={gpsStatus === 'requesting'}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  background: '#174C3C',
                  color: '#FAF9F2',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Navigation size={13} />
                <span>{gpsStatus === 'requesting' ? 'Acquiring GPS...' : 'Use Actual Device GPS'}</span>
              </button>

              <select
                onChange={(e) => handleSelectPredefinedArea(e.target.value)}
                defaultValue=""
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  fontSize: '12px',
                  background: '#FFFFFF',
                  cursor: 'pointer',
                }}
              >
                <option value="" disabled>Or Pick Pune Relief Zone...</option>
                <option value="koregaon_park">Koregaon Park (Lane 5)</option>
                <option value="shivajinagar">Shivajinagar (FC Road)</option>
                <option value="camp">Pune Camp (MG Road)</option>
                <option value="kothrud">Kothrud Center</option>
                <option value="baner">Baner High Street</option>
                <option value="swargate">Swargate Relief Hub</option>
              </select>
            </div>

            <div style={{ fontSize: '11px', color: '#64748B' }}>
              Current Coordinates: <strong>{locationCoords.lat.toFixed(4)}, {locationCoords.lng.toFixed(4)}</strong> ({preferredArea})
            </div>
          </div>

          {/* Submit */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '0.5rem' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '10px 18px',
                borderRadius: '10px',
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
                color: '#475569',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{
                padding: '10px 22px',
                borderRadius: '10px',
                border: 'none',
                background: '#174C3C',
                color: '#FAF9F2',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 12px rgba(23, 76, 60, 0.25)',
              }}
            >
              <ShieldCheck size={16} />
              <span>{saving ? 'Saving...' : 'Save & Onboard'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
