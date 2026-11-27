/**
 * NGO Profile and Food Preferences Data Service
 * Interacts with Supabase `ngos`, `profiles`, and `ngo_food_preferences` tables.
 * Gracefully preserves existing records, maintains offline/in-memory fallbacks,
 * and calculates live profile completion metrics.
 */

// Comprehensive default food preferences
export const DEFAULT_FOOD_PREFERENCES = {
  accepted_categories: ['Cooked meals', 'Packaged food', 'Bakery items', 'Fruits', 'Rice & Grains'],
  dietary_preferences: ['Vegetarian', 'Vegan'],
  food_restrictions: 'Raw unpasteurized milk, unsealed beverages, cooked food past 4 hours without hot-holding',
  allergen_restrictions: ['Peanuts'],
  food_quality_packaging: ['Freshly prepared food', 'Properly packed food', 'Sealed packaged food'],
  min_quantity_portions: 15,
  max_quantity_portions: 450,
  preferred_donation_quantity: 50,
  preferred_unit: 'meals', // 'kg' | 'meals' | 'packets' | 'portions'
  beneficiaries_count: 220,
  daily_food_requirement_portions: 300,
  current_food_requirements: 250,
  max_pickup_distance_km: 10.0,
  max_travel_time_minutes: 35,
  can_arrange_pickup: false,
  requires_delivery_assistance: true,
  transport_availability: 'Volunteer EV fleet',
  pickup_capacity_portions: 150,
  storage_capacity_description: 'Commercial 350L refrigeration unit & insulated thermal holding cabinets',
  has_refrigeration: true,
  has_dry_storage: true,
  storage_type: 'Cold room & dry storage',
  food_handling_capabilities: 'Insulated hot-bags and cold thermal boxes',
  available_days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  operating_hours: '08:00 AM - 09:00 PM',
  preferred_pickup_hours: '09:00 AM - 07:00 PM',
  special_notes: 'Immediate distribution available to children and elderly shelter residents upon delivery confirmation.',
};

// Available Option Constants for UI
export const FOOD_CATEGORY_OPTIONS = [
  'Cooked meals',
  'Rice & Grains',
  'Bakery items',
  'Fruits',
  'Vegetables',
  'Packaged food',
  'Dairy products',
  'Beverages',
  'Other',
];

export const DIETARY_OPTIONS = [
  'Vegetarian',
  'Vegan',
  'Jain food',
  'Non-vegetarian',
  'All food types',
];

export const ALLERGEN_OPTIONS = [
  'Peanuts',
  'Dairy',
  'Gluten',
  'Soy',
  'Eggs',
  'Tree nuts',
  'Shellfish',
  'Other',
];

export const QUALITY_PACKAGING_OPTIONS = [
  'Freshly prepared food',
  'Properly packed food',
  'Sealed packaged food',
  'Refrigerated food',
  'Dry food',
];

export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const STORAGE_TYPE_OPTIONS = [
  'Cold room & dry storage',
  'Commercial Refrigerator only',
  'Deep Freeze only',
  'Dry pantry only',
  'Hot holding & cold storage',
];

export const UNIT_OPTIONS = ['meals', 'portions', 'kg', 'packets'];

export const NGO_TYPE_OPTIONS = [
  'Public Charitable Trust',
  'Registered Society',
  'Section 8 Non-Profit Company',
  'Community Relief Shelter',
  'Volunteer Relief Network',
  'Religious Charitable Mission',
];

/**
 * Calculates profile completion percentage and lists missing items
 * Evaluates both core Organization profile and Food Preferences.
 */
