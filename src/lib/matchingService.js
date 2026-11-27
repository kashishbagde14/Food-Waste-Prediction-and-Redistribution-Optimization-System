/**
 * Restaurant to Nearest NGO Matching Service
 * Computes exact Haversine distances between restaurants and verified NGOs in Pune.
 * Dynamic and recalculated whenever data changes.
 */

import { isValidCoordinates } from './geoUtils.js';

const EARTH_RADIUS_KM = 6371;

const CLAIMED_STATUSES = new Set([
  'claim_submitted',
  'awaiting_confirmation',
  'matched',
  'reserved',
  'accepted',
  'confirmed',
  'pickup_scheduling',
  'pickup_scheduled',
  'assigned',
  'courier_assigned',
  'courier_dispatched',
  'picked_up',
  'in_transit',
]);

const COMPLETED_OR_CLOSED_STATUSES = new Set([
  'delivered',
  'completed',
  'collected',
  'expired',
  'cancelled',
  'claim_cancelled',
  'rejected',
  'claim_rejected',
  'pickup_failed',
  'delivery_failed',
  'failed',
]);

export const EXPIRING_SOON_HOURS = 3.0;
export const DEFAULT_NEARBY_RADIUS_KM = 5.0;

/**
 * Calculates dynamic food freshness and urgency according to requirement 7:
 * - Fresh: sufficient time remains for pickup (>= 3.5h remaining)
 * - Time-sensitive: donation should be collected soon (between 1.5h and 3.5h remaining)
 * - Urgent: very little time remains before expiry (< 1.5h remaining)
 * - Expired: remaining time <= 0 (donation should no longer be claimable)
 *
 * Takes into account available_until, prep_time, created_at, and expiry_window.
 */
export function calculateFoodFreshness(donation, nowMs = Date.now()) {
  if (!donation) {
    return {
      status: 'expired',
      label: 'Expired',
      badgeClass: 'expired',
      hoursRemaining: 0,
      formattedRemaining: 'Expired',
      isExpired: true,
      color: '#64748B',
      bgColor: '#F1F5F9',
      textColor: '#475569',
      description: 'Donation has expired and is no longer claimable.',
    };
  }

  const statusStr = String(donation.status || '').toLowerCase().trim();
  if (statusStr === 'expired') {
    return {
      status: 'expired',
      label: 'Expired',
      badgeClass: 'expired',
      hoursRemaining: 0,
      formattedRemaining: 'Expired',
      isExpired: true,
      color: '#64748B',
      bgColor: '#F1F5F9',
      textColor: '#475569',
      description: 'Donation has expired and is no longer claimable.',
    };
  }

  let targetExpiryMs = null;
  if (donation.available_until) {
    const parsed = new Date(donation.available_until).getTime();
    if (!Number.isNaN(parsed)) targetExpiryMs = parsed;
  }

  const createdMs = donation.created_at ? new Date(donation.created_at).getTime() : nowMs;

  if (!targetExpiryMs && donation.expiry_window) {
    const matchHours = String(donation.expiry_window).match(/(\d+)\s*(?:hour|hr|h)/i);
    const matchMins = String(donation.expiry_window).match(/(\d+)\s*(?:minute|min|m)/i);
    if (matchHours) {
      targetExpiryMs = createdMs + parseInt(matchHours[1], 10) * 3600 * 1000;
    } else if (matchMins) {
      targetExpiryMs = createdMs + parseInt(matchMins[1], 10) * 60 * 1000;
    } else {
      const parsedWindow = new Date(donation.expiry_window).getTime();
      if (!Number.isNaN(parsedWindow)) targetExpiryMs = parsedWindow;
    }
  }

  if (!targetExpiryMs) {
    targetExpiryMs = createdMs + 4 * 3600 * 1000;
  }

  const diffMs = targetExpiryMs - nowMs;
  const hoursRemaining = diffMs / (3600 * 1000);

  if (diffMs <= 0) {
    return {
      status: 'expired',
      label: 'Expired',
      badgeClass: 'expired',
      hoursRemaining: 0,
      formattedRemaining: 'Expired',
      isExpired: true,
      color: '#64748B',
      bgColor: '#F1F5F9',
      textColor: '#475569',
      description: 'Donation has expired and is no longer claimable.',
      targetExpiryMs,
    };
  }

  const totalMinutes = Math.floor(diffMs / (60 * 1000));
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const formattedRemaining = hrs > 0 ? `${hrs}h ${mins}m remaining` : `${mins}m remaining`;

  let prepHoursAgo = null;
  if (donation.prep_time) {
    const prepMs = new Date(donation.prep_time).getTime();
    if (!Number.isNaN(prepMs)) {
      prepHoursAgo = Math.max(0, (nowMs - prepMs) / (3600 * 1000));
    }
  }

  if (hoursRemaining >= 3.5 || (hoursRemaining >= 2.5 && prepHoursAgo !== null && prepHoursAgo <= 1.5)) {
    return {
      status: 'fresh',
      label: 'Fresh',
      badgeClass: 'fresh',
      hoursRemaining: Math.round(hoursRemaining * 10) / 10,
      formattedRemaining,
      isExpired: false,
      description: 'Sufficient time remains for pickup and safe distribution.',
      color: '#16A34A',
      bgColor: '#DCFCE7',
      textColor: '#15803D',
      targetExpiryMs,
    };
  } else if (hoursRemaining >= 1.5) {
    return {
      status: 'time_sensitive',
      label: 'Time-sensitive',
      badgeClass: 'time-sensitive',
      hoursRemaining: Math.round(hoursRemaining * 10) / 10,
      formattedRemaining,
      isExpired: false,
      description: 'Donation should be collected soon to guarantee quality.',
      color: '#D97706',
      bgColor: '#FEF3C7',
      textColor: '#B45309',
      targetExpiryMs,
    };
  } else {
    return {
      status: 'urgent',
      label: 'Urgent',
      badgeClass: 'urgent',
      hoursRemaining: Math.round(hoursRemaining * 10) / 10,
      formattedRemaining,
      isExpired: false,
      description: 'Very little time remains before expiry. Immediate collection recommended.',
      color: '#DC2626',
      bgColor: '#FEE2E2',
      textColor: '#991B1B',
      targetExpiryMs,
    };
  }
}

