import React, { useState, useEffect } from 'react';
import {
  Utensils,
  Leaf,
  AlertTriangle,
  PackageCheck,
  Truck,
  Warehouse,
  Calendar,
  Save,
  CheckCircle2,
  Sliders,
  Sparkles,
  Info,
  Scale,
  Users,
  ShieldAlert,
  Flame,
  Check
} from 'lucide-react';
import {
  getActiveNgoRecord,
  getNgoFoodPreferences,
  saveNgoFoodPreferences,
  DEFAULT_FOOD_PREFERENCES,
  FOOD_CATEGORY_OPTIONS,
  DIETARY_OPTIONS,
  ALLERGEN_OPTIONS,
  QUALITY_PACKAGING_OPTIONS,
  DAYS_OF_WEEK,
  STORAGE_TYPE_OPTIONS,
  UNIT_OPTIONS
} from '../../lib/ngoProfileService';

export default function NgoFoodPreferences({ client, user, profile, onSaved }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [ngoId, setNgoId] = useState(null);
  const [ngoName, setNgoName] = useState('');

  // Preference state initialized with comprehensive defaults
  const [preferences, setPreferences] = useState(DEFAULT_FOOD_PREFERENCES);

  // Load NGO and preferences on mount
  useEffect(() => {
    let isMounted = true;
    async function load() {
      setLoading(true);
      try {
        const ngo = await getActiveNgoRecord(client, user, profile);
        if (isMounted && ngo) {
          setNgoId(ngo.id);
          setNgoName(ngo.name);
          const prefs = await getNgoFoodPreferences(client, ngo.id, user?.id);
          if (isMounted) {
            setPreferences(prefs);
          }
        }
      } catch (err) {
        console.error('Failed to load food preferences:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    load();
    return () => {
      isMounted = false;
    };
  }, [client, user, profile]);

  // Toggle array item helper
  const handleToggleArrayItem = (field, item) => {
    setPreferences((prev) => {
      const currentList = Array.isArray(prev[field]) ? prev[field] : [];
      const exists = currentList.includes(item);
      const updated = exists
        ? currentList.filter((x) => x !== item)
        : [...currentList, item];
      return {
        ...prev,
        [field]: updated,
      };
    });
  };

  // Generic field handler
  const handleFieldChange = (field, value) => {
    setPreferences((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Submit preferences to Supabase
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const res = await saveNgoFoodPreferences(client, user, ngoId, preferences);
      if (res.success) {
        setFeedback({
          type: 'success',
          message: 'Food preferences securely saved to Supabase! AI Redistribution Engine has updated matching filters.',
        });
        if (onSaved) onSaved(preferences);
      } else {
        setFeedback({
          type: 'error',
          message: `Failed to save preferences: ${res.error || 'Please run migration 003 in Supabase SQL editor'}`,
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
        <p>Loading Food Preferences from Supabase...</p>
      </div>
    );
  }

  return (
    <div className="ngo-food-preferences-container">
      {/* 1. HEADER INTRO WITH SUMMARY BADGE */}
      <div className="preferences-header-banner">
        <div>
          <span className="pref-category-pill">
            <Sliders size={14} />
            <span>Organization Settings &bull; Surplus Redistribution Policy</span>
          </span>
          <h2 className="preferences-main-heading">Surplus Food Acceptance Preferences</h2>
          <p className="preferences-sub-heading">
            Configure the exact food categories, dietary standards, capacity limits, and storage capabilities for <strong>{ngoName || 'your organization'}</strong>.
            The AI Smart Matching algorithm uses these parameters to connect you with suitable donor kitchens in Pune.
          </p>
        </div>

        <button
          type="button"
          className="btn-ngo-primary header-save-btn"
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
              <span>Save Preferences</span>
            </>
          )}
        </button>
      </div>

      {/* FEEDBACK BANNER */}
      {feedback && (
        <div className={`ngo-feedback-banner ${feedback.type}`}>
          {feedback.type === 'success' ? (
            <CheckCircle2 size={18} />
          ) : (
            <AlertTriangle size={18} />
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

      {/* 2. LIVE FOOD PREFERENCES SUMMARY CARD */}
      <div className="preferences-summary-card">
        <div className="summary-header-row">
          <div className="summary-title-col">
            <Sparkles size={18} className="sparkle-gold" />
            <h4>Active Matching Profile Summary</h4>
          </div>
          <span className="summary-live-tag">Live Policy Active</span>
        </div>

        <div className="summary-grid">
          <div className="summary-stat-box">
            <span className="summary-stat-label">Accepted Categories</span>
            <div className="summary-stat-chips">
              {preferences.accepted_categories?.length > 0 ? (
                preferences.accepted_categories.map((c) => (
                  <span key={c} className="summary-chip">{c}</span>
                ))
              ) : (
                <span className="summary-empty-note">None selected</span>
              )}
            </div>
          </div>

          <div className="summary-stat-box">
            <span className="summary-stat-label">Dietary Standards</span>
            <div className="summary-stat-chips">
              {preferences.dietary_preferences?.length > 0 ? (
                preferences.dietary_preferences.map((d) => (
                  <span key={d} className="summary-chip green">{d}</span>
                ))
              ) : (
                <span className="summary-empty-note">All dietary types</span>
              )}
            </div>
          </div>

          <div className="summary-stat-box">
            <span className="summary-stat-label">Daily Capacity &amp; Range</span>
            <div className="summary-stat-text">
              <strong>{preferences.min_quantity_portions} – {preferences.max_quantity_portions} {preferences.preferred_unit}</strong>
              <small>Max Radius: {preferences.max_pickup_distance_km} km</small>
            </div>
          </div>

          <div className="summary-stat-box">
            <span className="summary-stat-label">Cold Storage Facility</span>
            <div className="summary-stat-text">
              <strong>{preferences.has_refrigeration ? 'Refrigerated Storage Active' : 'No Refrigeration'}</strong>
              <small>{preferences.storage_type}</small>
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="preferences-form">
        <div className="pref-sections-stack">
          {/* SECTION A & B: ACCEPTED CATEGORIES & DIETARY PREFERENCES */}
          <div className="ngo-pref-card">
            <div className="card-header-bar">
              <div className="card-header-title">
                <Utensils size={18} className="header-icon" />
                <h3>A. Accepted Food Categories &amp; B. Dietary Standards</h3>
              </div>
              <span className="section-pill">Primary Food Criteria</span>
            </div>

            <div className="card-body-content">
              {/* Categories */}
              <div className="pref-group-block">
                <label className="pref-block-title">
                  Accepted Food Categories (Select all that apply)
                </label>
                <p className="pref-block-desc">
                  Select the types of surplus food items your shelter is equipped to collect and safely distribute.
                </p>
                <div className="chip-selector-grid">
                  {FOOD_CATEGORY_OPTIONS.map((cat) => {
                    const isSelected = preferences.accepted_categories?.includes(cat);
                    return (
                      <button
                        type="button"
                        key={cat}
                        className={`chip-button ${isSelected ? 'active' : ''}`}
                        onClick={() => handleToggleArrayItem('accepted_categories', cat)}
                      >
                        <span className="chip-check-icon">
                          {isSelected && <Check size={13} />}
                        </span>
                        <span>{cat}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dietary Preferences */}
              <div className="pref-group-block">
                <label className="pref-block-title">
                  Dietary Preferences &amp; Cultural Requirements
                </label>
                <p className="pref-block-desc">
                  Filter donor kitchens to align with your beneficiaries' religious or dietary standards.
                </p>
                <div className="chip-selector-grid">
                  {DIETARY_OPTIONS.map((diet) => {
                    const isSelected = preferences.dietary_preferences?.includes(diet);
                    return (
                      <button
                        type="button"
                        key={diet}
                        className={`chip-button ${isSelected ? 'active green' : ''}`}
                        onClick={() => handleToggleArrayItem('dietary_preferences', diet)}
                      >
                        <span className="chip-check-icon">
                          {isSelected && <Check size={13} />}
                        </span>
                        <span>{diet}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* SECTION C & D: RESTRICTIONS & ALLERGENS */}
          <div className="ngo-pref-card">
            <div className="card-header-bar">
              <div className="card-header-title">
                <ShieldAlert size={18} className="header-icon" />
                <h3>C. Food Restrictions &amp; D. Allergen Filters</h3>
              </div>
              <span className="section-pill alert">Safety &amp; Compliance</span>
            </div>

            <div className="card-body-content">
              {/* Restrictions Text */}
              <div className="pref-group-block">
                <label className="pref-block-title" htmlFor="food_restrictions">
                  Food Restrictions (Items you CANNOT accept)
                </label>
                <p className="pref-block-desc">
                  Specify any specific food items, cooking conditions, or packaging flaws that will be rejected on arrival.
                </p>
                <textarea
                  id="food_restrictions"
                  rows={2}
                  value={preferences.food_restrictions}
                  onChange={(e) => handleFieldChange('food_restrictions', e.target.value)}
                  placeholder="e.g. No raw seafood, no open sauce jars, no food exceeding 3 hours post-cooking without temperature control."
                />
              </div>

              {/* Allergen Restrictions */}
              <div className="pref-group-block">
                <label className="pref-block-title">
                  Allergen Restrictions (Exclude donations containing)
                </label>
                <p className="pref-block-desc">
                  Protect beneficiaries with sensitive medical conditions or severe food allergies.
                </p>
                <div className="chip-selector-grid">
                  {ALLERGEN_OPTIONS.map((allergen) => {
                    const isSelected = preferences.allergen_restrictions?.includes(allergen);
                    return (
                      <button
                        type="button"
                        key={allergen}
                        className={`chip-button allergen ${isSelected ? 'active red' : ''}`}
                        onClick={() => handleToggleArrayItem('allergen_restrictions', allergen)}
                      >
                        <span className="chip-check-icon">
                          {isSelected && <Check size={13} />}
                        </span>
                        <span>{allergen}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* SECTION E: FOOD QUALITY & PACKAGING */}
          <div className="ngo-pref-card">
            <div className="card-header-bar">
              <div className="card-header-title">
                <PackageCheck size={18} className="header-icon" />
                <h3>E. Food Quality &amp; Packaging Standards</h3>
              </div>
              <span className="section-pill">FSSAI Hygiene</span>
            </div>

            <div className="card-body-content">
              <div className="pref-group-block">
                <label className="pref-block-title">
                  Acceptable Food Conditions
                </label>
                <p className="pref-block-desc">
                  Indicate which packaging and freshness states your shelter is willing to accept.
                </p>
                <div className="chip-selector-grid">
                  {QUALITY_PACKAGING_OPTIONS.map((pkg) => {
                    const isSelected = preferences.food_quality_packaging?.includes(pkg);
                    return (
                      <button
                        type="button"
                        key={pkg}
                        className={`chip-button ${isSelected ? 'active' : ''}`}
                        onClick={() => handleToggleArrayItem('food_quality_packaging', pkg)}
                      >
                        <span className="chip-check-icon">
                          {isSelected && <Check size={13} />}
                        </span>
                        <span>{pkg}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* SECTION F & G: QUANTITY CAPACITY & BENEFICIARY NUMBERS */}
          <div className="ngo-pref-card">
            <div className="card-header-bar">
              <div className="card-header-title">
                <Scale size={18} className="header-icon" />
                <h3>F. Quantity Limits &amp; G. Beneficiary Scale</h3>
              </div>
              <span className="section-pill">Volume Matching</span>
            </div>

            <div className="card-body-content">
              <div className="form-row">
                <div className="form-group flex-1">
                  <label htmlFor="min_quantity_portions">Minimum Acceptable Quantity</label>
                  <input
                    id="min_quantity_portions"
                    type="number"
                    min="1"
                    max="500"
                    value={preferences.min_quantity_portions}
                    onChange={(e) => handleFieldChange('min_quantity_portions', Number(e.target.value))}
                  />
                  <small className="field-hint">Smallest batch worth dispatching a courier for</small>
                </div>

                <div className="form-group flex-1">
                  <label htmlFor="max_quantity_portions">Maximum Acceptable Quantity</label>
                  <input
                    id="max_quantity_portions"
                    type="number"
                    min="5"
                    max="5000"
                    value={preferences.max_quantity_portions}
                    onChange={(e) => handleFieldChange('max_quantity_portions', Number(e.target.value))}
                  />
                  <small className="field-hint">Maximum surplus volume your shelter can consume</small>
                </div>

                <div className="form-group flex-1">
                  <label htmlFor="preferred_unit">Preferred Volume Unit</label>
                  <select
                    id="preferred_unit"
                    value={preferences.preferred_unit}
                    onChange={(e) => handleFieldChange('preferred_unit', e.target.value)}
                  >
                    {UNIT_OPTIONS.map((u) => (
                      <option key={u} value={u}>
                        {u.charAt(0).toUpperCase() + u.slice(1)}
                      </option>
                    ))}
                  </select>
                  <small className="field-hint">e.g. 50 meals or 25 kg</small>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label htmlFor="beneficiaries_count">Number of Beneficiaries</label>
                  <input
                    id="beneficiaries_count"
                    type="number"
                    min="5"
                    max="10000"
                    value={preferences.beneficiaries_count}
                    onChange={(e) => handleFieldChange('beneficiaries_count', Number(e.target.value))}
                  />
                  <small className="field-hint">Registered children, patients, or community residents</small>
                </div>

                <div className="form-group flex-1">
                  <label htmlFor="daily_food_requirement_portions">Daily Food Requirement</label>
                  <input
                    id="daily_food_requirement_portions"
                    type="number"
                    min="10"
                    max="10000"
                    value={preferences.daily_food_requirement_portions}
                    onChange={(e) => handleFieldChange('daily_food_requirement_portions', Number(e.target.value))}
                  />
                  <small className="field-hint">Total daily meal deficit across all shelter shifts</small>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION H & I: PICKUP & STORAGE CAPACITY */}
          <div className="ngo-pref-card">
            <div className="card-header-bar">
              <div className="card-header-title">
                <Warehouse size={18} className="header-icon" />
                <h3>H. Pickup Preferences &amp; I. Storage Facilities</h3>
              </div>
              <span className="section-pill">Logistics &amp; Infrastructure</span>
            </div>

            <div className="card-body-content">
              {/* Pickup distance */}
              <div className="form-group">
                <div className="range-slider-label">
                  <label htmlFor="max_pickup_distance_km">
                    Maximum Pickup Perimeter Distance: <strong>{preferences.max_pickup_distance_km} km</strong>
                  </label>
                  <span className="range-badge">Pune City Radius</span>
                </div>
                <input
                  id="max_pickup_distance_km"
                  type="range"
                  min="2"
                  max="35"
                  step="0.5"
                  value={preferences.max_pickup_distance_km}
                  onChange={(e) => handleFieldChange('max_pickup_distance_km', Number(e.target.value))}
                  className="pref-range-slider"
                />
                <div className="range-ticks">
                  <span>2 km (Local)</span>
                  <span>10 km (Suburbs)</span>
                  <span>20 km (Wider Pune)</span>
                  <span>35 km (PMC + PCMC)</span>
                </div>
              </div>

              {/* Toggles: Arrange Pickup & Delivery Assistance */}
              <div className="toggle-cards-row">
                <div className="toggle-card">
                  <div className="toggle-text">
                    <strong>Can NGO Arrange Own Pickup?</strong>
                    <p>Enable if you have a volunteer vehicle or transport team to collect food directly from kitchens.</p>
                  </div>
                  <label className="switch-toggle" aria-label="Can arrange own pickup">
                    <input
                      type="checkbox"
                      checked={preferences.can_arrange_pickup}
                      onChange={(e) => handleFieldChange('can_arrange_pickup', e.target.checked)}
                    />
                    <span className="slider-round" />
                  </label>
                </div>

                <div className="toggle-card">
                  <div className="toggle-text">
                    <strong>Requires EV Delivery Assistance?</strong>
                    <p>Request automatic dispatch of FeedForward Ather EV couriers with insulated thermal boxes.</p>
                  </div>
                  <label className="switch-toggle" aria-label="Requires delivery assistance">
                    <input
                      type="checkbox"
                      checked={preferences.requires_delivery_assistance}
                      onChange={(e) => handleFieldChange('requires_delivery_assistance', e.target.checked)}
                    />
                    <span className="slider-round" />
                  </label>
                </div>
              </div>

              {/* Storage details */}
              <div className="form-row" style={{ marginTop: '16px' }}>
                <div className="form-group flex-1">
                  <label htmlFor="storage_type">Facility Storage Infrastructure</label>
                  <select
                    id="storage_type"
                    value={preferences.storage_type}
                    onChange={(e) => handleFieldChange('storage_type', e.target.value)}
                  >
                    {STORAGE_TYPE_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group flex-1">
                  <label htmlFor="storage_capacity_description">Storage Capacity Details</label>
                  <input
                    id="storage_capacity_description"
                    type="text"
                    value={preferences.storage_capacity_description}
                    onChange={(e) => handleFieldChange('storage_capacity_description', e.target.value)}
                    placeholder="e.g. 350L refrigeration unit + 2 insulated hot containers"
                  />
                </div>
              </div>

              <div className="toggle-card" style={{ marginTop: '12px' }}>
                <div className="toggle-text">
                  <strong>Refrigeration Available On-Site?</strong>
                  <p>Confirms compliance for storing dairy products, fresh produce, and cooked food beyond 2 hours.</p>
                </div>
                <label className="switch-toggle" aria-label="Has refrigeration">
                  <input
                    type="checkbox"
                    checked={preferences.has_refrigeration}
                    onChange={(e) => handleFieldChange('has_refrigeration', e.target.checked)}
                  />
                  <span className="slider-round" />
                </label>
              </div>
            </div>
          </div>

          {/* SECTION J: PICKUP AVAILABILITY DAYS & HOURS */}
          <div className="ngo-pref-card">
            <div className="card-header-bar">
              <div className="card-header-title">
                <Calendar size={18} className="header-icon" />
                <h3>J. Pickup Availability &amp; Shift Schedule</h3>
              </div>
              <span className="section-pill">Timing Windows</span>
            </div>

            <div className="card-body-content">
              <div className="pref-group-block">
                <label className="pref-block-title">
                  Available Pickup Days (Select days shelter accepts surplus)
                </label>
                <div className="days-selector-row">
                  {DAYS_OF_WEEK.map((day) => {
                    const isSelected = preferences.available_days?.includes(day);
                    return (
                      <button
                        type="button"
                        key={day}
                        className={`day-button ${isSelected ? 'active' : ''}`}
                        onClick={() => handleToggleArrayItem('available_days', day)}
                      >
                        <span className="day-name">{day.slice(0, 3)}</span>
                        <span className="day-full">{day}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="form-row" style={{ marginTop: '16px' }}>
                <div className="form-group flex-1">
                  <label htmlFor="operating_hours">Active Acceptance Hours</label>
                  <input
                    id="operating_hours"
                    type="text"
                    value={preferences.operating_hours}
                    onChange={(e) => handleFieldChange('operating_hours', e.target.value)}
                    placeholder="e.g. 08:00 AM - 09:30 PM"
                  />
                </div>

                <div className="form-group flex-2">
                  <label htmlFor="special_notes">Special Availability Notes</label>
                  <input
                    id="special_notes"
                    type="text"
                    value={preferences.special_notes}
                    onChange={(e) => handleFieldChange('special_notes', e.target.value)}
                    placeholder="e.g. Gate 2 open 24/7 for night food drives; call coordinator on arrival."
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM SAVE BAR */}
        <div className="ngo-bottom-sticky-bar">
          <div className="bottom-bar-content">
            <span className="bottom-bar-hint">
              These preferences govern your organization's eligibility for real-time surplus notifications and courier route pairing in Pune.
            </span>
            <div className="bottom-bar-buttons">
              <button
                type="submit"
                className="btn-ngo-primary"
                disabled={saving}
              >
                {saving ? (
                  <>
                    <div className="btn-spinner" />
                    <span>Saving Preferences...</span>
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    <span>Save All Preferences</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