export function calculateProfileCompletion(ngo, foodPreferences = null) {
  if (!ngo && !foodPreferences) return { percentage: 0, isEssentialComplete: false, missingFields: ['Organization Profile', 'Food Preferences'] };

  const orgWeights = [
    { key: 'name', label: 'Organization Name', weight: 8, essential: true },
    { key: 'registration_number', label: 'Registration Number', weight: 6, essential: false },
    { key: 'registration_type', label: 'Registration Type', weight: 4, essential: false },
    { key: 'description', label: 'Organization Description', weight: 6, essential: false },
    { key: 'mission', label: 'Mission & Vision', weight: 5, essential: false },
    { key: 'established_year', label: 'Year Established', weight: 3, essential: false },
    { key: 'contact_person', label: 'Contact Person', weight: 6, essential: true },
    { key: 'phone', label: 'Phone Number', weight: 6, essential: true },
    { key: 'email', label: 'Email Address', weight: 6, essential: true },
    { key: 'address', label: 'Physical Address', weight: 8, essential: true },
    { key: 'lat', label: 'GPS Coordinates (Lat/Lng)', weight: 7, essential: true },
    { key: 'operating_hours', label: 'Operating Hours', weight: 5, essential: false },
  ];

  let completedWeight = 0;
  const missingFields = [];
  let isEssentialComplete = true;

  if (ngo) {
    orgWeights.forEach((item) => {
      const val = ngo[item.key];
      const isPresent =
        val !== null &&
        val !== undefined &&
        val !== '' &&
        (Array.isArray(val) ? val.length > 0 : true);

      if (isPresent) {
        completedWeight += item.weight;
      } else {
        missingFields.push(item.label);
        if (item.essential) isEssentialComplete = false;
      }
    });
  } else {
    isEssentialComplete = false;
    missingFields.push('Organization Registration');
  }

  // Evaluate Food Preferences (30% of total profile completion)
  const prefWeights = [
    { key: 'accepted_categories', label: 'Accepted Food Categories', weight: 8, essential: true },
    { key: 'dietary_preferences', label: 'Dietary Policies (Veg/Vegan/Jain)', weight: 8, essential: true },
    { key: 'max_quantity_portions', label: 'Intake Handling Capacity', weight: 5, essential: true },
    { key: 'max_pickup_distance_km', label: 'Service Area / Pickup Perimeter', weight: 5, essential: true },
    { key: 'storage_capacity_description', label: 'Storage Infrastructure', weight: 4, essential: false },
  ];

  if (foodPreferences) {
    prefWeights.forEach((item) => {
      const val = foodPreferences[item.key];
      const isPresent =
        val !== null &&
        val !== undefined &&
        val !== '' &&
        (Array.isArray(val) ? val.length > 0 : true);

      if (isPresent) {
        completedWeight += item.weight;
      } else {
        missingFields.push(item.label);
        if (item.essential) isEssentialComplete = false;
      }
    });
  } else {
    isEssentialComplete = false;
    missingFields.push('Dietary & Food Preferences');
  }

  const percentage = Math.min(100, Math.round(completedWeight));
  return { percentage, isEssentialComplete, missingFields };
}

/**
 * Retrieves or initializes the NGO record for the active session
 */
