/**
 * FeedForward Delivery Management & Rescue History Data Service
 * Decouples active delivery operations from completed historical rescue records.
 * Provides live Supabase integration, robust status transitions, and metric calculations.
 */

import {
  filterMissedRescueOpportunities,
  normalizeDonationWeightKg,
  calculateRescuedEnvironmentalImpact,
  calculateWastedEnvironmentalImpact,
} from './donationEligibility.js';

export const ACTIVE_STATUSES = [
  'claim_submitted',
  'awaiting_confirmation',
  'matched',
  'confirmed',
  'pickup_scheduling',
  'pickup_scheduled',
  'assigned',
  'courier_assigned',
  'courier_dispatched',
  'picked_up',
  'in_transit',
];

export const DELIVERED_STATUSES = [
  'delivered',
  'completed',
  'collected',
];

export const TERMINAL_STATUSES = [
  'delivered',
  'completed',
  'collected',
  'cancelled',
  'claim_cancelled',
  'rejected',
  'claim_rejected',
  'pickup_failed',
  'delivery_failed',
  'failed',
];

export const WORKFLOW_STAGES = [
  { key: 'claim_submitted', step: 1, label: 'Claim Submitted' },
  { key: 'awaiting_confirmation', step: 2, label: 'Awaiting Restaurant Confirmation' },
  { key: 'confirmed', step: 3, label: 'Confirmed by Restaurant' },
  { key: 'pickup_scheduling', step: 4, label: 'Pickup Scheduling' },
  { key: 'pickup_scheduled', step: 5, label: 'Pickup Scheduled' },
  { key: 'courier_assigned', step: 6, label: 'Courier Assigned' },
  { key: 'courier_dispatched', step: 7, label: 'Courier Dispatched' },
  { key: 'picked_up', step: 8, label: 'Food Picked Up' },
  { key: 'in_transit', step: 9, label: 'In Transit' },
  { key: 'delivered', step: 10, label: 'Delivered to NGO' },
];

export const PUNE_VERIFIED_COURIERS = [
  {
    id: 'courier-pune-1',
    name: 'Rohan Shinde',
    phone: '+91 98220 12345',
    vehicle: 'Ather 450X Green EV',
    battery: 92,
    rating: 4.9,
    temperature_verified: 'Thermal insulated hot box (65°C)',
  },
  {
    id: 'courier-pune-2',
    name: 'Sachin Patil',
    phone: '+91 98221 44556',
    vehicle: 'Bajaj Chetak EV',
    battery: 88,
    rating: 4.8,
    temperature_verified: 'Food-grade isothermal container (62°C)',
  },
  {
    id: 'courier-pune-3',
    name: 'Vikas Kadam',
    phone: '+91 98223 88990',
    vehicle: 'Ather 450X Green EV',
    battery: 95,
    rating: 4.9,
    temperature_verified: 'Insulated dry bakery holding bag (ambient dry)',
  },
  {
    id: 'courier-pune-4',
    name: 'Amit Shinde',
    phone: '+91 98224 55667',
    vehicle: 'Ola S1 Pro EV',
    battery: 84,
    rating: 4.9,
    temperature_verified: 'Chilled insulated cooler bag (4°C)',
  },
  {
    id: 'courier-volunteer-1',
    name: 'Shelter Volunteer Runner',
    phone: '+91 98225 66778',
    vehicle: 'Community EV Scooter',
    battery: 90,
    rating: 5.0,
    temperature_verified: 'Direct rapid transport seal',
  },
];

export function isActiveDelivery(status) {
  if (!status) return false;
  return ACTIVE_STATUSES.includes(status.toLowerCase().trim());
}

export function isHistoricalDelivery(status) {
  if (!status) return false;
  return TERMINAL_STATUSES.includes(status.toLowerCase().trim());
}

/**
 * Returns empty array — no fallback active deliveries.
 * When no real data exists, the UI shows an elegant empty state.
 */
export function getFallbackActiveDeliveries() {
  return [];
}

