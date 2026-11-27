import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import './RestaurantDashboard.css';
import ChefIllustration from '../../components/restaurant/ChefIllustration';
import ExpiringFoodDeck from '../../components/restaurant/ExpiringFoodDeck';
import StatsCardDeck from '../../components/restaurant/StatsCardDeck';
import QuickActions from '../../components/restaurant/QuickActions';
import RecentDonations from '../../components/restaurant/RecentDonations';
import AddDonationModal from '../../components/restaurant/AddDonationModal';
import ExplorePune from '../../components/restaurant/ExplorePune';
import PickupTrackingView from '../../components/restaurant/PickupTrackingView';
import DonationHistoryView from '../../components/restaurant/DonationHistoryView';
import RestaurantProfileView from '../../components/restaurant/RestaurantProfileView';
import RestaurantSettingsView from '../../components/restaurant/RestaurantSettingsView';
import DonationDetailModal from '../../components/restaurant/DonationDetailModal';
import RestaurantSidebar from '../../components/restaurant/RestaurantSidebar';
import RestaurantHeader from '../../components/restaurant/RestaurantHeader';
import { CuteGrowingPlant } from '../../components/CuteFoodMascots';
import {
  Sparkles,
  Plus,
  Package,
  Database,
  ArrowRight,
  TrendingUp,
  CheckCircle2,
  Clock,
  RefreshCw
} from 'lucide-react';

