import React, { useState } from 'react';
import {
  X,
  Upload,
  Sparkles,
  Utensils,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Clock,
  Loader2,
  Image as ImageIcon
} from 'lucide-react';
import { CATEGORY_IMAGES } from './ExpiringFoodDeck';
import PickupLocationPicker from './PickupLocationPicker';
import { isValidCoordinates, parseCoordinatePair } from '../../lib/geoUtils';

const FOOD_CATEGORIES = [
  { id: 'Rice & Biryani', label: 'Rice & Biryani', icon: '🍚' },
  { id: 'Curries & Gravies', label: 'Curries & Gravies', icon: '🍲' },
  { id: 'Artisan Breads & Bakery', label: 'Artisan Breads & Bakery', icon: '🥖' },
  { id: 'Sandwiches & Wraps', label: 'Sandwiches & Wraps', icon: '🥪' },
  { id: 'Fresh Produce & Salads', label: 'Salads & Produce', icon: '🥗' },
  { id: 'Desserts & Sweets', label: 'Desserts & Sweets', icon: '🍰' },
  { id: 'Standard Mixed', label: 'Prepared Meals', icon: '🍱' },
];

const DIETARY_OPTIONS = [
  'Vegetarian',
  'Vegan',
  'Halal',
  'Gluten-Free',
  'Dairy-Free',
  'Nut-Free'
];

