/**
 * Geospatial Validation & OpenStreetMap Nominatim Geocoding Utilities
 * Ensures invalid/missing coordinates never crash Leaflet maps and provides
 * graceful reverse/forward geocoding for restaurant pickup locations.
 */

export const DEFAULT_PUNE_VIEWPORT = {
  lat: 18.5204,
  lng: 73.8567,
};

/**
 * Validates that latitude and longitude are finite numbers within Earth bounds
 * and not an uninitialized (0, 0) coordinate.
 */
export function isValidCoordinates(lat, lng) {
  if (lat === null || lat === undefined || lng === null || lng === undefined) {
    return false;
  }
  if (lat === '' || lng === '') {
    return false;
  }
  const numLat = Number(lat);
  const numLng = Number(lng);
  if (!Number.isFinite(numLat) || !Number.isFinite(numLng)) {
    return false;
  }
  if (numLat < -90 || numLat > 90 || numLng < -180 || numLng > 180) {
    return false;
  }
  // Reject Null Island (0, 0) which indicates uninitialized defaults
  if (Math.abs(numLat) < 0.0001 && Math.abs(numLng) < 0.0001) {
    return false;
  }
  return true;
}

/**
 * Parses coordinate values safely and rounds to 6 decimal places (~11cm accuracy).
 */
export function parseCoordinatePair(lat, lng) {
  if (!isValidCoordinates(lat, lng)) return null;
  return {
    lat: Number(Number(lat).toFixed(6)),
    lng: Number(Number(lng).toFixed(6)),
  };
}

/**
 * Formats coordinates for human-readable display.
 */
export function formatCoordinates(lat, lng) {
  const pair = parseCoordinatePair(lat, lng);
  if (!pair) return 'Coordinates not set';
  return `${pair.lat.toFixed(6)}, ${pair.lng.toFixed(6)}`;
}

/**
 * Wraps navigator.geolocation.getCurrentPosition with friendly error messages.
 */
export function requestCurrentPosition(options = {}) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      reject(new Error('GPS geolocation is not supported by this browser. Please enter your address or click the map pin.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const pair = parseCoordinatePair(position.coords.latitude, position.coords.longitude);
        if (!pair) {
          reject(new Error('Device returned invalid GPS coordinates. Please adjust the pin manually.'));
          return;
        }
        resolve({
          ...pair,
          accuracy: position.coords.accuracy ? Math.round(position.coords.accuracy) : null,
        });
      },
      (err) => {
        if (err.code === 1) {
          reject(new Error('Location permission was denied. Allow GPS access in browser settings or drag the map pin manually.'));
        } else if (err.code === 2) {
          reject(new Error('GPS position is currently unavailable. Please search your address or place the pin on the map.'));
        } else if (err.code === 3) {
          reject(new Error('GPS request timed out. Please try again or set your pickup location on the map.'));
        } else {
          reject(new Error(err.message || 'Could not capture GPS location.'));
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 15000,
        ...options,
      }
    );
  });
}

/**
 * Reverse geocodes [lat, lng] into a readable street address using OpenStreetMap Nominatim.
 * Returns { address, displayName, ok } and fails gracefully without throwing.
 */
export async function reverseGeocodeCoords(lat, lng) {
  const pair = parseCoordinatePair(lat, lng);
  if (!pair) {
    return { ok: false, address: '', error: 'Invalid coordinates' };
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);

    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(pair.lat)}&lon=${encodeURIComponent(pair.lng)}&addressdetails=1`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      return { ok: false, address: '', error: `Geocoder HTTP ${res.status}` };
    }

    const data = await res.json();
    const a = data?.address || {};
    const compactParts = [
      a.house_number && a.road ? `${a.house_number} ${a.road}` : a.road || a.pedestrian || a.amenity,
      a.neighbourhood || a.suburb || a.residential,
      a.city || a.town || a.village || a.county,
      a.state,
      a.postcode,
    ].filter(Boolean);

    const formattedAddress = compactParts.length > 0
      ? compactParts.join(', ')
      : (data?.display_name || '');

    return {
      ok: Boolean(formattedAddress),
      address: formattedAddress,
      displayName: data?.display_name || formattedAddress,
    };
  } catch (err) {
    return {
      ok: false,
      address: '',
      error: err?.message || 'Reverse geocoding unavailable',
    };
  }
}

/**
 * Forward geocodes a street address into [lat, lng] using OpenStreetMap Nominatim.
 * Returns { ok, lat, lng, address, error } and fails gracefully.
 */
export async function forwardGeocodeAddress(query) {
  const cleaned = String(query || '').trim();
  if (!cleaned || cleaned.length < 3) {
    return { ok: false, error: 'Please enter at least 3 characters to search an address.' };
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);

    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(cleaned)}&limit=1&addressdetails=1`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      return { ok: false, error: `Address lookup failed (HTTP ${res.status}).` };
    }

    const results = await res.json();
    if (!Array.isArray(results) || results.length === 0) {
      return { ok: false, error: 'Address not found. Try adding city/area (e.g. Pune) or drag the map pin.' };
    }

    const top = results[0];
    const pair = parseCoordinatePair(top.lat, top.lon);
    if (!pair) {
      return { ok: false, error: 'Geocoder returned invalid coordinates.' };
    }

    return {
      ok: true,
      lat: pair.lat,
      lng: pair.lng,
      address: top.display_name || cleaned,
    };
  } catch (err) {
    return {
      ok: false,
      error: err?.name === 'AbortError'
        ? 'Address lookup timed out. You can still place the pin manually on the map.'
        : 'Address lookup unavailable offline. Click or drag the pin on the map.',
    };
  }
}
