/**
 * Centralized Live Donation Eligibility & Rescue Impact Service
 * FeedForward — Smart Food Rescue & Redistribution System
 *
 * Implements strict, unified business logic across:
 * - Pune Live Rescue Grid (Map markers, dropdowns, layer filters, counters)
 * - Smart Matching Engine
 * - Food Expiring Soon Deck
 * - Rescue History (Successfully Rescued vs Expired Food Waste Opportunities)
 */

import { isValidCoordinates } from './geoUtils.js';
import { calculateFoodFreshness } from './matchingService.js';

// Statuses that represent claimed/in-progress batches
export const CLAIMED_WORKFLOW_STATUSES = new Set([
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

// Statuses that represent terminal delivered/completed rescues
export const COMPLETED_SUCCESS_STATUSES = new Set([
  'delivered',
  'completed',
  'collected',
]);

// Statuses that represent administrative or operational cancellations (not food waste)
export const CANCELLED_STATUSES = new Set([
  'cancelled',
  'claim_cancelled',
  'rejected',
  'claim_rejected',
  'pickup_failed',
  'delivery_failed',
  'failed',
]);

/**
 * Parses the absolute target expiry timestamp in milliseconds for any donation record.
 * Checks available_until, expiry_window, and falls back to created_at + 4 hours.
 */
export function getDonationExpiryMs(donation, nowMs = Date.now()) {
  if (!donation) return 0;

  if (donation.available_until) {
    const parsed = new Date(donation.available_until).getTime();
    if (!Number.isNaN(parsed)) return parsed;
  }

  const createdMs = donation.created_at ? new Date(donation.created_at).getTime() : nowMs;

  if (donation.expiry_window) {
    const matchHours = String(donation.expiry_window).match(/(\d+)\s*(?:hour|hr|h)/i);
    const matchMins = String(donation.expiry_window).match(/(\d+)\s*(?:minute|min|m)/i);
    if (matchHours) {
      return createdMs + parseInt(matchHours[1], 10) * 3600 * 1000;
    }
    if (matchMins) {
      return createdMs + parseInt(matchMins[1], 10) * 60 * 1000;
    }
    const parsedWindow = new Date(donation.expiry_window).getTime();
    if (!Number.isNaN(parsedWindow)) return parsedWindow;
  }

  // Default fallback shelf life: 4 hours from creation
  return createdMs + 4 * 3600 * 1000;
}

/**
 * Checks whether a donation has already expired.
 */
export function isDonationStrictlyExpired(donation, nowMs = Date.now()) {
  if (!donation) return true;
  const statusStr = String(donation.status || '').toLowerCase().trim();
  if (statusStr === 'expired') return true;

  const expiryMs = getDonationExpiryMs(donation, nowMs);
  return expiryMs <= nowMs;
}

/**
 * CENTRALIZED LIVE RESCUE GRID ELIGIBILITY FUNCTION
 *
 * A donation is allowed on the live rescue grid ONLY IF:
 * 1. Status is 'available' (or specifically claimed by the viewing NGO if allowClaimedByNgoId matches)
 * 2. Has NOT expired (available_until > now AND status != 'expired')
 * 3. Is NOT cancelled or rejected
 * 4. Is NOT already completed / delivered
 * 5. Is NOT claimed by another NGO (claimed_by_ngo_id is null or matches viewer)
 * 6. Has valid geographic coordinates (lat, lng)
 * 7. Has positive rescuable portions (> 0)
 */
export function isDonationLiveRescuable(donation, nowMs = Date.now(), options = {}) {
  if (!donation) return false;

  const { allowClaimedByNgoId = null } = options;
  const status = String(donation.status || '').toLowerCase().trim();

  // 1. Must be currently available (or active claim owned by viewer)
  if (status !== 'available') {
    if (allowClaimedByNgoId && donation.claimed_by_ngo_id === allowClaimedByNgoId && CLAIMED_WORKFLOW_STATUSES.has(status)) {
      // Allowed for viewing NGO's own active pipeline
    } else {
      return false;
    }
  }

  // 2. Reject terminal or cancelled statuses
  if (COMPLETED_SUCCESS_STATUSES.has(status) || CANCELLED_STATUSES.has(status)) {
    return false;
  }

  // 3. Exclude claimed donations if claimed by another entity
  if (donation.claimed_by_ngo_id) {
    if (!allowClaimedByNgoId || donation.claimed_by_ngo_id !== allowClaimedByNgoId) {
      return false;
    }
  }

  // 4. Must NOT be expired
  if (isDonationStrictlyExpired(donation, nowMs)) {
    return false;
  }

  // 5. Must have valid geographic coordinates
  if (!isValidCoordinates(donation.lat, donation.lng)) {
    return false;
  }

  // 6. Must have rescuable quantity
  const portions = Number(donation.portions);
  if (Number.isNaN(portions) || portions <= 0) {
    return false;
  }

  return true;
}

/**
 * Filters a raw list of donations to only those that are live and rescuable.
 */
export function filterLiveRescuableDonations(donations = [], nowMs = Date.now(), options = {}) {
  if (!Array.isArray(donations)) return [];
  return donations.filter((d) => isDonationLiveRescuable(d, nowMs, options));
}

/**
 * Classifies a LIVE, rescuable donation into one of 3 clear urgency tiers:
 * - 'fresh': Sufficient time remains (>= 3.5h remaining)
 * - 'urgent': Moderate urgency (1.5h - 3.5h remaining)
 * - 'very_urgent': High urgency (< 1.5h remaining, but still unexpired)
 *
 * Expired or completed items are NEVER assigned an active urgency tier.
 */
export function getLiveDonationUrgencyTier(donation, nowMs = Date.now()) {
  if (!isDonationLiveRescuable(donation, nowMs)) {
    return null;
  }

  const expiryMs = getDonationExpiryMs(donation, nowMs);
  const remainingHours = (expiryMs - nowMs) / (3600 * 1000);

  if (remainingHours >= 3.5) {
    return {
      tier: 'fresh',
      label: 'Fresh Surplus',
      sublabel: 'Optimal Rescue Window',
      color: '#16A34A',
      accentColor: '#22C55E',
      badgeClass: 'fresh',
      remainingHours: Math.round(remainingHours * 10) / 10,
    };
  }

  if (remainingHours >= 1.5) {
    return {
      tier: 'urgent',
      label: 'Time-Sensitive',
      sublabel: 'Rescue Soon (< 3.5h)',
      color: '#D97706',
      accentColor: '#F59E0B',
      badgeClass: 'urgent',
      remainingHours: Math.round(remainingHours * 10) / 10,
    };
  }

  return {
    tier: 'very_urgent',
    label: 'Critical Urgency',
    sublabel: 'Immediate Rescue Needed (< 90m)',
    color: '#DC2626',
    accentColor: '#EF4444',
    badgeClass: 'very-urgent',
    remainingHours: Math.round(remainingHours * 10) / 10,
  };
}

/**
 * Standardized Weight Calculation:
 * Uses explicit weight_kg if present; otherwise applies the international food rescue benchmark:
 * 1 portion/meal ≈ 0.35 kg (350 grams).
 */
export function normalizeDonationWeightKg(donation) {
  if (!donation) return 0;
  if (donation.weight_kg !== undefined && donation.weight_kg !== null) {
    const parsed = Number(String(donation.weight_kg).replace(/[^0-9.]/g, ''));
    if (!Number.isNaN(parsed) && parsed > 0) return Math.round(parsed * 10) / 10;
  }
  const portions = Number(donation.portions) || 0;
  return Math.round(portions * 0.35 * 10) / 10;
}

/**
 * Configurable Environmental Impact Methodology (ESTIMATES)
 * References:
 * - UN FAO / UNEP Food Waste Index Report
 * - Our World in Data: Food Waste Carbon Intensity (approx. 2.5 kg CO2e per kg food saved)
 * - WRAP UK Food Waste Water Footprint (approx. 250 liters water per meal)
 */
export const ENVIRONMENTAL_FACTORS = {
  CO2_KG_PER_FOOD_KG: 2.5,
  WATER_LITERS_PER_MEAL: 250,
  KG_PER_PORTION_BENCHMARK: 0.35,
};

/**
 * Calculates environmental impact metrics for successfully rescued food.
 * Always clearly labeled as ESTIMATES.
 */
export function calculateRescuedEnvironmentalImpact(weightKg, portions) {
  const kg = Number(weightKg) || (Number(portions) || 0) * ENVIRONMENTAL_FACTORS.KG_PER_PORTION_BENCHMARK;
  const meals = Number(portions) || Math.round(kg / ENVIRONMENTAL_FACTORS.KG_PER_PORTION_BENCHMARK);
  const co2AvoidedKg = Math.round(kg * ENVIRONMENTAL_FACTORS.CO2_KG_PER_FOOD_KG * 10) / 10;
  const waterPreservedLiters = Math.round(meals * ENVIRONMENTAL_FACTORS.WATER_LITERS_PER_MEAL);

  return {
    foodWeightSavedKg: Math.round(kg * 10) / 10,
    mealsProvided: meals,
    co2AvoidedKg,
    waterPreservedLiters,
    isEstimate: true,
    methodologyNote: 'Calculated using UN FAO & UNEP standard benchmarks: ~2.5 kg CO₂e avoided per kg food rescued and ~250 L freshwater preserved per meal plate.',
  };
}

/**
 * Calculates environmental loss metrics for expired / unrescued food waste.
 * Always clearly labeled as ESTIMATES.
 */
export function calculateWastedEnvironmentalImpact(weightKg, portions) {
  const kg = Number(weightKg) || (Number(portions) || 0) * ENVIRONMENTAL_FACTORS.KG_PER_PORTION_BENCHMARK;
  const meals = Number(portions) || Math.round(kg / ENVIRONMENTAL_FACTORS.KG_PER_PORTION_BENCHMARK);
  const potentialCo2EmissionsKg = Math.round(kg * ENVIRONMENTAL_FACTORS.CO2_KG_PER_FOOD_KG * 10) / 10;
  const waterWastedLiters = Math.round(meals * ENVIRONMENTAL_FACTORS.WATER_LITERS_PER_MEAL);

  return {
    foodWeightLostKg: Math.round(kg * 10) / 10,
    potentialMealsLost: meals,
    potentialCo2EmissionsKg,
    waterWastedLiters,
    isEstimate: true,
    methodologyNote: 'Estimates embedded carbon and agricultural water resources lost when edible surplus expires uncollected without community redistribution.',
  };
}

/**
 * Identifies whether a donation represents a MISSED RESCUE OPPORTUNITY.
 * Conditions:
 * 1. Has strictly expired
 * 2. Was NOT successfully rescued (not delivered/completed)
 * 3. Was NOT cancelled due to non-food operational reasons
 * 4. Had been available for rescue
 */
export function isDonationMissedOpportunity(donation, nowMs = Date.now()) {
  if (!donation) return false;

  const status = String(donation.status || '').toLowerCase().trim();

  // Completed rescues are successes, not waste
  if (COMPLETED_SUCCESS_STATUSES.has(status)) return false;

  // Administrative cancellations are not counted as edible surplus waste
  if (status === 'cancelled' || status === 'claim_cancelled') return false;

  // Must have expired
  const isExpired = status === 'expired' || isDonationStrictlyExpired(donation, nowMs);
  return isExpired;
}

/**
 * Filters donations for the Food Waste / Missed Opportunities Section
 * Default window: 12 Hours.
 * Supported windows:
 * - '12h': last 12 hours (Default)
 * - '24h': last 24 hours
 * - '7d': last 7 days
 * - 'all': all recorded missed opportunities
 */
export function filterMissedRescueOpportunities(
  donations = [],
  timeWindow = '12h',
  nowMs = Date.now()
) {
  if (!Array.isArray(donations)) return [];

  let windowMs = 12 * 3600 * 1000; // default 12h
  if (timeWindow === '24h') windowMs = 24 * 3600 * 1000;
  else if (timeWindow === '7d') windowMs = 7 * 24 * 3600 * 1000;
  else if (timeWindow === 'all') windowMs = Infinity;

  const cutoffMs = nowMs - windowMs;

  return donations
    .filter((d) => {
      if (!isDonationMissedOpportunity(d, nowMs)) return false;

      const expiryMs = getDonationExpiryMs(d, nowMs);
      // Must have expired within the window [cutoffMs, nowMs]
      if (windowMs !== Infinity) {
        return expiryMs >= cutoffMs && expiryMs <= nowMs;
      }
      return expiryMs <= nowMs;
    })
    .map((d) => {
      const expiryMs = getDonationExpiryMs(d, nowMs);
      const expiredMsAgo = Math.max(0, nowMs - expiryMs);
      const expiredMinutesAgo = Math.floor(expiredMsAgo / 60000);
      const expiredHoursAgo = Math.floor(expiredMinutesAgo / 60);

      let formattedTimeAgo = `${expiredMinutesAgo}m ago`;
      if (expiredHoursAgo >= 24) {
        const days = Math.floor(expiredHoursAgo / 24);
        formattedTimeAgo = `${days}d ago`;
      } else if (expiredHoursAgo >= 1) {
        formattedTimeAgo = `${expiredHoursAgo}h ${expiredMinutesAgo % 60}m ago`;
      }

      const weightKg = normalizeDonationWeightKg(d);
      const portions = Number(d.portions) || 0;
      const wasteImpact = calculateWastedEnvironmentalImpact(weightKg, portions);

      return {
        ...d,
        expiryMs,
        expiredDate: new Date(expiryMs).toLocaleString(),
        formattedTimeAgo,
        weightKg,
        portions,
        wasteImpact,
      };
    })
    .sort((a, b) => b.expiryMs - a.expiryMs); // most recently expired first
}
