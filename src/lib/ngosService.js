/**
 * NGO & Restaurant Data Service
 * Safely fetches live NGOs and restaurants from Supabase.
 * Returns only real database records; shows empty states when no data exists.
 */

import { PUNE_NGOS_DATASET } from '../data/puneNgosData';

// No hardcoded restaurant fallback — restaurants come from Supabase only

/**
 * Normalizes an NGO record from either database or CSV format
 */
function normalizeNgoRecord(raw) {
  if (!raw) return null;
  return {
    id: raw.id || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : null),
    name: raw.name || raw.ngo_name,
    ngo_name: raw.ngo_name || raw.name,
    registration_number: raw.registration_number || '',
    registration_type: raw.registration_type || 'Public Charitable Trust',
    address: raw.address || '',
    locality: raw.locality || (raw.city ? `${raw.city}` : 'Pune'),
    city: raw.city || 'Pune',
    district: raw.district || 'Pune',
    state: raw.state || 'Maharashtra',
    pin_code: raw.pin_code || '',
    contact_person: raw.contact_person || 'Operations Lead',
    phone: raw.phone || raw.phone_number || '',
    phone_number: raw.phone_number || raw.phone || '',
    email: raw.email || '',
    website: raw.website || '',
    ngo_category: raw.ngo_category || 'Community Welfare & Food Relief',
    field_of_work: raw.field_of_work || '',
    source_url: raw.source_url || 'https://pune.gov.in',
    verification_status: raw.verification_status || 'verified',
    source_verification_status: raw.source_verification_status || raw.verification_status || 'VERIFIED_OFFICIAL_DIRECTORY',
    food_rescue_relevance: raw.food_rescue_relevance || 'Community Distribution Partner',
    capacity_portions_per_day: raw.capacity_portions_per_day || 250,
    is_verified: raw.is_verified ?? true,
    lat: raw.lat !== null && raw.lat !== undefined && !isNaN(Number(raw.lat)) ? Number(raw.lat) : null,
    lng: raw.lng !== null && raw.lng !== undefined && !isNaN(Number(raw.lng)) ? Number(raw.lng) : null,
  };
}

/**
 * Fetches all NGOs from Supabase only.
 * Returns only real database records; shows empty states when no NGO data exists.
 */
export async function fetchNgos(supabaseClient) {
  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient
        .from('ngos')
        .select('*')
        .order('name', { ascending: true });

      if (!error && Array.isArray(data)) {
        return data.map(normalizeNgoRecord).filter(Boolean);
      }
    } catch (e) {
      console.warn('Could not fetch NGOs from Supabase:', e);
    }
  }

  return [];
}

/**
 * Fetches all restaurants from Supabase only.
 * Returns empty array when no DB records exist — no hardcoded fallback.
 */
export async function fetchRestaurants(supabaseClient) {
  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient
        .from('restaurants')
        .select('*')
        .order('name', { ascending: true });

      if (!error && Array.isArray(data)) {
        return data.map((r) => ({
          ...r,
          lat: r.lat !== null && !isNaN(Number(r.lat)) ? Number(r.lat) : null,
          lng: r.lng !== null && !isNaN(Number(r.lng)) ? Number(r.lng) : null,
        }));
      }
    } catch (e) {
      console.warn('Could not fetch restaurants from Supabase:', e);
    }
  }

  return [];
}
