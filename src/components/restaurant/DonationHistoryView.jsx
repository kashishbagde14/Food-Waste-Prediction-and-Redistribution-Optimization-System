import React, { useState } from 'react';
import { Search, Download, Calendar, Filter, Eye, CheckCircle2, AlertTriangle, Clock, Building2, Truck } from 'lucide-react';
import { formatKolkataTime } from './ExpiringFoodDeck';

export default function DonationHistoryView({ donations = [], onViewDetails }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const filteredHistory = donations.filter((d) => {
    const matchesSearch =
      d.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (d.category && d.category.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus =
      statusFilter === 'all' || d.status.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  // Export to CSV
  const exportToCSV = () => {
    const headers = ['ID', 'Title', 'Category', 'Portions', 'Unit', 'Status', 'Logged At (IST)', 'Pickup Address'];
    const rows = filteredHistory.map((d) => [
      d.id,
      `"${d.title.replace(/"/g, '""')}"`,
      d.category || 'Standard',
      d.portions,
      d.unit || 'portions',
      d.status,
      `"${formatKolkataTime(d.created_at)}"`,
      `"${(d.pickup_address || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `feedforward_donation_history_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalHistoricalPortions = donations.reduce(
    (acc, curr) => acc + (Number(curr.portions) || 0),
    0
  );

  return (
    <div className="donation-history-page">
      <div className="page-title-banner">
        <div>
          <h2 className="page-heading">Donation History &amp; ESG Records</h2>
          <p className="page-subheading">
            Archived record of all completed, active, and expired food rescue dispatches.
          </p>
        </div>

        <button
          type="button"
          className="btn-export-csv"
          onClick={exportToCSV}
          title="Download verified donation ledger"
        >
          <Download size={15} />
          <span>Export CSV Ledger</span>
        </button>
      </div>

      {/* Impact Summary Strip */}
      <div className="history-summary-strip">
        <div className="summary-stat-cell">
          <small>Total Batches Logged</small>
          <strong>{donations.length} Batches</strong>
        </div>
        <div className="summary-stat-cell">
          <small>Total Historical Portions</small>
          <strong>{totalHistoricalPortions.toLocaleString()} Meals</strong>
        </div>
        <div className="summary-stat-cell">
          <small>ESG Municipal Carbon Certified</small>
          <strong>{(totalHistoricalPortions * 1.12).toFixed(1)} kg CO2e</strong>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="history-filter-bar">
        <div className="search-box-wrap">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search donation history..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="status-filter-pills">
          {['all', 'available', 'matched', 'delivered', 'expired'].map((st) => (
            <button
              type="button"
              key={st}
              className={`filter-chip ${statusFilter === st ? 'active' : ''}`}
              onClick={() => setStatusFilter(st)}
            >
              {st === 'all' ? 'All Records' : st.charAt(0).toUpperCase() + st.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* History Table */}
      <div className="history-table-card">
        <div className="table-responsive">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Batch / Item</th>
                <th>Category</th>
                <th>Portions</th>
                <th>Logged Date (IST)</th>
                <th>Status</th>
                <th>Claimed NGO</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredHistory.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.title}</strong>
                    <div className="table-sub-detail">{item.pickup_address || 'Main Kitchen Bay'}</div>
                  </td>
                  <td>
                    <span className="category-tag-mini">{item.category || 'Standard'}</span>
                  </td>
                  <td>
                    <span className="portions-badge">
                      {item.portions} {item.unit || 'portions'}
                    </span>
                  </td>
                  <td>{formatKolkataTime(item.created_at)}</td>
                  <td>
                    <span className={`status-pill status-${item.status.toLowerCase().replace(/\s+/g, '-')}`}>
                      {item.status}
                    </span>
                  </td>
                  <td>
                    {item.claimed_by_ngo_id ? 'Partner NGO Claimed' : '--'}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn-row-details"
                      onClick={() => onViewDetails(item)}
                    >
                      <Eye size={14} />
                      <span>View</span>
                    </button>
                  </td>
                </tr>
              ))}

              {filteredHistory.length === 0 && (
                <tr>
                  <td colSpan="7" className="text-center py-6 text-muted">
                    No donation records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