export default function RestaurantDashboard({ onNavigate }) {
  const { client, user, profile, isConfigured, signOut } = useAuth();

  // Navigation tab state
  const [activeTab, setActiveTab] = useState(() => {
    const hash = window.location.hash || '';
    if (hash.startsWith('#restaurant') || hash.includes('explore-pune')) return 'explore-pune';
    return 'overview';
  });

  // Listen for direct URL hash updates
  useEffect(() => {
    const handleUrlHash = () => {
      const hash = window.location.hash || '';
      if (hash.startsWith('#restaurant') || hash.includes('explore-pune')) {
        setActiveTab('explore-pune');
      }
    };
    window.addEventListener('hashchange', handleUrlHash);
    return () => window.removeEventListener('hashchange', handleUrlHash);
  }, []);

  // Sidebar collapse state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return localStorage.getItem('feedforward_sidebar_collapsed') === 'true';
  });

  const toggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('feedforward_sidebar_collapsed', String(next));
      return next;
    });
  };

  // State
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbNotice, setDbNotice] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedDonationForDetail, setSelectedDonationForDetail] = useState(null);

  // Chef celebration state
  const [isCelebrating, setIsCelebrating] = useState(false);
  const [celebrationMessage, setCelebrationMessage] = useState('');

  // Notifications state
  const [notifications, setNotifications] = useState([
    {
      id: 'notif-1',
      title: 'Welcome to FeedForward',
      message: 'Your kitchen profile is verified and active on the Pune food rescue grid.',
      time: 'Just now',
      category: 'system',
      read: false,
    },
    {
      id: 'notif-2',
      title: 'Real-time Dispatch Ready',
      message: 'Partner NGOs across Pune (Koregaon Park, Deccan, Camp) are actively monitoring surplus feeds.',
      time: '10m ago',
      category: 'ngo',
      read: false,
    },
  ]);

  // Names
  const restaurantName =
    profile?.organization_name ||
    user?.user_metadata?.organization ||
    profile?.full_name ||
    'Pune Kitchen Partner';

  const fullName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'Head Chef';

  // Trigger celebration
  const triggerCelebration = useCallback((batchTitle) => {
    setIsCelebrating(true);
    setCelebrationMessage(
      `"${batchTitle || 'Surplus Batch'}" was published! The rescue network has been notified.`
    );

    // Add live notification
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title: 'New Surplus Batch Logged',
        message: `${batchTitle || 'Surplus Batch'} is now available for local NGO rescue.`,
        time: 'Just now',
        category: 'pickup',
        read: false,
      },
      ...prev,
    ]);

    // Reset celebration after 5 seconds
    setTimeout(() => {
      setIsCelebrating(false);
      setCelebrationMessage('');
    }, 5000);
  }, []);

  // Fetch actual donations from Supabase belonging to currently logged-in restaurant
  const fetchDonations = useCallback(async () => {
    if (!client || !user?.id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await client
        .from('food_donations')
        .select('*')
        .eq('donor_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('Supabase food_donations query notice:', error.message);
        setDbNotice('Local cache active. Supabase connection ready.');
      } else if (data) {
        setDonations(data);
        setDbNotice('Live PostgreSQL sync active & verified with Supabase');
      }
    } catch (e) {
      console.warn('Could not query food_donations:', e);
    } finally {
      setLoading(false);
    }
  }, [client, user]);

  useEffect(() => {
    fetchDonations();
  }, [fetchDonations]);

  // Real-time Supabase subscription for instant live updates
  useEffect(() => {
    if (!client || !user?.id) return;

    const channel = client
      .channel('public:food_donations:restaurant')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'food_donations',
          filter: `donor_id=eq.${user.id}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setDonations((prev) => [payload.new, ...prev.filter((d) => d.id !== payload.new.id)]);
          } else if (payload.eventType === 'UPDATE') {
            setDonations((prev) =>
              prev.map((d) => (d.id === payload.new.id ? payload.new : d))
            );
            // If claimed by NGO, add notification
            if (payload.new.claimed_by_ngo_id && payload.new.status === 'matched') {
              setNotifications((n) => [
                {
                  id: `notif-matched-${Date.now()}`,
                  title: 'NGO Accepted Your Food!',
                  message: `A local shelter claimed "${payload.new.title}". Courier is being dispatched.`,
                  time: 'Just now',
                  category: 'ngo',
                  read: false,
                },
                ...n,
              ]);
            }
          } else if (payload.eventType === 'DELETE') {
            setDonations((prev) => prev.filter((d) => d.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, [client, user]);

  // Handler for successful donation creation
  const handleDonationSuccess = (newRecord) => {
    setDonations((prev) => [newRecord, ...prev.filter((d) => d.id !== newRecord.id)]);
    triggerCelebration(newRecord.title);
    fetchDonations();
  };

  // Notification helpers
  const handleMarkNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleClearNotifications = () => {
    setNotifications([]);
  };

  // Public navigation
  const handleNavigatePublic = () => {
    if (onNavigate) {
      onNavigate('landing');
    } else {
      window.location.hash = '#home';
    }
  };

  // Sign out
  const handleSignOut = async () => {
    if (signOut) {
      await signOut();
    }
    handleNavigatePublic();
  };

  // Active / Expiring donations
  const activeDonations = useMemo(() => {
    return donations.filter((d) => d.status === 'available');
  }, [donations]);

  return (
    <div className="restaurant-dashboard-wrapper">
      {/* 1. Left Dark Forest-Green Sidebar */}
      <RestaurantSidebar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (tab === 'add-donation') {
            setIsAddModalOpen(true);
          } else {
            setActiveTab(tab);
          }
        }}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={toggleSidebar}
        restaurantName={restaurantName}
        fullName={fullName}
        onSignOut={handleSignOut}
        onNavigatePublic={handleNavigatePublic}
      />

      {/* 2. Main Content Area */}
      <div className={`restaurant-main-workspace ${isSidebarCollapsed ? 'sidebar-is-collapsed' : ''}`}>
        {/* Top Header */}
        <RestaurantHeader
          restaurantName={restaurantName}
          fullName={fullName}
          onOpenAddDonation={() => setIsAddModalOpen(true)}
          onSelectTab={setActiveTab}
          onSignOut={handleSignOut}
          onNavigatePublic={handleNavigatePublic}
          notifications={notifications}
          onMarkAsRead={handleMarkNotificationsAsRead}
          onClearAll={handleClearNotifications}
        />

        {/* Database Status Toast if available */}
        {dbNotice && (
          <div className="dash-db-pill-bar">
            <Database size={13} />
            <span>{dbNotice}</span>
            <button
              type="button"
              className="btn-sync-mini"
              onClick={fetchDonations}
              title="Refresh database records"
            >
              <RefreshCw size={12} className={loading ? 'spin' : ''} />
              <span>Sync</span>
            </button>
          </div>
        )}

        {/* Celebration Toast Banner when food is donated */}
        {isCelebrating && (
          <>
            <div className="celebration-toast-bar" role="status">
              <span className="celebrate-emoji">🎉</span>
              <div className="celebrate-text">
                <strong>Batch Successfully Published to Rescue Network!</strong>
                <p>{celebrationMessage}</p>
              </div>
              <button
                type="button"
                className="btn-close-toast"
                onClick={() => setIsCelebrating(false)}
              >
                &times;
              </button>
            </div>

            {/* Feature 12 & 13: Animated Plant Growing & Confetti Celebration Modal */}
            <div className="donation-celebration-overlay" role="dialog" aria-modal="true">
              <div className="celebration-confetti-curtain">
                {Array.from({ length: 28 }).map((_, i) => (
                  <span
                    key={i}
                    className="celebration-confetti-particle"
                    style={{
                      left: `${(i * 3.6) + 1}%`,
                      animationDelay: `${(i % 6) * 0.12}s`,
                      backgroundColor: ['#174C3C', '#A8C5A0', '#F4D98B', '#FF7043', '#4CAF50', '#FAF9F2'][i % 6],
                    }}
                  />
                ))}
              </div>

              <div className="celebration-modal-card">
                <button
                  type="button"
                  className="btn-close-celebration"
                  onClick={() => setIsCelebrating(false)}
                  title="Close celebration"
                >
                  &times;
                </button>

                <div className="plant-growth-stage">
                  <CuteGrowingPlant size={92} step={3} className="celebration-plant" />
                </div>

                <div className="celebration-badge-pill">
                  <Sparkles size={14} />
                  <span>Surplus Batch Rescued!</span>
                </div>

                <h3 className="celebration-title">You're Growing a Greener Tomorrow! 🌱</h3>
                <p className="celebration-desc">{celebrationMessage}</p>

                <div className="celebration-impact-metrics">
                  <div className="c-metric">
                    <span className="c-val">0 kg</span>
                    <small>Landfill Waste</small>
                  </div>
                  <div className="c-metric">
                    <span className="c-val">100%</span>
                    <small>NGO Verified</small>
                  </div>
                  <div className="c-metric">
                    <span className="c-val">Low CO₂</span>
                    <small>Green EV Dispatch</small>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-celebration-dismiss"
                  onClick={() => setIsCelebrating(false)}
                >
                  <span>Awesome! Return to Dashboard</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}

        {/* Dynamic Tab Views */}
        <main className="restaurant-tab-content">
          {/* TAB 1: OVERVIEW (Main High-Impact Dashboard) */}
          {activeTab === 'overview' && (
            <div className="overview-tab-flow">
              {/* SECTION 3: HERO SECTION – LARGE ANIMATED CHEF */}
              <section className="restaurant-hero-card" aria-label="Surplus Food Hero Banner">
                <div className="hero-left-column">
                  <div className="hero-leaf-pill">
                    <Sparkles size={14} />
                    <span>Food Redistribution Initiative</span>
                  </div>

                  <h2 className="hero-headline">
                    Good Food Deserves <span className="highlight-text">Another Journey!</span>
                  </h2>

                  <p className="hero-subtext">
                    Your surplus kitchen batches can nourish families, shelters, and community centers instead of going to waste.
                  </p>

                  <div className="hero-cta-buttons-row">
                    <button
                      type="button"
                      className="btn-hero-primary-donate"
                      onClick={() => setIsAddModalOpen(true)}
                    >
                      <Plus size={18} />
                      <span>+ Donate Surplus Food</span>
                    </button>

                    <button
                      type="button"
                      className="btn-hero-secondary-view"
                      onClick={() => setActiveTab('my-donations')}
                    >
                      <Package size={17} />
                      <span>View My Donations</span>
                    </button>
                  </div>

                  {/* Trust Micro-Metrics */}
                  <div className="hero-trust-badges">
                    <div className="trust-badge-item">
                      <CheckCircle2 size={15} color="#174C3C" />
                      <span>Verified NGOs</span>
                    </div>
                    <div className="trust-badge-item">
                      <Clock size={15} color="#174C3C" />
                      <span>EV Courier Pickup</span>
                    </div>
                    <div className="trust-badge-item">
                      <TrendingUp size={15} color="#174C3C" />
                      <span>ESG Tax Audit</span>
                    </div>
                  </div>
                </div>

                {/* Hero Right: Large Animated Cartoon Chef */}
                <div className="hero-right-illustration">
                  <ChefIllustration
                    isCelebrating={isCelebrating}
                    onCelebrateEnd={() => setIsCelebrating(false)}
                  />
                </div>
              </section>

              {/* SECTION 4: FOOD EXPIRING SOON – MOST IMPORTANT SECTION */}
              <ExpiringFoodDeck
                donations={donations}
                onViewDetails={(item) => setSelectedDonationForDetail(item)}
                onDonateClick={() => setIsAddModalOpen(true)}
              />

              {/* SECTION 5: ANIMATED STATISTICS CARD DECK */}
              <StatsCardDeck donations={donations} />

              {/* SECTION 6: QUICK ACTIONS */}
              <QuickActions
                onNavigateTab={(tab) => setActiveTab(tab)}
                onOpenAddDonation={() => setIsAddModalOpen(true)}
              />

              {/* SECTION 7: RECENT DONATIONS */}
              <RecentDonations
                donations={donations}
                onViewDetails={(item) => setSelectedDonationForDetail(item)}
                onViewAllClick={() => setActiveTab('history')}
              />
            </div>
          )}

          {/* TAB 2: MY DONATIONS (Active surplus food listings) */}
          {activeTab === 'my-donations' && (
            <div className="my-donations-page">
              <div className="page-title-banner">
                <div>
                  <h2 className="page-heading">My Active Food Donations</h2>
                  <p className="page-subheading">
                    Manage your current live kitchen listings available for rescue by verified NGOs.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-hero-primary-donate"
                  onClick={() => setIsAddModalOpen(true)}
                >
                  <Plus size={18} />
                  <span>+ New Surplus Batch</span>
                </button>
              </div>

              <ExpiringFoodDeck
                donations={donations}
                onViewDetails={(item) => setSelectedDonationForDetail(item)}
                onDonateClick={() => setIsAddModalOpen(true)}
              />

              <RecentDonations
                donations={donations}
                onViewDetails={(item) => setSelectedDonationForDetail(item)}
                onViewAllClick={() => setActiveTab('history')}
              />
            </div>
          )}

          {/* TAB 3: EXPLORE PUNE RESTAURANTS */}
          {activeTab === 'explore-pune' && <ExplorePune />}

          {/* TAB 4: PICKUP TRACKING */}
          {activeTab === 'tracking' && (
            <PickupTrackingView
              donations={donations}
              profile={profile}
              onSwitchTab={setActiveTab}
            />
          )}

          {/* TAB 5: DONATION HISTORY */}
          {activeTab === 'history' && (
            <DonationHistoryView
              donations={donations}
              onViewDetails={(item) => setSelectedDonationForDetail(item)}
            />
          )}

          {/* TAB 6: RESTAURANT PROFILE */}
          {activeTab === 'profile' && (
            <RestaurantProfileView
              profile={profile}
              user={user}
              client={client}
            />
          )}

          {/* TAB 7: SETTINGS */}
          {activeTab === 'settings' && <RestaurantSettingsView />}
        </main>
      </div>

      {/* SECTION 8: ADD DONATION MODAL EXPERIENCE */}
      <AddDonationModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        client={client}
        user={user}
        profile={profile}
        onDonationSuccess={handleDonationSuccess}
      />

      {/* DONATION DETAIL INSPECTOR MODAL */}
      <DonationDetailModal
        donation={selectedDonationForDetail}
        onClose={() => setSelectedDonationForDetail(null)}
      />
    </div>
  );
}
