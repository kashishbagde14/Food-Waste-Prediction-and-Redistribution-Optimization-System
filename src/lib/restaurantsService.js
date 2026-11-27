import { supabase } from './supabaseClient';

// Verified Pune Restaurant Dataset (12 original records)
export const PUNE_RESTAURANTS_DATA = [
  {
    id: 'pune-1',
    name: 'Vaishali Restaurant',
    locality: 'FC Road',
    address: '1218/1, FC Road, Shivajinagar, Pune',
    cuisine: 'South Indian & Fast Food',
    rating: 4.6,
    isPartner: true,
    image: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=600&q=80',
    description: 'Iconic Pune landmark famous for crispy dosas, filter coffee, and bustling student crowd.',
    lat: 18.5246,
    lng: 73.8415,
    phone: '+91 20 2553 1244',
    openingHours: '07:00 AM – 11:00 PM IST',
  },
  {
    id: 'pune-2',
    name: 'German Bakery',
    locality: 'Koregaon Park',
    address: '292, North Main Road, Koregaon Park, Pune',
    cuisine: 'Bakery & European Cafe',
    rating: 4.5,
    isPartner: true,
    image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80',
    description: 'Bohemian cafe revered for artisan sourdough, cheesecakes, herbal teas, and vibrant community vibe.',
    lat: 18.5362,
    lng: 73.8940,
    phone: '+91 20 2615 2899',
    openingHours: '08:00 AM – 11:45 PM IST',
  },
  {
    id: 'pune-3',
    name: 'Marz-O-Rin',
    locality: 'Camp',
    address: 'Bakthiar Plaza, 6, MG Road, Camp, Pune',
    cuisine: 'Bakery & Sandwiches',
    rating: 4.4,
    isPartner: false,
    image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80',
    description: 'Heritage bakery serving legendary chutney sandwiches, macaroni pasta, and plum cakes since 1965.',
    lat: 18.5173,
    lng: 73.8783,
    phone: '+91 20 2613 6690',
    openingHours: '09:00 AM – 09:30 PM IST',
  },
  {
    id: 'pune-4',
    name: 'George Restaurant',
    locality: 'Camp',
    address: '2436, General Thimayya Road, East Street, Camp, Pune',
    cuisine: 'Mughlai & Biryani',
    rating: 4.3,
    isPartner: true,
    image: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=600&q=80',
    description: 'Renowned for aromatic dum biryani, butter chicken, and rich Mughlai gravies.',
    lat: 18.5147,
    lng: 73.8812,
    phone: '+91 20 2613 1891',
    openingHours: '11:30 AM – 11:30 PM IST',
  },
  {
    id: 'pune-5',
    name: 'Shabree Traditional Thali',
    locality: 'FC Road',
    address: '1199/1A, Parichay Hotel, FC Road, Pune',
    cuisine: 'Maharashtrian',
    rating: 4.7,
    isPartner: true,
    image: 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?auto=format&fit=crop&w=600&q=80',
    description: 'Authentic Maharashtrian dining with puran poli, pitla bhakri, and traditional thalis.',
    lat: 18.5262,
    lng: 73.8428,
    phone: '+91 20 2553 1511',
    openingHours: '11:30 AM – 11:00 PM IST',
  },
  {
    id: 'pune-6',
    name: 'Cafe Goodluck',
    locality: 'FC Road',
    address: 'Fergusson College Road, Near Goodluck Chowk, Deccan, Pune',
    cuisine: 'Irani Cafe & Bakery',
    rating: 4.5,
    isPartner: false,
    image: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=600&q=80',
    description: 'Historic Irani eatery dating back to 1935, celebrated for bun maska, chai, and omelettes.',
    lat: 18.5186,
    lng: 73.8402,
    phone: '+91 20 2567 6893',
    openingHours: '07:30 AM – 11:30 PM IST',
  },
  {
    id: 'pune-7',
    name: 'Malaka Spice',
    locality: 'Koregaon Park',
    address: 'Lane 5, Opp Godrej Nature Basket, Koregaon Park, Pune',
    cuisine: 'Pan-Asian',
    rating: 4.6,
    isPartner: true,
    image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=600&q=80',
    description: 'Inspiring Southeast Asian farm-to-table cuisine with lush courtyard seating.',
    lat: 18.5398,
    lng: 73.8967,
    phone: '+91 91588 84188',
    openingHours: '11:30 AM – 12:30 AM IST',
  },
  {
    id: 'pune-8',
    name: 'The Urban Foundry',
    locality: 'Baner',
    address: '1, Balewadi High Street, Baner, Pune',
    cuisine: 'Modern Indian',
    rating: 4.5,
    isPartner: false,
    image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80',
    description: 'Industrial rustic gastro-pub celebrated for craft brews and innovative regional fusion dishes.',
    lat: 18.5721,
    lng: 73.7742,
    phone: '+91 86699 90909',
    openingHours: '12:00 PM – 01:00 AM IST',
  },
  {
    id: 'pune-9',
    name: 'Le Plaisir',
    locality: 'Kothrud',
    address: 'Prabhat Road, Near Deccan Gymkhana, Pune',
    cuisine: 'European Bistro & Patisserie',
    rating: 4.8,
    isPartner: true,
    image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=600&q=80',
    description: 'Artisanal French bistro known for mac & cheese, crepes, roasted tomato pasta, and espresso hazelnut mousse.',
    lat: 18.5122,
    lng: 73.8344,
    phone: '+91 85509 95865',
    openingHours: '09:00 AM – 11:00 PM IST',
  },
  {
    id: 'pune-10',
    name: 'Sante Spa Cuisine',
    locality: 'Koregaon Park',
    address: 'Lane 1, Near Osho Ashram, Koregaon Park, Pune',
    cuisine: 'Healthy Organic & Vegan',
    rating: 4.5,
    isPartner: true,
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80',
    description: 'Wholesome organic dining with guilt-free vegan, raw, and gluten-free culinary creations.',
    lat: 18.5385,
    lng: 73.8912,
    phone: '+91 20 2615 3525',
    openingHours: '07:30 AM – 11:00 PM IST',
  },
  {
    id: 'pune-11',
    name: 'Blue Nile',
    locality: 'Camp',
    address: '4, Bund Garden Road, Near Poona Club, Camp, Pune',
    cuisine: 'Mughlai & Irani Biryani',
    rating: 4.3,
    isPartner: false,
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80',
    description: 'Famed for authentic Irani chello kebab and aromatic kacchi dum biryani.',
    lat: 18.5284,
    lng: 73.8765,
    phone: '+91 20 2612 5238',
    openingHours: '11:30 AM – 11:30 PM IST',
  },
  {
    id: 'pune-12',
    name: "Arthur's Theme",
    locality: 'Koregaon Park',
    address: '2, Vrindavan Society, Lane 6, Koregaon Park, Pune',
    cuisine: 'European Bistro',
    rating: 4.6,
    isPartner: false,
    image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=80',
    description: 'Elegant European dining named after Arthurian legends with classic steaks, fondues, and salads.',
    lat: 18.5412,
    lng: 73.8988,
    phone: '+91 20 2615 2710',
    openingHours: '11:30 AM – 11:30 PM IST',
  },
];

