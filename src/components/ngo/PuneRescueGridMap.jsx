import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './PuneRescueGridMap.css';
import {
  MapPin,
  Utensils,
  HeartHandshake,
  Search,
  Maximize2,
  Navigation2,
  LocateFixed,
  X,
  Info,
  Radio,
  Eye,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Flame,
  PackageCheck,
  Navigation,
  ExternalLink,
  ShoppingBag,
  Sparkles,
  Loader2,
  Route,
  RefreshCw,
  ShieldCheck,
  Layers,
  ThumbsDown,
  Filter,
} from 'lucide-react';
import {
  computeRestaurantNgoMatches,
  matchAndRankDonationsForNgo,
  calculateFoodFreshness,
  isDonationExpired,
  DEFAULT_NEARBY_RADIUS_KM,
} from '../../lib/matchingService';
import {
  isDonationLiveRescuable,
  filterLiveRescuableDonations,
  getLiveDonationUrgencyTier,
} from '../../lib/donationEligibility';
import { fetchNgos, fetchRestaurants } from '../../lib/ngosService';
import { getActiveNgoRecord, getNgoFoodPreferences } from '../../lib/ngoProfileService';
import { getDeliveryRoute, getGoogleMapsDirectionsUrl, estimateArrivalMinutes } from '../../lib/routingService';
import { claimFoodDonationAtomic } from '../../lib/deliveryHistoryService';
import {
  DEFAULT_PUNE_VIEWPORT,
  formatCoordinates,
  isValidCoordinates,
  requestCurrentPosition,
} from '../../lib/geoUtils';
import { CATEGORY_IMAGES, formatKolkataTime, getFoodImage } from '../restaurant/ExpiringFoodDeck';

// ─── Safe HTML escaping for Leaflet popup strings ────────────────────────────
function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ─── Leaflet marker HTML builders ────────────────────────────────────────────

function buildRestaurantMarkerHtml(name, isSelected) {
  return `
    <div class="grid-marker-pin ${isSelected ? 'is-selected' : ''}">
      <div class="grid-pin-pulse pulse-rest"></div>
      <div class="grid-pin-circle restaurant-pin" title="${escapeHtml(name)}">🍽️</div>
    </div>`;
}

function buildNgoMarkerHtml(name, isSelected, isCurrentUserNgo = false) {
  return `
    <div class="grid-marker-pin ${isSelected ? 'is-selected' : ''} ${isCurrentUserNgo ? 'is-my-ngo' : ''}">
      <div class="grid-pin-pulse ${isCurrentUserNgo ? 'pulse-my-ngo' : 'pulse-ngo'}"></div>
      <div class="grid-pin-circle ${isCurrentUserNgo ? 'my-ngo-pin' : 'ngo-pin'}" title="${escapeHtml(name)}">
        ${isCurrentUserNgo ? '🏠' : '🤝'}
      </div>
      ${isCurrentUserNgo ? `<span class="my-ngo-floating-label">Your NGO</span>` : ''}
    </div>`;
}

