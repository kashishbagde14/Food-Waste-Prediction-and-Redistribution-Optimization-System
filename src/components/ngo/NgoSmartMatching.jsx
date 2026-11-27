import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Sparkles,
  MapPin,
  Clock,
  ShoppingBag,
  Info,
  CheckCircle2,
  TrendingUp,
  Award,
  ChevronRight,
  X,
  ShieldCheck,
  Search,
  Filter,
  ArrowUpDown,
  RotateCcw,
  AlertTriangle,
  Flame,
  Check,
  Sliders,
  Utensils,
  Truck,
  Building2,
  Calendar,
  Layers,
  ChevronDown,
  ChevronUp,
  ThumbsDown,
  HeartHandshake,
  Star,
  ExternalLink,
  ShieldAlert,
  ArrowRight,
  HelpCircle,
} from 'lucide-react';
import { getFoodImage } from '../restaurant/ExpiringFoodDeck';
import {
  getActiveNgoRecord,
  getNgoFoodPreferences,
  calculateProfileCompletion,
  DEFAULT_FOOD_PREFERENCES,
  FOOD_CATEGORY_OPTIONS,
  DIETARY_OPTIONS
} from '../../lib/ngoProfileService';
import {
  generateSmartRecommendations,
  generateRestaurantRecommendations,
  recordMatchingOutcome,
  getAdaptiveLearningData,
  getFallbackSurplusListings,
  MATCHING_WEIGHTS
} from '../../lib/smartMatchingEngine';
import { claimFoodDonationAtomic } from '../../lib/deliveryHistoryService';
import { filterLiveRescuableDonations } from '../../lib/donationEligibility';
import { useCinematicReveal } from '../../lib/useCinematicMotion';
import './NgoSmartMatching.css';