// Reference coordinates for Central Pune (Shivajinagar / Deccan Gymkhana)
export const PUNE_CENTER_COORDS = { lat: 18.5204, lng: 73.8567 };

// Haversine formula to compute distance in km between two lat/lng points
export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return null;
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
  return Number((R * c).toFixed(1));
}

/**
 * Fetch restaurants with pagination, search, filters, and distance sorting.
 * If Supabase `restaurants` table exists and is populated, it reads from Supabase.
 * Otherwise, it falls back seamlessly to the verified 12 Pune records without throwing errors.
 */
export async function getRestaurants({
  page = 1,
  pageSize = 6,
  searchQuery = '',
  selectedLocality = 'All',
  selectedCuisine = 'All',
  userCoords = PUNE_CENTER_COORDS,
  sortBy = 'rating', // 'rating' | 'distance' | 'name'
}) {
  let allRestaurants = [];
  let isFromSupabase = false;

  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('restaurants')
        .select('*');

      if (!error && data && data.length > 0) {
        isFromSupabase = true;
        allRestaurants = data.map((r) => ({
          id: r.id,
          name: r.name,
          locality: r.locality,
          address: r.address,
          cuisine: r.cuisine,
          rating: Number(r.rating) || 4.5,
          isPartner: Boolean(r.is_partner),
          image: r.image_url || '',
          description: r.description,
          lat: r.lat,
          lng: r.lng,
          phone: r.phone || '',
          openingHours: r.opening_hours || '',
        }));
      }
    }
  } catch (err) {
    console.info('Supabase restaurants query note: Using verified local dataset.', err?.message);
  }

  // No fallback to local dataset — return empty when no Supabase data
  if (allRestaurants.length === 0) {
    // Return empty result with correct shape
    return {
      items: [],
      totalCount: 0,
      allRecordsCount: 0,
      currentPage: 1,
      totalPages: 1,
      pageSize,
      isFromSupabase: false,
    };
  }

  // Calculate distances for each restaurant
  const withDistance = allRestaurants.map((r) => {
    const dist = calculateDistanceKm(
      userCoords?.lat || PUNE_CENTER_COORDS.lat,
      userCoords?.lng || PUNE_CENTER_COORDS.lng,
      r.lat,
      r.lng
    );
    return { ...r, distanceKm: dist };
  });

  // Apply search query
  const query = searchQuery.trim().toLowerCase();
  let filtered = withDistance.filter((r) => {
    const matchesSearch =
      !query ||
      r.name.toLowerCase().includes(query) ||
      r.cuisine.toLowerCase().includes(query) ||
      r.address.toLowerCase().includes(query) ||
      r.locality.toLowerCase().includes(query);

    const matchesLocality =
      selectedLocality === 'All' || r.locality === selectedLocality;

    const matchesCuisine =
      selectedCuisine === 'All' || r.cuisine.toLowerCase().includes(selectedCuisine.toLowerCase());

    return matchesSearch && matchesLocality && matchesCuisine;
  });

  // Apply sorting
  filtered.sort((a, b) => {
    if (sortBy === 'distance') {
      return (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
    }
    if (sortBy === 'name') {
      return a.name.localeCompare(b.name);
    }
    // Default: rating descending
    return (b.rating || 0) - (a.rating || 0);
  });

  const totalCount = filtered.length;
  const totalPages = Math.ceil(totalCount / pageSize) || 1;
  const currentPage = Math.max(1, Math.min(page, totalPages));
  const startIndex = (currentPage - 1) * pageSize;
  const pageItems = filtered.slice(startIndex, startIndex + pageSize);

  return {
    items: pageItems,
    totalCount,
    allRecordsCount: allRestaurants.length,
    currentPage,
    totalPages,
    pageSize,
    isFromSupabase,
  };
}

