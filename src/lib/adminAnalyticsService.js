import { DELIVERED_STATUSES } from './deliveryHistoryService';

export const MONTH_SHORT_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export const MONTH_FULL_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const KG_UNITS = new Set(['kg', 'kgs', 'kilogram', 'kilograms']);

/**
 * Returns true strictly for successfully completed / delivered donations.
 */
export function isCompletedDonation(donation) {
  const status = String(donation?.status || '').toLowerCase().trim();
  return DELIVERED_STATUSES.includes(status);
}

/**
 * Resolves the effective completion timestamp for a donation record.
 */
export function getDonationEffectiveDate(donation, preferCompletion = true) {
  const raw = preferCompletion
    ? (donation?.delivered_at || donation?.updated_at || donation?.created_at)
    : (donation?.created_at || donation?.updated_at || donation?.delivered_at);
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Computes rescued food weight (kg), meals, and environmental impact for a donation.
 * Matches the platform's 0.35 kg/portion & 2.5 kg CO2e/kg standard.
 */
export function getDonationFoodMetrics(donation) {
  const rawPortions = Math.max(0, Number(donation?.portions) || 0);
  const unit = String(donation?.unit || 'portions').toLowerCase().trim();

  let foodSavedKg = 0;
  let mealsRescued = 0;

  if (KG_UNITS.has(unit)) {
    foodSavedKg = rawPortions;
    mealsRescued = Math.round(rawPortions / 0.35);
  } else {
    mealsRescued = Math.round(rawPortions);
    foodSavedKg = rawPortions * 0.35;
  }

  return {
    foodSavedKg: Number(foodSavedKg.toFixed(1)),
    mealsRescued,
    co2PreventedKg: Number((foodSavedKg * 2.5).toFixed(1)),
    waterSavedLiters: Math.round(mealsRescued * 350),
  };
}

/**
 * Fetches live Supabase records needed for Admin Monthly Food Rescue Analytics.
 * Never returns dummy/fallback records — reflects actual database state.
 */
export async function fetchAdminRescueAnalyticsData(client) {
  if (!client) {
    return {
      donations: [],
      profiles: [],
      ngos: [],
      restaurants: [],
      deliveries: [],
      error: 'Supabase client is not configured.',
      fetchedAt: new Date().toISOString(),
    };
  }

  const [donationsRes, profilesRes, ngosRes, restaurantsRes, deliveriesRes] =
    await Promise.allSettled([
      client
        .from('food_donations')
        .select(
          'id, donor_id, donor_name, restaurant_id, title, category, portions, unit, status, claimed_by_ngo_id, created_at, updated_at, delivered_at, pickup_address'
        )
        .order('created_at', { ascending: false }),
      client
        .from('profiles')
        .select('id, full_name, organization_name, role, email'),
      client
        .from('ngos')
        .select('id, profile_id, name, locality'),
      client
        .from('restaurants')
        .select('id, owner_id, name, locality'),
      client
        .from('deliveries')
        .select('id, donation_id, ngo_id, status, delivered_time, created_at'),
    ]);

  const extract = (settled) => {
    if (settled.status !== 'fulfilled') {
      return { data: [], error: settled.reason?.message || 'Query failed' };
    }
    const { data, error } = settled.value;
    if (error) {
      return { data: [], error: error.message };
    }
    return { data: Array.isArray(data) ? data : [], error: null };
  };

  const donationsOut = extract(donationsRes);
  const profilesOut = extract(profilesRes);
  const ngosOut = extract(ngosRes);
  const restaurantsOut = extract(restaurantsRes);
  const deliveriesOut = extract(deliveriesRes);

  return {
    donations: donationsOut.data,
    profiles: profilesOut.data,
    ngos: ngosOut.data,
    restaurants: restaurantsOut.data,
    deliveries: deliveriesOut.data,
    error: donationsOut.error,
    fetchedAt: new Date().toISOString(),
  };
}

function buildLookupMaps({ profiles = [], ngos = [], restaurants = [], deliveries = [] }) {
  const profilesById = new Map();
  profiles.forEach((p) => {
    if (p?.id) profilesById.set(p.id, p);
  });

  const ngosByProfileId = new Map();
  const ngosById = new Map();
  ngos.forEach((n) => {
    if (n?.id) ngosById.set(n.id, n);
    if (n?.profile_id) ngosByProfileId.set(n.profile_id, n);
  });

  const restaurantsById = new Map();
  const restaurantsByOwnerId = new Map();
  restaurants.forEach((r) => {
    if (r?.id) restaurantsById.set(r.id, r);
    if (r?.owner_id) restaurantsByOwnerId.set(r.owner_id, r);
  });

  const deliveryByDonationId = new Map();
  deliveries.forEach((d) => {
    if (d?.donation_id) deliveryByDonationId.set(d.donation_id, d);
  });

  return {
    profilesById,
    ngosByProfileId,
    ngosById,
    restaurantsById,
    restaurantsByOwnerId,
    deliveryByDonationId,
  };
}

function resolveRestaurantPartner(donation, maps) {
  if (donation?.donor_name && String(donation.donor_name).trim()) {
    const restById = donation.restaurant_id ? maps.restaurantsById.get(donation.restaurant_id) : null;
    return {
      key: donation.restaurant_id || donation.donor_id || donation.donor_name.trim().toLowerCase(),
      name: String(donation.donor_name).trim(),
      locality: restById?.locality || null,
    };
  }

  if (donation?.restaurant_id && maps.restaurantsById.has(donation.restaurant_id)) {
    const rest = maps.restaurantsById.get(donation.restaurant_id);
    return {
      key: rest.id,
      name: rest.name,
      locality: rest.locality || null,
    };
  }

  if (donation?.donor_id) {
    const restByOwner = maps.restaurantsByOwnerId.get(donation.donor_id);
    if (restByOwner) {
      return {
        key: restByOwner.id,
        name: restByOwner.name,
        locality: restByOwner.locality || null,
      };
    }

    const prof = maps.profilesById.get(donation.donor_id);
    if (prof) {
      const displayName = prof.organization_name || prof.full_name || prof.email?.split('@')[0];
      if (displayName) {
        return { key: prof.id, name: displayName, locality: null };
      }
    }
  }

  return {
    key: 'unknown-restaurant',
    name: 'Partner Kitchen',
    locality: null,
  };
}

function resolveNgoPartner(donation, maps) {
  const delivery = donation?.id ? maps.deliveryByDonationId.get(donation.id) : null;
  const ngoUserId = donation?.claimed_by_ngo_id || delivery?.ngo_id || null;

  if (!ngoUserId) return null;

  const ngoByProf = maps.ngosByProfileId.get(ngoUserId) || maps.ngosById.get(ngoUserId);
  if (ngoByProf?.name) {
    return {
      key: ngoByProf.id || ngoUserId,
      name: ngoByProf.name,
      locality: ngoByProf.locality || null,
    };
  }

  const prof = maps.profilesById.get(ngoUserId);
  if (prof) {
    const displayName = prof.organization_name || prof.full_name || prof.email?.split('@')[0];
    if (displayName) {
      return { key: prof.id, name: displayName, locality: null };
    }
  }

  return {
    key: ngoUserId,
    name: `NGO Partner (${String(ngoUserId).slice(0, 6)})`,
    locality: null,
  };
}

/**
 * Aggregates live Supabase donation records into monthly analytics, KPIs,
 * chart series, category shares, and top restaurant/NGO leaderboards.
 */
export function computeMonthlyRescueAnalytics(
  rawData,
  { year = new Date().getFullYear(), month = 'all' } = {}
) {
  const donations = rawData?.donations || [];
  const maps = buildLookupMaps(rawData || {});

  const completedAll = donations.filter(isCompletedDonation);

  // Collect available years from all donations + current year
  const yearSet = new Set([new Date().getFullYear()]);
  donations.forEach((d) => {
    const dt = getDonationEffectiveDate(d, isCompletedDonation(d));
    if (dt) yearSet.add(dt.getFullYear());
  });
  const availableYears = Array.from(yearSet).sort((a, b) => b - a);

  const isAllYears = year === 'all';
  const targetYear = isAllYears ? null : Number(year);
  const isAllMonths = month === 'all';
  const targetMonth = isAllMonths ? null : Number(month);

  // Filter all donations (for real completion rate context)
  const donationsInYear = donations.filter((d) => {
    if (isAllYears) return true;
    const dt = getDonationEffectiveDate(d, isCompletedDonation(d));
    return dt && dt.getFullYear() === targetYear;
  });

  const donationsInPeriod = donationsInYear.filter((d) => {
    if (isAllMonths) return true;
    const dt = getDonationEffectiveDate(d, isCompletedDonation(d));
    return dt && dt.getMonth() === targetMonth;
  });

  // Completed donations strictly in selected year
  const completedInYear = completedAll.filter((d) => {
    if (isAllYears) return true;
    const dt = getDonationEffectiveDate(d, true);
    return dt && dt.getFullYear() === targetYear;
  });

  // Build 12-month series for the selected year (or across all years by month)
  const monthlySeries = MONTH_SHORT_NAMES.map((label, idx) => ({
    monthIndex: idx,
    label,
    fullLabel: MONTH_FULL_NAMES[idx],
    foodSavedKg: 0,
    mealsRescued: 0,
    successfulDonations: 0,
    foodWastePreventedKg: 0,
    co2PreventedKg: 0,
  }));

  completedInYear.forEach((d) => {
    const dt = getDonationEffectiveDate(d, true);
    if (!dt) return;
    const mIdx = dt.getMonth();
    const metrics = getDonationFoodMetrics(d);
    const bucket = monthlySeries[mIdx];
    bucket.foodSavedKg = Number((bucket.foodSavedKg + metrics.foodSavedKg).toFixed(1));
    bucket.mealsRescued += metrics.mealsRescued;
    bucket.successfulDonations += 1;
    bucket.foodWastePreventedKg = bucket.foodSavedKg;
    bucket.co2PreventedKg = Number((bucket.co2PreventedKg + metrics.co2PreventedKg).toFixed(1));
  });

  // Completed donations strictly in selected year + month
  const completedInPeriod = completedInYear.filter((d) => {
    if (isAllMonths) return true;
    const dt = getDonationEffectiveDate(d, true);
    return dt && dt.getMonth() === targetMonth;
  });

  let totalFoodSavedKg = 0;
  let totalMealsRescued = 0;
  let co2PreventedKg = 0;
  let waterSavedLiters = 0;

  const restaurantTotals = new Map();
  const ngoTotals = new Map();
  const categoryTotals = new Map();
  let unattributedNgoCount = 0;

  completedInPeriod.forEach((d) => {
    const metrics = getDonationFoodMetrics(d);
    totalFoodSavedKg += metrics.foodSavedKg;
    totalMealsRescued += metrics.mealsRescued;
    co2PreventedKg += metrics.co2PreventedKg;
    waterSavedLiters += metrics.waterSavedLiters;

    // Restaurant aggregation
    const rest = resolveRestaurantPartner(d, maps);
    const prevRest = restaurantTotals.get(rest.key) || {
      key: rest.key,
      name: rest.name,
      locality: rest.locality,
      foodSavedKg: 0,
      mealsRescued: 0,
      donationsCount: 0,
    };
    prevRest.foodSavedKg = Number((prevRest.foodSavedKg + metrics.foodSavedKg).toFixed(1));
    prevRest.mealsRescued += metrics.mealsRescued;
    prevRest.donationsCount += 1;
    restaurantTotals.set(rest.key, prevRest);

    // NGO aggregation
    const ngo = resolveNgoPartner(d, maps);
    if (ngo) {
      const prevNgo = ngoTotals.get(ngo.key) || {
        key: ngo.key,
        name: ngo.name,
        locality: ngo.locality,
        foodSavedKg: 0,
        mealsRescued: 0,
        donationsCount: 0,
      };
      prevNgo.foodSavedKg = Number((prevNgo.foodSavedKg + metrics.foodSavedKg).toFixed(1));
      prevNgo.mealsRescued += metrics.mealsRescued;
      prevNgo.donationsCount += 1;
      ngoTotals.set(ngo.key, prevNgo);
    } else {
      unattributedNgoCount += 1;
    }

    // Category aggregation
    const catName = (d.category && String(d.category).trim()) || 'Cooked Meals';
    const prevCat = categoryTotals.get(catName) || {
      category: catName,
      foodSavedKg: 0,
      mealsRescued: 0,
      donationsCount: 0,
    };
    prevCat.foodSavedKg = Number((prevCat.foodSavedKg + metrics.foodSavedKg).toFixed(1));
    prevCat.mealsRescued += metrics.mealsRescued;
    prevCat.donationsCount += 1;
    categoryTotals.set(catName, prevCat);
  });

  totalFoodSavedKg = Number(totalFoodSavedKg.toFixed(1));
  co2PreventedKg = Number(co2PreventedKg.toFixed(1));

  const successfulDonations = completedInPeriod.length;
  const totalLoggedInPeriod = donationsInPeriod.length;
  const completionRatePct =
    totalLoggedInPeriod > 0
      ? Math.round((successfulDonations / totalLoggedInPeriod) * 100)
      : 0;

  const avgKgPerDonation =
    successfulDonations > 0
      ? Number((totalFoodSavedKg / successfulDonations).toFixed(1))
      : 0;

  const topRestaurants = Array.from(restaurantTotals.values())
    .sort((a, b) => b.foodSavedKg - a.foodSavedKg || b.mealsRescued - a.mealsRescued)
    .slice(0, 6)
    .map((item) => ({
      ...item,
      sharePct: totalFoodSavedKg > 0 ? Math.round((item.foodSavedKg / totalFoodSavedKg) * 100) : 0,
    }));

  const topNgos = Array.from(ngoTotals.values())
    .sort((a, b) => b.foodSavedKg - a.foodSavedKg || b.mealsRescued - a.mealsRescued)
    .slice(0, 6)
    .map((item) => ({
      ...item,
      sharePct: totalFoodSavedKg > 0 ? Math.round((item.foodSavedKg / totalFoodSavedKg) * 100) : 0,
    }));

  const categoryBreakdown = Array.from(categoryTotals.values())
    .sort((a, b) => b.foodSavedKg - a.foodSavedKg)
    .map((item) => ({
      ...item,
      sharePct: totalFoodSavedKg > 0 ? Math.round((item.foodSavedKg / totalFoodSavedKg) * 100) : 0,
    }));

  const activeMonthsCount = monthlySeries.filter((m) => m.successfulDonations > 0).length;
  const peakMonth = monthlySeries.reduce(
    (best, cur) => (cur.foodSavedKg > best.foodSavedKg ? cur : best),
    monthlySeries[0]
  );

  return {
    availableYears,
    summary: {
      totalFoodSavedKg,
      totalMealsRescued,
      successfulDonations,
      foodWastePreventedKg: totalFoodSavedKg,
      co2PreventedKg,
      waterSavedLiters,
      avgKgPerDonation,
      totalLoggedInPeriod,
      completionRatePct,
      activeMonthsCount,
      peakMonth: peakMonth?.foodSavedKg > 0 ? peakMonth : null,
      allTimeCompletedCount: completedAll.length,
      allTimeTotalDonationsCount: donations.length,
    },
    monthlySeries,
    topRestaurants,
    topNgos,
    unattributedNgoCount,
    categoryBreakdown,
  };
}
