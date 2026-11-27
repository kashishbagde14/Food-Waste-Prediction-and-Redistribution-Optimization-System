import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  LocateFixed,
  Search,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Navigation,
  Crosshair,
} from 'lucide-react';
import {
  DEFAULT_PUNE_VIEWPORT,
  formatCoordinates,
  forwardGeocodeAddress,
  isValidCoordinates,
  parseCoordinatePair,
  requestCurrentPosition,
  reverseGeocodeCoords,
} from '../../lib/geoUtils';

/**
 * Interactive Leaflet Pickup Location & GPS Picker for Restaurant Donations.
 * Captures real browser GPS coordinates, supports manual address search,
 * interactive map pin placement/dragging, reverse geocoding, and explicit confirmation.
 */
export default function PickupLocationPicker({
  coords,
  onCoordsChange,
  address,
  onAddressChange,
  isConfirmed,
  onConfirmChange,
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  const [locatingGps, setLocatingGps] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [detectedAddress, setDetectedAddress] = useState('');
  const [gpsStatusMsg, setGpsStatusMsg] = useState('');
  const [gpsError, setGpsError] = useState('');
  const [gpsAccuracy, setGpsAccuracy] = useState(null);
  const [manualLatInput, setManualLatInput] = useState(
    isValidCoordinates(coords?.lat, coords?.lng) ? String(coords.lat) : ''
  );
  const [manualLngInput, setManualLngInput] = useState(
    isValidCoordinates(coords?.lat, coords?.lng) ? String(coords.lng) : ''
  );

  // Keep manual lat/lng text boxes synchronized with coords prop
  useEffect(() => {
    if (isValidCoordinates(coords?.lat, coords?.lng)) {
      setManualLatInput(Number(coords.lat).toFixed(6));
      setManualLngInput(Number(coords.lng).toFixed(6));
    }
  }, [coords?.lat, coords?.lng]);

  // Helper to apply a verified coordinate pair and reverse-geocode it
  const applyNewCoordinates = async (lat, lng, options = {}) => {
    const {
      sourceLabel = 'Map pin updated',
      shouldReverseGeocode = true,
      preserveManualAddress = false,
      accuracy = null,
    } = options;

    const pair = parseCoordinatePair(lat, lng);
    if (!pair) {
      setGpsError('Invalid GPS coordinates. Latitude must be -90 to 90 and Longitude -180 to 180 (non-zero).');
      return;
    }

    setGpsError('');
    setGpsAccuracy(accuracy);
    onCoordsChange(pair);
    onConfirmChange(false);
    setGpsStatusMsg(`${sourceLabel}: ${formatCoordinates(pair.lat, pair.lng)}`);

    if (shouldReverseGeocode) {
      setGeocoding(true);
      const rev = await reverseGeocodeCoords(pair.lat, pair.lng);
      setGeocoding(false);

      if (rev.ok && rev.address) {
        setDetectedAddress(rev.address);
        if (!preserveManualAddress) {
          onAddressChange(rev.address);
        }
      }
    }
  };

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const hasInitialCoords = isValidCoordinates(coords?.lat, coords?.lng);
    const initialCenter = hasInitialCoords
      ? [Number(coords.lat), Number(coords.lng)]
      : [DEFAULT_PUNE_VIEWPORT.lat, DEFAULT_PUNE_VIEWPORT.lng];

    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: hasInitialCoords ? 16 : 12,
      zoomControl: true,
      attributionControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      subdomains: ['a', 'b', 'c'],
      maxZoom: 19,
      crossOrigin: true,
    }).addTo(map);

    L.control
      .attribution({
        position: 'bottomright',
        prefix: '<span style="font-size:0.65rem">© OpenStreetMap</span>',
      })
      .addTo(map);

    // Click anywhere on map to place/move pickup pin
    map.on('click', (e) => {
      const { lat, lng } = e.latlng;
      applyNewCoordinates(lat, lng, {
        sourceLabel: 'Pin placed manually on map',
        shouldReverseGeocode: true,
      });
    });

    mapRef.current = map;

    // Ensure Leaflet renders tiles properly inside animated modal
    const timer1 = setTimeout(() => map.invalidateSize(), 180);
    const timer2 = setTimeout(() => map.invalidateSize(), 450);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync Leaflet marker with coords state
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!isValidCoordinates(coords?.lat, coords?.lng)) {
      if (markerRef.current) {
        map.removeLayer(markerRef.current);
        markerRef.current = null;
      }
      return;
    }

    const latLng = [Number(coords.lat), Number(coords.lng)];

    if (!markerRef.current) {
      const pinIcon = L.divIcon({
        className: 'pickup-pin-div-icon',
        html: `
          <div class="pickup-leaflet-pin ${isConfirmed ? 'confirmed' : ''}">
            <div class="pickup-pin-pulse"></div>
            <div class="pickup-pin-head">📍</div>
          </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      });

      const marker = L.marker(latLng, {
        icon: pinIcon,
        draggable: true,
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        applyNewCoordinates(pos.lat, pos.lng, {
          sourceLabel: 'Pin adjusted manually',
          shouldReverseGeocode: true,
        });
      });

      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng(latLng);
      const updatedIcon = L.divIcon({
        className: 'pickup-pin-div-icon',
        html: `
          <div class="pickup-leaflet-pin ${isConfirmed ? 'confirmed' : ''}">
            <div class="pickup-pin-pulse"></div>
            <div class="pickup-pin-head">${isConfirmed ? '✓' : '📍'}</div>
          </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      });
      markerRef.current.setIcon(updatedIcon);
    }

    map.panTo(latLng, { animate: true });
    if (map.getZoom() < 15) {
      map.setZoom(16, { animate: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coords?.lat, coords?.lng, isConfirmed]);

  // Capture Browser GPS Location
  const handleUseCurrentLocation = async () => {
    setLocatingGps(true);
    setGpsError('');
    setGpsStatusMsg('Requesting browser GPS permission...');

    try {
      const pos = await requestCurrentPosition();
      await applyNewCoordinates(pos.lat, pos.lng, {
        sourceLabel: 'GPS captured',
        shouldReverseGeocode: true,
        accuracy: pos.accuracy,
      });
    } catch (err) {
      setGpsError(err.message);
      setGpsStatusMsg('');
    } finally {
      setLocatingGps(false);
    }
  };

  // Search manual address on map
  const handleFindAddressOnMap = async () => {
    setGpsError('');
    setGeocoding(true);
    const res = await forwardGeocodeAddress(address);
    setGeocoding(false);

    if (!res.ok) {
      setGpsError(res.error || 'Could not locate address on map.');
      return;
    }

    setDetectedAddress(res.address);
    await applyNewCoordinates(res.lat, res.lng, {
      sourceLabel: 'Located from address',
      shouldReverseGeocode: false,
      preserveManualAddress: true,
    });
  };

  // Apply manually typed coordinates
  const handleApplyManualCoords = () => {
    const lat = Number(manualLatInput);
    const lng = Number(manualLngInput);
    if (!isValidCoordinates(lat, lng)) {
      setGpsError('Enter valid latitude (-90 to 90) and longitude (-180 to 180).');
      return;
    }
    applyNewCoordinates(lat, lng, {
      sourceLabel: 'Coordinates updated manually',
      shouldReverseGeocode: true,
    });
  };

  // Confirm location lock
  const handleConfirmLocation = () => {
    if (!isValidCoordinates(coords?.lat, coords?.lng)) {
      setGpsError('Please capture your GPS location or place the pin on the map before confirming.');
      return;
    }
    if (!String(address || '').trim()) {
      setGpsError('Please enter or verify a pickup address before confirming.');
      return;
    }
    setGpsError('');
    onConfirmChange(true);
  };

  const hasValidCoords = isValidCoordinates(coords?.lat, coords?.lng);

  return (
    <div className="pickup-gps-section">
      <div className="pickup-gps-header">
        <div className="pickup-gps-title-wrap">
          <div className="pickup-gps-icon-badge">
            <Navigation size={16} />
          </div>
          <div>
            <h4 className="pickup-gps-title">Pickup Location &amp; GPS</h4>
            <p className="pickup-gps-subtitle">
              Capture exact kitchen coordinates so nearby NGOs and EV couriers can navigate directly to your bay.
            </p>
          </div>
        </div>

        <button
          type="button"
          className="btn-use-gps"
          onClick={handleUseCurrentLocation}
          disabled={locatingGps}
        >
          {locatingGps ? (
            <>
              <Loader2 size={15} className="spin" />
              <span>Locating GPS...</span>
            </>
          ) : (
            <>
              <LocateFixed size={15} />
              <span>Use My Current Location</span>
            </>
          )}
        </button>
      </div>

      {/* GPS / Geocoding Error or Status */}
      {gpsError && (
        <div className="gps-feedback-banner error" role="alert">
          <AlertCircle size={15} />
          <span>{gpsError}</span>
        </div>
      )}

      {!gpsError && gpsStatusMsg && (
        <div className="gps-feedback-banner info">
          <Crosshair size={15} />
          <span>
            {gpsStatusMsg}
            {gpsAccuracy ? ` (±${gpsAccuracy}m accuracy)` : ''}
          </span>
        </div>
      )}

      {/* Manual Address Entry + Lookup */}
      <div className="form-group-block" style={{ gap: 6 }}>
        <label className="field-group-label" htmlFor="pickup-address-input">
          <span>Pickup Address *</span>
          <small>Auto-detected from GPS or enter manually</small>
        </label>
        <div className="address-search-row">
          <div className="input-with-icon" style={{ flex: 1 }}>
            <MapPin size={16} />
            <input
              id="pickup-address-input"
              type="text"
              required
              className="styled-text-input with-icon"
              value={address}
              onChange={(e) => {
                onAddressChange(e.target.value);
                if (isConfirmed) onConfirmChange(false);
              }}
              placeholder="e.g. 1218/1, FC Road, Shivajinagar, Pune"
            />
          </div>
          <button
            type="button"
            className="btn-find-address"
            onClick={handleFindAddressOnMap}
            disabled={geocoding || !String(address || '').trim()}
            title="Locate typed address on map"
          >
            {geocoding ? <Loader2 size={14} className="spin" /> : <Search size={14} />}
            <span>Find on Map</span>
          </button>
        </div>
      </div>

      {/* Detected Address Readout */}
      {detectedAddress && (
        <div className="detected-address-chip">
          <MapPin size={13} />
          <span>
            <strong>Detected Address:</strong> {detectedAddress}
          </span>
        </div>
      )}

      {/* Interactive Leaflet Map */}
      <div className="pickup-map-frame">
        <div ref={mapContainerRef} className="pickup-leaflet-canvas" />
        <div className="pickup-map-hint-overlay">
          <span>
            {hasValidCoords
              ? 'Drag the pin or click map to fine-tune pickup entrance'
              : 'Click "Use My Current Location" or click on map to set pickup pin'}
          </span>
        </div>
      </div>

      {/* Coordinates Display + Manual Override + Confirm Location */}
      <div className="pickup-coords-footer">
        <div className="coords-inputs-group">
          <div className="coord-field">
            <label htmlFor="pickup-lat-input">Latitude</label>
            <input
              id="pickup-lat-input"
              type="number"
              step="0.000001"
              placeholder="e.g. 18.524600"
              value={manualLatInput}
              onChange={(e) => setManualLatInput(e.target.value)}
              onBlur={handleApplyManualCoords}
            />
          </div>
          <div className="coord-field">
            <label htmlFor="pickup-lng-input">Longitude</label>
            <input
              id="pickup-lng-input"
              type="number"
              step="0.000001"
              placeholder="e.g. 73.841500"
              value={manualLngInput}
              onChange={(e) => setManualLngInput(e.target.value)}
              onBlur={handleApplyManualCoords}
            />
          </div>
        </div>

        <button
          type="button"
          className={`btn-confirm-location ${isConfirmed ? 'is-confirmed' : ''}`}
          onClick={handleConfirmLocation}
          disabled={!hasValidCoords}
        >
          <CheckCircle2 size={16} />
          <span>{isConfirmed ? 'Location Confirmed' : 'Confirm Location'}</span>
        </button>
      </div>

      {hasValidCoords && (
        <div className={`coords-summary-line ${isConfirmed ? 'confirmed' : 'pending'}`}>
          <span>
            {isConfirmed ? '✓ Confirmed GPS Coordinates: ' : 'Pending Confirmation — Coordinates: '}
            <strong>{formatCoordinates(coords.lat, coords.lng)}</strong>
          </span>
        </div>
      )}
    </div>
  );
}