function buildDonationMarkerHtml(donation, isSelected, nowTick = Date.now()) {
  const urgency = getLiveDonationUrgencyTier(donation, nowTick);
  const tier = urgency?.tier || 'fresh';

  const tierMap = {
    fresh: {
      cls: 'donation-fresh',
      emoji: '🍱',
      pulseCls: 'pulse-fresh',
      label: 'Fresh Surplus (>=3.5h)',
    },
    urgent: {
      cls: 'donation-urgent',
      emoji: '⏱️',
      pulseCls: 'pulse-urgent',
      label: 'Time-Sensitive (1.5h - 3.5h)',
    },
    very_urgent: {
      cls: 'donation-very-urgent',
      emoji: '🔥',
      pulseCls: 'pulse-very-urgent',
      label: 'Critical Urgency (<90m)',
    },
  };

  const cfg = tierMap[tier] || tierMap.fresh;

  return `
    <div class="grid-marker-pin ${isSelected ? 'is-selected' : ''}">
      <div class="grid-pin-pulse ${cfg.pulseCls}"></div>
      <div class="grid-pin-circle ${cfg.cls}" title="${escapeHtml(donation.title)} · ${escapeHtml(cfg.label)}">
        ${cfg.emoji}
      </div>
    </div>`;
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function PuneRescueGridMap({
  supabaseClient,
  user,
  profile,
  initialFocusDonationId = null,
  onClaimSuccess,
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const markersRef = useRef({ restaurants: {}, ngos: {}, donations: {} });
  const linesRef = useRef({});
  const routeLayerRef = useRef(null);

  // ── Data state ─────────────────────────────────────────────────────────────
  const [restaurants, setRestaurants] = useState([]);
  const [ngos, setNgos] = useState([]);
  const [donations, setDonations] = useState([]);
  const [activeNgo, setActiveNgo] = useState(null);
  const [ngoPrefs, setNgoPrefs] = useState(null);
  const [liveNgoCoords, setLiveNgoCoords] = useState(null);
  const [loading, setLoading] = useState(true);
  const [donationsLoading, setDonationsLoading] = useState(true);
  const [dataError, setDataError] = useState(null);
  const [realtimeStatus, setRealtimeStatus] = useState('connecting'); // connecting | live | offline
  const [nowTick, setNowTick] = useState(Date.now());

  // ── UI & Filter state ──────────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState('');
  const [donationFilter, setDonationFilter] = useState('all'); // all | available | nearby | expiring_soon | claimed
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterDietary, setFilterDietary] = useState('all'); // 'all' | 'veg' | 'non_veg'
  const [filterUrgency, setFilterUrgency] = useState('all'); // 'all' | 'fresh' | 'urgent' | 'very_urgent'
  const [filterDistance, setFilterDistance] = useState('all'); // 'all' | '2km' | '5km' | '10km'
  const [filterQuantity, setFilterQuantity] = useState('all'); // 'all' | 'small' | 'medium' | 'large'
  const [filterRestaurant, setFilterRestaurant] = useState('all');
  const [showRestaurantsLayer, setShowRestaurantsLayer] = useState(true);
  // Requirement 1: Default map view prioritizes logged-in NGO and food donations, not all NGOs
  const [showNgosLayer, setShowNgosLayer] = useState(false);
  const [showConnectionsLayer, setShowConnectionsLayer] = useState(false);

  const [selectedDonationId, setSelectedDonationId] = useState(initialFocusDonationId);
  const [detailModalDonation, setDetailModalDonation] = useState(null);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState(null);
  const [selectedNgoKey, setSelectedNgoKey] = useState(null);
  const [focusedConnectionId, setFocusedConnectionId] = useState(null);
  const [sortBy, setSortBy] = useState('distance');
  const [locatingNgoGps, setLocatingNgoGps] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('idle'); // idle | requesting | granted | denied | fallback

  // ── Claim, Rejection & Routing state ───────────────────────────────────────
  const [claimingId, setClaimingId] = useState(null);
  const [actionFeedback, setActionFeedback] = useState(null); // { type: 'success' | 'error' | 'info', message }
  const [activeRoute, setActiveRoute] = useState(null); // { donationId, donationTitle, coordinates, distanceKm, durationMinutes, isRealRoute, error, origin, destination }
  const [routingLoading, setRoutingLoading] = useState(false);
  const [selectedRouteMetrics, setSelectedRouteMetrics] = useState(null); // { distanceKm, durationMinutes, isRealRoute, error }
  const [isCalculatingRoute, setIsCalculatingRoute] = useState(false);

  // Rejected donations tracking (Requirement 8: Rejection removes from NGO's view without deleting from DB)
  const [rejectedDonationIds, setRejectedDonationIds] = useState(new Set());
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectingDonation, setRejectingDonation] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('Distance too far for timely pickup');
  const [customRejectionReason, setCustomRejectionReason] = useState('');

  // Live 10-second ticker so expiry countdowns, freshness tiers & orange/grey transitions stay fresh
  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (initialFocusDonationId) {
      setSelectedDonationId(initialFocusDonationId);
    }
  }, [initialFocusDonationId]);

  // ── Load NGO profile, preferences, restaurants, NGOs, and real food_donations ─
  const fetchLiveDonations = useCallback(async () => {
    if (!supabaseClient) {
      setDonations([]);
      setDonationsLoading(false);
      return;
    }

    try {
      setDonationsLoading(true);
      const { data, error } = await supabaseClient
        .from('food_donations')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('Supabase food_donations fetch error:', error.message);
        setDataError('Could not fetch live food donations from Supabase.');
      } else {
        setDonations(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('fetchLiveDonations exception:', err);
      setDataError('Network error while loading live food donations.');
    } finally {
      setDonationsLoading(false);
    }
  }, [supabaseClient]);

  useEffect(() => {
    let isMounted = true;
    async function loadAllInitialData() {
      setLoading(true);
      setDataError(null);
      try {
        const [fetchedNgos, fetchedRests, ngoRecord] = await Promise.all([
          fetchNgos(supabaseClient),
          fetchRestaurants(supabaseClient),
          getActiveNgoRecord(supabaseClient, user, profile),
        ]);

        if (!isMounted) return;
        setNgos(fetchedNgos);
        setRestaurants(fetchedRests);
        setActiveNgo(ngoRecord);

        if (ngoRecord?.id || user?.id) {
          const prefs = await getNgoFoodPreferences(supabaseClient, ngoRecord?.id, user?.id);
          if (isMounted) setNgoPrefs(prefs);
        }
      } catch (err) {
        console.error('PuneRescueGridMap data error:', err);
        if (isMounted) setDataError('Could not load some network location records.');
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadAllInitialData();
    fetchLiveDonations();

    return () => {
      isMounted = false;
    };
  }, [supabaseClient, user, profile, fetchLiveDonations]);

  // ── Real-Time Supabase Subscription on food_donations ─────────────────────
  useEffect(() => {
    if (!supabaseClient) {
      setRealtimeStatus('offline');
      return;
    }

    const channel = supabaseClient
      .channel('pune-rescue-grid-donations-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'food_donations' },
        (payload) => {
          if (payload.eventType === 'INSERT' && payload.new) {
            setDonations((prev) => [payload.new, ...prev.filter((d) => d.id !== payload.new.id)]);
          } else if (payload.eventType === 'UPDATE' && payload.new) {
            setDonations((prev) => {
              const exists = prev.some((d) => d.id === payload.new.id);
              if (!exists) return [payload.new, ...prev];
              return prev.map((d) => (d.id === payload.new.id ? payload.new : d));
            });
          } else if (payload.eventType === 'DELETE' && payload.old) {
            setDonations((prev) => prev.filter((d) => d.id !== payload.old.id));
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus('live');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setRealtimeStatus('offline');
        }
      });

    return () => {
      supabaseClient.removeChannel(channel);
    };
  }, [supabaseClient]);

  // ── Automatic Geolocation Request on Mount (Requirement 1) ───────────────
  useEffect(() => {
    let active = true;
    async function autoAcquireNgoGps() {
      setLocatingNgoGps(true);
      setGpsStatus('requesting');
      try {
        const pos = await requestCurrentPosition();
        if (!active) return;
        setLiveNgoCoords({ lat: pos.lat, lng: pos.lng });
        setGpsStatus('granted');
        setActionFeedback({
          type: 'success',
          message: `Live GPS acquired (${formatCoordinates(pos.lat, pos.lng)}). Map centered on your NGO.`,
        });
        if (mapRef.current) {
          mapRef.current.setView([pos.lat, pos.lng], 14, { animate: true });
        }
      } catch (err) {
        if (!active) return;
        setGpsStatus('denied');
        console.info('GPS permission notice:', err.message);
        const hasFallback =
          isValidCoordinates(profile?.lat, profile?.lng) ||
          isValidCoordinates(activeNgo?.lat, activeNgo?.lng);
        setActionFeedback({
          type: 'info',
          message: hasFallback
            ? 'Location permission denied or unavailable. Using your registered NGO location as fallback.'
            : 'Location permission denied. Map initialized with Pune central rescue network view.',
        });
      } finally {
        if (active) setLocatingNgoGps(false);
      }
    }

    autoAcquireNgoGps();
    return () => {
      active = false;
    };
  }, [profile, activeNgo]);

  // ── Resolve NGO Reference Coordinates (Live GPS > Profile > NGO record > Central Pune) ─
  const ngoOriginCoords = useMemo(() => {
    if (isValidCoordinates(liveNgoCoords?.lat, liveNgoCoords?.lng)) {
      return {
        lat: Number(liveNgoCoords.lat),
        lng: Number(liveNgoCoords.lng),
        label: 'Your Live GPS Location',
        isLiveGps: true,
      };
    }
    if (isValidCoordinates(profile?.lat, profile?.lng)) {
      return {
        lat: Number(profile.lat),
        lng: Number(profile.lng),
        label: profile?.organization_name || activeNgo?.name || 'Your Registered NGO',
        isLiveGps: false,
      };
    }
    if (isValidCoordinates(activeNgo?.lat, activeNgo?.lng)) {
      return {
        lat: Number(activeNgo.lat),
        lng: Number(activeNgo.lng),
        label: activeNgo.name || 'Your Registered NGO',
        isLiveGps: false,
      };
    }
    return {
      lat: DEFAULT_PUNE_VIEWPORT.lat,
      lng: DEFAULT_PUNE_VIEWPORT.lng,
      label: 'Central Pune Rescue Hub (Fallback)',
      isLiveGps: false,
    };
  }, [liveNgoCoords, profile, activeNgo]);

  // ── Centralized Live Rescuable Food Filtering (Feature 1) ─────────────────
  // Strictly excludes expired, cancelled, delivered, or unavailable donations.
  const liveRescuableDonations = useMemo(() => {
    return filterLiveRescuableDonations(donations, nowTick, {
      allowClaimedByNgoId: user?.id,
    });
  }, [donations, nowTick, user?.id]);

  // ── Enrich & Rank Real Live Donations for this NGO using matchingService.js ────
  const rankedDonations = useMemo(
    () => matchAndRankDonationsForNgo(liveRescuableDonations, ngoOriginCoords, ngoPrefs, activeNgo, nowTick),
    [liveRescuableDonations, ngoOriginCoords, ngoPrefs, activeNgo, nowTick]
  );

  // Separate donations with valid GPS vs missing/invalid GPS
  const mappableDonations = useMemo(
    () => rankedDonations.filter((d) => d.hasValidCoords),
    [rankedDonations]
  );
  const donationsMissingCoordsCount = rankedDonations.length - mappableDonations.length;

  // ── Analytics Summary Counts ──────────────────────────────────────────────
  const donationAnalytics = useMemo(() => {
    let totalAvailable = 0;
    let nearbyCount = 0;
    let expiringSoonCount = 0;
    let claimedCount = 0;

    rankedDonations.forEach((d) => {
      if (rejectedDonationIds.has(d.id)) return;
      const status = String(d.status || '').toLowerCase().trim();
      if (status === 'available') {
        totalAvailable += 1;
        if (d.isNearby) nearbyCount += 1;
      }
      const urgency = getLiveDonationUrgencyTier(d, nowTick);
      if (urgency && (urgency.tier === 'urgent' || urgency.tier === 'very_urgent')) {
        expiringSoonCount += 1;
      }
      if (d.claimed_by_ngo_id && d.claimed_by_ngo_id === user?.id) {
        claimedCount += 1;
      }
    });

    return {
      totalAvailable,
      nearbyCount,
      expiringSoonCount,
      claimedCount,
    };
  }, [rankedDonations, rejectedDonationIds, nowTick, user?.id]);

  // Extract unique restaurants for restaurant filter
  const uniqueRestaurantsForFilter = useMemo(() => {
    const set = new Set();
    rankedDonations.forEach((d) => {
      if (d.donor_name) set.add(d.donor_name);
    });
    return Array.from(set).sort();
  }, [rankedDonations]);

  // ── Feature 3: Detailed Live Donation Filtering (Category, Dietary, Urgency, Distance, Quantity, Restaurant)
  const filteredDonations = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return rankedDonations.filter((d) => {
      // Exclude donations rejected by this NGO in the current session
      if (rejectedDonationIds.has(d.id)) return false;

      // KPI quick filter
      const status = String(d.status || '').toLowerCase().trim();
      if (donationFilter === 'available' && status !== 'available') {
        return false;
      }
      if (donationFilter === 'nearby' && (!d.isNearby || status !== 'available')) {
        return false;
      }
      const urgency = getLiveDonationUrgencyTier(d, nowTick);
      if (donationFilter === 'expiring_soon' && (!urgency || (urgency.tier !== 'urgent' && urgency.tier !== 'very_urgent'))) {
        return false;
      }
      if (donationFilter === 'claimed' && (!d.claimed_by_ngo_id || d.claimed_by_ngo_id !== user?.id)) {
        return false;
      }

      // 1. Food Category filter
      if (filterCategory !== 'all') {
        const cat = String(d.category || '').toLowerCase();
        if (!cat.includes(filterCategory.toLowerCase())) return false;
      }

      // 2. Vegetarian / Non-Vegetarian dietary filter
      if (filterDietary !== 'all') {
        const foodStr = `${d.title || ''} ${d.category || ''} ${(d.dietary_tags || []).join(' ')}`.toLowerCase();
        const isVeg = foodStr.includes('veg') && !foodStr.includes('non-veg') && !foodStr.includes('chicken') && !foodStr.includes('meat');
        if (filterDietary === 'veg' && !isVeg) return false;
        if (filterDietary === 'non_veg' && isVeg) return false;
      }

      // 3. Freshness / Urgency tier filter
      if (filterUrgency !== 'all') {
        if (!urgency || urgency.tier !== filterUrgency) return false;
      }

      // 4. Distance filter
      if (filterDistance !== 'all' && d.distanceKm !== null) {
        if (filterDistance === '2km' && d.distanceKm > 2) return false;
        if (filterDistance === '5km' && d.distanceKm > 5) return false;
        if (filterDistance === '10km' && d.distanceKm > 10) return false;
      }

      // 5. Quantity filter (portions)
      if (filterQuantity !== 'all') {
        const portions = Number(d.portions) || 0;
        if (filterQuantity === 'small' && portions > 30) return false;
        if (filterQuantity === 'medium' && (portions <= 30 || portions > 60)) return false;
        if (filterQuantity === 'large' && portions <= 60) return false;
      }

      // 6. Restaurant filter
      if (filterRestaurant !== 'all') {
        if (d.donor_name !== filterRestaurant) return false;
      }

      // Text search
      if (q) {
        const hay = `${d.title || ''} ${d.donor_name || ''} ${d.category || ''} ${d.pickup_address || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    rankedDonations,
    donationFilter,
    filterCategory,
    filterDietary,
    filterUrgency,
    filterDistance,
    filterQuantity,
    filterRestaurant,
    searchQuery,
    rejectedDonationIds,
    nowTick,
    user?.id,
  ]);

  const hasActiveMapFilters = useMemo(() => {
    return (
      Boolean(searchQuery) ||
      donationFilter !== 'all' ||
      filterCategory !== 'all' ||
      filterDietary !== 'all' ||
      filterUrgency !== 'all' ||
      filterDistance !== 'all' ||
      filterQuantity !== 'all' ||
      filterRestaurant !== 'all'
    );
  }, [
    searchQuery,
    donationFilter,
    filterCategory,
    filterDietary,
    filterUrgency,
    filterDistance,
    filterQuantity,
    filterRestaurant,
  ]);

  const handleResetAllMapFilters = useCallback(() => {
    setSearchQuery('');
    setDonationFilter('all');
    setFilterCategory('all');
    setFilterDietary('all');
    setFilterUrgency('all');
    setFilterDistance('all');
    setFilterQuantity('all');
    setFilterRestaurant('all');
  }, []);

  const filteredMappableDonations = useMemo(
    () => filteredDonations.filter((d) => d.hasValidCoords),
    [filteredDonations]
  );

  // Selected donation object (stays live with realtime updates!)
  const selectedDonation = useMemo(
    () => rankedDonations.find((d) => d.id === selectedDonationId) || null,
    [rankedDonations, selectedDonationId]
  );

  // ── Dynamic Food Donations Dropdown Options (Requirement 3) ──────────────
  const availableDonationsForDropdown = useMemo(() => {
    return rankedDonations.filter((d) => {
      // Exclude rejected by current NGO in this session
      if (rejectedDonationIds.has(d.id)) return false;
      // Exclude expired
      if (d.isExpired || isDonationExpired(d, nowTick)) return false;
      // Exclude closed/delivered/cancelled/collected
      const status = String(d.status || '').toLowerCase().trim();
      if (['delivered', 'completed', 'collected', 'expired', 'cancelled', 'rejected'].includes(status)) {
        return false;
      }
      // Must be claimable (available, or matched to this NGO)
      return d.isClaimable || (d.claimed_by_ngo_id && d.claimed_by_ngo_id === user?.id);
    });
  }, [rankedDonations, rejectedDonationIds, nowTick, user]);

  // ── Calculate Road Distance & Travel Time for Selected Donation (Requirements 5 & 6) ─
  useEffect(() => {
    if (!selectedDonation || !selectedDonation.hasValidCoords) {
      setSelectedRouteMetrics(null);
      return;
    }

    let active = true;
    setIsCalculatingRoute(true);

    const origin = [ngoOriginCoords.lat, ngoOriginCoords.lng];
    const destination = [Number(selectedDonation.lat), Number(selectedDonation.lng)];

    getDeliveryRoute(origin, destination)
      .then((routeRes) => {
        if (!active) return;
        setIsCalculatingRoute(false);
        setSelectedRouteMetrics({
          distanceKm: routeRes.distanceKm,
          durationMinutes: routeRes.durationMinutes,
          isRealRoute: routeRes.isRealRoute,
          error: routeRes.error,
        });
      })
      .catch(() => {
        if (!active) return;
        setIsCalculatingRoute(false);
      });

    return () => {
      active = false;
    };
  }, [selectedDonationId, ngoOriginCoords, selectedDonation]);

  // ── Existing Restaurant ↔ Nearest NGO matches (Haversine) ────────────────
  const { connections, unmatchedRestaurants, stats } = useMemo(
    () => computeRestaurantNgoMatches(restaurants, ngos),
    [restaurants, ngos]
  );

  const connectionByRestId = useMemo(() => {
    const map = {};
    connections.forEach((c) => {
      map[c.restaurant.id] = c;
    });
    return map;
  }, [connections]);

  const restaurantsByNgoKey = useMemo(() => {
    const map = {};
    connections.forEach((c) => {
      const key = c.nearestNgo.registration_number || c.nearestNgo.name || c.nearestNgo.ngo_name;
      if (!map[key]) map[key] = [];
      map[key].push(c);
    });
    return map;
  }, [connections]);

  const tableConnections = useMemo(() => {
    let filtered = [...connections];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(
        (c) =>
          (c.restaurant.name || '').toLowerCase().includes(q) ||
          (c.nearestNgo.name || c.nearestNgo.ngo_name || '').toLowerCase().includes(q) ||
          (c.restaurant.locality || '').toLowerCase().includes(q)
      );
    }

    if (sortBy === 'distance') {
      filtered.sort((a, b) => a.distanceKm - b.distanceKm);
    } else if (sortBy === 'distance_desc') {
      filtered.sort((a, b) => b.distanceKm - a.distanceKm);
    } else if (sortBy === 'restaurant') {
      filtered.sort((a, b) => a.restaurant.name.localeCompare(b.restaurant.name));
    } else if (sortBy === 'ngo') {
      const getName = (c) => c.nearestNgo.name || c.nearestNgo.ngo_name || '';
      filtered.sort((a, b) => getName(a).localeCompare(getName(b)));
    }

    return filtered;
  }, [connections, searchQuery, sortBy]);

  // ── Manual Re-capture of NGO's Live Browser GPS ───────────────────────────
  const handleUseMyNgoGps = async () => {
    setLocatingNgoGps(true);
    setActionFeedback(null);
    try {
      const pos = await requestCurrentPosition();
      setLiveNgoCoords({ lat: pos.lat, lng: pos.lng });
      setGpsStatus('granted');
      setActionFeedback({
        type: 'success',
        message: `NGO live GPS locked (${formatCoordinates(pos.lat, pos.lng)}). Distances and directions updated.`,
      });
      if (mapRef.current) {
        mapRef.current.flyTo([pos.lat, pos.lng], 14, { animate: true });
      }
    } catch (err) {
      setGpsStatus('denied');
      setActionFeedback({
        type: 'error',
        message: err.message,
      });
    } finally {
      setLocatingNgoGps(false);
    }
  };

  // ── Claim / Accept Food Donation (Atomic) (Requirement 8: ACCEPT) ─────────
  const handleClaimDonation = useCallback(
    async (donation) => {
      if (!donation) return;
      if (donation.isExpired) {
        setActionFeedback({
          type: 'error',
          message: 'Cannot accept this donation because its safe consumption window has expired.',
        });
        return;
      }

      setActionFeedback(null);
      setClaimingId(donation.id);

      const res = await claimFoodDonationAtomic(
        supabaseClient,
        user,
        profile,
        donation,
        donation.portions
      );

      setClaimingId(null);

      if (!res.success) {
        setActionFeedback({
          type: 'error',
          message: res.error || 'Could not accept this food donation.',
        });
        fetchLiveDonations();
        return;
      }

      const updatedRow = res.data || {
        ...donation,
        status: 'matched',
        claimed_by_ngo_id: user?.id,
        claimed_at: new Date().toISOString(),
      };

      setDonations((prev) => prev.map((d) => (d.id === donation.id ? { ...d, ...updatedRow } : d)));
      setActionFeedback({
        type: 'success',
        message: `Accepted "${donation.title}" (${donation.portions} ${donation.unit || 'portions'}) from ${donation.donor_name || 'Partner Kitchen'}! Associated with your shelter for collection.`,
      });

      if (onClaimSuccess) {
        onClaimSuccess(updatedRow);
      }
    },
    [supabaseClient, user, profile, fetchLiveDonations, onClaimSuccess]
  );

  // ── Reject Food Donation Workflow (Requirement 8: REJECT) ─────────────────
  const handleInitiateReject = useCallback((donation) => {
    if (!donation) return;
    setRejectingDonation(donation);
    setShowRejectModal(true);
  }, []);

  const handleConfirmReject = useCallback(
    async (reasonText) => {
      if (!rejectingDonation) return;

      const dId = rejectingDonation.id;
      const dTitle = rejectingDonation.title;
      const finalReason = reasonText || rejectionReason || 'Declined by NGO';

      // Keep donation active in database for other NGOs, but hide from this NGO's view
      setRejectedDonationIds((prev) => new Set([...prev, dId]));

      if (selectedDonationId === dId) {
        setSelectedDonationId(null);
        setActiveRoute(null);
        setSelectedRouteMetrics(null);
      }
      if (detailModalDonation?.id === dId) {
        setDetailModalDonation(null);
      }

      // Best-effort audit logging to donation_requests without disturbing food_donations table
      if (supabaseClient && user?.id && !String(dId).startsWith('expiring-') && !String(dId).startsWith('surplus-')) {
        try {
          await supabaseClient.from('donation_requests').insert({
            donation_id: dId,
            ngo_id: user.id,
            status: 'rejected',
            special_notes: `Declined by shelter: ${finalReason}`,
          });
        } catch (err) {
          console.info('Rejection audit notice:', err?.message);
        }
      }

      setShowRejectModal(false);
      setRejectingDonation(null);
      setActionFeedback({
        type: 'info',
        message: `Donation "${dTitle}" declined. It remains active and claimable for other NGOs in the Pune rescue grid.`,
      });
    },
    [rejectingDonation, selectedDonationId, detailModalDonation, supabaseClient, user, rejectionReason]
  );

  // ── View on Map Functionality (Requirement 4) ─────────────────────────────
  const handleViewOnMap = useCallback(
    async (donation) => {
      if (!donation || !isValidCoordinates(donation.lat, donation.lng)) {
        setActionFeedback({
          type: 'error',
          message: 'This donation does not have valid GPS coordinates for map viewing.',
        });
        return;
      }

      setRoutingLoading(true);
      setActionFeedback(null);
      setSelectedDonationId(donation.id);
      setSelectedRestaurantId(null);
      setSelectedNgoKey(null);

      const origin = [ngoOriginCoords.lat, ngoOriginCoords.lng];
      const destination = [Number(donation.lat), Number(donation.lng)];

      const routeRes = await getDeliveryRoute(origin, destination);
      setRoutingLoading(false);

      if (!routeRes.coordinates || routeRes.coordinates.length === 0) {
        setActionFeedback({
          type: 'error',
          message: routeRes.error || 'Could not compute a route to this donation.',
        });
        return;
      }

      setActiveRoute({
        donationId: donation.id,
        donationTitle: donation.title,
        donorName: donation.donor_name || 'Partner Kitchen',
        pickupAddress: donation.pickup_address,
        origin,
        originLabel: ngoOriginCoords.label,
        destination,
        coordinates: routeRes.coordinates,
        distanceKm: routeRes.distanceKm,
        durationMinutes: routeRes.durationMinutes,
        isRealRoute: routeRes.isRealRoute,
        error: routeRes.error,
        googleMapsUrl: getGoogleMapsDirectionsUrl(origin, destination),
      });

      setSelectedRouteMetrics({
        distanceKm: routeRes.distanceKm,
        durationMinutes: routeRes.durationMinutes,
        isRealRoute: routeRes.isRealRoute,
        error: routeRes.error,
      });

      if (mapRef.current) {
        const bounds = L.latLngBounds(routeRes.coordinates);
        bounds.extend(origin);
        bounds.extend(destination);
        mapRef.current.fitBounds(bounds.pad(0.24));
      }

      setTimeout(() => {
        const marker = markersRef.current.donations[donation.id];
        if (marker) marker.openPopup();
      }, 350);
    },
    [ngoOriginCoords]
  );

  // Alias for backward compatibility with existing buttons
  const handleGetDirections = handleViewOnMap;

  const handleClearRoute = useCallback(() => {
    setActiveRoute(null);
  }, []);

  // ── Leaflet map initialisation ─────────────────────────────────────────────
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [DEFAULT_PUNE_VIEWPORT.lat, DEFAULT_PUNE_VIEWPORT.lng],
      zoom: 13,
      zoomControl: false,
      attributionControl: false,
    });

    L.control.zoom({ position: 'topright' }).addTo(map);
    L.control
      .attribution({
        position: 'bottomright',
        prefix:
          '<span style="font-size:0.7rem">Map © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors</span>',
      })
      .addTo(map);

    const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      subdomains: ['a', 'b', 'c'],
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors',
      crossOrigin: true,
      keepBuffer: 4,
    });
    tileLayer.addTo(map);
    tileLayerRef.current = tileLayer;

    const timer = setTimeout(() => map.invalidateSize(), 300);

    mapRef.current = map;
    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // ── Render markers, live food donations, and active OSRM route ────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || loading) return;

    // Clear all markers and polylines
    Object.values(markersRef.current.restaurants).forEach((m) => m.remove());
    Object.values(markersRef.current.ngos).forEach((m) => m.remove());
    Object.values(markersRef.current.donations).forEach((m) => m.remove());
    Object.values(linesRef.current).forEach((l) => l.remove());
    if (routeLayerRef.current) {
      routeLayerRef.current.remove();
      routeLayerRef.current = null;
    }

    markersRef.current = { restaurants: {}, ngos: {}, donations: {} };
    linesRef.current = {};

    // 1. Optional Restaurant ↔ Nearest NGO connection lines
    if (showConnectionsLayer) {
      connections.forEach((c) => {
        const r = c.restaurant;
        const n = c.nearestNgo;
        if (!isValidCoordinates(r.lat, r.lng) || !isValidCoordinates(n.lat, n.lng)) return;

        const ngoKey = n.registration_number || n.name || n.ngo_name;
        const isActive =
          selectedRestaurantId === r.id ||
          selectedNgoKey === ngoKey ||
          focusedConnectionId === c.id;

        const polyline = L.polyline(
          [
            [r.lat, r.lng],
            [n.lat, n.lng],
          ],
          {
            color: isActive ? '#16A34A' : '#4ADE8088',
            weight: isActive ? 3.5 : 2,
            dashArray: isActive ? null : '7 5',
            opacity: isActive ? 0.95 : 0.6,
          }
        ).addTo(map);

        const midLat = (r.lat + n.lat) / 2;
        const midLng = (r.lng + n.lng) / 2;
        const distLabel = L.marker([midLat, midLng], {
          icon: L.divIcon({
            className: '',
            html: `<div style="background:#174C3C;color:#F4D98B;padding:3px 7px;border-radius:8px;font-size:0.7rem;font-weight:800;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.25);border:1px solid rgba(244,217,139,0.3)">${c.distanceKm} km</div>`,
            iconAnchor: [30, 10],
          }),
          interactive: false,
        }).addTo(map);

        linesRef.current[c.id] = polyline;
        linesRef.current[`${c.id}_label`] = distLabel;
      });
    }

    // 2. Active OSRM Route Polyline (NGO → Donation)
    if (activeRoute && activeRoute.coordinates && activeRoute.coordinates.length > 1) {
      const routeGroup = L.layerGroup().addTo(map);
      L.polyline(activeRoute.coordinates, {
        color: '#103B30',
        weight: 7,
        opacity: 0.35,
        lineCap: 'round',
      }).addTo(routeGroup);

      L.polyline(activeRoute.coordinates, {
        color: '#2563EB',
        weight: 4.5,
        opacity: 0.95,
        dashArray: activeRoute.isRealRoute ? null : '8 8',
        lineCap: 'round',
      }).addTo(routeGroup);

      routeLayerRef.current = routeGroup;
    }

    // 3. Existing Restaurant markers (kept intact, with selected restaurant prioritized)
    const selectedDonationRestName = selectedDonation?.donor_name?.toLowerCase().trim();
    restaurants.forEach((r) => {
      if (!isValidCoordinates(r.lat, r.lng)) return;
      const isSelected =
        selectedRestaurantId === r.id ||
        (selectedDonation &&
          (selectedDonationRestName === (r.name || '').toLowerCase().trim() ||
            (Math.abs(Number(r.lat) - Number(selectedDonation.lat)) < 0.0001 &&
              Math.abs(Number(r.lng) - Number(selectedDonation.lng)) < 0.0001)));

      // If restaurants layer is turned off, only display if this restaurant is the selected one
      if (!showRestaurantsLayer && !isSelected) return;

      const myConnection = connectionByRestId[r.id];
      const ngoName = myConnection
        ? myConnection.nearestNgo.name || myConnection.nearestNgo.ngo_name || 'Nearest NGO'
        : null;

      const icon = L.divIcon({
        className: '',
        html: buildRestaurantMarkerHtml(r.name, isSelected),
        iconSize: [44, 44],
        iconAnchor: [22, 22],
      });

      const marker = L.marker([Number(r.lat), Number(r.lng)], {
        icon,
        zIndexOffset: isSelected ? 600 : 300,
      }).addTo(map);

      const popupHtml = `
        <div class="leaflet-grid-popup">
          <span class="popup-badge rest-badge">🍽️ Partner Restaurant</span>
          <p class="popup-name">${escapeHtml(r.name)}</p>
          <p class="popup-address">📍 ${escapeHtml(r.address || `${r.locality || ''}, Pune`)}</p>
          ${
            myConnection
              ? `
            <div class="popup-match-highlight">
              <span class="popup-match-label">🎯 Nearest NGO Partner</span>
              <span class="popup-match-name">${escapeHtml(ngoName)}</span>
              <span class="popup-match-dist">📏 ${myConnection.distanceKm} km away</span>
            </div>`
              : ''
          }
        </div>`;

      marker.bindPopup(popupHtml, { maxWidth: 300, className: 'ff-leaflet-popup' });
      marker.on('click', () => {
        setSelectedRestaurantId((prev) => (prev === r.id ? null : r.id));
        setSelectedNgoKey(null);
        setFocusedConnectionId(myConnection ? myConnection.id : null);
        marker.openPopup();
      });

      markersRef.current.restaurants[r.id] = marker;
    });

    // 4. Logged-in NGO Marker (Requirement 1: Always rendered, distinct icon, prioritized)
    if (isValidCoordinates(ngoOriginCoords.lat, ngoOriginCoords.lng)) {
      const isSelected = selectedNgoKey === '__my_ngo';
      const myNgoIcon = L.divIcon({
        className: '',
        html: buildNgoMarkerHtml(ngoOriginCoords.label, isSelected, true),
        iconSize: [46, 46],
        iconAnchor: [23, 23],
      });

      const myNgoMarker = L.marker([ngoOriginCoords.lat, ngoOriginCoords.lng], {
        icon: myNgoIcon,
        zIndexOffset: 1200,
      }).addTo(map);

      const myNgoPopupHtml = `
        <div class="leaflet-grid-popup">
          <span class="popup-badge ngo-badge" style="background:#FEF3C7;color:#92400E;border:1px solid #FDE68A">
            ${ngoOriginCoords.isLiveGps ? '📡 Your Real-Time GPS' : '🏠 Your Authenticated NGO'}
          </span>
          <p class="popup-name">${escapeHtml(ngoOriginCoords.label)}</p>
          <p class="popup-address">📍 ${formatCoordinates(ngoOriginCoords.lat, ngoOriginCoords.lng)}</p>
          <div class="popup-detail-row">
            <span>Location Source</span>
            <strong>${ngoOriginCoords.isLiveGps ? 'Browser Geolocation' : 'Registered Address'}</strong>
          </div>
          <div class="popup-detail-row">
            <span>Rescue Radius</span>
            <strong>${Number(ngoPrefs?.max_pickup_distance_km) || DEFAULT_NEARBY_RADIUS_KM} km</strong>
          </div>
        </div>`;

      myNgoMarker.bindPopup(myNgoPopupHtml, { maxWidth: 310, className: 'ff-leaflet-popup' });
      myNgoMarker.on('click', () => {
        setSelectedNgoKey((prev) => (prev === '__my_ngo' ? null : '__my_ngo'));
        setSelectedRestaurantId(null);
        myNgoMarker.openPopup();
      });

      markersRef.current.ngos['__my_authenticated_ngo'] = myNgoMarker;
    }

    // 4b. Other NGO markers (Requirement 1: Only shown when user toggles showNgosLayer = true)
    if (showNgosLayer) {
      ngos.forEach((n) => {
        if (!isValidCoordinates(n.lat, n.lng)) return;

        const isCurrentUserNgo = Boolean(
          activeNgo &&
            ((activeNgo.id && n.id === activeNgo.id) ||
              (activeNgo.name && n.name === activeNgo.name))
        );
        if (isCurrentUserNgo) return;

        const ngoKey = n.registration_number || n.name || n.ngo_name;
        const isSelected = selectedNgoKey === ngoKey;
        const assignedRestaurants = restaurantsByNgoKey[ngoKey] || [];
        const ngoDisplayName = n.name || n.ngo_name;

        const icon = L.divIcon({
          className: '',
          html: buildNgoMarkerHtml(ngoDisplayName, isSelected, false),
          iconSize: [40, 40],
          iconAnchor: [20, 20],
        });

        const marker = L.marker([Number(n.lat), Number(n.lng)], {
          icon,
          zIndexOffset: 350,
        }).addTo(map);

        const popupHtml = `
          <div class="leaflet-grid-popup">
            <span class="popup-badge ngo-badge">🤝 NGO Partner</span>
            <p class="popup-name">${escapeHtml(ngoDisplayName)}</p>
            <p class="popup-address">📍 ${escapeHtml(n.address || n.locality || 'Pune')}</p>
            <div class="popup-detail-row">
              <span>Daily Capacity</span>
              <strong>${n.capacity_portions_per_day || 250} portions</strong>
            </div>
            <div class="popup-detail-row">
              <span>Restaurants Paired</span>
              <strong>${assignedRestaurants.length}</strong>
            </div>
          </div>`;

        marker.bindPopup(popupHtml, { maxWidth: 310, className: 'ff-leaflet-popup' });
        marker.on('click', () => {
          setSelectedNgoKey((prev) => (prev === ngoKey ? null : ngoKey));
          setSelectedRestaurantId(null);
          marker.openPopup();
        });

        markersRef.current.ngos[ngoKey] = marker;
      });
    }

    // 5. LIVE FOOD DONATION MARKERS (real Supabase food_donations rows)
    const coordUsageCount = {};
    filteredMappableDonations.forEach((d) => {
      const baseLat = Number(d.lat);
      const baseLng = Number(d.lng);
      const coordKey = `${baseLat.toFixed(5)},${baseLng.toFixed(5)}`;
      const seenIndex = coordUsageCount[coordKey] || 0;
      coordUsageCount[coordKey] = seenIndex + 1;

      const angle = seenIndex * (Math.PI / 3);
      const offsetRadius = seenIndex === 0 ? 0 : 0.00022;
      const plotLat = baseLat + Math.sin(angle) * offsetRadius;
      const plotLng = baseLng + Math.cos(angle) * offsetRadius;

      const isSelected = selectedDonationId === d.id;
      const urgencyTier = getLiveDonationUrgencyTier(d, nowTick);
      const icon = L.divIcon({
        className: '',
        html: buildDonationMarkerHtml(d, isSelected, nowTick),
        iconSize: [44, 44],
        iconAnchor: [22, 22],
      });

      const marker = L.marker([plotLat, plotLng], {
        icon,
        zIndexOffset: isSelected ? 1000 : 800,
      }).addTo(map);

      const distBadge = d.distanceKm !== null ? `${d.distanceKm} km away` : 'Distance N/A';
      const expiryDisplay = d.available_until
        ? formatKolkataTime(d.available_until)
        : d.expiry_window || 'Active Window';

      const tierBadgeBg = urgencyTier?.tier === 'very_urgent' ? '#FEE2E2' : urgencyTier?.tier === 'urgent' ? '#FEF3C7' : '#DCFCE7';
      const tierBadgeColor = urgencyTier?.tier === 'very_urgent' ? '#991B1B' : urgencyTier?.tier === 'urgent' ? '#92400E' : '#15803D';

      const popupHtml = `
        <div class="leaflet-grid-popup">
          <span class="popup-badge" style="background:${tierBadgeBg};color:${tierBadgeColor};font-weight:700">
            ${escapeHtml(urgencyTier?.label || 'Fresh Surplus')}
          </span>
          <p class="popup-name">${escapeHtml(d.title)}</p>
          <p class="popup-address">🍽️ ${escapeHtml(d.donor_name || 'Partner Kitchen')} · 📍 ${escapeHtml(d.pickup_address || 'Pune')}</p>
          <div class="popup-detail-row">
            <span>Portions</span>
            <strong>${Number(d.portions) || 0} ${escapeHtml(d.unit || 'portions')}</strong>
          </div>
          <div class="popup-detail-row">
            <span>Distance</span>
            <strong>${escapeHtml(distBadge)}</strong>
          </div>
          <div class="popup-detail-row">
            <span>Expiry Deadline</span>
            <strong>${escapeHtml(expiryDisplay)}</strong>
          </div>
          <div style="margin-top:8px;font-size:0.75rem;color:#174C3C;font-weight:700">
            Side panel opened for Claim &amp; Directions →
          </div>
        </div>`;

      marker.bindPopup(popupHtml, { maxWidth: 310, className: 'ff-leaflet-popup' });
      marker.on('click', () => {
        setSelectedDonationId(d.id);
        setSelectedRestaurantId(null);
        setSelectedNgoKey(null);
        marker.openPopup();
      });

      markersRef.current.donations[d.id] = marker;
    });
  }, [
    loading,
    restaurants,
    ngos,
    connections,
    connectionByRestId,
    restaurantsByNgoKey,
    filteredMappableDonations,
    showRestaurantsLayer,
    showNgosLayer,
    showConnectionsLayer,
    selectedRestaurantId,
    selectedNgoKey,
    selectedDonationId,
    focusedConnectionId,
    activeNgo,
    liveNgoCoords,
    ngoOriginCoords.label,
    activeRoute,
  ]);

  // ── Focus map on a specific donation ──────────────────────────────────────
  const focusOnDonation = useCallback((donation) => {
    setSelectedDonationId(donation.id);
    const map = mapRef.current;
    if (!map || !isValidCoordinates(donation.lat, donation.lng)) return;

    map.flyTo([Number(donation.lat), Number(donation.lng)], 15, { animate: true });
    setTimeout(() => {
      const marker = markersRef.current.donations[donation.id];
      if (marker) marker.openPopup();
    }, 300);
  }, []);

  // ── Focus map on a connection (existing table action) ─────────────────────
  const focusOnConnection = useCallback((connection) => {
    const map = mapRef.current;
    if (!map) return;

    setShowConnectionsLayer(true);
    setSelectedRestaurantId(connection.restaurant.id);
    setFocusedConnectionId(connection.id);
    setSelectedNgoKey(null);

    const r = connection.restaurant;
    const n = connection.nearestNgo;
    if (isValidCoordinates(r.lat, r.lng) && isValidCoordinates(n.lat, n.lng)) {
      const bounds = L.latLngBounds([
        [r.lat, r.lng],
        [n.lat, n.lng],
      ]);
      map.fitBounds(bounds.pad(0.35));
    }

    setTimeout(() => {
      const marker = markersRef.current.restaurants[r.id];
      if (marker) marker.openPopup();
    }, 350);
  }, []);

  const recenter = useCallback(() => {
    mapRef.current?.setView([ngoOriginCoords.lat, ngoOriginCoords.lng], 13);
  }, [ngoOriginCoords]);

  const fitAll = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const points = [
      ...filteredMappableDonations.map((d) => [Number(d.lat), Number(d.lng)]),
      ...(showRestaurantsLayer
        ? restaurants.filter((r) => isValidCoordinates(r.lat, r.lng)).map((r) => [Number(r.lat), Number(r.lng)])
        : []),
      ...(showNgosLayer
        ? ngos.filter((n) => isValidCoordinates(n.lat, n.lng)).map((n) => [Number(n.lat), Number(n.lng)])
        : []),
    ];
    if (points.length > 1) {
      map.fitBounds(L.latLngBounds(points).pad(0.12));
    } else if (points.length === 1) {
      map.setView(points[0], 15);
    }
  }, [filteredMappableDonations, restaurants, ngos, showRestaurantsLayer, showNgosLayer]);

  const getNgoDisplayName = (ngo) => ngo?.name || ngo?.ngo_name || 'Unknown NGO';

  return (
    <div className="rescue-grid-page">
      {/* ── HEADER BANNER ──────────────────────────────────────────────────── */}
      <div className="grid-header-banner">
        <div className="banner-glow-circle" />
        <div className="grid-banner-content">
          <div className="grid-title-col">
            <div className="grid-tag-pill">
              <Radio size={12} />
              Pune Rescue Grid ·{' '}
              {realtimeStatus === 'live' ? 'Supabase Realtime Live' : 'Live OpenStreetMap'}
            </div>
            <h2 className="grid-main-heading">Live GPS Food Donation Tracking &amp; Rescue Map</h2>
            <p className="grid-sub-heading">
              Real-time surplus food donations plotted from verified restaurant GPS coordinates, matched by
              Haversine proximity to <strong>{ngoOriginCoords.label}</strong>.
            </p>
          </div>

          <div className="grid-stats-strip">
            <div className="grid-stat-card">
              <div className="stat-icon-wrap rest">
                <Utensils size={18} />
              </div>
              <div className="stat-text-block">
                <span className="stat-value">{stats?.totalRestaurants ?? restaurants.length}</span>
                <span className="stat-label">Restaurants</span>
              </div>
            </div>
            <div className="grid-stat-card">
              <div className="stat-icon-wrap ngo">
                <HeartHandshake size={18} />
              </div>
              <div className="stat-text-block">
                <span className="stat-value">{ngos.filter((n) => isValidCoordinates(n.lat, n.lng)).length}</span>
                <span className="stat-label">NGOs Mapped</span>
              </div>
            </div>
            <button
              type="button"
              className="btn-ngo-gps-origin"
              onClick={handleUseMyNgoGps}
              disabled={locatingNgoGps}
              title="Use your device's live GPS to recalculate distances & directions"
            >
              {locatingNgoGps ? <Loader2 size={15} className="spin" /> : <LocateFixed size={15} />}
              <span>{ngoOriginCoords.isLiveGps ? 'Live GPS Active' : 'Use My GPS'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── STEP 8: NGO DASHBOARD COMPACT ANALYTICS SUMMARY ────────────────── */}
      <div className="live-analytics-strip" aria-label="Live Food Donation Summary">
        <button
          type="button"
          className={`analytics-kpi-card green ${donationFilter === 'available' ? 'is-active' : ''}`}
          onClick={() => setDonationFilter((prev) => (prev === 'available' ? 'all' : 'available'))}
        >
          <div className="kpi-icon-circle green">
            <ShoppingBag size={18} />
          </div>
          <div className="kpi-text-col">
            <span className="kpi-value">{donationAnalytics.totalAvailable}</span>
            <span className="kpi-label">Total Available Donations</span>
          </div>
        </button>

        <button
          type="button"
          className={`analytics-kpi-card teal ${donationFilter === 'nearby' ? 'is-active' : ''}`}
          onClick={() => setDonationFilter((prev) => (prev === 'nearby' ? 'all' : 'nearby'))}
        >
          <div className="kpi-icon-circle teal">
            <MapPin size={18} />
          </div>
          <div className="kpi-text-col">
            <span className="kpi-value">{donationAnalytics.nearbyCount}</span>
            <span className="kpi-label">
              Nearby Donations (&le; {Number(ngoPrefs?.max_pickup_distance_km) || DEFAULT_NEARBY_RADIUS_KM} km)
            </span>
          </div>
        </button>

        <button
          type="button"
          className={`analytics-kpi-card orange ${donationFilter === 'expiring_soon' ? 'is-active' : ''}`}
          onClick={() => setDonationFilter((prev) => (prev === 'expiring_soon' ? 'all' : 'expiring_soon'))}
        >
          <div className="kpi-icon-circle orange">
            <Flame size={18} />
          </div>
          <div className="kpi-text-col">
            <span className="kpi-value">{donationAnalytics.expiringSoonCount}</span>
            <span className="kpi-label">Expiring Soon (&le; 3h)</span>
          </div>
        </button>

        <button
          type="button"
          className={`analytics-kpi-card blue ${donationFilter === 'claimed' ? 'is-active' : ''}`}
          onClick={() => setDonationFilter((prev) => (prev === 'claimed' ? 'all' : 'claimed'))}
        >
          <div className="kpi-icon-circle blue">
            <PackageCheck size={18} />
          </div>
          <div className="kpi-text-col">
            <span className="kpi-value">{donationAnalytics.claimedCount}</span>
            <span className="kpi-label">Claimed Donations</span>
          </div>
        </button>
      </div>

      {/* ── FEEDBACK / ALERT BANNER ────────────────────────────────────────── */}
      {actionFeedback && (
        <div className={`map-feedback-banner ${actionFeedback.type}`} role="status">
          {actionFeedback.type === 'success' ? (
            <CheckCircle2 size={17} />
          ) : actionFeedback.type === 'error' ? (
            <AlertTriangle size={17} />
          ) : (
            <Info size={17} />
          )}
          <span>{actionFeedback.message}</span>
          <button
            type="button"
            className="feedback-dismiss-btn"
            onClick={() => setActionFeedback(null)}
            aria-label="Dismiss message"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* ── CONTROLS BAR: SEARCH + DONATION SELECT DROPDOWN + FILTERS + LAYER TOGGLES ── */}
      <div className="grid-controls-bar">
        {/* Dynamic Live Food Donation Selector Dropdown (Requirement 3) */}
        <div className="grid-donation-select-wrap">
          <label htmlFor="pune-grid-donation-select" className="grid-donation-select-label">
            <ShoppingBag size={14} />
            <span>Select Active Food Donation:</span>
          </label>
          <div className="grid-donation-select-row">
            <select
              id="pune-grid-donation-select"
              className="grid-donation-select-dropdown"
              value={selectedDonationId || ''}
              onChange={(e) => {
                const val = e.target.value;
                if (!val) {
                  setSelectedDonationId(null);
                  setActiveRoute(null);
                  setSelectedRouteMetrics(null);
                  return;
                }
                const found = rankedDonations.find((d) => d.id === val);
                if (found) {
                  setSelectedDonationId(found.id);
                  setSelectedRestaurantId(null);
                  setSelectedNgoKey(null);
                }
              }}
            >
              <option value="">
                {availableDonationsForDropdown.length > 0
                  ? `-- Choose an active food donation (${availableDonationsForDropdown.length} available) --`
                  : '-- No active food donations available right now --'}
              </option>
              {availableDonationsForDropdown.map((d) => {
                const restName = d.donor_name || 'Kitchen Partner';
                const portions = `${d.portions} ${d.unit || 'portions'}`;
                const loc = d.pickup_address ? d.pickup_address.split(',')[0].trim() : 'Pune';
                const expiryTime = d.available_until ? formatKolkataTime(d.available_until) : (d.expiry_window || 'Active');
                const freshnessLabel = d.freshness?.label || 'Fresh';
                return (
                  <option key={d.id} value={d.id}>
                    {d.title} • {restName} [{freshnessLabel}] ({d.category || 'Food'} · {portions} · 📍 {loc} · Exp: {expiryTime})
                  </option>
                );
              })}
            </select>

            {selectedDonation && (
              <button
                type="button"
                className="btn-view-map-primary"
                onClick={() => handleViewOnMap(selectedDonation)}
                disabled={routingLoading || !selectedDonation.hasValidCoords}
                title="View selected donation and road route on map"
              >
                {routingLoading ? (
                  <Loader2 size={14} className="spin" />
                ) : (
                  <Eye size={14} />
                )}
                <span>View on Map</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid-search-wrap">
          <Search size={15} className="grid-search-icon" />
          <input
            className="grid-search-input"
            type="text"
            placeholder="Search donations, food items, restaurants, addresses…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="filter-pills-row">
          {[
            { id: 'all', label: 'All Locations', icon: MapPin, count: rankedDonations.length },
            { id: 'available', label: 'Available Food', icon: ShoppingBag, count: donationAnalytics.totalAvailable },
            { id: 'nearby', label: 'Nearby Donations', icon: Navigation, count: donationAnalytics.nearbyCount },
            { id: 'expiring_soon', label: 'Expiring Soon', icon: Flame, count: donationAnalytics.expiringSoonCount },
            { id: 'claimed', label: 'Claimed Donations', icon: PackageCheck, count: donationAnalytics.claimedCount },
          ].map(({ id, label, icon: Icon, count }) => (
            <button
              key={id}
              type="button"
              className={`filter-pill-btn ${donationFilter === id ? 'active' : ''}`}
              onClick={() => setDonationFilter(id)}
            >
              <Icon size={13} />
              <span>{label}</span>
              <span className="filter-badge-count">{count}</span>
            </button>
          ))}
        </div>

        {/* Feature 3: Detailed Live Donation Filters Toolbar */}
        <div className="grid-extended-filters-row">
          <div className="filter-select-group">
            <span className="filter-group-title">
              <Filter size={12} /> Filter Live Grid:
            </span>

            <select
              className="filter-select-sm"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              aria-label="Filter by Food Category"
            >
              <option value="all">All Categories</option>
              <option value="Cooked meals">Cooked Meals</option>
              <option value="Bakery items">Bakery Items</option>
              <option value="Packaged food">Packaged Food</option>
              <option value="Produce">Fresh Produce</option>
              <option value="Dairy">Dairy</option>
            </select>

            <select
              className="filter-select-sm"
              value={filterDietary}
              onChange={(e) => setFilterDietary(e.target.value)}
              aria-label="Filter by Dietary Preference"
            >
              <option value="all">Dietary: All</option>
              <option value="veg">🥬 Vegetarian Only</option>
              <option value="non_veg">🍗 Non-Vegetarian</option>
            </select>

            <select
              className="filter-select-sm"
              value={filterUrgency}
              onChange={(e) => setFilterUrgency(e.target.value)}
              aria-label="Filter by Freshness Urgency"
            >
              <option value="all">Urgency: All</option>
              <option value="fresh">🌿 Fresh Surplus (&ge; 3.5h)</option>
              <option value="urgent">⏱️ Time-Sensitive (1.5h - 3.5h)</option>
              <option value="very_urgent">🔥 Critical Urgency (&lt; 90m)</option>
            </select>

            <select
              className="filter-select-sm"
              value={filterDistance}
              onChange={(e) => setFilterDistance(e.target.value)}
              aria-label="Filter by Distance"
            >
              <option value="all">Distance: All</option>
              <option value="2km">Within 2 km (Hyperlocal)</option>
              <option value="5km">Within 5 km (District)</option>
              <option value="10km">Within 10 km (Extended)</option>
            </select>

            <select
              className="filter-select-sm"
              value={filterQuantity}
              onChange={(e) => setFilterQuantity(e.target.value)}
              aria-label="Filter by Quantity"
            >
              <option value="all">Quantity: All</option>
              <option value="small">Small (1–30 portions)</option>
              <option value="medium">Medium (31–60 portions)</option>
              <option value="large">Large (60+ portions)</option>
            </select>

            {uniqueRestaurantsForFilter.length > 0 && (
              <select
                className="filter-select-sm"
                value={filterRestaurant}
                onChange={(e) => setFilterRestaurant(e.target.value)}
                aria-label="Filter by Restaurant"
              >
                <option value="all">All Donor Kitchens</option>
                {uniqueRestaurantsForFilter.map((rName) => (
                  <option key={rName} value={rName}>
                    {rName}
                  </option>
                ))}
              </select>
            )}

            {hasActiveMapFilters && (
              <button
                type="button"
                className="btn-clear-map-filters"
                onClick={handleResetAllMapFilters}
                title="Reset all active filters"
              >
                <RotateCcw size={12} />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Layer toggles to preserve existing Restaurant & NGO map markers */}
        <div className="layer-toggles-row">
          <span className="layer-label">
            <Layers size={13} /> Layers:
          </span>
          <button
            type="button"
            className={`layer-chip-btn ${showRestaurantsLayer ? 'on' : ''}`}
            onClick={() => setShowRestaurantsLayer((v) => !v)}
          >
            🍽️ Restaurants
          </button>
          <button
            type="button"
            className={`layer-chip-btn ${showNgosLayer ? 'on' : ''}`}
            onClick={() => setShowNgosLayer((v) => !v)}
            title="Toggle visibility of other NGO partners in Pune (Your NGO is always shown)"
          >
            🤝 Other NGOs
          </button>
          <button
            type="button"
            className={`layer-chip-btn ${showConnectionsLayer ? 'on' : ''}`}
            onClick={() => setShowConnectionsLayer((v) => !v)}
          >
            🔗 Nearest Links
          </button>
          <button
            type="button"
            className="layer-chip-btn"
            onClick={fetchLiveDonations}
            title="Refresh live donations"
          >
            <RefreshCw size={12} className={donationsLoading ? 'spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {/* ── MAP + INTERACTIVE SIDE DETAIL PANEL ────────────────────────────── */}
      <div className={`map-and-panel-layout ${selectedDonation ? 'has-side-panel' : ''}`}>
        <div className="grid-map-card">
          {(loading || donationsLoading) && (
            <div className="map-loading-overlay">
              <div className="map-spinner-ring" />
              <p>Loading live GPS food donations &amp; rescue grid…</p>
            </div>
          )}

          <div ref={mapContainerRef} className="grid-leaflet-map" />

          {/* Feature 10: Minimal Cinematic Empty State Overlay on Map */}
          {filteredMappableDonations.length === 0 && !loading && !donationsLoading && (
            <div className="map-floating-empty-state">
              <div className="empty-state-card-content">
                <div className="empty-state-bubble">🌿</div>
                <h4>
                  {hasActiveMapFilters
                    ? 'No fresh donations match your current filters.'
                    : 'No fresh donations available nearby right now.'}
                </h4>
                <p>
                  {hasActiveMapFilters
                    ? 'Try broadening your category, dietary, or distance filter criteria.'
                    : 'New opportunities will appear here in real-time as restaurants share surplus food.'}
                </p>
                {hasActiveMapFilters && (
                  <button
                    type="button"
                    className="btn-map-empty-reset"
                    onClick={handleResetAllMapFilters}
                  >
                    <RotateCcw size={13} />
                    <span>Reset Filters</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Top-left Telemetry Tag */}
          <div className="map-floating-overlay-top">
            <div className="map-telemetry-tag">
              <span className={`map-live-dot ${realtimeStatus === 'live' ? '' : 'warn'}`} />
              <span>
                {filteredMappableDonations.length} Live Donation Pin
                {filteredMappableDonations.length === 1 ? '' : 's'}
                {realtimeStatus === 'live' ? ' · Realtime Sync' : ''}
              </span>
            </div>
          </div>

          {/* Top-right Tool Buttons */}
          <div className="map-floating-tools-topright">
            <button type="button" className="map-tool-btn" onClick={recenter} title="Center on NGO">
              <LocateFixed size={16} />
            </button>
            <button type="button" className="map-tool-btn" onClick={fitAll} title="Fit all visible markers">
              <Maximize2 size={16} />
            </button>
          </div>

          {/* Active Route Overlay Banner */}
          {activeRoute && (
            <div className="route-navigation-card">
              <div className="route-nav-head">
                <div className="route-nav-title">
                  <Route size={16} />
                  <div>
                    <strong>Route to {activeRoute.donorName}</strong>
                    <small>{activeRoute.donationTitle}</small>
                  </div>
                </div>
                <button
                  type="button"
                  className="route-close-btn"
                  onClick={handleClearRoute}
                  title="Clear route"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="route-metrics-row">
                <div className="route-metric-pill">
                  <span>Distance</span>
                  <strong>{activeRoute.distanceKm} km</strong>
                </div>
                <div className="route-metric-pill">
                  <span>Est. Travel Time</span>
                  <strong>{activeRoute.durationMinutes} mins</strong>
                </div>
                <div className="route-metric-pill">
                  <span>Mode</span>
                  <strong>{activeRoute.isRealRoute ? 'OSRM Road' : 'Estimated'}</strong>
                </div>
              </div>

              {activeRoute.error && (
                <p className="route-fallback-note">{activeRoute.error}</p>
              )}

              <div className="route-actions-row">
                <a
                  href={activeRoute.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-open-google-maps"
                >
                  <ExternalLink size={14} />
                  <span>Open in Google Maps</span>
                </a>
                <button type="button" className="btn-clear-route" onClick={handleClearRoute}>
                  Clear Route
                </button>
              </div>
            </div>
          )}

          {/* Legend */}
          <div className="map-legend-box">
            <div className="legend-item">
              <span className="legend-swatch donation-fresh-swatch" />
              <span>Fresh Available (&ge; 3.5h)</span>
            </div>
            <div className="legend-item">
              <span className="legend-swatch donation-urgent-swatch" />
              <span>Time-Sensitive (1.5h - 3.5h)</span>
            </div>
            <div className="legend-item">
              <span className="legend-swatch donation-very-urgent-swatch" />
              <span>Critical Urgency (&lt; 90m)</span>
            </div>
            <div className="legend-item">
              <span className="legend-swatch my-ngo-swatch" />
              <span>Your Authenticated NGO</span>
            </div>
            {showRestaurantsLayer && (
              <div className="legend-item">
                <span className="legend-swatch restaurant" />
                <span>Donor Kitchen</span>
              </div>
            )}
            {showNgosLayer && (
              <div className="legend-item">
                <span className="legend-swatch ngo" />
                <span>Other NGOs</span>
              </div>
            )}
          </div>
        </div>

        {/* ── STEP 4: INTERACTIVE FOOD DONATION DETAILS SIDE PANEL ──────────── */}
        {selectedDonation && (
          <aside className="donation-side-panel" aria-label="Selected Food Donation Details">
            <div className="side-panel-media">
              <img
                src={getFoodImage(selectedDonation.category, selectedDonation.image_url)}
                alt={selectedDonation.title}
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = CATEGORY_IMAGES['Standard Mixed'];
                }}
              />
              <button
                type="button"
                className="side-panel-close-btn"
                onClick={() => setSelectedDonationId(null)}
                aria-label="Close donation panel"
              >
                <X size={18} />
              </button>
              <span
                className="side-panel-status-badge"
                style={{
                  background: selectedDonation.markerCategory.bgLight,
                  color: selectedDonation.markerCategory.textColor,
                }}
              >
                {selectedDonation.markerCategory.label}
              </span>
            </div>

            <div className="side-panel-body">
              <div className="side-panel-rest-row">
                <span className="rest-tag">
                  <Utensils size={12} /> {selectedDonation.donor_name || 'Verified Kitchen Partner'}
                </span>
                <span className="match-score-chip">
                  <Sparkles size={12} /> {selectedDonation.matchScore}% Fit
                </span>
              </div>

              <h3 className="side-panel-title">{selectedDonation.title}</h3>
              <p className="side-panel-category">{selectedDonation.category || 'Prepared Meals'}</p>

              {/* Requirement 7: Food Freshness & Urgency Indicator */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '4px 0' }}>
                <span className={`freshness-pill ${selectedDonation.freshness?.badgeClass || 'fresh'}`}>
                  <span>⏱️ {selectedDonation.freshness?.label || 'Fresh'}</span>
                </span>
                <small style={{ color: '#64748B', fontSize: '0.74rem' }}>
                  {selectedDonation.freshness?.description || 'Active for rescue'}
                </small>
              </div>

              {/* Requirement 8: All Evaluation Metrics Grid */}
              <div className="side-panel-metrics-grid">
                <div className="sp-metric">
                  <span>Quantity</span>
                  <strong>
                    {selectedDonation.portions} {selectedDonation.unit || 'portions'}
                  </strong>
                </div>
                <div className="sp-metric">
                  <span>Distance</span>
                  <strong>
                    {selectedRouteMetrics?.distanceKm !== undefined
                      ? `${selectedRouteMetrics.distanceKm} km ${selectedRouteMetrics.isRealRoute ? '(Road)' : '(Approx)'}`
                      : selectedDonation.distanceKm !== null
                        ? `${selectedDonation.distanceKm} km (Approx)`
                        : 'GPS N/A'}
                  </strong>
                </div>
                <div className="sp-metric">
                  <span>Est. Travel Time</span>
                  <strong>
                    {isCalculatingRoute
                      ? 'Calculating…'
                      : selectedRouteMetrics?.durationMinutes
                        ? `${selectedRouteMetrics.durationMinutes} mins ${selectedRouteMetrics.isRealRoute ? '(Road)' : '(Approx)'}`
                        : selectedDonation.estimatedTravelMinutes
                          ? `~${selectedDonation.estimatedTravelMinutes} mins (Approx)`
                          : 'N/A'}
                  </strong>
                </div>
                <div className="sp-metric">
                  <span>Expiry Remaining</span>
                  <strong style={{ color: selectedDonation.isExpired ? '#BE123C' : '#103B30' }}>
                    {selectedDonation.freshness?.formattedRemaining ||
                      (selectedDonation.available_until ? formatKolkataTime(selectedDonation.available_until) : 'Active')}
                  </strong>
                </div>
              </div>

              {/* NGO Origin & Restaurant Destination Locations */}
              <div className="side-panel-address-box">
                <MapPin size={15} style={{ color: '#16A34A', flexShrink: 0 }} />
                <div>
                  <strong>Restaurant Pickup Location</strong>
                  <p>{selectedDonation.pickup_address || 'Main Kitchen Bay, Pune'}</p>
                  {selectedDonation.hasValidCoords && (
                    <small>GPS: {formatCoordinates(selectedDonation.lat, selectedDonation.lng)}</small>
                  )}
                </div>
              </div>

              <div className="side-panel-address-box" style={{ background: '#F0FDF4', borderColor: '#BBF7D0' }}>
                <LocateFixed size={15} style={{ color: '#15803D', flexShrink: 0 }} />
                <div>
                  <strong>Your NGO Location ({ngoOriginCoords.isLiveGps ? 'Live GPS' : 'Registered'})</strong>
                  <p>{ngoOriginCoords.label}</p>
                  <small>GPS: {formatCoordinates(ngoOriginCoords.lat, ngoOriginCoords.lng)}</small>
                </div>
              </div>

              {selectedDonation.matchReasons?.length > 0 && (
                <div className="side-panel-reasons">
                  {selectedDonation.matchReasons.map((reason, idx) => (
                    <span key={idx} className="reason-micro-pill">
                      ✓ {reason}
                    </span>
                  ))}
                </div>
              )}

              {selectedDonation.allergenConflict && (
                <div className="side-panel-warning">
                  <AlertTriangle size={14} />
                  <span>Allergen warning: matches restricted {selectedDonation.allergenConflict}</span>
                </div>
              )}

              {/* Action Buttons: View on Map, Accept, Reject */}
              <div className="side-panel-actions">
                <button
                  type="button"
                  className="btn-sp-action route"
                  onClick={() => handleViewOnMap(selectedDonation)}
                  disabled={routingLoading || !selectedDonation.hasValidCoords}
                  title="View road route on map"
                >
                  {routingLoading ? <Loader2 size={15} className="spin" /> : <Eye size={15} />}
                  <span>View on Map</span>
                </button>

                <button
                  type="button"
                  className="btn-sp-action secondary"
                  onClick={() => setDetailModalDonation(selectedDonation)}
                >
                  <Info size={15} />
                  <span>View Details</span>
                </button>

                {selectedDonation.isClaimable && !selectedDonation.isExpired ? (
                  <>
                    <button
                      type="button"
                      className="btn-sp-action primary"
                      onClick={() => handleClaimDonation(selectedDonation)}
                      disabled={claimingId === selectedDonation.id}
                      title="Accept and claim this food donation for your shelter"
                    >
                      {claimingId === selectedDonation.id ? (
                        <>
                          <Loader2 size={15} className="spin" />
                          <span>Accepting…</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag size={15} />
                          <span>Accept Donation</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      className="btn-sp-action reject"
                      onClick={() => handleInitiateReject(selectedDonation)}
                      title="Decline this donation and keep it available for other NGOs"
                    >
                      <ThumbsDown size={15} />
                      <span>Reject / Decline</span>
                    </button>
                  </>
                ) : (
                  <div
                    className="sp-claimed-notice"
                    style={
                      selectedDonation.isExpired
                        ? { background: '#FEE2E2', color: '#991B1B' }
                        : {}
                    }
                  >
                    {selectedDonation.isExpired ? (
                      <>
                        <AlertTriangle size={15} />
                        <span>Expired (Cannot Accept)</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={15} />
                        <span>
                          {selectedDonation.markerCategory.key === 'claimed'
                            ? 'Already Claimed'
                            : 'Unavailable'}
                        </span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* ── STEP 8: SEARCHABLE LIVE FOOD DONATIONS LIST (SORTED BY DISTANCE) ── */}
      <div className="connections-section-card">
        <div className="connections-header-row">
          <div className="connections-title-col">
            <h3 className="connections-section-title">Live GPS Food Donations Near Your NGO</h3>
            <p className="connections-section-subtitle">
              Real database records from <code>food_donations</code>, ranked by Haversine distance, NGO
              capacity, food preferences, and expiry urgency. Click any row to focus on the map, claim, or
              navigate.
            </p>
          </div>
        </div>

        {dataError && (
          <div className="unmatched-alert-box">
            <Info size={16} />
            <span>{dataError}</span>
          </div>
        )}

        {donationsMissingCoordsCount > 0 && (
          <div className="unmatched-alert-box">
            <Info size={16} />
            <span>
              <strong>{donationsMissingCoordsCount} donation record(s)</strong> in Supabase do not have
              GPS coordinates yet and are omitted from map markers safely.
            </span>
          </div>
        )}

        {donationsLoading ? (
          <div className="empty-results-box">
            <div className="empty-results-icon">📡</div>
            <p>Syncing live food donations from Supabase…</p>
          </div>
        ) : filteredDonations.length === 0 ? (
          <div className="empty-results-box">
            <div className="empty-results-icon">🗺️</div>
            <p>
              No food donations match your active filter or search.{' '}
              {(donationFilter !== 'all' || searchQuery) && (
                <button
                  type="button"
                  style={{
                    color: '#174C3C',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontWeight: 700,
                    textDecoration: 'underline',
                  }}
                  onClick={() => {
                    setDonationFilter('all');
                    setSearchQuery('');
                  }}
                >
                  Show all donations
                </button>
              )}
            </p>
          </div>
        ) : (
          <div className="connections-table-wrapper">
            <table className="connections-table">
              <thead>
                <tr>
                  <th>Food &amp; Restaurant</th>
                  <th>Portions</th>
                  <th>Distance</th>
                  <th>Expiry (IST)</th>
                  <th>Status</th>
                  <th>Match</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredDonations.map((d) => {
                  const isRowSelected = selectedDonationId === d.id;
                  const cat = d.markerCategory;

                  return (
                    <tr key={d.id} className={isRowSelected ? 'row-selected' : ''}>
                      <td>
                        <div className="rest-name-cell">
                          <span className="rest-primary-name">{d.title}</span>
                          <span className="rest-locality-tag">
                            <Utensils size={10} />
                            {d.donor_name || 'Partner Kitchen'} &bull; {d.pickup_address || 'Pune'}
                          </span>
                        </div>
                      </td>
                      <td>
                        <strong>{d.portions}</strong>{' '}
                        <span style={{ color: '#64748B', fontSize: '0.78rem' }}>{d.unit || 'portions'}</span>
                      </td>
                      <td>
                        {d.distanceKm !== null ? (
                          <span className="distance-number-badge">
                            {d.distanceKm}
                            <span className="distance-unit">km</span>
                          </span>
                        ) : (
                          <span style={{ color: '#94A3B8', fontSize: '0.78rem' }}>No GPS</span>
                        )}
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#334155', whiteSpace: 'nowrap' }}>
                        <Clock size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        {d.available_until ? formatKolkataTime(d.available_until) : d.expiry_window || '—'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                          <span className={`freshness-pill ${d.freshness?.badgeClass || 'fresh'}`}>
                            {d.freshness?.label || 'Fresh'}
                          </span>
                          <span
                            className="proximity-tag"
                            style={{
                              background: cat.bgLight,
                              color: cat.textColor,
                              border: `1px solid ${cat.color}33`,
                              fontSize: '0.72rem',
                              padding: '2px 8px',
                            }}
                          >
                            <span
                              style={{
                                width: 6,
                                height: 6,
                                borderRadius: '50%',
                                background: cat.color,
                                display: 'inline-block',
                              }}
                            />
                            {cat.label}
                          </span>
                        </div>
                      </td>
                      <td>
                        <strong style={{ color: '#174C3C' }}>{d.matchScore}%</strong>
                      </td>
                      <td>
                        <div className="donation-row-actions">
                          <button
                            type="button"
                            className={`btn-view-map ${isRowSelected ? 'active' : ''}`}
                            onClick={() => handleViewOnMap(d)}
                            disabled={!d.hasValidCoords}
                            title={d.hasValidCoords ? 'Focus marker and road route on map' : 'GPS coordinates missing'}
                          >
                            <Eye size={13} />
                            <span>View on Map</span>
                          </button>

                          {d.isClaimable && !d.isExpired && (
                            <>
                              <button
                                type="button"
                                className="btn-claim-inline"
                                onClick={() => handleClaimDonation(d)}
                                disabled={claimingId === d.id}
                                title="Accept this food donation"
                              >
                                <ShoppingBag size={13} />
                                <span>{claimingId === d.id ? 'Accepting…' : 'Accept'}</span>
                              </button>

                              <button
                                type="button"
                                className="btn-view-map"
                                style={{ color: '#BE123C', borderColor: '#FECDD3' }}
                                onClick={() => handleInitiateReject(d)}
                                title="Decline this donation and leave for other NGOs"
                              >
                                <ThumbsDown size={13} />
                                <span>Decline</span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── EXISTING RESTAURANT – NGO CONNECTIONS TABLE (PRESERVED) ────────── */}
      <div className="connections-section-card">
        <div className="connections-header-row">
          <div className="connections-title-col">
            <h3 className="connections-section-title">Restaurant – NGO Baseline Connections</h3>
            <p className="connections-section-subtitle">
              Every Pune partner kitchen paired with its geographically nearest verified NGO shelter, ranked
              by Haversine distance.
            </p>
          </div>

          <div className="table-filter-controls">
            <select
              className="table-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="distance">Sort: Nearest First</option>
              <option value="distance_desc">Sort: Farthest First</option>
              <option value="restaurant">Sort: Restaurant A–Z</option>
              <option value="ngo">Sort: NGO A–Z</option>
            </select>
          </div>
        </div>

        {unmatchedRestaurants.length > 0 && (
          <div className="unmatched-alert-box">
            <Info size={16} />
            <span>
              <strong>{unmatchedRestaurants.length} restaurant(s)</strong> could not be matched — GPS
              coordinates missing.
            </span>
          </div>
        )}

        {loading ? (
          <div className="empty-results-box">
            <div className="empty-results-icon">🔍</div>
            <p>Loading restaurant–NGO connections…</p>
          </div>
        ) : tableConnections.length === 0 ? (
          <div className="empty-results-box">
            <div className="empty-results-icon">🗺️</div>
            <p>No connections match your search.</p>
          </div>
        ) : (
          <div className="connections-table-wrapper">
            <table className="connections-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Restaurant</th>
                  <th>Nearest NGO</th>
                  <th>Distance</th>
                  <th>Proximity Zone</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {tableConnections.map((c, idx) => {
                  const ngoName = getNgoDisplayName(c.nearestNgo);
                  const isRowActive = focusedConnectionId === c.id;
                  const badge = c.proximity;

                  return (
                    <tr key={c.id} className={isRowActive ? 'row-selected' : ''}>
                      <td style={{ color: '#94A3B8', fontWeight: 700, width: 36 }}>{idx + 1}</td>
                      <td>
                        <div className="rest-name-cell">
                          <span className="rest-primary-name">{c.restaurant.name}</span>
                          <span className="rest-locality-tag">
                            <MapPin size={10} />
                            {c.restaurant.locality || 'Pune'}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="ngo-name-cell">
                          <span className="ngo-primary-name">{ngoName}</span>
                          <span className="ngo-category-tag">
                            {c.nearestNgo.ngo_category
                              ? c.nearestNgo.ngo_category.split('&')[0].trim()
                              : 'Community Welfare'}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="distance-number-badge">
                          {c.distanceKm}
                          <span className="distance-unit">km</span>
                        </span>
                      </td>
                      <td>
                        <span className={`proximity-tag ${badge.type}`}>
                          <span
                            style={{
                              width: 7,
                              height: 7,
                              borderRadius: '50%',
                              background: badge.color,
                              display: 'inline-block',
                            }}
                          />
                          {c.distanceKm <= 1
                            ? '< 1 km'
                            : c.distanceKm <= 3
                              ? '1–3 km'
                              : c.distanceKm <= 6
                                ? '3–6 km'
                                : '> 6 km'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`btn-view-map ${isRowActive ? 'active' : ''}`}
                          onClick={() => focusOnConnection(c)}
                        >
                          <Eye size={13} />
                          <span>View on Map</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── FULL DONATION DETAILS MODAL ("View Details" button) ─────────────── */}
      {detailModalDonation && (
        <div
          className="ngo-modal-backdrop"
          onClick={() => setDetailModalDonation(null)}
        >
          <div
            className="ngo-modal-window donation-full-detail-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="ngo-modal-head">
              <div className="modal-head-title">
                <ShieldCheck size={18} />
                <h3>Food Donation Inspection</h3>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setDetailModalDonation(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="ngo-modal-body">
              <div className="detail-modal-top-hero">
                <img
                  src={getFoodImage(detailModalDonation.category, detailModalDonation.image_url)}
                  alt={detailModalDonation.title}
                />
                <div>
                  <span
                    className="side-panel-status-badge inline"
                    style={{
                      background: detailModalDonation.markerCategory.bgLight,
                      color: detailModalDonation.markerCategory.textColor,
                    }}
                  >
                    {detailModalDonation.markerCategory.label}
                  </span>
                  <h4>{detailModalDonation.title}</h4>
                  <p>
                    From <strong>{detailModalDonation.donor_name || 'Verified Kitchen Partner'}</strong>
                  </p>
                </div>
              </div>

              <div className="detail-specs-grid">
                <div className="detail-spec-item">
                  <span className="detail-spec-label">Category</span>
                  <span className="detail-spec-val">{detailModalDonation.category || 'Prepared Meals'}</span>
                </div>
                <div className="detail-spec-item">
                  <span className="detail-spec-label">Quantity</span>
                  <span className="detail-spec-val">
                    {detailModalDonation.portions} {detailModalDonation.unit || 'portions'}
                  </span>
                </div>
                <div className="detail-spec-item">
                  <span className="detail-spec-label">Food Freshness</span>
                  <span className="detail-spec-val">
                    <span className={`freshness-pill ${detailModalDonation.freshness?.badgeClass || 'fresh'}`}>
                      {detailModalDonation.freshness?.label || 'Fresh'}
                    </span>
                  </span>
                </div>
                <div className="detail-spec-item">
                  <span className="detail-spec-label">Remaining Time</span>
                  <span className="detail-spec-val" style={{ color: detailModalDonation.isExpired ? '#BE123C' : '#103B30', fontWeight: 800 }}>
                    {detailModalDonation.freshness?.formattedRemaining || 'Active'}
                  </span>
                </div>
                <div className="detail-spec-item">
                  <span className="detail-spec-label">Distance from NGO</span>
                  <span className="detail-spec-val">
                    {selectedRouteMetrics?.distanceKm !== undefined
                      ? `${selectedRouteMetrics.distanceKm} km ${selectedRouteMetrics.isRealRoute ? '(Road)' : '(Approx)'}`
                      : detailModalDonation.distanceKm !== null
                        ? `${detailModalDonation.distanceKm} km (Approx)`
                        : 'Coordinates unavailable'}
                  </span>
                </div>
                <div className="detail-spec-item">
                  <span className="detail-spec-label">Est. Travel Time</span>
                  <span className="detail-spec-val">
                    {selectedRouteMetrics?.durationMinutes
                      ? `${selectedRouteMetrics.durationMinutes} mins ${selectedRouteMetrics.isRealRoute ? '(Road Drive)' : '(Approx)'}`
                      : detailModalDonation.estimatedTravelMinutes
                        ? `~${detailModalDonation.estimatedTravelMinutes} mins (Approx)`
                        : 'N/A'}
                  </span>
                </div>
                <div className="detail-spec-item">
                  <span className="detail-spec-label">Expiry Deadline (IST)</span>
                  <span className="detail-spec-val">
                    {detailModalDonation.available_until
                      ? formatKolkataTime(detailModalDonation.available_until)
                      : detailModalDonation.expiry_window || 'See kitchen'}
                  </span>
                </div>
                <div className="detail-spec-item">
                  <span className="detail-spec-label">Your NGO Origin</span>
                  <span className="detail-spec-val">
                    {ngoOriginCoords.label} ({formatCoordinates(ngoOriginCoords.lat, ngoOriginCoords.lng)})
                  </span>
                </div>
                <div className="detail-spec-item" style={{ gridColumn: '1 / -1' }}>
                  <span className="detail-spec-label">Pickup Address</span>
                  <span className="detail-spec-val">
                    {detailModalDonation.pickup_address} &bull; GPS: {formatCoordinates(detailModalDonation.lat, detailModalDonation.lng)}
                  </span>
                </div>
              </div>

              {Array.isArray(detailModalDonation.dietary_tags) &&
                detailModalDonation.dietary_tags.length > 0 && (
                  <div className="detail-dietary-chips">
                    {detailModalDonation.dietary_tags.map((tag, i) => (
                      <span key={i} className="reason-micro-pill">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

              {(detailModalDonation.instructions || detailModalDonation.description) && (
                <div className="side-panel-address-box">
                  <Info size={15} />
                  <div>
                    <strong>Handling &amp; Notes</strong>
                    <p>{detailModalDonation.instructions || detailModalDonation.description}</p>
                  </div>
                </div>
              )}

              <div className="detail-modal-footer-bar">
                <button
                  type="button"
                  className="btn-sp-action route"
                  onClick={() => {
                    const target = detailModalDonation;
                    setDetailModalDonation(null);
                    handleViewOnMap(target);
                  }}
                  disabled={!detailModalDonation.hasValidCoords}
                >
                  <Eye size={15} />
                  <span>View on Map</span>
                </button>

                {detailModalDonation.isClaimable && !detailModalDonation.isExpired && (
                  <>
                    <button
                      type="button"
                      className="btn-sp-action reject"
                      onClick={() => {
                        const target = detailModalDonation;
                        setDetailModalDonation(null);
                        handleInitiateReject(target);
                      }}
                    >
                      <ThumbsDown size={15} />
                      <span>Reject / Decline</span>
                    </button>

                    <button
                      type="button"
                      className="btn-sp-action primary"
                      onClick={async () => {
                        const target = detailModalDonation;
                        await handleClaimDonation(target);
                        setDetailModalDonation(null);
                      }}
                      disabled={claimingId === detailModalDonation.id}
                    >
                      <ShoppingBag size={15} />
                      <span>
                        {claimingId === detailModalDonation.id ? 'Accepting…' : 'Accept Donation'}
                      </span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── REJECTION REASON MODAL (Requirement 8: Decline food donation) ── */}
      {showRejectModal && rejectingDonation && (
        <div className="ngo-modal-backdrop" onClick={() => setShowRejectModal(false)}>
          <div
            className="ngo-modal-window rejection-modal-window"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="ngo-modal-head">
              <div className="modal-head-title">
                <AlertTriangle size={18} style={{ color: '#BE123C' }} />
                <h3>Decline Food Donation</h3>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setShowRejectModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="ngo-modal-body">
              <p style={{ margin: '0 0 12px 0', fontSize: '0.88rem', color: '#475569', lineHeight: 1.5 }}>
                Declining <strong>"{rejectingDonation.title}"</strong> from {rejectingDonation.donor_name || 'Kitchen Partner'}.
                The donation will remain <strong>active and claimable for other NGOs</strong> in the Pune rescue grid.
              </p>

              <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#174C3C', textTransform: 'uppercase' }}>
                Please select reason for declining:
              </label>

              <div className="rejection-reasons-list">
                {[
                  'Distance too far for timely pickup',
                  'Insufficient shelter / volunteer capacity',
                  'Dietary preference or allergen mismatch',
                  'Cannot collect before food expiry deadline',
                  'Other operational reason',
                ].map((reason) => (
                  <label
                    key={reason}
                    className={`rejection-reason-radio ${rejectionReason === reason ? 'is-selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="rejectionReason"
                      value={reason}
                      checked={rejectionReason === reason}
                      onChange={() => setRejectionReason(reason)}
                    />
                    <span>{reason}</span>
                  </label>
                ))}
              </div>

              {rejectionReason === 'Other operational reason' && (
                <input
                  type="text"
                  className="rejection-custom-input"
                  placeholder="Specify other reason (optional)…"
                  value={customRejectionReason}
                  onChange={(e) => setCustomRejectionReason(e.target.value)}
                />
              )}

              <div className="detail-modal-footer-bar" style={{ marginTop: 20 }}>
                <button
                  type="button"
                  className="btn-sp-action secondary"
                  onClick={() => setShowRejectModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-sp-action reject"
                  onClick={() =>
                    handleConfirmReject(
                      rejectionReason === 'Other operational reason' && customRejectionReason
                        ? customRejectionReason
                        : rejectionReason
                    )
                  }
                >
                  <ThumbsDown size={14} />
                  <span>Confirm Decline</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Keyframe + Leaflet popup styling */}
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .ff-leaflet-popup .leaflet-popup-content-wrapper {
          border-radius: 14px;
          border: 1px solid #E2E8F0;
          box-shadow: 0 12px 32px rgba(0,0,0,0.14);
          padding: 0;
        }
        .ff-leaflet-popup .leaflet-popup-content {
          margin: 0;
          padding: 14px;
          font-family: inherit;
        }
        .ff-leaflet-popup .leaflet-popup-tip-container {
          display: none;
        }
      `}</style>
    </div>
  );
}