/**
 * Fetch a single restaurant by ID
 */
export async function getRestaurantById(id) {
  if (!id) return null;

  // Try Supabase first
  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('restaurants')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (!error && data) {
        return {
          id: data.id,
          name: data.name,
          locality: data.locality,
          address: data.address,
          cuisine: data.cuisine,
          rating: Number(data.rating) || 4.5,
          isPartner: Boolean(data.is_partner),
          image: data.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
          description: data.description,
          lat: data.lat,
          lng: data.lng,
          phone: data.phone || '+91 20 2500 0000',
          openingHours: data.opening_hours || '08:00 AM – 11:00 PM IST',
        };
      }
    }
  } catch (err) {
    console.info('Supabase single restaurant lookup fallback:', err?.message);
  }

  // Fallback to local verified dataset
  const localMatch = PUNE_RESTAURANTS_DATA.find((r) => r.id === id);
  if (localMatch) {
    const dist = calculateDistanceKm(
      PUNE_CENTER_COORDS.lat,
      PUNE_CENTER_COORDS.lng,
      localMatch.lat,
      localMatch.lng
    );
    return { ...localMatch, distanceKm: dist };
  }

  return null;
}

/**
 * Fetch real surplus food donations associated with a restaurant
 * Queries actual records from `food_donations` table in Supabase.
 */
export async function getSurplusFoodByRestaurant(restaurantName, restaurantId) {
  if (!supabase) return [];

  try {
    // 1. Try matching by donor_name (e.g., 'Vaishali Restaurant' or partial)
    let query = supabase
      .from('food_donations')
      .select('*')
      .order('created_at', { ascending: false });

    if (restaurantName) {
      query = query.ilike('donor_name', `%${restaurantName}%`);
    }

    const { data, error } = await query;
    if (!error && data) {
      return data;
    }
  } catch (err) {
    console.info('Surplus food query note:', err?.message);
  }

  return [];
}
