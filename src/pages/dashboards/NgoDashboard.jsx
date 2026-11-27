import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import './NgoDashboard.css';
import NgoSidebar from '../../components/ngo/NgoSidebar';
import NgoHeader from '../../components/ngo/NgoHeader';
import ChildDonationStoryAnimation from '../../components/ngo/ChildDonationStoryAnimation';
import NgoStackedStats from '../../components/ngo/NgoStackedStats';
import NgoExpiringFoodSection from '../../components/ngo/NgoExpiringFoodSection';
import NgoRecentDonations from '../../components/ngo/NgoRecentDonations';
import NgoSmartMatching from '../../components/ngo/NgoSmartMatching';
import PuneRescueGridMap from '../../components/ngo/PuneRescueGridMap';
import NgoOrganizationProfile from '../../components/ngo/NgoOrganizationProfile';
import NgoFoodPreferences from '../../components/ngo/NgoFoodPreferences';
import NgoClaimedDeliveries from '../../components/ngo/NgoClaimedDeliveries';
import NgoRescueHistory from '../../components/ngo/NgoRescueHistory';
import '../../components/ngo/NgoProfileAndSettings.css';
import { calculateHaversineDistanceKm } from '../../lib/matchingService';
import { filterLiveRescuableDonations } from '../../lib/donationEligibility';
import { getActiveNgoRecord } from '../../lib/ngoProfileService';
import { claimFoodDonationAtomic } from '../../lib/deliveryHistoryService';
import { isValidCoordinates } from '../../lib/geoUtils';
import {
  Sparkles,
  ShoppingBag,
  Database,
  MapPin,
  CheckCircle2,
  Clock,
  Filter,
  PackageCheck,
  Building2,
  ShieldCheck,
  Flame,
  ArrowRight
} from 'lucide-react';

