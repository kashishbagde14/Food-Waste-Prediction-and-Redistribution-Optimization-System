/**
 * OSRM Routing Service for FeedForward Delivery Tracking
 * Computes road-accurate routing polylines between locations using OpenStreetMap OSRM.
 * Includes graceful fallback with realistic curve interpolation if OSRM is offline.
 */

// Pune reference coordinates
export const PUNE_COORDINATES = {
  center: [18.5204, 73.8567],
  vaishaliKitchen: [18.5246, 73.8415], // FC Road
  hopeHarborShelter: [18.5375, 73.8955], // Koregaon Park
  robinHoodShelter: [18.5160, 73.8390], // Deccan Gymkhana
  annakshetraShelter: [18.5140, 73.8800] // Camp
};

/**
 * Calculate Haversine distance in kilometers between two coordinates
 */
export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return parseFloat((R * c).toFixed(2));
}

/**
 * Estimate travel time in minutes based on urban EV scooter speed (~25 km/h + 3 min traffic buffer)
 */
export function estimateArrivalMinutes(distanceKm) {
  if (!distanceKm || distanceKm <= 0) return 3;
  const speedKmh = 24; // Average urban EV scooter speed in Pune
  const travelMinutes = (distanceKm / speedKmh) * 60;
  return Math.max(3, Math.round(travelMinutes + 2));
}

/**
 * Calculate heading / bearing in degrees between two points
 */
export function calculateBearing(startLat, startLng, destLat, destLng) {
  const y = Math.sin(destLng - startLng) * Math.cos(destLat);
  const x =
    Math.cos(startLat) * Math.sin(destLat) -
    Math.sin(startLat) * Math.cos(destLat) * Math.cos(destLng - startLng);
  let brng = (Math.atan2(y, x) * 180) / Math.PI;
  return (brng + 360) % 360;
}

/**
 * Fetch real road route from OpenStreetMap OSRM public routing API
 * @param {[number, number]} start [lat, lng]
 * @param {[number, number]} end [lat, lng]
 * @returns {Promise<{ coordinates: [number, number][], distanceKm: number, durationMinutes: number, isRealRoute: boolean }>}
 */
export async function getDeliveryRoute(start, end) {
  if (
    !start ||
    !end ||
    !Number.isFinite(Number(start[0])) ||
    !Number.isFinite(Number(start[1])) ||
    !Number.isFinite(Number(end[0])) ||
    !Number.isFinite(Number(end[1]))
  ) {
    return {
      coordinates: [],
      distanceKm: 0,
      durationMinutes: 0,
      isRealRoute: false,
      error: 'Valid origin and destination GPS coordinates are required for routing.',
    };
  }

  const startLat = Number(start[0]);
  const startLng = Number(start[1]);
  const endLat = Number(end[0]);
  const endLng = Number(end[1]);
  let fallbackReason = null;

  // Try fetching actual turn-by-turn road geometry from OSRM
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500); // 4.5s timeout

    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`;
    const response = await fetch(osrmUrl, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        // OSRM returns coordinates as [lng, lat], convert to Leaflet's [lat, lng]
        const latLngs = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
        const distanceKm = parseFloat((route.distance / 1000).toFixed(2));
        const durationMinutes = Math.max(2, Math.round(route.duration / 60));

        return {
          coordinates: latLngs,
          distanceKm,
          durationMinutes,
          isRealRoute: true,
          error: null,
        };
      }
      fallbackReason = 'OSRM could not find a drivable road path; showing estimated direct route.';
    } else {
      fallbackReason = `Routing service returned status ${response.status}; showing estimated route.`;
    }
  } catch (err) {
    // Graceful fallback if network is restricted or OSRM demo server is busy
    fallbackReason = 'Live OSRM road routing unavailable; showing estimated route.';
    console.info('OSRM routing live query deferred, using smooth road interpolation:', err.message);
  }

  // Graceful fallback: generate realistic road intermediate waypoints through Pune street grid
  const distanceKm = calculateDistanceKm(startLat, startLng, endLat, endLng);
  const durationMinutes = estimateArrivalMinutes(distanceKm);

  // Generate 8-point interpolated path with gentle road curves
  const steps = 8;
  const coordinates = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // Slight sinusoidal offset simulating city avenues
    const curveOffsetLat = Math.sin(t * Math.PI) * 0.0035;
    const curveOffsetLng = Math.sin(t * Math.PI * 1.5) * -0.0028;

    const lat = startLat + (endLat - startLat) * t + curveOffsetLat;
    const lng = startLng + (endLng - startLng) * t + curveOffsetLng;
    coordinates.push([parseFloat(lat.toFixed(6)), parseFloat(lng.toFixed(6))]);
  }

  return {
    coordinates,
    distanceKm,
    durationMinutes,
    isRealRoute: false,
    error: fallbackReason,
  };
}

/**
 * Builds an external Google Maps directions URL between NGO origin and donation pickup.
 */
export function getGoogleMapsDirectionsUrl(origin, destination) {
  if (!destination || !Number.isFinite(Number(destination[0])) || !Number.isFinite(Number(destination[1]))) {
    return 'https://www.google.com/maps';
  }
  const destStr = `${Number(destination[0]).toFixed(6)},${Number(destination[1]).toFixed(6)}`;
  if (origin && Number.isFinite(Number(origin[0])) && Number.isFinite(Number(origin[1]))) {
    const originStr = `${Number(origin[0]).toFixed(6)},${Number(origin[1]).toFixed(6)}`;
    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(originStr)}&destination=${encodeURIComponent(destStr)}&travelmode=driving`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destStr)}&travelmode=driving`;
}
