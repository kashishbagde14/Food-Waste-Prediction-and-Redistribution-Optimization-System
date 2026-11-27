import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Save,
  Edit3,
  MapPin,
  Phone,
  Mail,
  Globe,
  Users,
  Clock,
  Layers,
  Award,
  Share2,
  Compass,
  Sparkles,
  Camera,
  Image as ImageIcon,
  ExternalLink,
  ChevronRight,
  Info
} from 'lucide-react';
import {
  getActiveNgoRecord,
  saveNgoProfile,
  calculateProfileCompletion,
  NGO_TYPE_OPTIONS
} from '../../lib/ngoProfileService';

export default function NgoOrganizationProfile({ client, user, profile, onSaved }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', message: string }

  // NGO Profile Form State
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    registration_number: '',
    registration_type: 'Public Charitable Trust',
    verification_status: 'verified',
    is_verified: true,
    description: '',
    mission: '',
    vision: '',
    established_year: '',
    ngo_category: 'Community Welfare & Food Relief',
    contact_person: '',
    phone: '',
    email: '',
    website: '',
    social_links: {
      linkedin: '',
      twitter: '',
      instagram: '',
      facebook: '',
    },
    address: '',
    city: 'Pune',
    district: 'Pune',
    state: 'Maharashtra',
    pin_code: '411001',
    lat: 18.5204,
    lng: 73.8567,
    beneficiaries_served: 250,
    areas_served: 'Koregaon Park, Shivajinagar, Camp, Swargate',
    main_activities: 'Daily Surplus Redistribution, Slum Food Relief, Child Nutrition Drives',
    capacity_portions_per_day: 350,
    operating_hours: '08:00 AM - 09:00 PM',
    logo_url: '',
    cover_image_url: '',
  });

  // Load NGO record on mount
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      setLoading(true);
      try {
        const ngo = await getActiveNgoRecord(client, user, profile);
        if (isMounted && ngo) {
          setFormData((prev) => ({
            ...prev,
            ...ngo,
            social_links: {
              linkedin: ngo.social_links?.linkedin || '',
              twitter: ngo.social_links?.twitter || '',
              instagram: ngo.social_links?.instagram || '',
              facebook: ngo.social_links?.facebook || '',
            },
          }));
        }
      } catch (err) {
        console.error('Failed to load NGO profile:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, [client, user, profile]);

  // Compute profile completion percentage
  const { percentage: completionPercentage, missingFields } = useMemo(() => {
    return calculateProfileCompletion(formData);
  }, [formData]);

  // Form field change handlers
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSocialChange = (platform, value) => {
    setFormData((prev) => ({
      ...prev,
      social_links: {
        ...prev.social_links,
        [platform]: value,
      },
    }));
  };

  // Auto-detect Pune current GPS coordinates
  const handleDetectCoordinates = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setFormData((prev) => ({
            ...prev,
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
          }));
          setFeedback({
            type: 'success',
            message: `Accurate GPS coordinates locked: [${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}]`,
          });
        },
        (err) => {
          console.warn('Geolocation acquisition note:', err);
          // Default to central Pune
          setFormData((prev) => ({
            ...prev,
            lat: 18.5204,
            lng: 73.8567,
          }));
          setFeedback({
            type: 'info',
            message: 'Set default Pune center coordinates [18.5204, 73.8567].',
          });
        }
      );
    }
  };

  // Submit Profile Form
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const res = await saveNgoProfile(client, user, formData.id, formData);
      if (res.success) {
        setFeedback({
          type: 'success',
          message: 'Organization profile updated and securely synchronized with Supabase!',
        });
        setIsEditing(false);
        if (onSaved) onSaved(formData);
      } else {
        setFeedback({
          type: 'error',
          message: `Failed to save changes: ${res.error || 'Check Supabase permissions'}`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: `An unexpected error occurred: ${err.message}`,
      });
    } finally {
      setSaving(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (loading) {
    return (
      <div className="ngo-profile-loading-box">
        <div className="ngo-spinner" />
        <p>Loading Organization Profile from Supabase...</p>
      </div>
    );
  }

  return (
    <div className="ngo-org-profile-container">
      {/* 1. HERO COVER & BRAND HEADER CARD */}
      <div className="ngo-profile-hero-card">
        <div
          className="ngo-cover-backdrop"
          style={{
            backgroundImage: formData.cover_image_url
              ? `url(${formData.cover_image_url})`
              : 'linear-gradient(135deg, #103B30 0%, #174C3C 55%, #1F5F4B 100%)',
          }}
        >
          <div className="cover-overlay-gradient" />
          <div className="cover-badge-row">
            <span className="hero-status-pill verified">
              <ShieldCheck size={14} />
              <span>{formData.verification_status === 'verified' ? 'FSSAI & Darpan Verified Partner' : 'Verification Under Review'}</span>
            </span>
            <span className="hero-status-pill city">
              <MapPin size={13} />
              <span>Pune Relief Hub</span>
            </span>
          </div>
        </div>

        {/* Floating Identity Strip */}
        <div className="ngo-identity-strip">
          <div className="ngo-avatar-wrapper">
            {formData.logo_url ? (
              <img src={formData.logo_url} alt={formData.name} className="ngo-avatar-img" />
            ) : (
              <div className="ngo-avatar-fallback">
                <Building2 size={36} />
              </div>
            )}
            {isEditing && (
              <div className="avatar-edit-overlay" title="Provide direct Logo URL below">
                <Camera size={18} />
              </div>
            )}
          </div>

          <div className="ngo-identity-info">
            <div className="identity-title-row">
              <h1 className="ngo-identity-name">{formData.name || 'Unnamed NGO Partner'}</h1>
              <span className="ngo-reg-pill">
                Reg: <strong>{formData.registration_number || 'Pending'}</strong>
              </span>
            </div>
            <p className="ngo-identity-tagline">
              {formData.registration_type} &bull; Est. {formData.established_year || '2018'} &bull; {formData.city}, {formData.state}
            </p>
          </div>

          <div className="ngo-header-actions">
            {!isEditing ? (
              <button
                type="button"
                className="btn-ngo-primary edit-btn"
                onClick={() => setIsEditing(true)}
              >
                <Edit3 size={16} />
                <span>Edit Profile</span>
              </button>
            ) : (
              <div className="edit-btn-group">
                <button
                  type="button"
                  className="btn-ngo-secondary"
                  onClick={() => setIsEditing(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-ngo-primary"
                  onClick={handleSubmit}
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <div className="btn-spinner" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save size={16} />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. PROFILE COMPLETION PROGRESS BAR */}
      <div className="ngo-completion-card">
        <div className="completion-header">
          <div className="completion-title-group">
            <div className="completion-icon-box">
              <Sparkles size={20} className="sparkle-gold" />
            </div>
            <div>
              <h3 className="completion-title">Profile Completion Score</h3>
              <p className="completion-sub">
                A complete profile boosts your priority in AI Surplus Redistribution matching across Pune.
              </p>
            </div>
          </div>
          <div className="completion-percentage-badge">
            <span className="score-num">{completionPercentage}%</span>
            <span className="score-label">Complete</span>
          </div>
        </div>

        {/* Progress Bar Track */}
        <div className="completion-track" role="progressbar" aria-valuenow={completionPercentage} aria-valuemin="0" aria-valuemax="100">
          <div
            className="completion-fill"
            style={{ width: `${completionPercentage}%` }}
          />
        </div>

        {/* Missing fields guide */}
        {missingFields.length > 0 ? (
          <div className="missing-fields-row">
            <span className="missing-title">Recommended to complete:</span>
            <div className="missing-chips">
              {missingFields.slice(0, 4).map((field, idx) => (
                <span key={idx} className="missing-chip">
                  <Info size={12} />
                  <span>{field}</span>
                </span>
              ))}
              {missingFields.length > 4 && (
                <span className="missing-chip more">+{missingFields.length - 4} more</span>
              )}
            </div>
          </div>
        ) : (
          <div className="completion-all-done">
            <CheckCircle2 size={16} className="text-emerald" />
            <span>Outstanding! Your organization profile is fully documented.</span>
          </div>
        )}
      </div>

      {/* FEEDBACK BANNER */}
      {feedback && (
        <div className={`ngo-feedback-banner ${feedback.type}`}>
          {feedback.type === 'success' ? (
            <CheckCircle2 size={18} />
          ) : (
            <AlertCircle size={18} />
          )}
          <span>{feedback.message}</span>
          <button
            type="button"
            className="feedback-close"
            onClick={() => setFeedback(null)}
          >
            &times;
          </button>
        </div>
      )}

      {/* 3. MAIN FORM / READ-ONLY VIEW */}
      <form onSubmit={handleSubmit} className="ngo-profile-form">
        <div className="ngo-form-grid">
          {/* SECTION 1: ORGANIZATION INFORMATION */}
          <div className="ngo-form-card">
            <div className="card-header-bar">
              <div className="card-header-title">
                <Building2 size={18} className="header-icon" />
                <h3>Organization Information</h3>
              </div>
              <span className="section-pill">Primary Identity</span>
            </div>

            <div className="card-body-content">
              <div className="form-row">
                <div className="form-group flex-2">
                  <label htmlFor="name">Organization Name *</label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    required
                    disabled={!isEditing}
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g. Hope Harbor Community Shelter"
                  />
                </div>

                <div className="form-group flex-1">
                  <label htmlFor="registration_number">Registration Number *</label>
                  <input
                    id="registration_number"
                    name="registration_number"
                    type="text"
                    required
                    disabled={!isEditing}
                    value={formData.registration_number}
                    onChange={handleChange}
                    placeholder="e.g. PUN/MH/2021/NGO-4821"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label htmlFor="registration_type">Organization Legal Type</label>
                  <select
                    id="registration_type"
                    name="registration_type"
                    disabled={!isEditing}
                    value={formData.registration_type}
                    onChange={handleChange}
                  >
                    {NGO_TYPE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group flex-1">
                  <label htmlFor="established_year">Year Established</label>
                  <input
                    id="established_year"
                    name="established_year"
                    type="number"
                    min="1947"
                    max="2026"
                    disabled={!isEditing}
                    value={formData.established_year || ''}
                    onChange={handleChange}
                    placeholder="e.g. 2017"
                  />
                </div>

                <div className="form-group flex-1">
                  <label htmlFor="verification_status">Verification Status</label>
                  <input
                    id="verification_status"
                    name="verification_status"
                    type="text"
                    disabled
                    value={formData.verification_status === 'verified' ? 'Verified Government Partner' : 'Verification Under Review'}
                    className="read-only-status"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="description">Organization Description</label>
                <textarea
                  id="description"
                  name="description"
                  rows={3}
                  disabled={!isEditing}
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe your organization's community welfare background, beneficiaries served, and food redistribution initiatives in Pune."
                />
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label htmlFor="mission">Mission Statement</label>
                  <textarea
                    id="mission"
                    name="mission"
                    rows={2}
                    disabled={!isEditing}
                    value={formData.mission}
                    onChange={handleChange}
                    placeholder="What is your organization's core mission in rescuing food?"
                  />
                </div>

                <div className="form-group flex-1">
                  <label htmlFor="vision">Vision Statement</label>
                  <textarea
                    id="vision"
                    name="vision"
                    rows={2}
                    disabled={!isEditing}
                    value={formData.vision}
                    onChange={handleChange}
                    placeholder="What long-term social impact are you building toward?"
                  />
                </div>
              </div>

              {isEditing && (
                <div className="form-row media-urls-row">
                  <div className="form-group flex-1">
                    <label htmlFor="logo_url">
                      <ImageIcon size={14} /> Logo Image URL
                    </label>
                    <input
                      id="logo_url"
                      name="logo_url"
                      type="url"
                      value={formData.logo_url}
                      onChange={handleChange}
                      placeholder="https://example.org/logo.png"
                    />
                  </div>
                  <div className="form-group flex-1">
                    <label htmlFor="cover_image_url">
                      <ImageIcon size={14} /> Hero Cover Banner URL
                    </label>
                    <input
                      id="cover_image_url"
                      name="cover_image_url"
                      type="url"
                      value={formData.cover_image_url}
                      onChange={handleChange}
                      placeholder="https://images.unsplash.com/..."
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* SECTION 2: CONTACT INFORMATION & SOCIAL */}
          <div className="ngo-form-card">
            <div className="card-header-bar">
              <div className="card-header-title">
                <Phone size={18} className="header-icon" />
                <h3>Contact &amp; Leadership Information</h3>
              </div>
              <span className="section-pill">Communications</span>
            </div>

            <div className="card-body-content">
              <div className="form-row">
                <div className="form-group flex-1">
                  <label htmlFor="contact_person">Contact Person / Coordinator *</label>
                  <input
                    id="contact_person"
                    name="contact_person"
                    type="text"
                    required
                    disabled={!isEditing}
                    value={formData.contact_person}
                    onChange={handleChange}
                    placeholder="e.g. Rohan Joshi (Operations Head)"
                  />
                </div>

                <div className="form-group flex-1">
                  <label htmlFor="phone">Phone / Mobile Number *</label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    required
                    disabled={!isEditing}
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+91 98220 12345"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label htmlFor="email">Official Email Address *</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    disabled={!isEditing}
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="coordinator@shelter.org"
                  />
                </div>

                <div className="form-group flex-1">
                  <label htmlFor="website">Official Website</label>
                  <input
                    id="website"
                    name="website"
                    type="url"
                    disabled={!isEditing}
                    value={formData.website}
                    onChange={handleChange}
                    placeholder="https://shelter.org"
                  />
                </div>
              </div>

              {/* Social Media Links */}
              <div className="social-links-subgroup">
                <span className="subgroup-label">
                  <Share2 size={14} /> Social Media &amp; Public Presence
                </span>
                <div className="form-row">
                  <div className="form-group flex-1">
                    <label>LinkedIn</label>
                    <input
                      type="url"
                      disabled={!isEditing}
                      value={formData.social_links?.linkedin || ''}
                      onChange={(e) => handleSocialChange('linkedin', e.target.value)}
                      placeholder="https://linkedin.com/company/..."
                    />
                  </div>
                  <div className="form-group flex-1">
                    <label>Instagram</label>
                    <input
                      type="url"
                      disabled={!isEditing}
                      value={formData.social_links?.instagram || ''}
                      onChange={(e) => handleSocialChange('instagram', e.target.value)}
                      placeholder="https://instagram.com/..."
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group flex-1">
                    <label>Twitter / X</label>
                    <input
                      type="url"
                      disabled={!isEditing}
                      value={formData.social_links?.twitter || ''}
                      onChange={(e) => handleSocialChange('twitter', e.target.value)}
                      placeholder="https://x.com/..."
                    />
                  </div>
                  <div className="form-group flex-1">
                    <label>Facebook</label>
                    <input
                      type="url"
                      disabled={!isEditing}
                      value={formData.social_links?.facebook || ''}
                      onChange={(e) => handleSocialChange('facebook', e.target.value)}
                      placeholder="https://facebook.com/..."
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 3: PHYSICAL LOCATION & GPS */}
          <div className="ngo-form-card">
            <div className="card-header-bar">
              <div className="card-header-title">
                <MapPin size={18} className="header-icon" />
                <h3>Location &amp; Pune Rescue Grid Coordinates</h3>
              </div>
              {isEditing && (
                <button
                  type="button"
                  className="btn-gps-detect"
                  onClick={handleDetectCoordinates}
                  title="Detect GPS coordinates using device location"
                >
                  <Compass size={14} />
                  <span>Auto-Detect GPS</span>
                </button>
              )}
            </div>

            <div className="card-body-content">
              <div className="form-group">
                <label htmlFor="address">Full Facility Address *</label>
                <input
                  id="address"
                  name="address"
                  type="text"
                  required
                  disabled={!isEditing}
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="e.g. Lane 6, North Main Road, Koregaon Park"
                />
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label htmlFor="city">City</label>
                  <input
                    id="city"
                    name="city"
                    type="text"
                    disabled={!isEditing}
                    value={formData.city}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group flex-1">
                  <label htmlFor="state">State</label>
                  <input
                    id="state"
                    name="state"
                    type="text"
                    disabled={!isEditing}
                    value={formData.state}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group flex-1">
                  <label htmlFor="pin_code">PIN Code *</label>
                  <input
                    id="pin_code"
                    name="pin_code"
                    type="text"
                    required
                    disabled={!isEditing}
                    value={formData.pin_code}
                    onChange={handleChange}
                    placeholder="411001"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label htmlFor="lat">Latitude (GPS)</label>
                  <input
                    id="lat"
                    name="lat"
                    type="number"
                    step="0.000001"
                    disabled={!isEditing}
                    value={formData.lat || ''}
                    onChange={handleChange}
                    placeholder="18.5204"
                  />
                </div>

                <div className="form-group flex-1">
                  <label htmlFor="lng">Longitude (GPS)</label>
                  <input
                    id="lng"
                    name="lng"
                    type="number"
                    step="0.000001"
                    disabled={!isEditing}
                    value={formData.lng || ''}
                    onChange={handleChange}
                    placeholder="73.8567"
                  />
                </div>
              </div>

              <div className="location-notes-callout">
                <Info size={15} />
                <span>
                  These GPS coordinates position your shelter accurately on the <strong>Pune Rescue Grid</strong> map, calculating nearest restaurant donors (like Vaishali or German Bakery) and dispatching rapid EV couriers directly to your doorstep.
                </span>
              </div>
            </div>
          </div>

          {/* SECTION 4: OPERATIONAL CAPACITY & BENEFICIARY DETAILS */}
          <div className="ngo-form-card">
            <div className="card-header-bar">
              <div className="card-header-title">
                <Users size={18} className="header-icon" />
                <h3>Capacity &amp; Community Operations</h3>
              </div>
              <span className="section-pill">Redistribution Scale</span>
            </div>

            <div className="card-body-content">
              <div className="form-row">
                <div className="form-group flex-1">
                  <label htmlFor="beneficiaries_served">Daily Beneficiaries Served</label>
                  <input
                    id="beneficiaries_served"
                    name="beneficiaries_served"
                    type="number"
                    min="10"
                    max="10000"
                    disabled={!isEditing}
                    value={formData.beneficiaries_served || ''}
                    onChange={handleChange}
                    placeholder="350"
                  />
                </div>

                <div className="form-group flex-1">
                  <label htmlFor="capacity_portions_per_day">Food Distribution Capacity (Meals/Day)</label>
                  <input
                    id="capacity_portions_per_day"
                    name="capacity_portions_per_day"
                    type="number"
                    min="10"
                    max="10000"
                    disabled={!isEditing}
                    value={formData.capacity_portions_per_day || ''}
                    onChange={handleChange}
                    placeholder="450"
                  />
                </div>

                <div className="form-group flex-1">
                  <label htmlFor="operating_hours">Operating Hours</label>
                  <input
                    id="operating_hours"
                    name="operating_hours"
                    type="text"
                    disabled={!isEditing}
                    value={formData.operating_hours}
                    onChange={handleChange}
                    placeholder="08:00 AM - 09:00 PM"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="areas_served">Areas &amp; Localities Served in Pune</label>
                <input
                  id="areas_served"
                  name="areas_served"
                  type="text"
                  disabled={!isEditing}
                  value={formData.areas_served}
                  onChange={handleChange}
                  placeholder="e.g. Koregaon Park, Shivajinagar, Camp, Swargate, Hadapsar"
                />
              </div>

              <div className="form-group">
                <label htmlFor="main_activities">Core Relief Activities</label>
                <textarea
                  id="main_activities"
                  name="main_activities"
                  rows={2}
                  disabled={!isEditing}
                  value={formData.main_activities}
                  onChange={handleChange}
                  placeholder="e.g. Daily Annadanam, Slum Youth Kitchen, Child Shelter Meals, Street Feeds"
                />
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM SAVE ACTIONS (Visible only in edit mode) */}
        {isEditing && (
          <div className="ngo-bottom-sticky-bar">
            <div className="bottom-bar-content">
              <span className="bottom-bar-hint">
                Review your changes before saving. Updates will sync to live Supabase database.
              </span>
              <div className="bottom-bar-buttons">
                <button
                  type="button"
                  className="btn-ngo-secondary"
                  onClick={() => setIsEditing(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-ngo-primary"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <div className="btn-spinner" />
                      <span>Saving Profile...</span>
                    </>
                  ) : (
                    <>
                      <Save size={16} />
                      <span>Save All Changes</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
