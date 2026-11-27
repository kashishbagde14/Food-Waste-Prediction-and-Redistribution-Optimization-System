import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  History,
  CheckCircle2,
  Calendar,
  Building2,
  Search,
  FileText,
  Printer,
  X,
  Sparkles,
  Scale,
  Utensils,
  MapPin,
  ShieldCheck,
  RotateCcw,
  Clock,
  AlertOctagon,
  TrendingUp,
  Leaf,
  Droplets,
  ArrowRight,
  Flame,
  Info
} from 'lucide-react';
import {
  fetchNgoRescueHistory,
  fetchFoodWasteHistory,
  calculateRescueHistoryStats,
  calculateFoodWasteStats,
  calculateRescueComparisonStats
} from '../../lib/deliveryHistoryService';
import { FOOD_CATEGORY_OPTIONS } from '../../lib/ngoProfileService';
import { useCinematicReveal } from '../../lib/useCinematicMotion';
import './NgoRescueHistory.css';

export default function NgoRescueHistory({ client, user, profile }) {
  const containerRef = useCinematicReveal();

  // Active Main Section: 'rescued' (Section A) | 'waste' (Section B)
  const [activeSection, setActiveSection] = useState('rescued');

  // Loading states
  const [loading, setLoading] = useState(true);
  const [historyList, setHistoryList] = useState([]);
  const [wasteList, setWasteList] = useState([]);

  // Time window for Food Waste Section (Default: 12 Hours)
  const [wasteTimeWindow, setWasteTimeWindow] = useState('12h'); // '12h' | '24h' | '7d' | 'all'

  // Section A (Rescued) Filters
  const [rescuedSearchTerm, setRescuedSearchTerm] = useState('');
  const [rescuedCategory, setRescuedCategory] = useState('all');
  const [rescuedDateRange, setRescuedDateRange] = useState('all');
  const [rescuedSortBy, setRescuedSortBy] = useState('newest');

  // Section B (Waste) Filters
  const [wasteSearchTerm, setWasteSearchTerm] = useState('');
  const [wasteCategory, setWasteCategory] = useState('all');
  const [wasteSortBy, setWasteSortBy] = useState('recent_expiry');

  // Modal receipt state
  const [receiptItem, setReceiptItem] = useState(null);

  // Load Rescued History & Expired Food Waste History
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [rescuedData, wastedData] = await Promise.all([
        fetchNgoRescueHistory(client, user),
        fetchFoodWasteHistory(client, wasteTimeWindow),
      ]);
      setHistoryList(rescuedData || []);
      setWasteList(wastedData || []);
    } catch (err) {
      console.warn('loadData note:', err);
    } finally {
      setLoading(false);
    }
  }, [client, user, wasteTimeWindow]);

  useEffect(() => {
    loadData();

    if (!client) return;
    const channel = client
      .channel('ngo-rescue-history-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'food_donations' },
        () => {
          loadData();
        }
      )
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, [loadData, client]);

  // Summary Metrics
  const rescuedStats = useMemo(() => {
    return calculateRescueHistoryStats(historyList);
  }, [historyList]);

  const wasteStats = useMemo(() => {
    return calculateFoodWasteStats(wasteList);
  }, [wasteList]);

  const comparisonStats = useMemo(() => {
    return calculateRescueComparisonStats(historyList, wasteList);
  }, [historyList, wasteList]);

  // Filtered Successfully Rescued Records (Section A)
  const filteredRescuedRecords = useMemo(() => {
    let result = historyList.filter((item) => {
      const s = String(item.final_status || item.status || '').toLowerCase();
      return s === 'delivered' || s === 'completed';
    });

    const now = Date.now();

    if (rescuedSearchTerm.trim()) {
      const q = rescuedSearchTerm.toLowerCase().trim();
      result = result.filter(
        (r) =>
          (r.donor_name && r.donor_name.toLowerCase().includes(q)) ||
          (r.title && r.title.toLowerCase().includes(q)) ||
          (r.food_item && r.food_item.toLowerCase().includes(q)) ||
          (r.category && r.category.toLowerCase().includes(q)) ||
          (r.delivery_code && r.delivery_code.toLowerCase().includes(q))
      );
    }

    if (rescuedCategory !== 'all') {
      result = result.filter(
        (r) => r.category && r.category.toLowerCase().includes(rescuedCategory.toLowerCase())
      );
    }

    if (rescuedDateRange !== 'all') {
      result = result.filter((r) => {
        const dateMs = new Date(r.delivery_completion_date || r.claim_date).getTime();
        const diffDays = (now - dateMs) / (1000 * 3600 * 24);
        if (rescuedDateRange === 'month') {
          const d = new Date(dateMs);
          const curr = new Date();
          return d.getMonth() === curr.getMonth() && d.getFullYear() === curr.getFullYear();
        }
        if (rescuedDateRange === '30days') return diffDays <= 30;
        if (rescuedDateRange === '90days') return diffDays <= 90;
        return true;
      });
    }

    result.sort((a, b) => {
      const dateA = new Date(a.delivery_completion_date || a.claim_date).getTime();
      const dateB = new Date(b.delivery_completion_date || b.claim_date).getTime();
      if (rescuedSortBy === 'newest') return dateB - dateA;
      if (rescuedSortBy === 'oldest') return dateA - dateB;
      if (rescuedSortBy === 'portions') return (b.portions || 0) - (a.portions || 0);
      return 0;
    });

    return result;
  }, [historyList, rescuedSearchTerm, rescuedCategory, rescuedDateRange, rescuedSortBy]);

  // Filtered Food Waste / Missed Opportunity Records (Section B)
  const filteredWasteRecords = useMemo(() => {
    let result = [...wasteList];

    if (wasteSearchTerm.trim()) {
      const q = wasteSearchTerm.toLowerCase().trim();
      result = result.filter(
        (r) =>
          (r.donor_name && r.donor_name.toLowerCase().includes(q)) ||
          (r.title && r.title.toLowerCase().includes(q)) ||
          (r.food_item && r.food_item.toLowerCase().includes(q)) ||
          (r.category && r.category.toLowerCase().includes(q)) ||
          (r.pickup_address && r.pickup_address.toLowerCase().includes(q))
      );
    }

    if (wasteCategory !== 'all') {
      result = result.filter(
        (r) => r.category && r.category.toLowerCase().includes(wasteCategory.toLowerCase())
      );
    }

    result.sort((a, b) => {
      if (wasteSortBy === 'recent_expiry') {
        return (b.expiryMs || 0) - (a.expiryMs || 0);
      }
      if (wasteSortBy === 'highest_quantity') {
        return (b.portions || 0) - (a.portions || 0);
      }
      if (wasteSortBy === 'highest_weight') {
        return (b.weightKg || 0) - (a.weightKg || 0);
      }
      return 0;
    });

    return result;
  }, [wasteList, wasteSearchTerm, wasteCategory, wasteSortBy]);

  const handleClearRescuedFilters = () => {
    setRescuedSearchTerm('');
    setRescuedCategory('all');
    setRescuedDateRange('all');
    setRescuedSortBy('newest');
  };

  const handleClearWasteFilters = () => {
    setWasteSearchTerm('');
    setWasteCategory('all');
    setWasteSortBy('recent_expiry');
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  return (
    <div className="ngo-rescue-history-container" ref={containerRef}>
      {/* 1. TOP HEADER CARD */}
      <div className="history-header-card cinematic-fade-item">
        <div className="history-header-top-row">
          <div>
            <div className="history-title-pill">
              <History size={13} />
              <span>Verified Ledger &bull; Food Rescue &amp; Waste Analytics</span>
            </div>
            <h2 className="history-main-heading">Rescue Impact &amp; Surplus Analytics</h2>
            <p className="history-sub-heading">
              Transparent visibility into surplus food saved through verified distribution, alongside historical tracking of missed rescue opportunities to drive continuous operational improvement.
            </p>
          </div>

          {/* Section Mode Toggle Pills */}
          <div className="history-section-switch">
            <button
              type="button"
              className={`switch-tab-btn ${activeSection === 'rescued' ? 'active' : ''}`}
              onClick={() => setActiveSection('rescued')}
            >
              <CheckCircle2 size={15} />
              <span>Food Successfully Rescued</span>
              <span className="switch-count-badge success">{filteredRescuedRecords.length}</span>
            </button>
            <button
              type="button"
              className={`switch-tab-btn ${activeSection === 'waste' ? 'active' : ''}`}
              onClick={() => setActiveSection('waste')}
            >
              <AlertOctagon size={15} />
              <span>Food Waste / Missed Opportunities</span>
              <span className="switch-count-badge waste">{wasteList.length}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. FEATURE 6 & 7: VISUAL IMPACT COMPARISON BANNER */}
      <div className="history-comparison-card cinematic-fade-item">
        <div className="comparison-header-row">
          <div className="comparison-title-box">
            <TrendingUp size={16} className="text-forest" />
            <h3 className="comparison-title">Surplus Rescue vs. Waste Outcome</h3>
          </div>
          <div className="comparison-estimate-pill">
            <Info size={13} />
            <span>Environmental figures are estimated benchmarks (UN FAO &amp; UNEP)</span>
          </div>
        </div>

        <div className="comparison-metrics-grid">
          {/* Saved */}
          <div className="comparison-metric-box saved">
            <div className="comp-box-header">
              <CheckCircle2 size={16} />
              <span>Food Saved</span>
            </div>
            <div className="comp-big-num">{comparisonStats.foodSavedKg} kg</div>
            <div className="comp-subtext">{comparisonStats.mealsSaved} nutritious meals delivered</div>
            <div className="comp-env-row">
              <div className="env-pill green">
                <Leaf size={12} />
                <span>~{comparisonStats.rescuedEnvironmental.co2AvoidedKg} kg CO₂e avoided</span>
              </div>
              <div className="env-pill green">
                <Droplets size={12} />
                <span>~{comparisonStats.rescuedEnvironmental.waterPreservedLiters.toLocaleString()} L water saved</span>
              </div>
            </div>
          </div>

          {/* Success Rate Dial */}
          <div className="comparison-metric-box rate">
            <div className="comp-box-header">
              <Sparkles size={16} />
              <span>Rescue Success Rate</span>
            </div>
            <div className="comp-big-num highlight">{comparisonStats.rescueSuccessRate}%</div>
            <div className="comp-subtext">
              Calculated as Rescued / (Rescued + Expired Surplus)
            </div>
            <div className="comp-progress-bar-wrap">
              <div
                className="comp-progress-fill"
                style={{ width: `${Math.min(100, Math.max(5, comparisonStats.rescueSuccessRate))}%` }}
              />
            </div>
          </div>

          {/* Waste / Lost */}
          <div className="comparison-metric-box lost">
            <div className="comp-box-header">
              <AlertOctagon size={16} />
              <span>Food Lost ({wasteTimeWindow === '12h' ? 'Last 12 Hours' : wasteTimeWindow === '24h' ? 'Last 24 Hours' : wasteTimeWindow === '7d' ? 'Last 7 Days' : 'All Recorded'})</span>
            </div>
            <div className="comp-big-num">{comparisonStats.foodWastedKg} kg</div>
            <div className="comp-subtext">{comparisonStats.mealsWasted} potential meals expired unrescued</div>
            <div className="comp-env-row">
              <div className="env-pill red">
                <Flame size={12} />
                <span>~{comparisonStats.wastedEnvironmental.potentialCo2EmissionsKg} kg CO₂e footprint</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION A: FOOD SUCCESSFULLY RESCUED                                     */}
      {/* ========================================================================= */}
      {activeSection === 'rescued' && (
        <div className="history-section-wrapper cinematic-fade-item">
          {/* Summary Stats Strip */}
          <div className="history-stats-grid">
            <div className="history-stat-card">
              <div className="hist-stat-icon-wrap rescues">
                <CheckCircle2 size={18} />
              </div>
              <div>
                <span className="hist-stat-num">{rescuedStats.totalCompleted}</span>
                <span className="hist-stat-lbl">Rescues Completed</span>
              </div>
            </div>

            <div className="history-stat-card">
              <div className="hist-stat-icon-wrap meals">
                <Utensils size={18} />
              </div>
              <div>
                <span className="hist-stat-num">{rescuedStats.totalMeals}</span>
                <span className="hist-stat-lbl">Meals Distributed</span>
              </div>
            </div>

            <div className="history-stat-card">
              <div className="hist-stat-icon-wrap weight">
                <Scale size={18} />
              </div>
              <div>
                <span className="hist-stat-num">{rescuedStats.totalWeightKg} kg</span>
                <span className="hist-stat-lbl">Food Rescued (kg)</span>
              </div>
            </div>

            <div className="history-stat-card">
              <div className="hist-stat-icon-wrap restaurants">
                <Building2 size={18} />
              </div>
              <div>
                <span className="hist-stat-num">{rescuedStats.uniqueRestaurantsCount}</span>
                <span className="hist-stat-lbl">Donor Kitchens</span>
              </div>
            </div>

            <div className="history-stat-card">
              <div className="hist-stat-icon-wrap month">
                <Calendar size={18} />
              </div>
              <div>
                <span className="hist-stat-num">{rescuedStats.thisMonthRescues}</span>
                <span className="hist-stat-lbl">This Month</span>
              </div>
            </div>
          </div>

          {/* Section A Filters */}
          <div className="history-toolbar-card">
            <div className="history-search-box">
              <Search size={15} className="search-icon-inside" />
              <input
                type="text"
                value={rescuedSearchTerm}
                onChange={(e) => setRescuedSearchTerm(e.target.value)}
                placeholder="Search rescued donations by restaurant, food title, or claim code..."
                className="history-search-input"
              />
            </div>

            <div className="toolbar-controls-group">
              <select
                value={rescuedCategory}
                onChange={(e) => setRescuedCategory(e.target.value)}
                className="filter-select"
              >
                <option value="all">All Food Categories</option>
                {FOOD_CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={rescuedDateRange}
                onChange={(e) => setRescuedDateRange(e.target.value)}
                className="filter-select"
              >
                <option value="all">All Dates</option>
                <option value="month">This Month</option>
                <option value="30days">Last 30 Days</option>
                <option value="90days">Last 90 Days</option>
              </select>

              <select
                value={rescuedSortBy}
                onChange={(e) => setRescuedSortBy(e.target.value)}
                className="filter-select"
              >
                <option value="newest">Recently Completed First</option>
                <option value="oldest">Oldest First</option>
                <option value="portions">Highest Quantity</option>
              </select>

              {(rescuedSearchTerm || rescuedCategory !== 'all' || rescuedDateRange !== 'all') && (
                <button
                  type="button"
                  className="btn-clear-filters"
                  onClick={handleClearRescuedFilters}
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {/* Rescued Table */}
          {filteredRescuedRecords.length > 0 ? (
            <div className="rescue-ledger-card">
              <div className="ledger-table-wrap">
                <table className="rescue-ledger-table">
                  <thead>
                    <tr>
                      <th>Donor Restaurant</th>
                      <th>Food Surplus Item</th>
                      <th>Quantity Rescued</th>
                      <th>Claim Initiated</th>
                      <th>Completion Date</th>
                      <th>Status</th>
                      <th>Official Receipt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRescuedRecords.map((item) => (
                      <tr key={item.id}>
                        <td className="ledger-restaurant-cell">
                          <strong>{item.donor_name}</strong>
                          <small>{item.pickup_address?.split(',')[1]?.trim() || 'Pune City'}</small>
                        </td>

                        <td className="ledger-food-cell">
                          <strong>{item.title || item.food_item}</strong>
                          <span className="ledger-category-chip">{item.category}</span>
                        </td>

                        <td className="ledger-portion-cell">
                          <strong>{item.portions} {item.unit || 'portions'}</strong>
                          <small>~{item.weight_kg} kg verified</small>
                        </td>

                        <td className="ledger-date-cell">
                          {new Date(item.claim_date).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </td>

                        <td className="ledger-date-cell">
                          {item.delivery_completion_date ? (
                            new Date(item.delivery_completion_date).toLocaleDateString([], {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })
                          ) : (
                            'N/A'
                          )}
                        </td>

                        <td>
                          <span className="history-status-pill success">
                            <CheckCircle2 size={12} />
                            <span>Successfully Rescued</span>
                          </span>
                        </td>

                        <td>
                          <button
                            type="button"
                            className="btn-view-receipt"
                            onClick={() => setReceiptItem(item)}
                          >
                            <FileText size={13} />
                            <span>View Receipt</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* FEATURE 10: CINEMATIC EMPTY STATE FOR RESCUED */
            <div className="cinematic-empty-state-box">
              <div className="empty-state-icon-circle green">
                <CheckCircle2 size={28} />
              </div>
              <h3 className="empty-state-title">Your rescue journey starts here.</h3>
              <p className="empty-state-subtitle">
                Every successful donation will become part of your impact history.
              </p>
              {(rescuedSearchTerm || rescuedCategory !== 'all' || rescuedDateRange !== 'all') && (
                <button
                  type="button"
                  className="btn-empty-reset"
                  onClick={handleClearRescuedFilters}
                >
                  <RotateCcw size={14} />
                  <span>Reset Rescue Filters</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION B: FOOD WASTE / MISSED RESCUE OPPORTUNITIES                       */}
      {/* ========================================================================= */}
      {activeSection === 'waste' && (
        <div className="history-section-wrapper cinematic-fade-item">
          {/* Time Window Selector Pills (Default: Last 12 Hours) */}
          <div className="waste-time-filter-row">
            <span className="filter-row-label">Time Window:</span>
            <div className="waste-time-pills">
              <button
                type="button"
                className={`time-pill ${wasteTimeWindow === '12h' ? 'active' : ''}`}
                onClick={() => setWasteTimeWindow('12h')}
              >
                <span>Last 12 Hours</span>
                <span className="pill-tag default">Default</span>
              </button>
              <button
                type="button"
                className={`time-pill ${wasteTimeWindow === '24h' ? 'active' : ''}`}
                onClick={() => setWasteTimeWindow('24h')}
              >
                Last 24 Hours
              </button>
              <button
                type="button"
                className={`time-pill ${wasteTimeWindow === '7d' ? 'active' : ''}`}
                onClick={() => setWasteTimeWindow('7d')}
              >
                Last 7 Days
              </button>
              <button
                type="button"
                className={`time-pill ${wasteTimeWindow === 'all' ? 'active' : ''}`}
                onClick={() => setWasteTimeWindow('all')}
              >
                All Missed Opportunities
              </button>
            </div>
          </div>

          {/* Waste Statistics Strip */}
          <div className="history-stats-grid">
            <div className="history-stat-card waste-card">
              <div className="hist-stat-icon-wrap waste-expired">
                <Clock size={18} />
              </div>
              <div>
                <span className="hist-stat-num">{wasteStats.totalExpiredDonations}</span>
                <span className="hist-stat-lbl">Expired Batches</span>
              </div>
            </div>

            <div className="history-stat-card waste-card">
              <div className="hist-stat-icon-wrap waste-meals">
                <Utensils size={18} />
              </div>
              <div>
                <span className="hist-stat-num">{wasteStats.totalMealsWasted}</span>
                <span className="hist-stat-lbl">Potential Meals Lost</span>
              </div>
            </div>

            <div className="history-stat-card waste-card">
              <div className="hist-stat-icon-wrap waste-weight">
                <Scale size={18} />
              </div>
              <div>
                <span className="hist-stat-num">{wasteStats.totalWeightKg} kg</span>
                <span className="hist-stat-lbl">Food Waste Impact</span>
              </div>
            </div>

            <div className="history-stat-card waste-card">
              <div className="hist-stat-icon-wrap waste-restaurants">
                <Building2 size={18} />
              </div>
              <div>
                <span className="hist-stat-num">{wasteStats.uniqueRestaurantsCount}</span>
                <span className="hist-stat-lbl">Affected Kitchens</span>
              </div>
            </div>

            <div className="history-stat-card waste-card">
              <div className="hist-stat-icon-wrap waste-co2">
                <Flame size={18} />
              </div>
              <div>
                <span className="hist-stat-num">~{wasteStats.environmentalImpact.potentialCo2EmissionsKg} kg</span>
                <span className="hist-stat-lbl">Est. CO₂e Footprint</span>
              </div>
            </div>
          </div>

          {/* Section B Toolbar */}
          <div className="history-toolbar-card">
            <div className="history-search-box">
              <Search size={15} className="search-icon-inside" />
              <input
                type="text"
                value={wasteSearchTerm}
                onChange={(e) => setWasteSearchTerm(e.target.value)}
                placeholder="Search missed opportunities by restaurant, food item, or locality..."
                className="history-search-input"
              />
            </div>

            <div className="toolbar-controls-group">
              <select
                value={wasteCategory}
                onChange={(e) => setWasteCategory(e.target.value)}
                className="filter-select"
              >
                <option value="all">All Food Categories</option>
                {FOOD_CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={wasteSortBy}
                onChange={(e) => setWasteSortBy(e.target.value)}
                className="filter-select"
              >
                <option value="recent_expiry">Most Recently Expired</option>
                <option value="highest_quantity">Highest Portions Lost</option>
                <option value="highest_weight">Highest Estimated Weight</option>
              </select>

              {(wasteSearchTerm || wasteCategory !== 'all') && (
                <button
                  type="button"
                  className="btn-clear-filters"
                  onClick={handleClearWasteFilters}
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {/* Missed Opportunity Cards Grid */}
          {filteredWasteRecords.length > 0 ? (
            <div className="waste-opportunity-cards-grid">
              {filteredWasteRecords.map((item) => (
                <div key={item.id} className="waste-opportunity-card">
                  <div className="waste-card-top-bar">
                    <span className="waste-badge-pill">
                      <AlertOctagon size={12} />
                      <span>Missed Rescue Opportunity</span>
                    </span>
                    <span className="waste-time-ago-badge">
                      Expired {item.formattedTimeAgo || 'recently'}
                    </span>
                  </div>

                  <div className="waste-card-body">
                    <h4 className="waste-card-food-title">
                      {item.title || item.food_item}
                    </h4>

                    <div className="waste-card-meta-line">
                      <Building2 size={14} className="text-muted" />
                      <strong>{item.donor_name}</strong>
                    </div>

                    <div className="waste-card-meta-line location">
                      <MapPin size={13} className="text-muted" />
                      <span>{item.pickup_address || 'Central Pune Kitchen'}</span>
                    </div>

                    <div className="waste-metrics-pill-row">
                      <span className="waste-pill-metric">
                        <Utensils size={13} />
                        <strong>{item.portions} {item.unit || 'portions'}</strong>
                      </span>
                      <span className="waste-pill-metric">
                        <Scale size={13} />
                        <span>~{item.weightKg} kg</span>
                      </span>
                      <span className="waste-pill-metric category">
                        {item.category || 'Surplus'}
                      </span>
                    </div>

                    <div className="waste-impact-quote-box">
                      <p>
                        <strong>{item.portions} portions</strong> potentially available for community support.
                      </p>
                      <small>
                        Estimated food waste: <strong>{item.weightKg} kg</strong> &bull; Embedded carbon: ~{item.wasteImpact?.potentialCo2EmissionsKg || Math.round(item.weightKg * 2.5)} kg CO₂e
                      </small>
                    </div>

                    <div className="waste-expiry-footer-info">
                      <div className="expiry-date-tag">
                        <span>Original Expiry:</span>
                        <strong>{item.available_until ? new Date(item.available_until).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Standard Window'}</strong>
                      </div>
                      <div className="waste-non-claimable-notice">
                        Expired &bull; Not Claimable
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* FEATURE 10: CINEMATIC EMPTY STATE FOR FOOD WASTE */
            <div className="cinematic-empty-state-box">
              <div className="empty-state-icon-circle amber">
                <Sparkles size={28} />
              </div>
              <h3 className="empty-state-title">
                {wasteTimeWindow === '12h'
                  ? 'No missed rescue opportunities in the last 12 hours.'
                  : `No missed rescue opportunities found for the selected time window.`}
              </h3>
              <p className="empty-state-subtitle">
                Your network is making a difference. Active donations rescued before expiry preserve vital nutritional and ecological resources.
              </p>
              {(wasteSearchTerm || wasteCategory !== 'all') && (
                <button
                  type="button"
                  className="btn-empty-reset"
                  onClick={handleClearWasteFilters}
                >
                  <RotateCcw size={14} />
                  <span>Reset Waste Filters</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* RECEIPT MODAL */}
      {receiptItem && (
        <div className="ngo-modal-backdrop" onClick={() => setReceiptItem(null)}>
          <div
            className="ngo-modal-window receipt-modal-window"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ngo-modal-head">
              <div className="modal-head-title">
                <FileText size={18} className="sparkle-gold" />
                <h3>Official Rescue Receipt</h3>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setReceiptItem(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="ngo-modal-body">
              <div className="receipt-certificate-sheet">
                <div className="receipt-cert-header">
                  <div>
                    <h3 className="cert-brand-title">
                      Feed<span>Forward</span> Pune
                    </h3>
                    <p className="cert-doc-type">
                      Surplus Food Rescue &bull; Official Donation Certificate
                    </p>
                  </div>
                  <div className="cert-code-stamp">
                    <span>Receipt Code:</span>
                    <strong>{receiptItem.delivery_code}</strong>
                  </div>
                </div>

                <div className="cert-parties-grid">
                  <div className="party-col">
                    <small>Donor Establishment</small>
                    <strong>{receiptItem.donor_name}</strong>
                    <p>{receiptItem.pickup_address}</p>
                    <p style={{ color: '#2E7D32', fontWeight: 600 }}>Certified Commercial Kitchen</p>
                  </div>

                  <div className="party-col">
                    <small>Recipient Organization</small>
                    <strong>{profile?.organization_name || 'Hope Harbor Community Shelter'}</strong>
                    <p>{receiptItem.destination_address}</p>
                    <p style={{ color: '#174C3C', fontWeight: 600 }}>Registered Charitable Shelter</p>
                  </div>
                </div>

                <table className="cert-items-table">
                  <thead>
                    <tr>
                      <th>Food Batch Description</th>
                      <th>Category</th>
                      <th>Quantity</th>
                      <th>Estimated Weight</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <strong>{receiptItem.title || receiptItem.food_item}</strong>
                      </td>
                      <td>{receiptItem.category}</td>
                      <td>
                        <strong>{receiptItem.portions} {receiptItem.unit || 'portions'}</strong>
                      </td>
                      <td>~{receiptItem.weight_kg} kg</td>
                    </tr>
                  </tbody>
                </table>

                <div className="claim-modal-summary" style={{ padding: '12px 14px' }}>
                  <div className="claim-summary-row">
                    <span>Claim Initiated Date:</span>
                    <strong>{new Date(receiptItem.claim_date).toLocaleString()}</strong>
                  </div>
                  <div className="claim-summary-row">
                    <span>Delivery Completion:</span>
                    <strong>{new Date(receiptItem.delivery_completion_date).toLocaleString()}</strong>
                  </div>
                  <div className="claim-summary-row">
                    <span>Transport Courier:</span>
                    <strong>{receiptItem.courier_name}</strong>
                  </div>
                </div>

                <div className="cert-impact-footer">
                  <div className="cert-stamp-badge">
                    <ShieldCheck size={14} />
                    <span>FSSAI Hygiene Verified</span>
                  </div>
                  <span>Beneficiaries Served: {receiptItem.beneficiaries_served || receiptItem.portions} Meals</span>
                </div>
              </div>

              <div className="match-modal-footer">
                <button
                  type="button"
                  className="btn-ngo-secondary"
                  onClick={() => setReceiptItem(null)}
                >
                  Close
                </button>
                <button
                  type="button"
                  className="btn-ngo-primary"
                  onClick={handlePrintReceipt}
                >
                  <Printer size={15} />
                  <span>Print Official Certificate</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