export default function NgoSmartMatching({
  client,
  user,
  profile,
  claimedIds = [],
  onClaim,
  onNavigateTab,
  onViewOnMap,
}) {
  // Cinematic reveal for cards grid
  const cardsGridRef = useCinematicReveal({ selector: '.smart-rec-card', stagger: 0.07, duration: 0.85, y: 18 });

  // State
  const [loading, setLoading] = useState(true);
  const [rawFoodListings, setRawFoodListings] = useState([]);
  const [ngoProfile, setNgoProfile] = useState(null);
  const [ngoPreferences, setNgoPreferences] = useState(DEFAULT_FOOD_PREFERENCES);
  const [hasCustomPreferences, setHasCustomPreferences] = useState(true);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [minMatchScore, setMinMatchScore] = useState(0);
  const [maxDistanceKm, setMaxDistanceKm] = useState(25);
  const [selectedDietary, setSelectedDietary] = useState('all');
  const [selectedExpiry, setSelectedExpiry] = useState('all');
  const [sortBy, setSortBy] = useState('score'); // 'score' | 'distance' | 'expiry' | 'portions'
  const [showSecondaryFilters, setShowSecondaryFilters] = useState(false);

  // SubNav & Personalization State
  const [activeSubTab, setActiveSubTab] = useState('listings'); // 'listings' | 'restaurants'
  const [dismissProfileNotice, setDismissProfileNotice] = useState(false);

  // Modal State
  const [detailItem, setDetailItem] = useState(null);
  const [claimModalItem, setClaimModalItem] = useState(null);
  const [claimQuantity, setClaimQuantity] = useState(0);
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimNotification, setClaimNotification] = useState(null);
  const [localClaimedIds, setLocalClaimedIds] = useState([]);

  // Phase 14: Rejection Modal & Outcome Logging State
  const [rejectModalItem, setRejectModalItem] = useState(null);
  const [rejectReason, setRejectReason] = useState('Shelter storage currently at capacity');
  const [localRejectedIds, setLocalRejectedIds] = useState(() => getAdaptiveLearningData().rejectedIds || []);

  // Fetch NGO profile and food preferences from Supabase
  const loadNgoAndPreferences = useCallback(async () => {
    try {
      const ngo = await getActiveNgoRecord(client, user, profile);
      if (ngo) {
        setNgoProfile(ngo);
        const prefs = await getNgoFoodPreferences(client, ngo.id, user?.id);
        if (prefs) {
          setNgoPreferences(prefs);
          if (prefs.accepted_categories?.length > 0) {
            setHasCustomPreferences(true);
          }
        }
      }
    } catch (err) {
      console.warn('loadNgoAndPreferences note:', err);
    }
  }, [client, user, profile]);

  // Fetch available surplus food batches from Supabase food_donations table
  const fetchAvailableDonations = useCallback(async () => {
    if (!client) {
      setRawFoodListings([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await client
        .from('food_donations')
        .select('*')
        .eq('status', 'available')
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('Supabase food_donations query note:', error.message);
        setRawFoodListings([]);
      } else if (data && data.length > 0) {
        // Feature 1: Filter out expired, cancelled, or completed donations strictly
        const liveData = filterLiveRescuableDonations(data, Date.now(), {
          allowClaimedByNgoId: user?.id,
        });

        // Map Supabase rows
        const mapped = liveData.map((d) => ({
          ...d,
          portions: Number(d.portions) || 30,
          category: d.category || 'Cooked meals',
          dietary_tags: Array.isArray(d.dietary_tags) && d.dietary_tags.length > 0
            ? d.dietary_tags
            : ['Vegetarian'],
          allergen_tags: Array.isArray(d.allergen_tags) ? d.allergen_tags : [],
          lat: d.lat ?? null,
          lng: d.lng ?? null,
        }));
        setRawFoodListings(mapped);
      } else {
        // No donations in the database — show empty state
        setRawFoodListings([]);
      }
    } catch (err) {
      console.warn('fetchAvailableDonations error:', err);
      setRawFoodListings([]);
    } finally {
      setLoading(false);
    }
  }, [client]);

  // Initial load
  useEffect(() => {
    loadNgoAndPreferences();
    fetchAvailableDonations();
  }, [loadNgoAndPreferences, fetchAvailableDonations]);

  // Real-time Supabase subscription for instant surplus updates
  useEffect(() => {
    if (!client) return;

    const channel = client
      .channel('smart-matching-feed')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'food_donations' },
        () => {
          fetchAvailableDonations();
        }
      )
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, [client, fetchAvailableDonations]);

  // Phase 1: Live Profile & Preferences Completion Indicator
  const profileCompletion = useMemo(() => {
    return calculateProfileCompletion(ngoProfile, ngoPreferences);
  }, [ngoProfile, ngoPreferences]);

  // Execute AI Recommendation Engine over raw listings (Phases 2, 5, 6, 8, 11, 12, 15)
  const {
    recommendations: allMatches,
    bestMatch,
    totalAvailable,
    totalEligible,
    highCompatibilityCount,
    expiringSoonCount,
  } = useMemo(() => {
    const ngoCoords = {
      lat: ngoProfile?.lat ?? 18.5375,
      lng: ngoProfile?.lng ?? 73.8955,
    };
    return generateSmartRecommendations(rawFoodListings, ngoPreferences, ngoCoords);
  }, [rawFoodListings, ngoPreferences, ngoProfile]);

  // Phase 10: Restaurant Recommendations Pipeline
  const restaurantRecommendations = useMemo(() => {
    const ngoCoords = {
      lat: ngoProfile?.lat ?? 18.5375,
      lng: ngoProfile?.lng ?? 73.8955,
    };
    return generateRestaurantRecommendations(rawFoodListings, ngoPreferences, ngoCoords);
  }, [rawFoodListings, ngoPreferences, ngoProfile]);

  // Filter & Sort Recommendations
  const filteredRecommendations = useMemo(() => {
    let result = [...allMatches];

    // Exclude locally rejected items from adaptive learning
    if (localRejectedIds.length > 0) {
      result = result.filter((item) => !localRejectedIds.includes(item.id));
    }

    // Search filter
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase().trim();
      result = result.filter(
        (item) =>
          (item.title && item.title.toLowerCase().includes(q)) ||
          (item.donor_name && item.donor_name.toLowerCase().includes(q)) ||
          (item.category && item.category.toLowerCase().includes(q)) ||
          (item.description && item.description.toLowerCase().includes(q)) ||
          (item.pickup_address && item.pickup_address.toLowerCase().includes(q))
      );
    }

    // Category filter
    if (selectedCategory !== 'all') {
      result = result.filter(
        (item) =>
          item.category &&
          item.category.toLowerCase().includes(selectedCategory.toLowerCase())
      );
    }

    // Min Score filter
    if (minMatchScore > 0) {
      result = result.filter((item) => item.matching_score >= minMatchScore);
    }

    // Max Distance filter
    if (maxDistanceKm < 25) {
      result = result.filter((item) => item.distanceKm <= maxDistanceKm);
    }

    // Dietary filter
    if (selectedDietary !== 'all') {
      result = result.filter(
        (item) =>
          Array.isArray(item.dietary_tags) &&
          item.dietary_tags.some((tag) =>
            tag.toLowerCase().includes(selectedDietary.toLowerCase())
          )
      );
    }

    // Expiry urgency filter
    if (selectedExpiry !== 'all') {
      result = result.filter((item) => {
        const hrs = item.scoreBreakdown?.expiry?.hoursRemaining ?? 3;
        if (selectedExpiry === 'urgent') return hrs <= 2.5;
        if (selectedExpiry === 'moderate') return hrs > 2.5 && hrs <= 5;
        if (selectedExpiry === 'stable') return hrs > 5;
        return true;
      });
    }

    // Sorting
    result.sort((a, b) => {
      if (sortBy === 'score') {
        return b.matching_score - a.matching_score;
      }
      if (sortBy === 'distance') {
        return a.distanceKm - b.distanceKm;
      }
      if (sortBy === 'expiry') {
        const aExp = a.scoreBreakdown?.expiry?.hoursRemaining ?? 99;
        const bExp = b.scoreBreakdown?.expiry?.hoursRemaining ?? 99;
        return aExp - bExp;
      }
      if (sortBy === 'portions') {
        return (b.portions || 0) - (a.portions || 0);
      }
      return 0;
    });

    return result;
  }, [
    allMatches,
    searchTerm,
    selectedCategory,
    minMatchScore,
    maxDistanceKm,
    selectedDietary,
    selectedExpiry,
    sortBy,
  ]);

  // Clear all filters
  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedCategory('all');
    setMinMatchScore(0);
    setMaxDistanceKm(25);
    setSelectedDietary('all');
    setSelectedExpiry('all');
    setSortBy('score');
  };

  const hasActiveFilters =
    Boolean(searchTerm) ||
    selectedCategory !== 'all' ||
    minMatchScore > 0 ||
    maxDistanceKm < 25 ||
    selectedDietary !== 'all' ||
    selectedExpiry !== 'all' ||
    sortBy !== 'score';

  // Open Claim Confirmation Modal
  const handleOpenClaimModal = (item) => {
    setClaimModalItem(item);
    setClaimQuantity(item.portions || 20);
  };

  // Execute Safe Food Claim
  const handleConfirmClaim = async () => {
    if (!claimModalItem) return;
    setClaimSubmitting(true);

    const item = claimModalItem;
    const finalPortions = Number(claimQuantity) || item.portions || 20;

    try {
      // 1. If real Supabase client is connected and this is a genuine database UUID
      if (client && user?.id && item.id && !String(item.id).startsWith('surplus-')) {
        const claimRes = await claimFoodDonationAtomic(
          client,
          user,
          profile,
          item,
          finalPortions
        );

        if (!claimRes.success) {
          throw new Error(claimRes.error || 'This surplus batch was just claimed by another relief shelter.');
        }
      }

      // 2. Mark locally
      setLocalClaimedIds((prev) => [...prev, item.id]);

      // 3. Inform parent dashboard
      if (onClaim) {
        onClaim(item.id, {
          ...item,
          portions: finalPortions,
          donor_name: item.donor_name || 'Verified Kitchen Donor',
          pickup_address: item.pickup_address,
        });
      }

      setClaimNotification({
        type: 'success',
        title: 'Surplus Batch Successfully Claimed!',
        message: `${finalPortions} portions of ${item.title} from ${item.donor_name} have been reserved. An eco-friendly EV courier is dispatched.`,
      });

      setClaimModalItem(null);
    } catch (err) {
      setClaimNotification({
        type: 'error',
        title: 'Claim Could Not Be Processed',
        message: err.message || 'Please check your connection and try again.',
      });
      fetchAvailableDonations();
    } finally {
      setClaimSubmitting(false);
    }
  };

  // Phase 14: Open Rejection Modal
  const handleOpenRejectModal = (item) => {
    setRejectModalItem(item);
    setRejectReason('Shelter storage currently at capacity');
  };

  // Phase 14: Confirm Passing on Donation & Adaptive Learning Logging
  const handleConfirmReject = () => {
    if (!rejectModalItem) return;
    const item = rejectModalItem;
    recordMatchingOutcome({
      donationId: item.id,
      donorName: item.donor_name,
      category: item.category,
      action: 'rejected',
      reason: rejectReason,
    });
    setLocalRejectedIds((prev) => [...prev, item.id]);
    setClaimNotification({
      type: 'success',
      title: 'Surplus Batch Passed',
      message: `Preserved "${item.title}" for other registered relief organizations across Pune. Your feedback has been noted.`,
    });
    setRejectModalItem(null);
  };

  // Navigate to Pune Rescue Grid and highlight location
  const handleViewOnMap = (item) => {
    if (onViewOnMap) {
      onViewOnMap(item.id);
    } else if (onNavigateTab) {
      onNavigateTab('pune-network');
    }
  };

  if (loading && rawFoodListings.length === 0) {
    return (
      <div className="matching-empty-state-card">
        <div className="stat-icon-wrap high" style={{ width: '56px', height: '56px' }}>
          <Sparkles size={28} className="sparkle-gold" />
        </div>
        <h3 className="empty-title">Evaluating Pune Restaurant Surplus Feed...</h3>
        <p className="empty-sub">
          The AI engine is comparing live surplus donations against your shelter's dietary requirements, capacity, and GPS coordinates.
        </p>
      </div>
    );
  }

  return (
    <section className="ngo-smart-matching-section" aria-labelledby="smart-matching-title">
      {/* 1. TOP HEADER BANNER & METRICS STRIP */}
      <div className="matching-header-banner">
        <div className="matching-top-title-row">
          <div>
            <div className="section-pill-tag tag-match">
              <Sparkles size={14} className="sparkle-gold" />
              <span>AI Surplus Recommendation Engine</span>
            </div>
            <h2 id="smart-matching-title" className="section-main-title">
              Intelligent Surplus Food Recommendations
            </h2>
            <p className="section-main-subtitle">
              Algorithmically ranked restaurant surplus evaluated against your organization's verified dietary criteria, handling capacity, and Pune Rescue Grid proximity.
            </p>
          </div>

          <div className="matching-ngo-badge">
            <Building2 size={15} />
            <span>
              Matching for: <strong>{ngoProfile?.name || 'Your Shelter'}</strong>
            </span>
          </div>
        </div>

        {/* 4-Stat Metric Row */}
        <div className="matching-stats-grid">
          <div className="matching-stat-card">
            <div className="stat-icon-wrap total">
              <Utensils size={20} />
            </div>
            <div>
              <span className="stat-number">{totalAvailable}</span>
              <span className="stat-label">Available Listings</span>
            </div>
          </div>

          <div className="matching-stat-card">
            <div className="stat-icon-wrap eligible">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <span className="stat-number">{totalEligible}</span>
              <span className="stat-label">Eligible Matches</span>
            </div>
          </div>

          <div className="matching-stat-card">
            <div className="stat-icon-wrap high">
              <Award size={20} />
            </div>
            <div>
              <span className="stat-number">{highCompatibilityCount}</span>
              <span className="stat-label">High Compatibility (&gt;75%)</span>
            </div>
          </div>

          <div className="matching-stat-card">
            <div className="stat-icon-wrap expiring">
              <Flame size={20} />
            </div>
            <div>
              <span className="stat-number">{expiringSoonCount}</span>
              <span className="stat-label">Expiring Soon (&lt;3h)</span>
            </div>
          </div>
        </div>
      </div>

      {/* PHASE 1: PROFILE & PREFERENCE COMPLETION ALERT */}
      {!dismissProfileNotice && (!profileCompletion.isEssentialComplete || profileCompletion.percentage < 75) && (
        <div className="profile-completion-alert-banner">
          <div className="profile-alert-left">
            <div className="profile-alert-icon-box">
              <Sliders size={20} />
            </div>
            <div className="profile-alert-text">
              <strong>Personalize Your Smart Rescue Matches ({profileCompletion.percentage}% Configured)</strong>
              <p>
                Complete your shelter dietary policies, service area perimeter, and daily intake requirements in Settings to unlock 100% precision matching.
              </p>
              <div className="profile-progress-pill">
                <div className="profile-progress-bar-track">
                  <div
                    className="profile-progress-bar-fill"
                    style={{ width: `${profileCompletion.percentage}%` }}
                  />
                </div>
                <span className="profile-progress-pct">{profileCompletion.percentage}% Complete</span>
              </div>
            </div>
          </div>
          <div className="profile-alert-actions">
            <button
              type="button"
              className="btn-complete-profile"
              onClick={() => onNavigateTab && onNavigateTab('settings')}
            >
              <span>Set Preferences</span>
              <ArrowRight size={14} />
            </button>
            <button
              type="button"
              className="btn-dismiss-alert"
              onClick={() => setDismissProfileNotice(true)}
              title="Dismiss notice"
            >
              &times;
            </button>
          </div>
        </div>
      )}

      {/* SUBNAV TABS: SURPLUS LISTINGS VS PARTNER RESTAURANTS */}
      <div className="matching-subnav-tabs">
        <button
          type="button"
          className={`subnav-tab-btn ${activeSubTab === 'listings' ? 'is-active' : ''}`}
          onClick={() => setActiveSubTab('listings')}
        >
          <Utensils size={15} />
          <span>Live Food Matches</span>
          <span className="subnav-tab-badge">{totalEligible}</span>
        </button>

        <button
          type="button"
          className={`subnav-tab-btn ${activeSubTab === 'restaurants' ? 'is-active' : ''}`}
          onClick={() => setActiveSubTab('restaurants')}
        >
          <Building2 size={15} />
          <span>Partner Restaurants</span>
          <span className="subnav-tab-badge">{restaurantRecommendations.length}</span>
        </button>
      </div>

      {/* PHASE 12: DYNAMIC BEST MATCH SHOWCASE CARD */}
      {activeSubTab === 'listings' && bestMatch && !hasActiveFilters && (
        <div className="best-match-showcase-card">
          <div className="best-match-ambient-badge">
            <Sparkles size={13} />
            <span>★ BEST CURRENT RESCUE OPPORTUNITY</span>
          </div>

          <div className="best-match-top-grid">
            <img
              src={getFoodImage(bestMatch.category, bestMatch.image_url)}
              alt={bestMatch.title}
              className="best-match-thumbnail"
            />
            <div className="best-match-main-info">
              <div className="best-match-donor-row">
                <Building2 size={14} />
                <span>{bestMatch.donor_name}</span>
                <span>•</span>
                <span className="badge-dietary">{bestMatch.dietary_tags?.[0] || 'Vegetarian'}</span>
              </div>
              <h3 className="best-match-title">{bestMatch.title}</h3>
              <div className="best-match-quick-telemetry">
                <span>
                  <MapPin size={13} />
                  <strong>{bestMatch.distanceKm} km away</strong> ({bestMatch.pickup_address?.split(',')[1]?.trim() || 'Pune'})
                </span>
                <span>
                  <Truck size={13} />
                  <strong>~{bestMatch.travelMinutes} mins travel</strong>
                </span>
                <span>
                  <Clock size={13} />
                  <strong>{bestMatch.expiryData?.countdownLabel || 'In 3h'}</strong>
                </span>
                <span>
                  <Utensils size={13} />
                  <strong>{bestMatch.portions} {bestMatch.unit || 'portions'}</strong>
                </span>
              </div>
            </div>

            <div className="best-match-score-pod">
              <strong>{bestMatch.matching_score}%</strong>
              <small>{bestMatch.matchTier}</small>
            </div>
          </div>

          {/* WHY THIS IS YOUR BEST MATCH */}
          <div className="why-best-match-box">
            <span className="why-best-title">
              <Sparkles size={13} />
              <span>Why This Is Your Top Recommended Match:</span>
            </span>
            <div className="why-best-bullets">
              {bestMatch.whyBestPoints.map((point, idx) => (
                <div key={idx} className="why-best-item">
                  <CheckCircle2 size={14} />
                  <span>{point}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="best-match-actions-strip">
            <button
              type="button"
              className="btn-best-match-map"
              onClick={() => handleViewOnMap(bestMatch)}
            >
              <MapPin size={15} />
              <span>View Route on Pune Grid</span>
            </button>
            <button
              type="button"
              className="btn-best-match-claim"
              onClick={() => handleOpenClaimModal(bestMatch)}
              disabled={claimedIds.includes(bestMatch.id) || localClaimedIds.includes(bestMatch.id)}
            >
              <ShoppingBag size={16} />
              <span>
                {claimedIds.includes(bestMatch.id) || localClaimedIds.includes(bestMatch.id)
                  ? 'Already Claimed'
                  : 'Claim for Shelter Now'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* CLAIM / GENERAL NOTIFICATION BANNER */}
      {claimNotification && (
        <div className={`ngo-feedback-banner ${claimNotification.type}`}>
          {claimNotification.type === 'success' ? (
            <CheckCircle2 size={18} />
          ) : (
            <AlertTriangle size={18} />
          )}
          <div>
            <strong>{claimNotification.title}</strong>
            <p style={{ margin: '2px 0 0', fontSize: '0.84rem' }}>{claimNotification.message}</p>
          </div>
          <button
            type="button"
            className="feedback-close"
            onClick={() => setClaimNotification(null)}
          >
            &times;
          </button>
        </div>
      )}

      {/* 2. SEARCH, FILTERS & SORT TOOLBAR (Only shown for listings) */}
      {activeSubTab === 'listings' && (
        <div className="matching-filter-toolbar">
        <div className="search-and-sort-row">
          {/* Search box */}
          <div className="matching-search-box">
            <Search size={16} className="search-icon-inside" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by restaurant name, food title, or cuisine..."
              className="matching-search-input"
            />
          </div>

          {/* Quick Filters Group */}
          <div className="toolbar-controls-group">
            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Categories</option>
              {FOOD_CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {/* Min Score Filter */}
            <select
              value={minMatchScore}
              onChange={(e) => setMinMatchScore(Number(e.target.value))}
              className="filter-select"
            >
              <option value={0}>Any Match Score</option>
              <option value={60}>Good (60%+)</option>
              <option value={80}>Excellent (80%+)</option>
            </select>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="filter-select"
            >
              <option value="score">Highest Match Score</option>
              <option value="distance">Nearest Restaurant</option>
              <option value="expiry">Expiring Soonest</option>
              <option value="portions">Highest Available Quantity</option>
            </select>

            {/* Toggle More Filters */}
            <button
              type="button"
              className={`btn-filter-toggle ${showSecondaryFilters ? 'active' : ''}`}
              onClick={() => setShowSecondaryFilters((prev) => !prev)}
            >
              <Filter size={14} />
              <span>Filters</span>
              {showSecondaryFilters ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>

            {/* Clear All */}
            {hasActiveFilters && (
              <button
                type="button"
                className="btn-clear-filters"
                onClick={handleClearFilters}
              >
                Clear All
              </button>
            )}
          </div>
        </div>

        {/* Secondary Expandable Filter Controls */}
        {showSecondaryFilters && (
          <div className="secondary-filters-panel">
            <div className="secondary-filter-item">
              <label>Dietary Requirement</label>
              <select
                value={selectedDietary}
                onChange={(e) => setSelectedDietary(e.target.value)}
                className="filter-select"
              >
                <option value="all">All Dietary Types</option>
                {DIETARY_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="secondary-filter-item">
              <label>Expiry Window</label>
              <select
                value={selectedExpiry}
                onChange={(e) => setSelectedExpiry(e.target.value)}
                className="filter-select"
              >
                <option value="all">Any Remaining Time</option>
                <option value="urgent">Urgent (&lt; 2.5 hours)</option>
                <option value="moderate">Moderate (2.5 – 5 hours)</option>
                <option value="stable">Stable (&gt; 5 hours)</option>
              </select>
            </div>

            <div className="secondary-filter-item">
              <label>Max Radius: {maxDistanceKm} km</label>
              <input
                type="range"
                min="2"
                max="25"
                step="1"
                value={maxDistanceKm}
                onChange={(e) => setMaxDistanceKm(Number(e.target.value))}
                className="pref-range-slider"
              />
            </div>
          </div>
        )}
      </div>
      )}

      {/* 3. MAIN CONTENT: LISTINGS VIEW VS PARTNER RESTAURANTS VIEW */}
      {activeSubTab === 'restaurants' ? (
        /* PHASE 10: PARTNER RESTAURANTS GRID */
        <div className="partner-restaurants-grid">
          {restaurantRecommendations.map((rest) => (
            <div key={rest.id} className="partner-restaurant-card">
              <div className="partner-card-header">
                <div>
                  <h4 className="partner-card-name">{rest.name}</h4>
                  <span className="partner-card-cuisine">{rest.cuisine}</span>
                </div>
                <span className={`partner-status-tag ${rest.hasActiveSurplus ? 'active' : 'partner'}`}>
                  {rest.hasActiveSurplus ? '● Active Surplus Available' : 'Frequent Partner'}
                </span>
              </div>

              <div className="partner-meta-row">
                <span className="partner-meta-pill">
                  <MapPin size={13} />
                  <span>{rest.distanceKm} km (~{rest.travelMinutes} mins)</span>
                </span>
                <span className="partner-meta-pill">
                  <Star size={13} fill="#F59E0B" color="#F59E0B" />
                  <span>{rest.rating} ({rest.totalDonationsCompleted} rescues)</span>
                </span>
              </div>

              <div className="partner-meta-row">
                <span className="partner-meta-pill">
                  <Clock size={13} />
                  <span>Typical Donations: {rest.typicalDonationTime}</span>
                </span>
              </div>

              <div className="partner-dietary-row">
                {rest.dietary.map((d, i) => (
                  <span key={i} className="partner-dietary-chip">{d}</span>
                ))}
                <span className="partner-dietary-chip" style={{ background: '#E0F2FE', color: '#0369A1' }}>
                  {rest.compatibilityLabel}
                </span>
              </div>

              <div className="rec-card-actions" style={{ marginTop: 'auto', paddingTop: '10px' }}>
                <button
                  type="button"
                  className="btn-rec-action map"
                  onClick={() => onViewOnMap ? onViewOnMap(null) : onNavigateTab && onNavigateTab('pune-network')}
                >
                  <MapPin size={14} />
                  <span>View on Grid</span>
                </button>
                {rest.hasActiveSurplus ? (
                  <button
                    type="button"
                    className="btn-rec-action claim"
                    onClick={() => {
                      setActiveSubTab('listings');
                      setSearchTerm(rest.name);
                    }}
                  >
                    <Utensils size={14} />
                    <span>View Surplus ({rest.activeBatches.length})</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-rec-action details"
                    onClick={() => {
                      setClaimNotification({
                        type: 'success',
                        title: `${rest.name} Partner Profile`,
                        message: `Verified donor in ${rest.address}. Typical donation hours: ${rest.typicalDonationTime}. New batches sync in real-time.`,
                      });
                    }}
                  >
                    <Info size={14} />
                    <span>Partner Info</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : filteredRecommendations.length > 0 ? (
        <div className="smart-matching-cards-grid" ref={cardsGridRef}>
          {filteredRecommendations.map((item) => {
            const isClaimed =
              claimedIds.includes(item.id) || localClaimedIds.includes(item.id);
            const foodImg = getFoodImage(item.category, item.image_url);
            const isUrgent =
              item.scoreBreakdown?.freshness?.tier === 'urgent' ||
              (item.scoreBreakdown?.expiry?.hoursRemaining &&
                item.scoreBreakdown.expiry.hoursRemaining <= 2.0);

            return (
              <div
                key={item.id}
                className={`smart-rec-card${isClaimed ? ' is-claimed' : ''}`}
              >
                {/* Top Row: Restaurant & Compatibility Score */}
                <div className="rec-card-top-bar">
                  <div className="rec-restaurant-meta">
                    <h3 className="rec-restaurant-name" title={item.donor_name}>
                      {item.donor_name}
                    </h3>
                    <div className="rec-distance-pill">
                      <MapPin size={12} />
                      <span>{item.distanceKm} km away &bull; {item.pickup_address?.split(',')[1]?.trim() || 'Pune'}</span>
                    </div>
                  </div>

                  <div className={`rec-score-pill ${item.tierClass}`}>
                    <Sparkles size={13} />
                    <span>{item.matching_score}% Match</span>
                  </div>
                </div>

                {/* Food Image & Details */}
                <div className="rec-food-body">
                  <img
                    src={foodImg}
                    alt={item.title}
                    className="rec-food-thumbnail"
                    loading="lazy"
                  />
                  <div className="rec-food-content">
                    <h4 className="rec-food-title" title={item.title}>
                      {item.title}
                    </h4>
                    <div className="rec-portion-chips">
                      <span className="rec-portion-badge">
                        <strong>{item.portions}</strong> {item.unit || 'portions'}
                      </span>
                      {item.dietary_tags?.[0] && (
                        <span className="rec-dietary-badge">
                          {item.dietary_tags[0]}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* AI Explanation Snippet */}
                <div className="rec-ai-snippet-box">
                  <Sparkles size={13} className="ai-snippet-icon" />
                  <span>
                    {item.explanation?.positiveFactors?.[0] ||
                      `Matches your dietary preferences and ${item.portions}-portion intake capacity.`}
                  </span>
                </div>

                {/* Expiry & Logistics Strip */}
                <div className="rec-expiry-strip">
                  <div className={`expiry-time-indicator ${isUrgent ? 'urgent' : ''}`}>
                    <Clock size={13} />
                    <span>{item.scoreBreakdown?.freshness?.label || item.scoreBreakdown?.expiry?.label || 'Freshly prepared'}</span>
                  </div>
                  <div className="courier-sla-pill">
                    <Truck size={12} />
                    <span>~{item.travelMinutes}m transit ({item.scoreBreakdown?.pickupFeasibility?.headroomMinutes ?? 30}m headroom)</span>
                  </div>
                </div>

                {/* Action Buttons (Phase 13 & Phase 14) */}
                <div className="rec-card-actions">
                  <button
                    type="button"
                    className="btn-rec-action details"
                    onClick={() => setDetailItem(item)}
                    title="Inspect 7-factor score breakdown & empirical prediction"
                  >
                    <Info size={14} />
                    <span>Details</span>
                  </button>

                  <button
                    type="button"
                    className="btn-rec-action map"
                    onClick={() => handleViewOnMap(item)}
                    title="View restaurant route on Pune Rescue Grid"
                  >
                    <MapPin size={14} />
                    <span>Map</span>
                  </button>

                  {!isClaimed && (
                    <button
                      type="button"
                      className="btn-rec-action reject"
                      onClick={() => handleOpenRejectModal(item)}
                      title="Pass on this batch (keeps available for other shelters)"
                    >
                      <ThumbsDown size={14} />
                      <span>Pass</span>
                    </button>
                  )}

                  {isClaimed ? (
                    <div className="btn-rec-action claimed-done">
                      <CheckCircle2 size={15} />
                      <span>Claimed</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="btn-rec-action claim"
                      onClick={() => handleOpenClaimModal(item)}
                    >
                      <ShoppingBag size={14} />
                      <span>Claim Food</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* EMPTY STATE: NO MATCHES OR FILTER OVER-RESTRICTIVE */
        <div className="matching-empty-state-card">
          <div className="empty-state-icon-box warning">
            <AlertTriangle size={32} />
          </div>
          <h3 className="empty-title">No Compatible Food Listings Found</h3>
          <p className="empty-sub">
            {hasActiveFilters
              ? 'None of the active Pune surplus batches match your current filter criteria. Try adjusting your radius, score threshold, or search keywords.'
              : 'There are currently no active surplus food batches that meet your shelter dietary criteria and capacity limits. New restaurant batches appear throughout lunch and dinner distribution shifts.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              className="btn-ngo-primary"
              onClick={handleClearFilters}
            >
              <RotateCcw size={15} />
              <span>Reset All Filters</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn-ngo-secondary"
              onClick={() => onNavigateTab && onNavigateTab('settings')}
            >
              <Sliders size={15} />
              <span>Review Food Preferences in Settings</span>
            </button>
          )}
        </div>
      )}

      {/* 4. DETAIL MODAL (8-FACTOR BREAKDOWN & FULL EXPLANATION) */}
      {detailItem && (
        <div className="ngo-modal-backdrop" onClick={() => setDetailItem(null)}>
          <div
            className="ngo-modal-window match-detail-window"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Head */}
            <div className="ngo-modal-head">
              <div className="modal-head-title">
                <Sparkles size={18} className="sparkle-gold" />
                <h3>Surplus Match Intelligence</h3>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setDetailItem(null)}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="ngo-modal-body">
              {/* Score Banner */}
              <div className="match-modal-score-banner">
                <div className="score-num-box">
                  <strong>{detailItem.matching_score}%</strong>
                  <small>{detailItem.matchTier}</small>
                </div>
                <div className="modal-score-details">
                  <h4>{detailItem.title}</h4>
                  <p>
                    From <strong>{detailItem.donor_name}</strong> &bull; {detailItem.distanceKm} km from your shelter
                  </p>
                </div>
              </div>

              {/* Natural Language Explanation Box */}
              <div className="explanation-box-content">
                <p className="explanation-paragraph">
                  {detailItem.explanation?.summary}
                </p>

                {detailItem.explanation?.positiveFactors?.length > 0 && (
                  <div className="positive-factors-list">
                    {detailItem.explanation.positiveFactors.map((factor, idx) => (
                      <div key={idx} className="positive-factor-item">
                        <CheckCircle2 size={14} />
                        <span>{factor}</span>
                      </div>
                    ))}
                  </div>
                )}

                {detailItem.explanation?.warnings?.length > 0 && (
                  <div className="positive-factors-list">
                    {detailItem.explanation.warnings.map((warn, idx) => (
                      <div key={idx} className="warning-item">
                        <AlertTriangle size={14} />
                        <span>{warn}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 7-Factor Score Breakdown Chart (Phase 6) */}
              <div className="score-breakdown-card">
                <h5 className="breakdown-title">
                  Compatibility Factors Breakdown (Weighted Multi-Criteria: 100%)
                </h5>
                <div className="breakdown-bars-grid">
                  {[
                    { key: 'foodCompatibility', label: '1. Food & Dietary Match', weight: 25 },
                    { key: 'pickupFeasibility', label: '2. Logistics & Safety Headroom', weight: 25 },
                    { key: 'travelTime', label: '3. Travel Duration', weight: 15 },
                    { key: 'freshness', label: '4. Safe Window & Freshness', weight: 15 },
                    { key: 'quantity', label: '5. Volume & Capacity Fit', weight: 10 },
                    { key: 'ngoPreferences', label: '6. Storage & Handling Fit', weight: 5 },
                    { key: 'restaurantReliability', label: '7. Partner Reliability', weight: 5 },
                  ].map((f) => {
                    const factorData = detailItem.scoreBreakdown?.[f.key] || {
                      score: 0,
                      label: '',
                    };
                    const pct = Math.round(factorData.score || 0);

                    return (
                      <div key={f.key} className="factor-bar-row">
                        <div className="factor-bar-header">
                          <span className="factor-label">{f.label} ({f.weight}%)</span>
                          <span className="factor-val">
                            {factorData.score} / 100 ({factorData.label || 'OK'})
                          </span>
                        </div>
                        <div className="factor-track">
                          <div
                            className="factor-fill"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Phase 8: Predictive Analytics — Transparent Empirical Baseline */}
              {detailItem.empiricalPrediction && (
                <div className="empirical-prediction-card">
                  <div className="empirical-card-header">
                    <div className="empirical-title-group">
                      <Sparkles size={14} />
                      <span>{detailItem.empiricalPrediction.type}</span>
                    </div>
                    <span className="empirical-prob-badge">
                      {detailItem.empiricalPrediction.probability}% Success Probability
                    </span>
                  </div>
                  <div className="empirical-specs-row">
                    <div>• <strong>Headroom:</strong> {detailItem.empiricalPrediction.factors?.logisticsHeadroom}</div>
                    <div>• <strong>Transit:</strong> {detailItem.empiricalPrediction.factors?.transitDuration}</div>
                    <div>• <strong>Punctuality:</strong> {detailItem.empiricalPrediction.factors?.donorReliabilityRating}</div>
                  </div>
                  <small style={{ display: 'block', marginTop: '6px', fontSize: '0.74rem', color: '#6B7280' }}>
                    {detailItem.empiricalPrediction.mlModelStatus}
                  </small>
                </div>
              )}

              {/* Technical Specifications */}
              <div className="detail-specs-grid" style={{ marginTop: '14px' }}>
                <div className="detail-spec-item">
                  <span className="detail-spec-label">Portion Size</span>
                  <span className="detail-spec-val">
                    {detailItem.portions} {detailItem.unit || 'portions'} (~{Math.round(detailItem.portions * 0.35)} kg)
                  </span>
                </div>

                <div className="detail-spec-item">
                  <span className="detail-spec-label">Dietary Tags</span>
                  <span className="detail-spec-val">
                    {detailItem.dietary_tags?.join(', ') || 'Standard'}
                  </span>
                </div>

                <div className="detail-spec-item">
                  <span className="detail-spec-label">Packaging Type</span>
                  <span className="detail-spec-val">
                    {detailItem.packaging_type || 'Properly packed'}
                  </span>
                </div>

                <div className="detail-spec-item">
                  <span className="detail-spec-label">Pickup Location</span>
                  <span className="detail-spec-val">
                    {detailItem.pickup_address}
                  </span>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="match-modal-footer">
                <button
                  type="button"
                  className="btn-ngo-secondary"
                  onClick={() => setDetailItem(null)}
                >
                  Close
                </button>
                <button
                  type="button"
                  className="btn-ngo-primary"
                  onClick={() => {
                    setDetailItem(null);
                    handleOpenClaimModal(detailItem);
                  }}
                  disabled={claimedIds.includes(detailItem.id) || localClaimedIds.includes(detailItem.id)}
                >
                  <ShoppingBag size={15} />
                  <span>
                    {claimedIds.includes(detailItem.id) || localClaimedIds.includes(detailItem.id)
                      ? 'Already Claimed'
                      : 'Claim This Surplus Batch'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PHASE 14: PASS / REJECT REASON MODAL */}
      {rejectModalItem && (
        <div className="ngo-modal-backdrop" onClick={() => setRejectModalItem(null)}>
          <div
            className="ngo-modal-window reject-modal-window"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ngo-modal-head">
              <div className="modal-head-title">
                <ThumbsDown size={18} style={{ color: '#B45309' }} />
                <h3>Pass on Surplus Batch</h3>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setRejectModalItem(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="ngo-modal-body">
              <p style={{ margin: '0 0 12px 0', fontSize: '0.88rem', color: '#556B5D', lineHeight: 1.5 }}>
                Passing on <strong>{rejectModalItem.title}</strong> will preserve it on the Pune Grid for other relief organizations. Please let us know why to fine-tune your recommendations:
              </p>

              <div className="reject-reasons-list">
                {[
                  'Shelter storage currently at capacity',
                  'Transit distance / travel delay too long',
                  'Dietary mismatch for today\'s distribution',
                  'Batch volume too large or too small',
                  'Other operational constraint',
                ].map((reason) => (
                  <label
                    key={reason}
                    className={`reject-reason-radio ${rejectReason === reason ? 'is-selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="rejectReason"
                      value={reason}
                      checked={rejectReason === reason}
                      onChange={(e) => setRejectReason(e.target.value)}
                    />
                    <span>{reason}</span>
                  </label>
                ))}
              </div>

              <div className="match-modal-footer">
                <button
                  type="button"
                  className="btn-ngo-secondary"
                  onClick={() => setRejectModalItem(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-ngo-primary"
                  style={{ background: '#B45309' }}
                  onClick={handleConfirmReject}
                >
                  <Check size={16} />
                  <span>Confirm &amp; Pass</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. CLAIM CONFIRMATION MODAL */}
      {claimModalItem && (
        <div className="ngo-modal-backdrop" onClick={() => !claimSubmitting && setClaimModalItem(null)}>
          <div
            className="ngo-modal-window claim-confirm-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ngo-modal-head">
              <div className="modal-head-title">
                <ShoppingBag size={18} className="header-icon" />
                <h3>Confirm Food Claim</h3>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => !claimSubmitting && setClaimModalItem(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="ngo-modal-body">
              <div className="claim-modal-summary">
                <div className="claim-summary-row">
                  <span>Donor Kitchen:</span>
                  <strong>{claimModalItem.donor_name}</strong>
                </div>
                <div className="claim-summary-row">
                  <span>Food Item:</span>
                  <strong>{claimModalItem.title}</strong>
                </div>
                <div className="claim-summary-row">
                  <span>Total Available:</span>
                  <strong>{claimModalItem.portions} {claimModalItem.unit || 'portions'}</strong>
                </div>
                <div className="claim-summary-row">
                  <span>Pickup Location:</span>
                  <strong>{claimModalItem.pickup_address}</strong>
                </div>
                <div className="claim-summary-row">
                  <span>Distance:</span>
                  <strong>{claimModalItem.distanceKm} km from your shelter</strong>
                </div>
              </div>

              {/* Portions Claim Selector */}
              <div className="claim-portions-selector">
                <label>Portions to Claim for Shelter</label>
                <div className="portion-counter-row">
                  <button
                    type="button"
                    className="btn-counter"
                    onClick={() => setClaimQuantity((q) => Math.max(5, q - 5))}
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min="1"
                    max={claimModalItem.portions}
                    value={claimQuantity}
                    onChange={(e) =>
                      setClaimQuantity(
                        Math.min(
                          claimModalItem.portions,
                          Math.max(1, Number(e.target.value))
                        )
                      )
                    }
                  />
                  <button
                    type="button"
                    className="btn-counter"
                    onClick={() =>
                      setClaimQuantity((q) =>
                        Math.min(claimModalItem.portions, q + 5)
                      )
                    }
                  >
                    +
                  </button>
                  <span style={{ fontSize: '0.85rem', color: '#556B5D', fontWeight: 600 }}>
                    {claimModalItem.unit || 'meals'} (Max: {claimModalItem.portions})
                  </span>
                </div>
              </div>

              {/* Courier Dispatch SLA notice */}
              <div className="claim-courier-notice">
                <Truck size={18} />
                <span>
                  <strong>FeedForward EV Telemetry Dispatch:</strong> An eco-friendly electric scooter courier with insulated thermal storage will be automatically assigned to transport this batch.
                </span>
              </div>

              <div className="match-modal-footer">
                <button
                  type="button"
                  className="btn-ngo-secondary"
                  onClick={() => setClaimModalItem(null)}
                  disabled={claimSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-ngo-primary"
                  onClick={handleConfirmClaim}
                  disabled={claimSubmitting}
                >
                  {claimSubmitting ? (
                    <>
                      <div className="btn-spinner" />
                      <span>Confirming Claim...</span>
                    </>
                  ) : (
                    <>
                      <Check size={16} />
                      <span>Confirm &amp; Dispatch Courier</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