/**
 * Returns empty array — no fallback rescue history.
 * When no real data exists, the UI shows an elegant empty state.
 */
export function getFallbackRescueHistory() {
  return [];
}

/**
 * Normalizes an active or recent delivery record
 */
export function normalizeActiveDelivery(d) {
  const portions = Number(d.portions) || 30;
  return {
    id: d.id,
    restaurant_id: d.restaurant_id || 'pune-kitchen',
    donor_name: d.donor_name || 'Verified Restaurant Donor',
    title: d.title || d.food_item || 'Nutritious Surplus Batch',
    food_item: d.title || d.food_item || 'Nutritious Surplus Batch',
    category: d.category || 'Cooked meals',
    portions,
    unit: d.unit || 'meals',
    weight_kg: d.weight_kg ? Number(String(d.weight_kg).replace(/[^0-9.]/g, '')) : Math.round(portions * 0.35),
    status: d.status || 'in_transit',
    claim_date: d.claimed_at || d.created_at || new Date().toISOString(),
    created_at: d.created_at,
    pickup_scheduled: d.pickup_scheduled || (d.pickup_scheduled_at ? new Date(d.pickup_scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (d.status === 'awaiting_confirmation' || d.status === 'claim_submitted' ? 'Awaiting Confirmation' : 'Pending Scheduling')),
    pickup_scheduled_at: d.pickup_scheduled_at,
    delivered_at: d.delivered_at,
    pickup_address: d.pickup_address || 'Central Pune Kitchen Bay',
    destination_address: d.destination_address || 'Community Relief Shelter, Pune',
    donor_phone: d.donor_phone || '+91 20 2553 1244',
    courier: d.courier_name ? {
      name: d.courier_name,
      phone: d.courier_phone || '+91 98220 12345',
      vehicle: d.courier_vehicle || 'Ather 450X Green EV',
      temperature_verified: d.temperature_verified || 'Insulated thermal holding active',
      rating: 4.9,
    } : (d.courier || null),
    lat: d.lat ?? 18.5246,
    lng: d.lng ?? 73.8415,
    delivery_code: d.delivery_code || `FF-PU-${String(d.id).slice(-4)}`,
    image_url: d.image_url,
  };
}

/**
 * Normalizes a historical rescue record
 */
export function normalizeHistoricalRecord(d) {
  const portions = Number(d.portions) || 30;
  return {
    id: d.id,
    restaurant_id: d.restaurant_id || 'pune-kitchen',
    donor_name: d.donor_name || 'Verified Restaurant Donor',
    title: d.title || d.food_item || 'Nutritious Surplus Batch',
    food_item: d.title || d.food_item || 'Nutritious Surplus Batch',
    category: d.category || 'Cooked meals',
    portions,
    unit: d.unit || 'meals',
    weight_kg: d.weight_kg ? Number(String(d.weight_kg).replace(/[^0-9.]/g, '')) : Math.round(portions * 0.35),
    claim_date: d.claimed_at || d.created_at || new Date().toISOString(),
    delivery_completion_date: d.delivered_at || d.updated_at || d.created_at || new Date().toISOString(),
    final_status: d.status || 'delivered',
    pickup_address: d.pickup_address || 'Central Pune Kitchen Bay',
    destination_address: d.destination_address || 'Community Relief Shelter, Pune',
    courier_name: d.courier_name || 'FeedForward EV Courier',
    delivery_code: d.delivery_code || `FF-REC-${String(d.id).slice(-4)}`,
    beneficiaries_served: d.portions || 30,
    cancellation_reason: d.cancellation_reason || null,
    verified_by: 'Shelter Operations Lead',
    hygiene_certified: d.status === 'delivered' || d.status === 'completed',
    image_url: d.image_url,
  };
}

/**
 * Fetches active delivery claims from Supabase
 */
export async function fetchNgoActiveDeliveries(client, user) {
  if (client && user?.id) {
    try {
      const { data, error } = await client
        .from('food_donations')
        .select('*')
        .in('status', ACTIVE_STATUSES)
        .eq('claimed_by_ngo_id', user.id)
        .order('created_at', { ascending: false });

      if (!error && data) {
        return data.map(normalizeActiveDelivery);
      }
    } catch (err) {
      console.warn('fetchNgoActiveDeliveries notice:', err);
    }
  }

  return [];
}

/**
 * Fetches all delivery claims (active + delivered) belonging to this NGO
 */
export async function fetchNgoAllDeliveries(client, user) {
  if (client && user?.id) {
    try {
      const allowedStatuses = [...ACTIVE_STATUSES, ...DELIVERED_STATUSES];
      const { data, error } = await client
        .from('food_donations')
        .select('*')
        .in('status', allowedStatuses)
        .eq('claimed_by_ngo_id', user.id)
        .order('created_at', { ascending: false });

      if (!error && data) {
        return data.map(normalizeActiveDelivery);
      }
    } catch (err) {
      console.warn('fetchNgoAllDeliveries notice:', err);
    }
  }

  return [];
}

/**
 * Fetches historical food rescue records from Supabase
 */
export async function fetchNgoRescueHistory(client, user) {
  if (client && user?.id) {
    try {
      const { data, error } = await client
        .from('food_donations')
        .select('*')
        .in('status', TERMINAL_STATUSES)
        .eq('claimed_by_ngo_id', user.id)
        .order('created_at', { ascending: false });

      if (!error && data) {
        return data.map(normalizeHistoricalRecord);
      }
    } catch (err) {
      console.warn('fetchNgoRescueHistory notice:', err);
    }
  }

  return [];
}

/**
 * Atomically claims an available, non-expired food donation for the authenticated NGO.
 * Uses the database RPC `claim_food_donation` when available, with a conditional atomic
 * update fallback (`status = 'available' AND claimed_by_ngo_id IS NULL`) to prevent double claims.
 */
export async function claimFoodDonationAtomic(
  client,
  user,
  profile,
  donation,
  requestedPortions = null
) {
  if (!donation || !donation.id) {
    return { success: false, error: 'Invalid donation record selected.' };
  }

  // Validate role authorization if profile is loaded
  const userRole = String(profile?.role || user?.user_metadata?.role || '').toLowerCase();
  if (userRole && userRole !== 'ngo' && userRole !== 'admin') {
    return {
      success: false,
      error: 'Only verified NGO accounts are authorized to claim food donations.',
    };
  }

  // Validate expiry client-side before touching database
  if (donation.status && String(donation.status).toLowerCase() !== 'available') {
    return {
      success: false,
      error: 'This donation is no longer available for claiming.',
    };
  }

  if (donation.available_until) {
    const expiryMs = new Date(donation.available_until).getTime();
    if (!Number.isNaN(expiryMs) && expiryMs <= Date.now()) {
      return {
        success: false,
        error: 'This food donation has expired and cannot be claimed.',
      };
    }
  }

  if (!client || !user?.id) {
    return {
      success: false,
      error: 'Please sign in with an NGO account connected to Supabase to claim donations.',
    };
  }

  const portionsToClaim = Number(requestedPortions) || Number(donation.portions) || 1;
  const nowIso = new Date().toISOString();

  try {
    // 1. Attempt server-side atomic RPC (locks row FOR UPDATE, checks role + expiry + double-claim)
    const { data: rpcData, error: rpcError } = await client.rpc('claim_food_donation', {
      p_donation_id: donation.id,
      p_portions: portionsToClaim,
    });

    if (!rpcError && rpcData) {
      if (rpcData.success) {
        return { success: true, data: rpcData.donation };
      }
      return {
        success: false,
        code: rpcData.code || 'CLAIM_REJECTED',
        error: rpcData.error || 'Could not claim donation.',
      };
    }

    // If RPC is not deployed yet (42883 / PGRST202), fall back to atomic conditional update
    const isMissingRpc =
      rpcError &&
      (rpcError.code === '42883' ||
        rpcError.code === 'PGRST202' ||
        String(rpcError.message || '').toLowerCase().includes('claim_food_donation'));

    if (rpcError && !isMissingRpc) {
      return { success: false, error: rpcError.message };
    }

    const deliveryCode = donation.delivery_code || `FF-PU-${Math.floor(1000 + Math.random() * 9000)}`;

    let query = client
      .from('food_donations')
      .update({
        status: 'matched',
        claimed_by_ngo_id: user.id,
        claimed_at: nowIso,
        updated_at: nowIso,
        delivery_code: deliveryCode,
      })
      .eq('id', donation.id)
      .eq('status', 'available')
      .is('claimed_by_ngo_id', null);

    // Also guard expiry on the database filter when available_until is set
    if (donation.available_until) {
      query = query.gt('available_until', nowIso);
    }

    const { data: updatedRow, error: updateErr } = await query.select().maybeSingle();

    if (updateErr) {
      // Fallback if claimed_at or delivery_code column is missing on older schema
      if (updateErr.code === '42703' || String(updateErr.message || '').includes('column')) {
        const { data: basicRow, error: basicErr } = await client
          .from('food_donations')
          .update({
            status: 'matched',
            claimed_by_ngo_id: user.id,
            updated_at: nowIso,
          })
          .eq('id', donation.id)
          .eq('status', 'available')
          .is('claimed_by_ngo_id', null)
          .select()
          .maybeSingle();

        if (basicErr) {
          return { success: false, error: basicErr.message };
        }
        if (!basicRow) {
          return {
            success: false,
            code: 'ALREADY_CLAIMED',
            error: 'This donation was just claimed by another NGO or has expired.',
          };
        }
        return { success: true, data: basicRow };
      }
      return { success: false, error: updateErr.message };
    }

    if (!updatedRow) {
      return {
        success: false,
        code: 'ALREADY_CLAIMED',
        error: 'This donation was just claimed by another NGO or has expired.',
      };
    }

    return { success: true, data: updatedRow };
  } catch (err) {
    console.error('claimFoodDonationAtomic exception:', err);
    return {
      success: false,
      error: err?.message || 'Unexpected error while claiming donation.',
    };
  }
}

/**
 * Updates a delivery record status in Supabase (e.g. from in_transit to delivered)
 */
export async function updateDeliveryStatus(client, user, donationId, newStatus, extraData = {}) {
  if (!client) {
    return { success: true, localOnly: true };
  }

  try {
    const payload = {
      status: newStatus,
      updated_at: new Date().toISOString(),
    };

    if (newStatus === 'delivered' || newStatus === 'completed') {
      payload.delivered_at = new Date().toISOString();
    } else if (newStatus === 'cancelled' || newStatus === 'rejected') {
      payload.cancellation_reason = extraData.reason || 'Cancelled by shelter';
    }

    if (extraData.pickup_scheduled_at) {
      payload.pickup_scheduled_at = extraData.pickup_scheduled_at;
    }
    if (extraData.courier_name) {
      payload.courier_name = extraData.courier_name;
    }
    if (extraData.courier_phone) {
      payload.courier_phone = extraData.courier_phone;
    }
    if (extraData.courier_vehicle) {
      payload.courier_vehicle = extraData.courier_vehicle;
    }
    if (extraData.temperature_verified) {
      payload.temperature_verified = extraData.temperature_verified;
    }

    if (user?.id) {
      payload.claimed_by_ngo_id = user.id;
    }

    const { data, error } = await client
      .from('food_donations')
      .update(payload)
      .eq('id', donationId)
      .select();

    if (error) {
      console.warn('updateDeliveryStatus note:', error);
      return { success: false, error: error.message };
    }

    return { success: true, data: data?.[0] };
  } catch (err) {
    console.error('updateDeliveryStatus exception:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Schedules pickup date & time for a confirmed claim
 */
export async function schedulePickup(client, user, donationId, pickupDateTime) {
  return updateDeliveryStatus(client, user, donationId, 'pickup_scheduled', {
    pickup_scheduled_at: pickupDateTime,
  });
}

/**
 * Assigns an EV courier partner to a claim
 */
export async function assignCourier(client, user, donationId, courierData) {
  return updateDeliveryStatus(client, user, donationId, 'courier_assigned', {
    courier_name: courierData.name,
    courier_phone: courierData.phone,
    courier_vehicle: courierData.vehicle,
    temperature_verified: courierData.temperature_verified,
  });
}

/**
 * Confirms receipt of food at the NGO shelter
 */
export async function confirmDeliveryReceipt(client, user, donationId, receivedPortions, notes = '') {
  return updateDeliveryStatus(client, user, donationId, 'delivered', {
    received_portions: receivedPortions,
    notes,
  });
}

/**
 * Cancels a claim with reason
 */
export async function cancelClaim(client, user, donationId, reason) {
  return updateDeliveryStatus(client, user, donationId, 'cancelled', {
    reason,
  });
}

/**
 * Calculates summary metrics for Claimed Deliveries matching user specification:
 * - Total Active Claims
 * - Awaiting Restaurant Confirmation
 * - Pickup Scheduled
 * - Courier Assigned
 * - In Transit
 * - Successfully Delivered
 */
export function calculateActiveDeliveryStats(deliveriesList = []) {
  let totalActive = 0;
  let awaitingConfirmation = 0;
  let pickupScheduled = 0;
  let courierAssigned = 0;
  let inTransit = 0;
  let successfullyDelivered = 0;

  deliveriesList.forEach((item) => {
    const s = String(item.status || '').toLowerCase().trim();

    if (['delivered', 'completed', 'collected'].includes(s)) {
      successfullyDelivered += 1;
    } else if (['cancelled', 'rejected', 'pickup_failed', 'delivery_failed'].includes(s)) {
      // terminal failure
    } else {
      // Active claim
      totalActive += 1;

      if (['claim_submitted', 'awaiting_confirmation', 'matched'].includes(s)) {
        awaitingConfirmation += 1;
      } else if (['confirmed', 'pickup_scheduling', 'pickup_scheduled'].includes(s)) {
        pickupScheduled += 1;
      } else if (['courier_assigned', 'assigned', 'courier_dispatched'].includes(s)) {
        courierAssigned += 1;
      } else if (['picked_up', 'in_transit'].includes(s)) {
        inTransit += 1;
      }
    }
  });

  return {
    totalActive,
    awaitingConfirmation,
    pickupScheduled,
    courierAssigned,
    inTransit,
    successfullyDelivered,
  };
}

/**
 * Calculates summary metrics and impact for Rescue History
 */
export function calculateRescueHistoryStats(historyList = []) {
  let totalCompleted = 0;
  let totalMeals = 0;
  let totalWeightKg = 0;
  const restaurantSet = new Set();
  let thisMonthRescues = 0;

  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  historyList.forEach((item) => {
    const s = String(item.final_status || item.status || '').toLowerCase();
    const isSuccess = s === 'delivered' || s === 'completed';

    if (isSuccess) {
      totalCompleted += 1;
      const portions = Number(item.portions) || 0;
      totalMeals += portions;
      totalWeightKg += Number(item.weight_kg) || Math.round(portions * 0.35);

      if (item.donor_name) {
        restaurantSet.add(item.donor_name);
      }

      const dDate = item.delivery_completion_date ? new Date(item.delivery_completion_date) : null;
      if (dDate && dDate.getMonth() === currentMonth && dDate.getFullYear() === currentYear) {
        thisMonthRescues += 1;
      }
    }
  });

  return {
    totalCompleted,
    totalMeals,
    totalWeightKg,
    uniqueRestaurantsCount: restaurantSet.size,
    thisMonthRescues,
  };
}

/**
 * Returns empty array — no fallback food waste history.
 * When no real data exists, the UI shows an elegant empty state.
 */
export function getFallbackFoodWasteHistory() {
  return [];
}

/**
 * Fetches food waste records (expired unrescued donations) from Supabase or verified fallback.
 * Applies strict time-window filtering (default '12h').
 */
export async function fetchFoodWasteHistory(client, timeWindow = '12h') {
  const nowMs = Date.now();

  if (client) {
    try {
      const { data, error } = await client
        .from('food_donations')
        .select('*')
        .or('status.eq.expired,status.eq.available')
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data) && data.length > 0) {
        const filtered = filterMissedRescueOpportunities(data, timeWindow, nowMs);
        if (filtered.length > 0) {
          return filtered;
        }
      }
    } catch (err) {
      console.warn('fetchFoodWasteHistory notice:', err);
    }
  }

  return filterMissedRescueOpportunities([], timeWindow, nowMs);
}

/**
 * Calculates summary metrics for the Food Waste / Missed Opportunities Section
 */
export function calculateFoodWasteStats(wastedList = []) {
  let totalExpired = 0;
  let totalMealsWasted = 0;
  let totalWeightKg = 0;
  const restaurantSet = new Set();

  wastedList.forEach((item) => {
    totalExpired += 1;
    const portions = Number(item.portions) || 0;
    totalMealsWasted += portions;
    const kg = normalizeDonationWeightKg(item);
    totalWeightKg += kg;

    if (item.donor_name) {
      restaurantSet.add(item.donor_name);
    }
  });

  const roundedKg = Math.round(totalWeightKg * 10) / 10;
  const environmentalImpact = calculateWastedEnvironmentalImpact(roundedKg, totalMealsWasted);

  return {
    totalExpiredDonations: totalExpired,
    totalMealsWasted,
    totalWeightKg: roundedKg,
    uniqueRestaurantsCount: restaurantSet.size,
    environmentalImpact,
  };
}

/**
 * Calculates comparative impact statistics between Rescued and Wasted Food:
 * - Food Saved (kg)
 * - Food Wasted (kg)
 * - Rescue Success Rate (%) = (Food Saved / (Food Saved + Food Wasted)) * 100
 */
export function calculateRescueComparisonStats(rescuedList = [], wastedList = []) {
  let foodSavedKg = 0;
  let mealsSaved = 0;
  let foodWastedKg = 0;
  let mealsWasted = 0;

  rescuedList.forEach((item) => {
    const s = String(item.final_status || item.status || '').toLowerCase();
    if (s === 'delivered' || s === 'completed') {
      const portions = Number(item.portions) || 0;
      mealsSaved += portions;
      foodSavedKg += normalizeDonationWeightKg(item);
    }
  });

  wastedList.forEach((item) => {
    const portions = Number(item.portions) || 0;
    mealsWasted += portions;
    foodWastedKg += normalizeDonationWeightKg(item);
  });

  const roundedSavedKg = Math.round(foodSavedKg * 10) / 10;
  const roundedWastedKg = Math.round(foodWastedKg * 10) / 10;
  const totalEligibleKg = roundedSavedKg + roundedWastedKg;

  // Rescue Success Rate calculation
  let rescueSuccessRate = 100;
  if (totalEligibleKg > 0) {
    rescueSuccessRate = Math.round((roundedSavedKg / totalEligibleKg) * 1000) / 10;
  }

  const rescuedEnvironmental = calculateRescuedEnvironmentalImpact(roundedSavedKg, mealsSaved);
  const wastedEnvironmental = calculateWastedEnvironmentalImpact(roundedWastedKg, mealsWasted);

  return {
    foodSavedKg: roundedSavedKg,
    mealsSaved,
    foodWastedKg: roundedWastedKg,
    mealsWasted,
    totalEligibleKg: Math.round(totalEligibleKg * 10) / 10,
    rescueSuccessRate,
    rescuedEnvironmental,
    wastedEnvironmental,
  };
}