export async function getActiveNgoRecord(client, user, profile) {
  let matchedNgo = null;

  if (client) {
    try {
      // 1. Check if an NGO row is already tied to this user's profile_id
      if (user?.id) {
        const { data, error } = await client
          .from('ngos')
          .select('*')
          .eq('profile_id', user.id)
          .maybeSingle();

        if (!error && data) {
          matchedNgo = data;
        }
      }

      // 2. If not found, match by email or name
      if (!matchedNgo && user?.email) {
        const { data, error } = await client
          .from('ngos')
          .select('*')
          .eq('email', user.email)
          .maybeSingle();

        if (!error && data) {
          matchedNgo = data;
        }
      }

      // 3. Match by organization name from metadata/profile
      const targetOrgName = profile?.organization_name || user?.user_metadata?.organization;
      if (!matchedNgo && targetOrgName) {
        const { data, error } = await client
          .from('ngos')
          .select('*')
          .ilike('name', `%${targetOrgName}%`)
          .limit(1);

        if (!error && data && data.length > 0) {
          matchedNgo = data[0];
        }
      }

      // 4. If no NGO record exists yet for this authenticated NGO user, auto-initialize one with a real UUID
      if (!matchedNgo && user?.id && (profile?.role === 'ngo' || user?.user_metadata?.role === 'ngo')) {
        const fallbackName = targetOrgName || profile?.full_name || 'Community Relief Partner';
        const { data: createdNgo, error: createErr } = await client
          .from('ngos')
          .insert([{
            profile_id: user.id,
            name: fallbackName,
            address: profile?.address || 'Pune, Maharashtra',
            contact_person: profile?.full_name || user?.user_metadata?.full_name || 'Operations Lead',
            email: user?.email || '',
            phone: profile?.phone || '',
            is_verified: false,
            verification_status: 'pending',
          }])
          .select('*')
          .maybeSingle();

        if (!createErr && createdNgo) {
          matchedNgo = createdNgo;
        }
      }
    } catch (err) {
      console.warn('getActiveNgoRecord query notice:', err);
    }
  }

  // Purely dynamic empty/initialized state based strictly on authenticated user
  const userOrgName =
    matchedNgo?.name ||
    profile?.organization_name ||
    user?.user_metadata?.organization ||
    '';

  const userContact =
    matchedNgo?.contact_person ||
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    '';

  const userEmail = matchedNgo?.email || user?.email || '';
  const userPhone = matchedNgo?.phone || profile?.phone || '';

  // Use the verified database UUID. If not yet persisted, use user.id (which is a valid UUID), NEVER a prefixed string.
  const dynamicNgo = {
    id: matchedNgo?.id || user?.id || null,
    profile_id: user?.id || matchedNgo?.profile_id || null,
    name: userOrgName,
    registration_number: matchedNgo?.registration_number || '',
    registration_type: matchedNgo?.registration_type || 'Public Charitable Trust',
    verification_status: matchedNgo?.verification_status || (matchedNgo ? 'verified' : 'pending'),
    is_verified: matchedNgo?.is_verified ?? false,
    description: matchedNgo?.description || '',
    mission: matchedNgo?.mission || '',
    vision: matchedNgo?.vision || '',
    established_year: matchedNgo?.established_year || '',
    ngo_category: matchedNgo?.ngo_category || 'Community Welfare & Food Relief',
    contact_person: userContact,
    phone: userPhone,
    email: userEmail,
    website: matchedNgo?.website || '',
    social_links: matchedNgo?.social_links || {
      linkedin: '',
      twitter: '',
      instagram: '',
      facebook: '',
    },
    address: matchedNgo?.address || profile?.address || '',
    city: matchedNgo?.city || 'Pune',
    district: matchedNgo?.district || 'Pune',
    state: matchedNgo?.state || 'Maharashtra',
    pin_code: matchedNgo?.pin_code || '',
    lat: matchedNgo?.lat ?? (profile?.lat ? Number(profile.lat) : null),
    lng: matchedNgo?.lng ?? (profile?.lng ? Number(profile.lng) : null),
    beneficiaries_served: matchedNgo?.beneficiaries_served || 0,
    areas_served: matchedNgo?.areas_served || '',
    main_activities: matchedNgo?.main_activities || '',
    capacity_portions_per_day: matchedNgo?.capacity_portions_per_day || 0,
    operating_hours: matchedNgo?.operating_hours || '',
    logo_url: matchedNgo?.logo_url || profile?.avatar_url || '',
    cover_image_url: matchedNgo?.cover_image_url || '',
  };

  return dynamicNgo;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function sanitizeUuid(rawId) {
  if (!rawId || typeof rawId !== 'string') return null;
  const cleaned = rawId.replace(/^(ngo|restaurant|delivery|courier|donor)-/i, '').trim();
  return UUID_REGEX.test(cleaned) ? cleaned : null;
}

/**
 * Retrieves food preferences for an NGO from Supabase or returns defaults
 */
export async function getNgoFoodPreferences(client, ngoId, profileId) {
  const cleanNgoId = sanitizeUuid(ngoId);
  const cleanProfileId = sanitizeUuid(profileId);

  if (client && (cleanNgoId || cleanProfileId)) {
    try {
      let query = client.from('ngo_food_preferences').select('*');

      if (cleanNgoId) {
        query = query.eq('ngo_id', cleanNgoId);
      } else {
        query = query.eq('profile_id', cleanProfileId);
      }

      const { data, error } = await query.maybeSingle();

      if (!error && data) {
        return {
          ...DEFAULT_FOOD_PREFERENCES,
          ...data,
        };
      }
    } catch (err) {
      console.warn('getNgoFoodPreferences fetch notice:', err);
    }
  }

  return { ...DEFAULT_FOOD_PREFERENCES };
}

/**
 * Saves NGO organization profile data to Supabase
 */
export async function saveNgoProfile(client, user, ngoId, profileData) {
  if (!client) {
    return { success: true, localOnly: true, data: profileData };
  }

  try {
    // 1. Prepare fields for ngos table
    const ngoUpdatePayload = {
      name: profileData.name,
      registration_number: profileData.registration_number,
      registration_type: profileData.registration_type,
      description: profileData.description,
      mission: profileData.mission,
      vision: profileData.vision,
      established_year: profileData.established_year ? Number(profileData.established_year) : null,
      contact_person: profileData.contact_person,
      phone: profileData.phone,
      email: profileData.email,
      website: profileData.website,
      social_links: profileData.social_links || {},
      address: profileData.address,
      city: profileData.city,
      district: profileData.district || 'Pune',
      state: profileData.state || 'Maharashtra',
      pin_code: profileData.pin_code,
      lat: profileData.lat !== null ? Number(profileData.lat) : null,
      lng: profileData.lng !== null ? Number(profileData.lng) : null,
      beneficiaries_served: profileData.beneficiaries_served ? Number(profileData.beneficiaries_served) : 250,
      areas_served: profileData.areas_served,
      main_activities: profileData.main_activities,
      capacity_portions_per_day: profileData.capacity_portions_per_day ? Number(profileData.capacity_portions_per_day) : 250,
      operating_hours: profileData.operating_hours,
      logo_url: profileData.logo_url || '',
      cover_image_url: profileData.cover_image_url || '',
      updated_at: new Date().toISOString(),
    };

    // Link profile_id if user is authenticated and not linked yet
    if (user?.id) {
      ngoUpdatePayload.profile_id = user.id;
    }

    let saveError = null;

    if (ngoId && typeof ngoId === 'string' && ngoId.length > 10) {
      const { error } = await client
        .from('ngos')
        .update(ngoUpdatePayload)
        .eq('id', ngoId);

      saveError = error;
    } else {
      const { error } = await client
        .from('ngos')
        .insert([ngoUpdatePayload]);

      saveError = error;
    }

    // 2. Also keep public.profiles table in sync if user is logged in
    if (user?.id) {
      try {
        await client
          .from('profiles')
          .update({
            organization_name: profileData.name,
            phone: profileData.phone,
            address: profileData.address,
            full_name: profileData.contact_person,
            avatar_url: profileData.logo_url || null,
            lat: profileData.lat !== null ? Number(profileData.lat) : null,
            lng: profileData.lng !== null ? Number(profileData.lng) : null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', user.id);
      } catch (profErr) {
        console.warn('Sync to profiles table note:', profErr);
      }
    }

    if (saveError) {
      console.warn('saveNgoProfile Supabase warning:', saveError);
      return { success: false, error: saveError.message };
    }

    return { success: true, data: profileData };
  } catch (err) {
    console.error('saveNgoProfile exception:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Saves NGO food preferences to `ngo_food_preferences` table in Supabase.
 * Validates and ensures valid UUID syntax to prevent database type errors.
 */
export async function saveNgoFoodPreferences(client, user, ngoId, preferencesData) {
  if (!client) {
    return { success: true, localOnly: true, data: preferencesData };
  }

  try {
    let validNgoId = sanitizeUuid(ngoId);
    const validProfileId = sanitizeUuid(user?.id);

    // If no valid NGO UUID provided, find or auto-create the NGO record in public.ngos
    if (!validNgoId && client && validProfileId) {
      const { data: existingNgo } = await client
        .from('ngos')
        .select('id')
        .eq('profile_id', validProfileId)
        .maybeSingle();

      if (existingNgo?.id) {
        validNgoId = existingNgo.id;
      } else {
        const { data: createdNgo } = await client
          .from('ngos')
          .insert([{
            profile_id: validProfileId,
            name: preferencesData.organization_name || user?.user_metadata?.organization || 'Community Relief Partner',
            address: 'Pune, Maharashtra',
            contact_person: user?.user_metadata?.full_name || 'Operations Lead',
            email: user?.email || '',
            is_verified: false,
            verification_status: 'pending',
          }])
          .select('id')
          .maybeSingle();

        if (createdNgo?.id) {
          validNgoId = createdNgo.id;
        }
      }
    }

    const payload = {
      ngo_id: validNgoId || null,
      profile_id: validProfileId || null,
      accepted_categories: preferencesData.accepted_categories || [],
      dietary_preferences: preferencesData.dietary_preferences || [],
      food_restrictions: preferencesData.food_restrictions || '',
      allergen_restrictions: preferencesData.allergen_restrictions || [],
      food_quality_packaging: preferencesData.food_quality_packaging || [],
      min_quantity_portions: Number(preferencesData.min_quantity_portions) || 10,
      max_quantity_portions: Number(preferencesData.max_quantity_portions) || 500,
      preferred_unit: preferencesData.preferred_unit || 'meals',
      beneficiaries_count: Number(preferencesData.beneficiaries_count) || 200,
      daily_food_requirement_portions: Number(preferencesData.daily_food_requirement_portions) || 250,
      max_pickup_distance_km: Number(preferencesData.max_pickup_distance_km) || 10.0,
      can_arrange_pickup: Boolean(preferencesData.can_arrange_pickup),
      requires_delivery_assistance: Boolean(preferencesData.requires_delivery_assistance),
      storage_capacity_description: preferencesData.storage_capacity_description || '',
      has_refrigeration: Boolean(preferencesData.has_refrigeration),
      storage_type: preferencesData.storage_type || 'Cold room & dry storage',
      available_days: preferencesData.available_days || [],
      operating_hours: preferencesData.operating_hours || '08:00 AM - 09:00 PM',
      special_notes: preferencesData.special_notes || '',
      updated_at: new Date().toISOString(),
    };

    // Use onConflict based on available key
    const onConflictKey = validNgoId ? 'ngo_id' : 'profile_id';
    const { data, error } = await client
      .from('ngo_food_preferences')
      .upsert(payload, { onConflict: onConflictKey })
      .select()
      .maybeSingle();

    if (error) {
      console.warn('saveNgoFoodPreferences Supabase note:', error);
      return { success: false, error: error.message };
    }

    return { success: true, data: data || payload };
  } catch (err) {
    console.error('saveNgoFoodPreferences exception:', err);
    return { success: false, error: err.message };
  }
}
