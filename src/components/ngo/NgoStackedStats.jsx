import React, { useState, useEffect, useCallback } from 'react';
import {
  ShoppingBag,
  HeartHandshake,
  Building2,
  Clock,
  Users,
  TrendingUp,
  X,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  PieChart,
  ArrowUpRight,
  MapPin
} from 'lucide-react';
import { useCinematicReveal } from '../../lib/useCinematicMotion';

// Animated count-up hook
function useCountUp(targetNumber, duration = 1000) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const end = parseInt(targetNumber, 10) || 0;
    if (end === 0) {
      setCount(0);
      return;
    }

    const startTime = performance.now();
    let frameId;

    const updateCount = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out expo
      const eased = 1 - Math.pow(2, -10 * progress);
      setCount(Math.floor(eased * end));

      if (progress < 1) {
        frameId = requestAnimationFrame(updateCount);
      } else {
        setCount(end);
      }
    };

    frameId = requestAnimationFrame(updateCount);
    return () => cancelAnimationFrame(frameId);
  }, [targetNumber, duration]);

  return count;
}

/**
 * Builds dynamic stats cards from real database aggregates.
 * All values are derived from actual Supabase query results.
 */
function buildStatsData({ totalDonations, totalWeightKg, ngoCount, activeDonations, totalPortions }) {
  return [
    {
      id: 'total-donations',
      index: 0,
      title: 'Total Donations',
      rawValue: totalDonations,
      displaySuffix: '',
      unit: 'Batches Logged',
      trend: totalDonations > 0 ? 'From your rescue history' : 'No rescues yet',
      subtitle: 'Surplus meal batches successfully claimed and delivered',
      icon: ShoppingBag,
      colorTheme: 'forest',
      deepStats: {
        subheading: 'Your Rescue Activity',
        metrics: totalDonations > 0
          ? [{ label: 'Total Completed Rescues', value: `${totalDonations} batches`, pct: '100%' }]
          : [{ label: 'No completed rescues yet', value: '—', pct: '—' }],
        highlight: totalDonations > 0
          ? `${totalDonations} donation batches rescued and distributed.`
          : 'Complete your first rescue to see detailed metrics.',
        speedStat: totalDonations > 0
          ? `✓ ${totalDonations} successful deliveries recorded`
          : '📋 Claim your first donation to get started',
      },
    },
    {
      id: 'food-distributed',
      index: 1,
      title: 'Food Distributed',
      rawValue: Math.round(totalWeightKg),
      displaySuffix: ' kg',
      unit: totalPortions > 0 ? `~${totalPortions.toLocaleString()} Meals Served` : 'No deliveries yet',
      trend: totalWeightKg > 0 ? 'From completed deliveries' : 'Awaiting your first rescue',
      subtitle: 'Nutritious meals delivered directly to community members',
      icon: HeartHandshake,
      colorTheme: 'sage',
      deepStats: {
        subheading: 'Food Redistribution Impact',
        metrics: totalWeightKg > 0
          ? [
              { label: 'Total Weight Rescued', value: `${Math.round(totalWeightKg)} kg`, pct: '100%' },
              { label: 'Estimated Meals', value: `~${totalPortions}`, pct: `~${Math.round(totalPortions / Math.max(totalWeightKg, 1) * 0.35 * 100)}%` },
            ]
          : [{ label: 'No food distributed yet', value: '—', pct: '—' }],
        highlight: totalWeightKg > 0
          ? `${Math.round(totalWeightKg)} kg of food rescued, equalling approximately ${totalPortions} meals.`
          : 'Your impact will appear here after your first successful rescue.',
        speedStat: totalWeightKg > 0
          ? `🌱 Estimated CO₂ saved: ~${Math.round(totalWeightKg * 2.5)} kg`
          : '🌱 Every rescue reduces food waste and carbon emissions',
      },
    },
    {
      id: 'ngos-connected',
      index: 2,
      title: 'NGOs in Network',
      rawValue: ngoCount,
      displaySuffix: ' Centers',
      unit: 'Registered Partners',
      trend: ngoCount > 0 ? 'Active in Pune grid' : 'Growing network',
      subtitle: 'Verified partner organizations in the relief network',
      icon: Building2,
      colorTheme: 'cream-gold',
      deepStats: {
        subheading: 'Relief Partner Network',
        metrics: ngoCount > 0
          ? [{ label: 'Registered NGO Partners', value: `${ngoCount} Centers`, pct: '100%' }]
          : [{ label: 'Network is building', value: '—', pct: '—' }],
        highlight: ngoCount > 0
          ? `${ngoCount} verified NGO centers registered in the FeedForward network.`
          : 'NGOs are joining the network — check back soon.',
        speedStat: ngoCount > 0
          ? `🤝 ${ngoCount} centers ready for real-time dispatch`
          : '🤝 Be one of the first NGOs to join',
      },
    },
    {
      id: 'active-donations',
      index: 3,
      title: 'Active Donations',
      rawValue: activeDonations,
      displaySuffix: ' Available',
      unit: activeDonations > 0 ? 'Ready for Claiming' : 'None right now',
      trend: activeDonations > 0 ? 'Live from Supabase' : 'Check back soon',
      subtitle: 'Fresh surplus batches currently ready for immediate claim',
      icon: Clock,
      colorTheme: 'alert-amber',
      deepStats: {
        subheading: 'Real-Time Surplus Availability',
        metrics: activeDonations > 0
          ? [{ label: 'Available Donations', value: `${activeDonations} batches`, pct: '100%' }]
          : [{ label: 'No active donations', value: '—', pct: '—' }],
        highlight: activeDonations > 0
          ? `${activeDonations} donation batches are available for claiming right now.`
          : 'No donations are currently available. Restaurants will post when they have surplus.',
        speedStat: activeDonations > 0
          ? `🔴 ${activeDonations} batch${activeDonations > 1 ? 'es' : ''} ready — claim before expiry`
          : '📋 Visit Smart Matching when new donations appear',
      },
    },
    {
      id: 'lives-impacted',
      index: 4,
      title: 'Lives Impacted',
      rawValue: totalPortions,
      displaySuffix: '+',
      unit: 'People Served',
      trend: totalPortions > 0 ? 'From your rescues' : 'Start rescuing today',
      subtitle: 'Community members served through your food rescue efforts',
      icon: Users,
      colorTheme: 'coral',
      deepStats: {
        subheading: 'Community Impact',
        metrics: totalPortions > 0
          ? [{ label: 'Total Meals Served', value: totalPortions.toLocaleString(), pct: '100%' }]
          : [{ label: 'No meals served yet', value: '—', pct: '—' }],
        highlight: totalPortions > 0
          ? `${totalPortions.toLocaleString()} meals served through ${totalDonations} successful rescues.`
          : 'Your community impact begins with your first rescue.',
        speedStat: totalPortions > 0
          ? `✨ ${totalPortions.toLocaleString()} people nourished`
          : '✨ Every meal rescued makes a difference',
      },
    },
  ];
}

