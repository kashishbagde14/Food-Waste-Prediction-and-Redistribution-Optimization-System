import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  Calendar,
  Scale,
  Utensils,
  CheckCircle2,
  Leaf,
  Building2,
  HeartHandshake,
  TrendingUp,
  RefreshCw,
  PieChart,
  Filter,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import {
  MONTH_FULL_NAMES,
  computeMonthlyRescueAnalytics,
} from '../../lib/adminAnalyticsService';
import './MonthlyRescueAnalytics.css';

const CHART_METRICS = [
  { key: 'foodSavedKg', label: 'Food Saved (kg)', unit: 'kg' },
  { key: 'mealsRescued', label: 'Meals Rescued', unit: 'meals' },
  { key: 'successfulDonations', label: 'Donations', unit: 'batches' },
];

const CATEGORY_COLORS = ['#174C3C', '#588B5B', '#F4D98B', '#A8C5A0', '#E76F51', '#3B82F6'];

export default function MonthlyRescueAnalytics({
  rawData,
  loading = false,
  onRefresh,
  isConfigured = true,
}) {
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState('all'); // 'all' or 0..11
  const [chartMetric, setChartMetric] = useState('foodSavedKg');
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState(null);
  const [showAllMonthsTable, setShowAllMonthsTable] = useState(false);

  const analytics = useMemo(
    () =>
      computeMonthlyRescueAnalytics(rawData, {
        year: selectedYear,
        month: selectedMonth,
      }),
    [rawData, selectedYear, selectedMonth]
  );

  const {
    availableYears,
    summary,
    monthlySeries,
    topRestaurants,
    topNgos,
    unattributedNgoCount,
    categoryBreakdown,
  } = analytics;

  // Ensure selectedYear remains valid if data loads with historical years
  const activeMetricMeta =
    CHART_METRICS.find((m) => m.key === chartMetric) || CHART_METRICS[0];

  const maxChartValue = useMemo(() => {
    const vals = monthlySeries.map((m) => Number(m[chartMetric]) || 0);
    const max = Math.max(...vals, 0);
    return max > 0 ? max : 10;
  }, [monthlySeries, chartMetric]);

  const yAxisTicks = useMemo(() => {
    const steps = 4;
    return Array.from({ length: steps + 1 }, (_, i) => {
      const val = (maxChartValue / steps) * (steps - i);
      return chartMetric === 'foodSavedKg'
        ? (val >= 10 ? Math.round(val) : Number(val.toFixed(1)))
        : Math.round(val);
    });
  }, [maxChartValue, chartMetric]);

  const periodLabel = useMemo(() => {
    const yearTxt = selectedYear === 'all' ? 'All Years' : String(selectedYear);
    if (selectedMonth === 'all') return yearTxt;
    return `${MONTH_FULL_NAMES[Number(selectedMonth)]} ${yearTxt}`;
  }, [selectedYear, selectedMonth]);

  const handleBarClick = (monthIdx) => {
    setSelectedMonth((prev) => (prev === monthIdx ? 'all' : monthIdx));
  };

  // Interactive SVG Donut geometry for category share
  const categoryDonutSegments = useMemo(() => {
    if (categoryBreakdown.length === 0 || summary.totalFoodSavedKg <= 0) return [];
    const radius = 52;
    const circumference = 2 * Math.PI * radius;

    return categoryBreakdown.reduce(
      (acc, cat, index) => {
        const fraction = cat.foodSavedKg / summary.totalFoodSavedKg;
        const dashLength = fraction * circumference;
        const dashOffset = -acc.cumulative * circumference;
        acc.segments.push({
          ...cat,
          color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
          dashArray: `${dashLength} ${circumference}`,
          dashOffset,
        });
        return {
          cumulative: acc.cumulative + fraction,
          segments: acc.segments,
        };
      },
      { cumulative: 0, segments: [] }
    ).segments;
  }, [categoryBreakdown, summary.totalFoodSavedKg]);

  const displayedMonthsRows = useMemo(() => {
    if (showAllMonthsTable) return monthlySeries;
    const nonZero = monthlySeries.filter(
      (m) =>
        m.successfulDonations > 0 ||
        (selectedMonth !== 'all' && m.monthIndex === Number(selectedMonth))
    );
    return nonZero.length > 0 ? nonZero : monthlySeries;
  }, [monthlySeries, showAllMonthsTable, selectedMonth]);

  const hoveredMonth =
    hoveredMonthIdx !== null ? monthlySeries[hoveredMonthIdx] : null;

  return (
    <section
      className="monthly-analytics-wrapper"
      aria-label="Monthly Food Rescue Analytics"
    >
      {/* Section Header + Filters */}
      <div className="dash-section-card analytics-header-card">
        <div className="analytics-top-bar">
          <div>
            <div className="analytics-badge-pill">
              <BarChart3 size={14} />
              <span>Monthly Food Rescue Analytics &bull; Completed Deliveries Only</span>
            </div>
            <h2 className="analytics-section-title">
              Food Rescue Performance ({periodLabel})
            </h2>
            <p className="analytics-section-subtitle">
              Real-time metrics calculated strictly from successfully completed donations (
              <code>delivered</code>, <code>completed</code>, <code>collected</code>) in Supabase.
            </p>
          </div>

          <div className="analytics-filters-bar">
            <div className="analytics-filter-field">
              <label htmlFor="analytics-year-select">
                <Calendar size={14} />
                <span>Year</span>
              </label>
              <select
                id="analytics-year-select"
                value={selectedYear}
                onChange={(e) =>
                  setSelectedYear(
                    e.target.value === 'all' ? 'all' : Number(e.target.value)
                  )
                }
              >
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
                <option value="all">All Years</option>
              </select>
            </div>

            <div className="analytics-filter-field">
              <label htmlFor="analytics-month-select">
                <Filter size={14} />
                <span>Month</span>
              </label>
              <select
                id="analytics-month-select"
                value={selectedMonth}
                onChange={(e) =>
                  setSelectedMonth(
                    e.target.value === 'all' ? 'all' : Number(e.target.value)
                  )
                }
              >
                <option value="all">All Months</option>
                {MONTH_FULL_NAMES.map((name, idx) => (
                  <option key={name} value={idx}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            {selectedMonth !== 'all' && (
              <button
                type="button"
                className="btn-clear-month-filter"
                onClick={() => setSelectedMonth('all')}
              >
                Full Year
              </button>
            )}

            {onRefresh && (
              <button
                type="button"
                className="btn-inspect-small analytics-refresh-btn"
                onClick={onRefresh}
                disabled={loading}
                title="Refresh analytics from Supabase"
              >
                <RefreshCw size={14} className={loading ? 'spin' : ''} />
                <span>{loading ? 'Syncing...' : 'Refresh'}</span>
              </button>
            )}
          </div>
        </div>

        {!isConfigured && (
          <div className="analytics-notice-banner warning">
            <AlertCircle size={16} />
            <span>
              Supabase environment credentials are not configured. Connect Supabase to view live database analytics.
            </span>
          </div>
        )}

        {rawData?.error && (
          <div className="analytics-notice-banner warning">
            <AlertCircle size={16} />
            <span>
              Supabase query notice: {rawData.error}
            </span>
          </div>
        )}

        {/* 4 Summary Cards */}
        <div className="analytics-kpi-grid">
          <div className="analytics-kpi-card kpi-food-saved">
            <div className="analytics-kpi-icon forest-bg">
              <Scale size={22} />
            </div>
            <div className="analytics-kpi-body">
              <span className="analytics-kpi-label">Total Food Saved</span>
              <strong className="analytics-kpi-val">
                {summary.totalFoodSavedKg.toLocaleString()} kg
              </strong>
              <span className="analytics-kpi-sub">
                {summary.successfulDonations > 0
                  ? `Avg ${summary.avgKgPerDonation} kg per completed donation`
                  : `No completed rescue weight in ${periodLabel}`}
              </span>
            </div>
          </div>

          <div className="analytics-kpi-card kpi-meals">
            <div className="analytics-kpi-icon sage-bg">
              <Utensils size={22} />
            </div>
            <div className="analytics-kpi-body">
              <span className="analytics-kpi-label">Total Meals Rescued</span>
              <strong className="analytics-kpi-val">
                {summary.totalMealsRescued.toLocaleString()}
              </strong>
              <span className="analytics-kpi-sub">
                ~{summary.waterSavedLiters.toLocaleString()} L agricultural water conserved
              </span>
            </div>
          </div>

          <div className="analytics-kpi-card kpi-donations">
            <div className="analytics-kpi-icon yellow-bg">
              <CheckCircle2 size={22} />
            </div>
            <div className="analytics-kpi-body">
              <span className="analytics-kpi-label">Successful Donations</span>
              <strong className="analytics-kpi-val">
                {summary.successfulDonations.toLocaleString()}
              </strong>
              <span className="analytics-kpi-sub">
                {summary.totalLoggedInPeriod > 0
                  ? `${summary.completionRatePct}% of ${summary.totalLoggedInPeriod} logged in ${periodLabel}`
                  : `0 logged donations in ${periodLabel}`}
              </span>
            </div>
          </div>

          <div className="analytics-kpi-card kpi-waste-prevented">
            <div className="analytics-kpi-icon eco-bg">
              <Leaf size={22} />
            </div>
            <div className="analytics-kpi-body">
              <span className="analytics-kpi-label">Food Waste Prevented</span>
              <strong className="analytics-kpi-val">
                {summary.co2PreventedKg.toLocaleString()} kg CO₂e
              </strong>
              <span className="analytics-kpi-sub">
                {summary.foodWastePreventedKg.toLocaleString()} kg diverted from landfill
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Month-Wise Interactive Bar Chart + Category Breakdown */}
      <div className="analytics-charts-grid">
        {/* Month-wise Bar Chart */}
        <div className="dash-section-card analytics-chart-card">
          <div className="dash-card-header">
            <div>
              <h3>
                Month-Wise Comparison ({selectedYear === 'all' ? 'All Years' : selectedYear})
              </h3>
              <p className="analytics-card-caption">
                Click any month bar to filter summary cards &amp; partner leaderboards.
              </p>
            </div>

            <div className="filter-pill-group">
              {CHART_METRICS.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  className={`filter-btn ${chartMetric === m.key ? 'active' : ''}`}
                  onClick={() => setChartMetric(m.key)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Bar Chart Canvas */}
          <div className="monthly-bar-chart-wrap">
            {hoveredMonth && (
              <div className="chart-hover-tooltip" role="status">
                <div className="tooltip-title">{hoveredMonth.fullLabel}</div>
                <div className="tooltip-row">
                  <span>Food Saved:</span>
                  <strong>{hoveredMonth.foodSavedKg.toLocaleString()} kg</strong>
                </div>
                <div className="tooltip-row">
                  <span>Meals Rescued:</span>
                  <strong>{hoveredMonth.mealsRescued.toLocaleString()}</strong>
                </div>
                <div className="tooltip-row">
                  <span>Successful Donations:</span>
                  <strong>{hoveredMonth.successfulDonations}</strong>
                </div>
                <div className="tooltip-row">
                  <span>CO₂e Prevented:</span>
                  <strong>{hoveredMonth.co2PreventedKg.toLocaleString()} kg</strong>
                </div>
              </div>
            )}

            <div className="bar-chart-grid-area">
              {/* Y-Axis */}
              <div className="bar-chart-yaxis" aria-hidden="true">
                {yAxisTicks.map((tick, idx) => (
                  <span key={idx} className="yaxis-tick-label">
                    {tick}
                    {idx === 0 ? ` ${activeMetricMeta.unit}` : ''}
                  </span>
                ))}
              </div>

              {/* Bars Area */}
              <div className="bar-chart-plot">
                <div className="bar-chart-gridlines" aria-hidden="true">
                  {yAxisTicks.map((_, idx) => (
                    <div key={idx} className="chart-gridline" />
                  ))}
                </div>

                <div className="bar-columns-row">
                  {monthlySeries.map((item) => {
                    const value = Number(item[chartMetric]) || 0;
                    const heightPct =
                      maxChartValue > 0 ? Math.min(100, (value / maxChartValue) * 100) : 0;
                    const isSelected = selectedMonth === item.monthIndex;
                    const isDimmed =
                      selectedMonth !== 'all' && selectedMonth !== item.monthIndex;

                    return (
                      <button
                        key={item.label}
                        type="button"
                        className={`bar-column-btn ${isSelected ? 'is-selected' : ''} ${
                          isDimmed ? 'is-dimmed' : ''
                        }`}
                        onClick={() => handleBarClick(item.monthIndex)}
                        onMouseEnter={() => setHoveredMonthIdx(item.monthIndex)}
                        onMouseLeave={() => setHoveredMonthIdx(null)}
                        onFocus={() => setHoveredMonthIdx(item.monthIndex)}
                        onBlur={() => setHoveredMonthIdx(null)}
                        aria-label={`${item.fullLabel}: ${value} ${activeMetricMeta.unit}`}
                      >
                        <div className="bar-track">
                          {value > 0 && (
                            <span className="bar-top-value">
                              {chartMetric === 'foodSavedKg'
                                ? `${value}`
                                : value.toLocaleString()}
                            </span>
                          )}
                          <div
                            className={`bar-fill ${value === 0 ? 'is-zero' : ''}`}
                            style={{
                              height: value > 0 ? `${Math.max(heightPct, 4)}%` : '3px',
                            }}
                          />
                        </div>
                        <span className="bar-month-label">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {summary.activeMonthsCount === 0 && (
              <div className="chart-empty-overlay">
                <Sparkles size={18} />
                <span>
                  No completed food donations recorded in Supabase for{' '}
                  <strong>{selectedYear === 'all' ? 'any year' : selectedYear}</strong> yet.
                  {summary.allTimeTotalDonationsCount > 0 &&
                    ` (${summary.allTimeTotalDonationsCount} total donation${
                      summary.allTimeTotalDonationsCount === 1 ? '' : 's'
                    } in DB awaiting completion)`}
                </span>
              </div>
            )}
          </div>

          {summary.peakMonth && (
            <div className="analytics-peak-callout">
              <TrendingUp size={15} />
              <span>
                Peak Rescue Month:{' '}
                <strong>{summary.peakMonth.fullLabel}</strong> with{' '}
                <strong>{summary.peakMonth.foodSavedKg.toLocaleString()} kg</strong> saved across{' '}
                <strong>{summary.peakMonth.successfulDonations}</strong> completed{' '}
                {summary.peakMonth.successfulDonations === 1 ? 'donation' : 'donations'}.
              </span>
            </div>
          )}
        </div>

        {/* Category Breakdown Donut Card */}
        <div className="dash-section-card analytics-donut-card">
          <div className="dash-card-header">
            <div>
              <h3>Rescued Food Categories</h3>
              <p className="analytics-card-caption">
                Share of completed rescue weight ({periodLabel})
              </p>
            </div>
            <span className="pill-counter">
              <PieChart size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} />
              {categoryBreakdown.length} Categories
            </span>
          </div>

          {categoryDonutSegments.length > 0 ? (
            <div className="donut-layout">
              <div className="donut-svg-wrap">
                <svg viewBox="0 0 140 140" className="category-donut-svg" role="img" aria-label="Food category share chart">
                  <circle
                    cx="70"
                    cy="70"
                    r="52"
                    fill="none"
                    stroke="rgba(23, 76, 60, 0.08)"
                    strokeWidth="18"
                  />
                  {categoryDonutSegments.map((seg) => (
                    <circle
                      key={seg.category}
                      cx="70"
                      cy="70"
                      r="52"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="18"
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                      transform="rotate(-90 70 70)"
                    >
                      <title>{`${seg.category}: ${seg.foodSavedKg} kg (${seg.sharePct}%)`}</title>
                    </circle>
                  ))}
                </svg>
                <div className="donut-center-label">
                  <strong>{summary.totalFoodSavedKg}</strong>
                  <span>kg saved</span>
                </div>
              </div>

              <div className="donut-legend-list">
                {categoryDonutSegments.map((seg) => (
                  <div key={seg.category} className="donut-legend-item">
                    <div className="legend-left">
                      <span
                        className="legend-color-dot"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="legend-cat-name">{seg.category}</span>
                    </div>
                    <div className="legend-right">
                      <strong>{seg.foodSavedKg} kg</strong>
                      <small>{seg.sharePct}%</small>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="analytics-empty-box">
              <PieChart size={28} />
              <p>No completed category data for {periodLabel}.</p>
            </div>
          )}
        </div>
      </div>

      {/* Top Contributing Restaurants & NGOs */}
      <div className="analytics-leaderboards-grid">
        {/* Top Restaurants */}
        <div className="dash-section-card leaderboard-card">
          <div className="dash-card-header">
            <div className="leaderboard-title-wrap">
              <div className="leaderboard-icon forest-bg">
                <Building2 size={18} />
              </div>
              <div>
                <h3>Top Contributing Restaurants</h3>
                <p className="analytics-card-caption">
                  Ranked by completed food saved ({periodLabel})
                </p>
              </div>
            </div>
            <span className="pill-counter">{topRestaurants.length} Active</span>
          </div>

          {topRestaurants.length > 0 ? (
            <div className="leaderboard-list">
              {topRestaurants.map((rest, idx) => (
                <div key={rest.key} className="leaderboard-row">
                  <div className="leaderboard-row-top">
                    <div className="leaderboard-identity">
                      <span className={`rank-badge rank-${idx + 1}`}>#{idx + 1}</span>
                      <div>
                        <strong className="partner-name">{rest.name}</strong>
                        <span className="partner-meta">
                          {rest.locality ? `${rest.locality} • ` : ''}
                          {rest.donationsCount} completed{' '}
                          {rest.donationsCount === 1 ? 'donation' : 'donations'} &bull;{' '}
                          {rest.mealsRescued.toLocaleString()} meals
                        </span>
                      </div>
                    </div>
                    <div className="leaderboard-score">
                      <strong>{rest.foodSavedKg.toLocaleString()} kg</strong>
                      <span>{rest.sharePct}% share</span>
                    </div>
                  </div>
                  <div className="leaderboard-bar-track">
                    <div
                      className="leaderboard-bar-fill restaurant-fill"
                      style={{ width: `${Math.max(rest.sharePct, 4)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="analytics-empty-box">
              <Building2 size={28} />
              <p>No completed restaurant donations in {periodLabel}.</p>
            </div>
          )}
        </div>

        {/* Top NGOs */}
        <div className="dash-section-card leaderboard-card">
          <div className="dash-card-header">
            <div className="leaderboard-title-wrap">
              <div className="leaderboard-icon sage-bg">
                <HeartHandshake size={18} />
              </div>
              <div>
                <h3>Top Contributing NGOs</h3>
                <p className="analytics-card-caption">
                  Ranked by completed food rescues ({periodLabel})
                </p>
              </div>
            </div>
            <span className="pill-counter">{topNgos.length} Active</span>
          </div>

          {topNgos.length > 0 ? (
            <div className="leaderboard-list">
              {topNgos.map((ngo, idx) => (
                <div key={ngo.key} className="leaderboard-row">
                  <div className="leaderboard-row-top">
                    <div className="leaderboard-identity">
                      <span className={`rank-badge rank-${idx + 1}`}>#{idx + 1}</span>
                      <div>
                        <strong className="partner-name">{ngo.name}</strong>
                        <span className="partner-meta">
                          {ngo.locality ? `${ngo.locality} • ` : ''}
                          {ngo.donationsCount} completed{' '}
                          {ngo.donationsCount === 1 ? 'rescue' : 'rescues'} &bull;{' '}
                          {ngo.mealsRescued.toLocaleString()} meals
                        </span>
                      </div>
                    </div>
                    <div className="leaderboard-score">
                      <strong>{ngo.foodSavedKg.toLocaleString()} kg</strong>
                      <span>{ngo.sharePct}% share</span>
                    </div>
                  </div>
                  <div className="leaderboard-bar-track">
                    <div
                      className="leaderboard-bar-fill ngo-fill"
                      style={{ width: `${Math.max(ngo.sharePct, 4)}%` }}
                    />
                  </div>
                </div>
              ))}

              {unattributedNgoCount > 0 && (
                <p className="unattributed-note">
                  Note: {unattributedNgoCount} completed{' '}
                  {unattributedNgoCount === 1 ? 'record has' : 'records have'} no linked{' '}
                  <code>claimed_by_ngo_id</code> in Supabase.
                </p>
              )}
            </div>
          ) : (
            <div className="analytics-empty-box">
              <HeartHandshake size={28} />
              <p>
                {unattributedNgoCount > 0
                  ? `${unattributedNgoCount} completed donation(s) exist in ${periodLabel}, but none are linked to an NGO ID yet.`
                  : `No completed NGO rescues recorded in ${periodLabel}.`}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Month-by-Month Ledger Breakdown */}
      <div className="dash-section-card monthly-ledger-card">
        <div className="dash-card-header">
          <div>
            <h3>
              Monthly Food Saved Breakdown ({selectedYear === 'all' ? 'All Years' : selectedYear})
            </h3>
            <p className="analytics-card-caption">
              Exact monthly totals for food saved, meals rescued, successful donations, and waste prevented.
            </p>
          </div>
          <button
            type="button"
            className="btn-inspect-small"
            onClick={() => setShowAllMonthsTable((prev) => !prev)}
          >
            {showAllMonthsTable ? 'Show Active Months' : 'Show All 12 Months'}
          </button>
        </div>

        <div className="table-responsive">
          <table className="dash-table monthly-breakdown-table">
            <thead>
              <tr>
                <th>Month</th>
                <th>Successful Donations</th>
                <th>Food Saved (kg)</th>
                <th>Meals Rescued</th>
                <th>Waste Prevented (kg)</th>
                <th>CO₂e Avoided</th>
              </tr>
            </thead>
            <tbody>
              {displayedMonthsRows.map((row) => {
                const isSelected = selectedMonth === row.monthIndex;
                return (
                  <tr
                    key={row.label}
                    className={isSelected ? 'selected-month-row' : ''}
                    onClick={() => handleBarClick(row.monthIndex)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>
                      <strong>{row.fullLabel}</strong>
                    </td>
                    <td>
                      <span className="portions-badge">{row.successfulDonations}</span>
                    </td>
                    <td>
                      <strong>{row.foodSavedKg.toLocaleString()} kg</strong>
                    </td>
                    <td>{row.mealsRescued.toLocaleString()}</td>
                    <td>{row.foodWastePreventedKg.toLocaleString()} kg</td>
                    <td>
                      <span className="status-pill status-completed">
                        {row.co2PreventedKg.toLocaleString()} kg CO₂e
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