export default function AddDonationModal({
  isOpen,
  onClose,
  client,
  user,
  profile,
  onDonationSuccess,
}) {
  const defaultAddress = profile?.address
    ? profile.address
    : profile?.organization_name
      ? `${profile.organization_name}`
      : '';

  const initialProfileCoords = isValidCoordinates(profile?.lat, profile?.lng)
    ? parseCoordinatePair(profile.lat, profile.lng)
    : null;

  // State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Rice & Biryani');
  const [portions, setPortions] = useState('20');
  const [unit, setUnit] = useState('portions');
  const [selectedDietary, setSelectedDietary] = useState(['Vegetarian']);
  const [pickupAddress, setPickupAddress] = useState(defaultAddress);
  const [pickupCoords, setPickupCoords] = useState(initialProfileCoords);
  const [locationConfirmed, setLocationConfirmed] = useState(Boolean(initialProfileCoords && defaultAddress));
  const [instructions, setInstructions] = useState('');
  
  // Datetime defaults in Asia/Kolkata context
  const getInitialTimes = () => {
    const now = new Date();
    // prep time: now
    const prepStr = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    // expiry time: now + 4 hours
    const expiryDate = new Date(now.getTime() + 4 * 3600 * 1000);
    const expiryStr = new Date(expiryDate.getTime() - expiryDate.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    return { prepStr, expiryStr };
  };

  const initialTimes = getInitialTimes();
  const [prepTime, setPrepTime] = useState(initialTimes.prepStr);
  const [availableUntil, setAvailableUntil] = useState(initialTimes.expiryStr);

  // Image Upload state
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [uploadProgress, setUploadProgress] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  // Toggle dietary tag
  const toggleDietary = (tag) => {
    if (selectedDietary.includes(tag)) {
      setSelectedDietary(selectedDietary.filter((t) => t !== tag));
    } else {
      setSelectedDietary([...selectedDietary, tag]);
    }
  };

  // Image selection handler
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Image size must be under 5MB.');
      return;
    }

    setErrorMsg('');
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Quick preset category image selection
  const selectCategoryPresetImage = (catId) => {
    setCategory(catId);
    if (!imageFile) {
      setImagePreview(CATEGORY_IMAGES[catId] || '');
    }
  };

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    // Validations
    if (!title.trim()) {
      setErrorMsg('Please enter a descriptive food batch title.');
      return;
    }

    const portionNum = Number(portions);
    if (!portionNum || portionNum <= 0) {
      setErrorMsg('Portions must be a positive number.');
      return;
    }

    const prepDate = new Date(prepTime);
    const expiryDate = new Date(availableUntil);
    if (isNaN(expiryDate.getTime())) {
      setErrorMsg('Please provide a valid "Available Until" deadline.');
      return;
    }

    if (expiryDate <= prepDate) {
      setErrorMsg('Availability deadline must be after preparation time.');
      return;
    }

    if (!pickupAddress.trim()) {
      setErrorMsg('Please enter or capture a pickup address for the NGO & courier.');
      return;
    }

    if (!isValidCoordinates(pickupCoords?.lat, pickupCoords?.lng)) {
      setErrorMsg('Please capture your GPS location or place the pickup pin on the map.');
      return;
    }

    if (!locationConfirmed) {
      setErrorMsg('Please click "Confirm Location" in the Pickup Location & GPS section before publishing.');
      return;
    }

    const verifiedPair = parseCoordinatePair(pickupCoords.lat, pickupCoords.lng);
    if (!verifiedPair) {
      setErrorMsg('Invalid GPS coordinates detected. Please re-select your pickup pin on the map.');
      return;
    }

    setSubmitting(true);

    try {
      let finalImageUrl = imagePreview || CATEGORY_IMAGES[category] || '';

      // Upload image to Supabase Storage if bucket exists and file was uploaded
      if (client && imageFile) {
        try {
          const fileExt = imageFile.name.split('.').pop() || 'jpg';
          const fileName = `donation-${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
          const filePath = `${user?.id || 'guest'}/${fileName}`;

          const { data: uploadData, error: uploadErr } = await client.storage
            .from('food-images')
            .upload(filePath, imageFile);

          if (!uploadErr && uploadData) {
            const { data: { publicUrl } } = client.storage
              .from('food-images')
              .getPublicUrl(filePath);
            if (publicUrl) {
              finalImageUrl = publicUrl;
            }
          }
        } catch (storageErr) {
          console.warn('Supabase storage upload notice:', storageErr);
          // Fall back gracefully to data URL or category image
        }
      }

      // Calculate expiry window string for backward compatibility
      const hoursRemaining = Math.max(
        1,
        Math.round((expiryDate.getTime() - Date.now()) / (3600 * 1000))
      );
      const expiryWindowStr = `In ${hoursRemaining} hours`;

      // Base donation record
      const donationPayload = {
        donor_id: user?.id,
        donor_name: profile?.organization_name || profile?.full_name || 'Restaurant Donor',
        title: title.trim(),
        category,
        portions: portionNum,
        expiry_window: expiryWindowStr,
        dietary_tags: selectedDietary.length > 0 ? selectedDietary : [category],
        status: 'available',
        pickup_address: pickupAddress.trim(),
        lat: verifiedPair.lat,
        lng: verifiedPair.lng,
      };

      // Extended columns for rich food tech platform
      const richPayload = {
        ...donationPayload,
        unit,
        image_url: finalImageUrl,
        available_until: expiryDate.toISOString(),
        prep_time: prepDate.toISOString(),
        instructions: instructions.trim() || null,
      };

      let insertedRecord = null;

      // Real Supabase insertion
      if (client && user?.id) {
        // Try inserting with rich attributes first
        let { data, error } = await client
          .from('food_donations')
          .insert(richPayload)
          .select()
          .single();

        // If schema does not have the new columns yet, fall back gracefully to base schema columns!
        if (error && (error.message.includes('column') || error.code === '42703')) {
          console.warn('Fallback to baseline schema columns:', error.message);
          const fallbackRes = await client
            .from('food_donations')
            .insert(donationPayload)
            .select()
            .single();

          if (fallbackRes.error) {
            throw fallbackRes.error;
          }
          data = fallbackRes.data;
        } else if (error) {
          throw error;
        }

        insertedRecord = data;
      } else {
        // Local fallback when Supabase is not configured
        insertedRecord = {
          id: `local-${Date.now()}`,
          ...richPayload,
          created_at: new Date().toISOString(),
        };
      }

      // Reset form fields for next donation
      const nextTimes = getInitialTimes();
      setTitle('');
      setPortions('20');
      setInstructions('');
      setImageFile(null);
      setImagePreview('');
      setPrepTime(nextTimes.prepStr);
      setAvailableUntil(nextTimes.expiryStr);

      // Notify parent of success
      onDonationSuccess(insertedRecord);
      onClose();
    } catch (err) {
      console.error('Failed to publish food donation:', err);
      setErrorMsg(`Database submission error: ${err.message || 'Please check your connection'}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop-overlay" onClick={onClose}>
      <div
        className="add-donation-modal-box"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-donation-title"
      >
        {/* Modal Header */}
        <div className="add-modal-header">
          <div className="header-icon-wrap">
            <Utensils size={22} />
          </div>
          <div className="header-text-wrap">
            <h3 id="add-donation-title">Log Surplus Food Batch</h3>
            <p>Publish fresh kitchen surplus directly to local verified NGOs &amp; couriers.</p>
          </div>
          <button
            type="button"
            className="btn-modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="modal-error-banner" role="alert">
            <AlertCircle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="add-donation-form">
          {/* Section: Category Selector */}
          <div className="form-group-block">
            <label className="field-group-label">
              <span>Food Category</span>
              <small>Select the best matching kitchen category</small>
            </label>
            <div className="category-cards-grid">
              {FOOD_CATEGORIES.map((cat) => (
                <button
                  type="button"
                  key={cat.id}
                  className={`category-select-card ${category === cat.id ? 'selected' : ''}`}
                  onClick={() => selectCategoryPresetImage(cat.id)}
                >
                  <span className="cat-emoji">{cat.icon}</span>
                  <span className="cat-name">{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Section: Food Name */}
          <div className="form-group-block">
            <label className="field-group-label" htmlFor="food-name-input">
              <span>Food Name &amp; Description *</span>
            </label>
            <input
              id="food-name-input"
              type="text"
              required
              className="styled-text-input"
              placeholder="e.g. 40 Portions Vegetable Dum Biryani & Mirchi Ka Salan"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          {/* Section: Quantity & Unit */}
          <div className="form-row-2col">
            <div className="form-group-block">
              <label className="field-group-label" htmlFor="portions-input">
                <span>Quantity *</span>
              </label>
              <input
                id="portions-input"
                type="number"
                min="1"
                max="2000"
                required
                className="styled-text-input"
                value={portions}
                onChange={(e) => setPortions(e.target.value)}
              />
            </div>

            <div className="form-group-block">
              <label className="field-group-label" htmlFor="unit-select">
                <span>Unit</span>
              </label>
              <select
                id="unit-select"
                className="styled-text-input"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              >
                <option value="portions">Portions</option>
                <option value="plates">Plates</option>
                <option value="boxes">Meal Boxes</option>
                <option value="kg">Kilograms (kg)</option>
                <option value="trays">Full Trays</option>
                <option value="packs">Sealed Packs</option>
              </select>
            </div>
          </div>

          {/* Section: Image Upload & Preview */}
          <div className="form-group-block">
            <label className="field-group-label">
              <span>Food Photography</span>
              <small>Upload dish photo or use high-res culinary preset</small>
            </label>

            <div className="image-upload-wrapper">
              <div className="image-preview-box">
                {imagePreview ? (
                  <img src={imagePreview} alt="Dish preview" className="preview-img" />
                ) : (
                  <div className="preview-placeholder">
                    <ImageIcon size={32} />
                    <span>No image selected</span>
                  </div>
                )}
              </div>

              <div className="image-upload-controls">
                <label className="btn-file-upload">
                  <Upload size={16} />
                  <span>Choose File...</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    style={{ display: 'none' }}
                  />
                </label>
                <p className="upload-hint-text">
                  Supports PNG, JPG, WEBP up to 5MB. Falls back to culinary presentation image.
                </p>
              </div>
            </div>
          </div>

          {/* Section: Preparation Time & Available Until (Asia/Kolkata) */}
          <div className="form-row-2col">
            <div className="form-group-block">
              <label className="field-group-label" htmlFor="prep-time-input">
                <span>Preparation Time (IST)</span>
              </label>
              <div className="input-with-icon">
                <Calendar size={16} />
                <input
                  id="prep-time-input"
                  type="datetime-local"
                  required
                  className="styled-text-input with-icon"
                  value={prepTime}
                  onChange={(e) => setPrepTime(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group-block">
              <label className="field-group-label" htmlFor="expiry-time-input">
                <span>Available Until Deadline (IST) *</span>
              </label>
              <div className="input-with-icon">
                <Clock size={16} />
                <input
                  id="expiry-time-input"
                  type="datetime-local"
                  required
                  className="styled-text-input with-icon"
                  value={availableUntil}
                  onChange={(e) => setAvailableUntil(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Section: Dietary Tags */}
          <div className="form-group-block">
            <label className="field-group-label">
              <span>Dietary Certifications</span>
            </label>
            <div className="dietary-tags-selector">
              {DIETARY_OPTIONS.map((tag) => (
                <button
                  type="button"
                  key={tag}
                  className={`dietary-chip-toggle ${selectedDietary.includes(tag) ? 'active' : ''}`}
                  onClick={() => toggleDietary(tag)}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Section: Pickup Location & GPS */}
          <PickupLocationPicker
            coords={pickupCoords}
            onCoordsChange={setPickupCoords}
            address={pickupAddress}
            onAddressChange={setPickupAddress}
            isConfirmed={locationConfirmed}
            onConfirmChange={setLocationConfirmed}
          />

          {/* Section: Instructions */}
          <div className="form-group-block">
            <label className="field-group-label" htmlFor="instructions-input">
              <span>Handling &amp; Packaging Instructions (Optional)</span>
            </label>
            <textarea
              id="instructions-input"
              rows="2"
              className="styled-textarea"
              placeholder="e.g. Packaged in aluminum insulated boxes. Requires thermal carrying bag."
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
            />
          </div>

          {/* Food Hygiene Safety Note */}
          <div className="hygiene-notice-card">
            <CheckCircle2 size={16} />
            <span>
              Food prepared in compliance with FSSAI hygiene guidelines. Sealed in food-safe containers.
            </span>
          </div>

          {/* Actions Bar */}
          <div className="modal-actions-bar">
            <button
              type="button"
              className="btn-modal-cancel"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-modal-submit-rescue"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="spin" />
                  <span>Publishing to Rescue Network...</span>
                </>
              ) : (
                <>
                  <Sparkles size={16} />
                  <span>Publish Surplus Batch</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