export default function NgoStackedStats({ client, user, liveDonationCount = 0 }) {
  const [activeCardId, setActiveCardId] = useState(null);
  const [statsData, setStatsData] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);

  // Cinematic reveal for the stacked deck
  const deckRef = useCinematicReveal({ selector: '.stacked-card-item', stagger: 0.1, duration: 0.95, y: 22 });

  // Fetch real stats from Supabase
  const loadStats = useCallback(async () => {
    setLoadingStats(true);
    let totalDonations = 0;
    let totalWeightKg = 0;
    let totalPortions = 0;
    let ngoCount = 0;

    if (client && user?.id) {
      try {
        // Count completed rescues for this NGO
        const { data: historyData } = await client
          .from('food_donations')
          .select('portions, weight_kg, status')
          .eq('claimed_by_ngo_id', user.id)
          .in('status', ['delivered', 'completed', 'collected']);

        if (historyData) {
          totalDonations = historyData.length;
          historyData.forEach((d) => {
            const portions = Number(d.portions) || 0;
            totalPortions += portions;
            const kg = d.weight_kg
              ? Number(String(d.weight_kg).replace(/[^0-9.]/g, ''))
              : Math.round(portions * 0.35);
            totalWeightKg += kg;
          });
        }
      } catch (e) {
        console.warn('NgoStackedStats history fetch:', e);
      }

      try {
        // Count total registered NGOs
        const { count } = await client
          .from('ngos')
          .select('id', { count: 'exact', head: true });
        ngoCount = count || 0;
      } catch (e) {
        console.warn('NgoStackedStats ngo count fetch:', e);
      }
    }

    setStatsData(buildStatsData({
      totalDonations,
      totalWeightKg: Math.round(totalWeightKg * 10) / 10,
      ngoCount,
      activeDonations: liveDonationCount,
      totalPortions,
    }));
    setLoadingStats(false);
  }, [client, user, liveDonationCount]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  // If live donations count from Supabase is present, reflect it dynamically
  const displayedCards = (statsData || []).map((card) => {
    if (card.id === 'active-donations') {
      return { ...card, rawValue: liveDonationCount };
    }
    return card;
  });

  const activeCard = displayedCards.find((c) => c.id === activeCardId);

  const handleCardClick = (id) => {
    if (activeCardId === id) {
      setActiveCardId(null);
    } else {
      setActiveCardId(id);
    }
  };

  const handleCloseExpanded = (e) => {
    e.stopPropagation();
    setActiveCardId(null);
  };

  return (
    <div className="ngo-stacked-stats-section" aria-label="Interactive Stacked Statistics Deck">
      {loadingStats && (
        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-forest-green, #174C3C)', opacity: 0.5, fontSize: '0.9rem' }}>
          Loading your impact data…
        </div>
      )}
      {!loadingStats && (
      <>
      <div className="stacked-stats-header">
        <div>
          <div className="section-pill-tag">
            <Sparkles size={14} />
            <span>Interactive Impact Stack</span>
          </div>
          <h2 className="stacked-section-title">Pune Relief Network Analytics</h2>
          <p className="stacked-section-subtitle">
            Click any stacked card below to expand in-depth distribution insights, beneficiary demographics, and live grid metrics.
          </p>
        </div>

        {activeCardId && (
          <button
            type="button"
            className="btn-close-stack-pill"
            onClick={() => setActiveCardId(null)}
          >
            <X size={14} />
            <span>Close to Stack Deck</span>
          </button>
        )}
      </div>

      {/* 
        STACKED DECK WRAPPER:
        When a card is active, it smoothly expands into an elevated spring modal/panel,
        while the other cards remain accessible in a docked quick-switch ribbon.
      */}
      <div className={`stacked-deck-container ${activeCardId ? 'has-active-card' : ''}`} ref={deckRef}>
        {displayedCards.map((card, idx) => {
          const isSelected = activeCardId === card.id;
          const Icon = card.icon;

          return (
            <div
              key={card.id}
              className={`stacked-card-item ${card.colorTheme} ${isSelected ? 'is-selected' : ''}`}
              style={{
                '--stack-index': idx,
                zIndex: isSelected ? 40 : 10 + (displayedCards.length - idx),
              }}
              onClick={() => handleCardClick(card.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  handleCardClick(card.id);
                }
              }}
              aria-expanded={isSelected}
            >
              {/* Card Ambient Glow */}
              <div className="stacked-card-glow" />

              {/* Top Row: Title & Icon */}
              <div className="stacked-card-head">
                <div className="head-text-group">
                  <span className="stacked-card-label">{card.title}</span>
                  <span className="stacked-card-unit">{card.unit}</span>
                </div>
                <div className="stacked-icon-box">
                  <Icon size={20} />
                </div>
              </div>

              {/* Main Number Row */}
              <div className="stacked-card-number-row">
                <div className="main-stat-number">
                  <span>{card.rawValue.toLocaleString()}</span>
                  <small className="stat-suffix">{card.displaySuffix}</small>
                </div>

                <div className="stat-trend-chip">
                  <TrendingUp size={12} />
                  <span>{card.trend}</span>
                </div>
              </div>

              {/* Subtitle */}
              <p className="stacked-card-subtitle">{card.subtitle}</p>

              {/* Peek Action Cue */}
              <div className="stacked-card-footer-action">
                <span>{isSelected ? 'Click to collapse back' : 'Tap to expand deep metrics'}</span>
                <ChevronRight size={14} className="action-arrow" />
              </div>
            </div>
          );
        })}
      </div>

      {/* EXPANDED VIEW MODAL / PANEL WITH SPRING ANIMATION */}
      {activeCard && (
        <div className="expanded-deep-card-view animate-spring-in">
          <div className="expanded-card-header">
            <div className="expanded-header-info">
              <div className={`expanded-icon-pill ${activeCard.colorTheme}`}>
                <activeCard.icon size={22} />
              </div>
              <div>
                <div className="expanded-top-tag">
                  <span>Detailed Analytical Breakdown</span>
                  <span className="tag-bullet">&bull;</span>
                  <span>{activeCard.unit}</span>
                </div>
                <h3 className="expanded-title">
                  {activeCard.title}: {activeCard.rawValue.toLocaleString()}{activeCard.displaySuffix}
                </h3>
              </div>
            </div>

            <button
              type="button"
              className="btn-close-expanded"
              onClick={handleCloseExpanded}
              title="Return to Stacked Deck"
              aria-label="Close expanded view"
            >
              <X size={18} />
            </button>
          </div>

          <div className="expanded-card-body">
            <div className="deep-metric-left-col">
              <span className="breakdown-subheading">{activeCard.deepStats.subheading}</span>
              
              <div className="deep-metrics-grid">
                {activeCard.deepStats.metrics.map((m) => (
                  <div key={m.label} className="deep-metric-item">
                    <div className="metric-item-labels">
                      <span className="metric-label">{m.label}</span>
                      <strong className="metric-val">{m.value}</strong>
                    </div>
                    <div className="metric-progress-track">
                      <div
                        className="metric-progress-fill"
                        style={{ width: m.pct }}
                      />
                    </div>
                    <span className="metric-pct">{m.pct} of total</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="deep-metric-right-col">
              <div className="deep-highlight-box">
                <ShieldCheck size={20} className="highlight-icon" />
                <div>
                  <strong>FeedForward Quality &amp; Impact</strong>
                  <p>{activeCard.deepStats.highlight}</p>
                </div>
              </div>

              <div className="deep-speed-box">
                <CheckCircle2 size={18} className="speed-icon" />
                <span>{activeCard.deepStats.speedStat}</span>
              </div>

              <div className="deep-action-row">
                <button
                  type="button"
                  className="btn-deep-action"
                  onClick={handleCloseExpanded}
                >
                  <span>Close &amp; Return to Deck</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
}