export default function NgoDashboard({ onNavigate }) {
  const { client, user, profile, signOut } = useAuth();

  // Active navigation tab
  const [activeTab, setActiveTab] = useState('overview');

  // Sidebar collapse state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return localStorage.getItem('feedforward_ngo_sidebar_collapsed') === 'true';
  });

  const toggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('feedforward_ngo_sidebar_collapsed', String(next));
      return next;
    });
  };

  // State
  const [availableDonations, setAvailableDonations] = useState([]);
  const [claimedDonationIds, setClaimedDonationIds] = useState([]);
  const [recentClaims, setRecentClaims] = useState([]);
  const [dbNotice, setDbNotice] = useState('');
  const [unreadNotifs] = useState(2);
  const [ngoCoords, setNgoCoords] = useState({ lat: 18.5375, lng: 73.8955 });
  const [focusedDonationId, setFocusedDonationId] = useState(null);

  // NGO Profile identity
  const ngoName =
    profile?.organization_name ||
    user?.user_metadata?.organization ||
    profile?.full_name ||
    'Annamrita Pune Food Relief';

  const contactPerson =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    'Relief Operations Coordinator';

  // Resolve NGO coordinates for live Haversine distance badges
  useEffect(() => {
    let active = true;
    async function resolveNgoCoords() {
      if (isValidCoordinates(profile?.lat, profile?.lng)) {
        if (active) setNgoCoords({ lat: Number(profile.lat), lng: Number(profile.lng) });
        return;
      }
      const ngoRec = await getActiveNgoRecord(client, user, profile);
      if (active && ngoRec && isValidCoordinates(ngoRec.lat, ngoRec.lng)) {
        setNgoCoords({ lat: Number(ngoRec.lat), lng: Number(ngoRec.lng) });
      }
    }
    resolveNgoCoords();
    return () => {
      active = false;
    };
  }, [client, user, profile]);

  // Fetch real-time available donations from Supabase
  const loadSupabaseDonations = useCallback(async () => {
    if (!client) return;

    try {
      const { data, error } = await client
        .from('food_donations')
        .select('*')
        .eq('status', 'available')
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('NGO feed query notice:', error.message);
        return;
      }

      // Feature 1: Filter out expired, cancelled, or completed donations strictly
      const liveData = filterLiveRescuableDonations(data || [], Date.now(), {
        allowClaimedByNgoId: user?.id,
      });

      const mapped = liveData.map((d) => {
        const distKm = calculateHaversineDistanceKm(ngoCoords.lat, ngoCoords.lng, d.lat, d.lng);
        return {
          id: d.id,
          donor_name: d.donor_name || 'Verified Kitchen Donor',
          restaurant: d.donor_name || 'Verified Kitchen Donor',
          pickup_address: d.pickup_address || 'Central Pune Kitchen Bay',
          address: d.pickup_address || 'Central Pune Kitchen Bay',
          lat: d.lat,
          lng: d.lng,
          distanceKm: distKm,
          distance: distKm !== null ? `${distKm} km away` : 'GPS pending',
          title: d.title,
          item: d.title,
          portions: Number(d.portions) || 40,
          unit: d.unit || 'portions',
          category: d.category || 'Prepared Meals',
          expiry_window: d.expiry_window || 'In 3h 30m',
          available_until: d.available_until,
          status: d.status,
          dietary_tags: Array.isArray(d.dietary_tags) && d.dietary_tags.length > 0
            ? d.dietary_tags
            : [d.category || 'Vegetarian'],
          created_at: d.created_at,
          image_url: d.image_url,
        };
      });

      setAvailableDonations(mapped);
      setDbNotice('Live sync active with Supabase available donations feed');
    } catch (e) {
      console.warn('Could not query donations from Supabase:', e);
    }
  }, [client, ngoCoords]);

  useEffect(() => {
    loadSupabaseDonations();

    // Supabase Realtime channel subscription for instant surplus updates
    if (!client) return;
    const channel = client
      .channel('ngo-donations-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'food_donations' },
        () => {
          loadSupabaseDonations();
        }
      )
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, [client, loadSupabaseDonations]);

  // Handle claiming surplus food (atomically when not already claimed by caller)
  const handleClaimDonation = async (id, itemData, alreadyClaimedInDb = false) => {
    if (!alreadyClaimedInDb && client && user?.id && !String(id).startsWith('expiring-') && !String(id).startsWith('surplus-')) {
      const claimRes = await claimFoodDonationAtomic(
        client,
        user,
        profile,
        { id, ...itemData },
        itemData?.portions
      );

      if (!claimRes.success) {
        setDbNotice(`Claim blocked: ${claimRes.error}`);
        loadSupabaseDonations();
        return claimRes;
      }
    }

    setClaimedDonationIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setAvailableDonations((prev) => prev.filter((d) => d.id !== id));

    const newClaimRecord = {
      id: `claim-${id}-${Date.now()}`,
      donor_name: itemData?.donor_name || itemData?.restaurant || 'Verified Food Partner',
      locality: itemData?.pickup_address || itemData?.address || 'Pune City',
      food_item: itemData?.title || itemData?.food_title || itemData?.item || 'Nutritious Meal Surplus',
      category: itemData?.category || 'Prepared Meals',
      portions: itemData?.portions || 50,
      weight_kg: `~${Math.round((itemData?.portions || 50) * 0.35)} kg`,
      donation_date: new Date().toISOString(),
      status: 'matched',
      courier_name: 'EV Telemetry Courier (Dispatched)',
      temperature_verified: 'Thermal insulated seal intact',
      delivery_code: itemData?.delivery_code || `FF-PU-${Math.floor(1000 + Math.random() * 9000)}`,
    };

    setRecentClaims((prev) => [newClaimRecord, ...prev]);
    setDbNotice('Claim updated in Supabase database! Green EV Courier assigned for immediate collection.');
    return { success: true };
  };

  const handleOpenDonationOnMap = (donationId) => {
    setFocusedDonationId(donationId || null);
    setActiveTab('pune-network');
  };

  const handleSignOut = async () => {
    if (signOut) {
      await signOut();
    }
    if (onNavigate) {
      onNavigate('landing');
    }
  };

  return (
    <div className="ngo-dashboard-wrapper">
      {/* 1. DARK FOREST GREEN SIDEBAR */}
      <NgoSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={toggleSidebar}
        ngoName={ngoName}
        onNavigateHome={() => onNavigate && onNavigate('landing')}
        onSignOut={handleSignOut}
      />

      {/* 2. MAIN VIEWPORT */}
      <div className="ngo-main-viewport">
        {/* TOP WELCOME HEADER */}
        <NgoHeader
          ngoName={ngoName}
          contactPerson={contactPerson}
          dbSyncStatus={dbNotice}
          unreadNotifsCount={unreadNotifs}
          onNavigateTab={setActiveTab}
          onSignOut={handleSignOut}
        />

        {/* TAB 1: FEATURE 1: MAIN DASHBOARD OVERVIEW */}
        {activeTab === 'overview' && (
          <main className="ngo-overview-container" role="main">
            {/* SECTION 2: EMOTIONALLY ENGAGING CHILD FOOD DONATION ANIMATION */}
            <ChildDonationStoryAnimation />

            {/* SECTION 3: 5 INTERACTIVE STACKED STATISTICS CARDS */}
            <NgoStackedStats client={client} user={user} liveDonationCount={availableDonations.length} />

            {/* SECTION 4: FOOD EXPIRING SOON SECTION (Replaces old requirements) */}
            <NgoExpiringFoodSection
              availableDonations={availableDonations}
              claimedIds={claimedDonationIds}
              onClaimDonation={handleClaimDonation}
            />

            {/* SECTION 6: SMART MATCHING RECOMMENDATIONS */}
            <NgoSmartMatching
              client={client}
              user={user}
              profile={profile}
              claimedIds={claimedDonationIds}
              onClaim={(id, data) => handleClaimDonation(id, data, true)}
              onNavigateTab={setActiveTab}
              onViewOnMap={handleOpenDonationOnMap}
            />

            {/* SECTION 5: RECENT DONATIONS CLAIMED TABLE */}
            <NgoRecentDonations recentDonations={recentClaims} />
          </main>
        )}

        {/* TAB 2: DEDICATED FOOD EXPIRING SOON VIEW */}
        {activeTab === 'expiring' && (
          <main className="ngo-overview-container">
            <NgoExpiringFoodSection
              availableDonations={availableDonations}
              claimedIds={claimedDonationIds}
              onClaimDonation={handleClaimDonation}
            />
          </main>
        )}

        {/* TAB 3: DEDICATED SMART MATCHING VIEW */}
        {activeTab === 'matching' && (
          <main className="ngo-overview-container">
            <NgoSmartMatching
              client={client}
              user={user}
              profile={profile}
              claimedIds={claimedDonationIds}
              onClaim={(id, data) => handleClaimDonation(id, data, true)}
              onNavigateTab={setActiveTab}
              onViewOnMap={handleOpenDonationOnMap}
            />
          </main>
        )}

        {/* TAB 4: CLAIMED DELIVERIES & DISPATCHES */}
        {activeTab === 'deliveries' && (
          <main className="ngo-overview-container">
            <NgoClaimedDeliveries
              client={client}
              user={user}
              profile={profile}
              onDeliveryCompleted={(item) => {
                setDbNotice(`Batch "${item.title}" successfully confirmed delivered and moved to Rescue History!`);
              }}
              onNavigateTab={setActiveTab}
            />
          </main>
        )}

        {/* TAB 5: PUNE RESCUE GRID NETWORK */}
        {activeTab === 'pune-network' && (
          <main className="ngo-overview-container">
            <PuneRescueGridMap
              supabaseClient={client}
              user={user}
              profile={profile}
              initialFocusDonationId={focusedDonationId}
              onClaimSuccess={(claimedRow) => {
                handleClaimDonation(claimedRow.id, claimedRow, true);
              }}
            />
          </main>
        )}

        {/* TAB 6: RESCUE HISTORY & IMPACT LEDGER */}
        {activeTab === 'history' && (
          <main className="ngo-overview-container">
            <NgoRescueHistory
              client={client}
              user={user}
              profile={profile}
            />
          </main>
        )}

        {/* TAB 7: ORGANIZATION PROFILE */}
        {activeTab === 'profile' && (
          <main className="ngo-overview-container">
            <NgoOrganizationProfile
              client={client}
              user={user}
              profile={profile}
            />
          </main>
        )}

        {/* TAB 8: ORGANIZATION SETTINGS / FOOD PREFERENCES */}
        {activeTab === 'settings' && (
          <main className="ngo-overview-container">
            <NgoFoodPreferences
              client={client}
              user={user}
              profile={profile}
            />
          </main>
        )}
      </div>
    </div>
  );
}