/**
 * Calculates great-circle distance between two GPS coordinates using the Haversine formula
 * @param {number} lat1
 * @param {number} lon1
 * @param {number} lat2
 * @param {number} lon2
 * @returns {number|null} Distance in kilometers
 */
export function calculateHaversineDistanceKm(lat1, lon1, lat2, lon2) {
  if (!isValidCoordinates(lat1, lon1) || !isValidCoordinates(lat2, lon2)) {
    return null;
  }

  const nLat1 = Number(lat1);
  const nLon1 = Number(lon1);
  const nLat2 = Number(lat2);
  const nLon2 = Number(lon2);

  const dLat = ((nLat2 - nLat1) * Math.PI) / 180;
  const dLon = ((nLon2 - nLon1) * Math.PI) / 180;

  const rLat1 = (nLat1 * Math.PI) / 180;
  const rLat2 = (nLat2 * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(rLat1) * Math.cos(rLat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = EARTH_RADIUS_KM * c;

  return Math.round(distance * 100) / 100;
}

/**
 * Categorizes distance into human-friendly rescue proximity badges
 */
export function getProximityBadge(distanceKm) {
  if (distanceKm === null) {
    return { label: 'Location Unavailable', type: 'unavailable', color: '#94A3B8' };
  }
  if (distanceKm <= 1.0) {
    return { label: 'Immediate Proximity (< 1 km)', type: 'immediate', color: '#16A34A' };
  }
  if (distanceKm <= 3.0) {
    return { label: 'Local Sector (1 – 3 km)', type: 'local', color: '#2563EB' };
  }
  if (distanceKm <= 6.0) {
    return { label: 'District Cluster (3 – 6 km)', type: 'cluster', color: '#D97706' };
  }
  return { label: 'Extended Perimeter (> 6 km)', type: 'extended', color: '#64748B' };
}

/**
 * Matches every restaurant in the system to its geographically nearest NGO
 * @param {Array} restaurants - List of restaurants with lat, lng
 * @param {Array} ngos - List of NGOs with lat, lng
 * @returns {Object} { connections, unmatchedRestaurants, stats }
 */
export function computeRestaurantNgoMatches(restaurants = [], ngos = []) {
  if (!Array.isArray(restaurants) || !Array.isArray(ngos)) {
    return { connections: [], unmatchedRestaurants: [], stats: null };
  }

  const validNgos = ngos.filter(
    (n) => n && n.lat !== null && n.lng !== null && !isNaN(n.lat) && !isNaN(n.lng)
  );

  const connections = [];
  const unmatchedRestaurants = [];

  restaurants.forEach((restaurant) => {
    if (!restaurant) return;

    const hasValidCoords =
      restaurant.lat !== null &&
      restaurant.lng !== null &&
      !isNaN(restaurant.lat) &&
      !isNaN(restaurant.lng);

    if (!hasValidCoords || validNgos.length === 0) {
      unmatchedRestaurants.push({
        restaurant,
        reason: !hasValidCoords ? 'Missing restaurant GPS coordinates' : 'No verified NGOs with coordinates available',
      });
      return;
    }

    let nearestNgo = null;
    let minDistance = Infinity;

    validNgos.forEach((ngo) => {
      const dist = calculateHaversineDistanceKm(
        restaurant.lat,
        restaurant.lng,
        ngo.lat,
        ngo.lng
      );

      if (dist !== null && dist < minDistance) {
        minDistance = dist;
        nearestNgo = ngo;
      }
    });

    if (nearestNgo) {
      connections.push({
        id: `match-${restaurant.id}-${nearestNgo.id || nearestNgo.registration_number || Math.random()}`,
        restaurant,
        nearestNgo,
        distanceKm: minDistance,
        proximity: getProximityBadge(minDistance),
      });
    } else {
      unmatchedRestaurants.push({
        restaurant,
        reason: 'Could not determine nearest NGO',
      });
    }
  });

  // Calculate high-level summary statistics
  const distances = connections.map((c) => c.distanceKm);
  const avgDistance =
    distances.length > 0
      ? Math.round((distances.reduce((sum, d) => sum + d, 0) / distances.length) * 100) / 100
      : 0;
  const closestDistance = distances.length > 0 ? Math.min(...distances) : 0;
  const farthestDistance = distances.length > 0 ? Math.max(...distances) : 0;

  return {
    connections,
    unmatchedRestaurants,
    stats: {
      totalRestaurants: restaurants.length,
      totalNgos: ngos.length,
      matchedCount: connections.length,
      unmatchedCount: unmatchedRestaurants.length,
      avgDistanceKm: avgDistance,
      closestDistanceKm: closestDistance,
      farthestDistanceKm: farthestDistance,
    },
  };
}

/**
 * Retrieves all restaurants that have a given NGO as their nearest hub
 */
export function getRestaurantsForNgo(ngoIdOrReg, connections = []) {
  if (!ngoIdOrReg || !Array.isArray(connections)) return [];

  return connections
    .filter((c) => {
      const ngo = c.nearestNgo;
      return (
        ngo.id === ngoIdOrReg ||
        ngo.registration_number === ngoIdOrReg ||
        ngo.name === ngoIdOrReg ||
        ngo.ngo_name === ngoIdOrReg
      );
    })
    .map((c) => ({
      restaurant: c.restaurant,
      distanceKm: c.distanceKm,
    }));
}

/**
 * Computes remaining hours before donation expiry. Returns null if no deadline.
 */
export function getHoursUntilExpiry(donation, nowMs = Date.now()) {
  if (!donation) return null;
  if (donation.available_until) {
    const expiryMs = new Date(donation.available_until).getTime();
    if (!Number.isNaN(expiryMs)) {
      return (expiryMs - nowMs) / (3600 * 1000);
    }
  }
  return null;
}

/**
 * Determines whether a donation is expired based on status or available_until timestamp.
 */
export function isDonationExpired(donation, nowMs = Date.now()) {
  if (!donation) return true;
  const status = String(donation.status || '').toLowerCase().trim();
  if (status === 'expired') return true;
  if (COMPLETED_OR_CLOSED_STATUSES.has(status) || CLAIMED_STATUSES.has(status)) {
    return false;
  }
  const hrs = getHoursUntilExpiry(donation, nowMs);
  return hrs !== null && hrs <= 0;
}

/**
 * Classifies a food donation into a canonical map marker visual state:
 * - 'available' (Green)
 * - 'expiring_soon' (Orange)
 * - 'claimed' (Blue)
 * - 'completed_expired' (Grey)
 */
export function getDonationMarkerCategory(donation, nowMs = Date.now()) {
  const status = String(donation?.status || 'available').toLowerCase().trim();

  if (COMPLETED_OR_CLOSED_STATUSES.has(status)) {
    return {
      key: 'completed_expired',
      label: status === 'expired' ? 'Expired' : 'Completed',
      color: '#64748B',
      bgLight: '#F1F5F9',
      textColor: '#475569',
    };
  }

  if (CLAIMED_STATUSES.has(status)) {
    return {
      key: 'claimed',
      label: status === 'in_transit' ? 'In Transit' : 'Claimed',
      color: '#2563EB',
      bgLight: '#DBEAFE',
      textColor: '#1E40AF',
    };
  }

  const hrs = getHoursUntilExpiry(donation, nowMs);
  if (hrs !== null && hrs <= 0) {
    return {
      key: 'completed_expired',
      label: 'Expired',
      color: '#64748B',
      bgLight: '#F1F5F9',
      textColor: '#475569',
    };
  }

  if (hrs !== null && hrs <= EXPIRING_SOON_HOURS) {
    return {
      key: 'expiring_soon',
      label: hrs <= 1.5 ? 'Critical (< 1.5h)' : 'Expiring Soon',
      color: '#F97316',
      bgLight: '#FFEDD5',
      textColor: '#C2410C',
    };
  }

  return {
    key: 'available',
    label: 'Available',
    color: '#16A34A',
    bgLight: '#DCFCE7',
    textColor: '#15803D',
  };
}

/**
 * Evaluates and enriches live food_donations records for a specific NGO using:
 * - Haversine geographic distance
 * - NGO capacity (min/max portions, daily capacity)
 * - NGO food preferences (accepted categories, dietary tags, allergen exclusions)
 * - Availability & expiry urgency
 * Returns enriched list sorted by distance ascending (with compatibility score included).
 */
export function matchAndRankDonationsForNgo(
  donations = [],
  ngoCoords = null,
  ngoPrefs = null,
  ngoProfile = null,
  nowMs = Date.now()
) {
  if (!Array.isArray(donations)) return [];

  const maxRadiusKm = Number(ngoPrefs?.max_pickup_distance_km) || DEFAULT_NEARBY_RADIUS_KM;
  const minCap = Number(ngoPrefs?.min_quantity_portions) || 1;
  const maxCap = Number(ngoPrefs?.max_quantity_portions || ngoProfile?.capacity_portions_per_day) || 500;
  const acceptedCats = Array.isArray(ngoPrefs?.accepted_categories)
    ? ngoPrefs.accepted_categories.map((c) => c.toLowerCase().trim())
    : [];
  const dietaryPrefs = Array.isArray(ngoPrefs?.dietary_preferences)
    ? ngoPrefs.dietary_preferences.map((d) => d.toLowerCase().trim())
    : [];
  const allergenRestrictions = Array.isArray(ngoPrefs?.allergen_restrictions)
    ? ngoPrefs.allergen_restrictions.map((a) => a.toLowerCase().trim())
    : [];

  return donations
    .map((d) => {
      const hasValidCoords = isValidCoordinates(d.lat, d.lng);
      const distanceKm =
        hasValidCoords && isValidCoordinates(ngoCoords?.lat, ngoCoords?.lng)
          ? calculateHaversineDistanceKm(ngoCoords.lat, ngoCoords.lng, d.lat, d.lng)
          : null;

      const markerCategory = getDonationMarkerCategory(d, nowMs);
      const freshness = calculateFoodFreshness(d, nowMs);
      const hoursLeft = getHoursUntilExpiry(d, nowMs);
      const isClaimable =
        (markerCategory.key === 'available' || markerCategory.key === 'expiring_soon') &&
        !freshness.isExpired;
      const isNearby = distanceKm !== null && distanceKm <= maxRadiusKm;
      const estimatedTravelMinutes =
        distanceKm !== null ? Math.max(3, Math.round((distanceKm / 24) * 60 + 2)) : null;

      // Composite smart-matching score (0 - 100) for nearby donation prioritization
      let matchScore = 50;
      const matchReasons = [];

      // 1. Distance factor (up to 30 pts)
      if (distanceKm !== null) {
        if (distanceKm <= 2) {
          matchScore += 30;
          matchReasons.push(`Hyper-local (${distanceKm} km)`);
        } else if (distanceKm <= 5) {
          matchScore += 22;
          matchReasons.push(`Nearby (${distanceKm} km)`);
        } else if (distanceKm <= maxRadiusKm) {
          matchScore += 14;
          matchReasons.push(`Within ${maxRadiusKm} km radius`);
        } else {
          matchScore -= 10;
        }
      }

      // 2. NGO capacity fit (up to 20 pts)
      const portions = Number(d.portions) || 0;
      if (portions >= minCap && portions <= maxCap) {
        matchScore += 15;
        matchReasons.push('Fits shelter capacity');
      } else if (portions > maxCap * 1.5) {
        matchScore -= 15;
      }

      // 3. Category & dietary preferences (up to 20 pts)
      const cat = String(d.category || '').toLowerCase();
      if (
        acceptedCats.length === 0 ||
        acceptedCats.some((c) => cat.includes(c) || c.includes(cat))
      ) {
        matchScore += 10;
      }
      const foodDietary = Array.isArray(d.dietary_tags)
        ? d.dietary_tags.map((t) => String(t).toLowerCase())
        : [];
      if (
        dietaryPrefs.length === 0 ||
        dietaryPrefs.includes('all food types') ||
        foodDietary.some((t) => dietaryPrefs.some((p) => p.includes(t) || t.includes(p)))
      ) {
        matchScore += 10;
        if (foodDietary.length > 0) matchReasons.push('Matches dietary preference');
      }

      // Allergen penalty
      const foodAllergens = Array.isArray(d.allergen_tags)
        ? d.allergen_tags.map((a) => String(a).toLowerCase())
        : [];
      const allergenConflict = allergenRestrictions.find(
        (alg) =>
          foodAllergens.includes(alg) ||
          String(d.title || '').toLowerCase().includes(alg)
      );
      if (allergenConflict) {
        matchScore -= 30;
      }

      // 4. Expiry urgency & availability boost (up to 15 pts)
      if (!isClaimable) {
        matchScore = Math.min(matchScore, 35);
      } else if (markerCategory.key === 'expiring_soon') {
        matchScore += 15;
        matchReasons.push('Priority rescue (expiring soon)');
      } else {
        matchScore += 8;
      }

      const clampedScore = Math.max(0, Math.min(100, Math.round(matchScore)));

      return {
        ...d,
        hasValidCoords,
        distanceKm,
        proximity: getProximityBadge(distanceKm),
        markerCategory,
        freshness,
        isExpired: freshness.isExpired,
        estimatedTravelMinutes,
        hoursLeft,
        isClaimable,
        isNearby,
        allergenConflict: allergenConflict || null,
        matchScore: clampedScore,
        matchReasons,
      };
    })
    .sort((a, b) => {
      // Distance ascending when available, then matchScore descending
      if (a.distanceKm !== null && b.distanceKm !== null && a.distanceKm !== b.distanceKm) {
        return a.distanceKm - b.distanceKm;
      }
      if (a.distanceKm !== null && b.distanceKm === null) return -1;
      if (a.distanceKm === null && b.distanceKm !== null) return 1;
      return b.matchScore - a.matchScore;
    });
}
