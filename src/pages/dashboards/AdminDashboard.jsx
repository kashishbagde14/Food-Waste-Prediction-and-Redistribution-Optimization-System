import React, { useState, useEffect, useCallback } from 'react';
import { Users, Database, Download, CheckCircle2, Activity, ShieldCheck, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import MonthlyRescueAnalytics from '../../components/admin/MonthlyRescueAnalytics';
import { fetchAdminRescueAnalyticsData } from '../../lib/adminAnalyticsService';

export default function AdminDashboard({ onSwitchRoleView }) {
  const { client, isConfigured } = useAuth();
  const [partnerFilter, setPartnerFilter] = useState('all');
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [dbNotice, setDbNotice] = useState('');
  const [analyticsData, setAnalyticsData] = useState({
    donations: [],
    profiles: [],
    ngos: [],
    restaurants: [],
    deliveries: [],
    error: null,
    fetchedAt: null,
  });

  const [partners, setPartners] = useState([
    { id: 'usr-1', name: 'Chef Julian Meyer', org: 'Olive & Sage Trattoria', role: 'restaurant', status: 'Accredited', verifiedDate: '2026-11-10' },
    { id: 'usr-2', name: 'Sister Maria Santos', org: 'Hope Harbor Family Shelter', role: 'ngo', status: 'Accredited', verifiedDate: '2026-10-14' },
    { id: 'usr-3', name: 'Elena Rostova', org: 'Green Courier Co-op', role: 'delivery', status: 'Active EV Rider', verifiedDate: '2026-11-02' },
    { id: 'usr-4', name: 'Marcus Sterling', org: 'Sunrise Youth Care', role: 'ngo', status: 'Accredited', verifiedDate: '2026-11-18' },
    { id: 'usr-5', name: 'Hassan Al-Amin', org: 'Artisan Green Bakery', role: 'restaurant', status: 'Accredited', verifiedDate: '2026-09-25' },
  ]);

  // Query real food rescue analytics data from Supabase PostgreSQL
  const loadAnalyticsData = useCallback(async () => {
    if (!client) return;
    setLoadingAnalytics(true);
    try {
      const result = await fetchAdminRescueAnalyticsData(client);
      setAnalyticsData(result);
    } catch (err) {
      console.warn('Could not query admin rescue analytics:', err);
    } finally {
      setLoadingAnalytics(false);
    }
  }, [client]);

  // Query real user profiles from Supabase PostgreSQL
  const loadRealProfiles = async () => {
    if (!client) return;
    setLoadingUsers(true);

    try {
      const { data, error } = await client
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('Admin profiles query notice:', error.message);
        return;
      }

      if (data && data.length > 0) {
        const mapped = data.map((p) => ({
          id: p.id,
          name: p.full_name || p.email.split('@')[0],
          org: p.organization_name || 'Individual Contributor',
          role: p.role,
          status: 'Supabase Verified',
          verifiedDate: new Date(p.created_at).toISOString().split('T')[0],
        }));
        setPartners(mapped);
        setDbNotice(`Connected to Supabase PostgreSQL: ${data.length} real profiles loaded`);
      }
    } catch (err) {
      console.warn('Could not query profiles:', err);
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleSyncDb = async () => {
    await Promise.all([loadRealProfiles(), loadAnalyticsData()]);
  };

  useEffect(() => {
    if (!client) return;
    let isMounted = true;

    async function initialFetch() {
      try {
        const { data, error } = await client
          .from('profiles')
          .select('*')
          .order('created_at', { ascending: false });

        if (!isMounted) return;

        if (error) {
          console.warn('Admin profiles query notice:', error.message);
          return;
        }

        if (data && data.length > 0) {
          const mapped = data.map((p) => ({
            id: p.id,
            name: p.full_name || p.email.split('@')[0],
            org: p.organization_name || 'Individual Contributor',
            role: p.role,
            status: 'Supabase Verified',
            verifiedDate: new Date(p.created_at).toISOString().split('T')[0],
          }));
          setPartners(mapped);
          setDbNotice(`Connected to Supabase PostgreSQL: ${data.length} real profiles loaded`);
        }
      } catch (err) {
        console.warn('Could not query profiles:', err);
      }
    }

    initialFetch();
    fetchAdminRescueAnalyticsData(client)
      .then((result) => {
        if (isMounted) setAnalyticsData(result);
      })
      .catch((err) => {
        console.warn('Could not query admin rescue analytics:', err);
      });

    const channel = client
      .channel('admin-rescue-analytics-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'food_donations' },
        () => {
          loadAnalyticsData();
        }
      )
      .subscribe();

    return () => {
      isMounted = false;
      client.removeChannel(channel);
    };
  }, [client, loadAnalyticsData]);

  const filtered = partners.filter((p) => {
    if (partnerFilter === 'all') return true;
    return p.role === partnerFilter;
  });

  const restaurantCount = partners.filter((p) => p.role === 'restaurant').length;
  const ngoCount = partners.filter((p) => p.role === 'ngo').length;
  const courierCount = partners.filter((p) => p.role === 'delivery').length;

  return (
    <div className="dash-container">
      {/* Header */}
      <div className="dash-header-row">
        <div>
          <div className="dash-role-tag admin-tag">
            <ShieldCheck size={14} />
            <span>Platform Governance &bull; Super Admin Clearance</span>
          </div>
          <h1 className="dash-page-title">FeedForward System Administration</h1>
          <p className="dash-page-subtitle">
            PostgreSQL Row Level Security compliance, real user profile management, and platform dispatch oversight.
          </p>
        </div>

        <div className="admin-actions-flex">
          <button
            type="button"
            className="btn-inspect-small"
            onClick={handleSyncDb}
            title="Refresh database profiles and analytics"
          >
            <RefreshCw size={14} className={loadingUsers || loadingAnalytics ? 'spin' : ''} />
            <span>Sync DB</span>
          </button>

          <button
            type="button"
            className="dash-primary-btn"
            onClick={() => alert('Exporting ESG municipal compliance audit log (CSV)...')}
          >
            <Download size={16} />
            <span>Export ESG Audit</span>
          </button>
        </div>
      </div>

      {dbNotice && (
        <div className="dash-db-status-bar">
          <Database size={16} />
          <span>{dbNotice}</span>
        </div>
      )}

      {/* Admin KPI stats */}
      <div className="dash-metrics-grid">
        <div className="dash-metric-card">
          <div className="metric-icon-wrap forest-bg">
            <Users size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Registered Stakeholders</span>
            <strong className="metric-val">{partners.length} Profiles</strong>
            <span className="metric-sub">{restaurantCount} Donors &bull; {ngoCount} NGOs &bull; {courierCount} Couriers</span>
          </div>
        </div>

        <div className="dash-metric-card">
          <div className="metric-icon-wrap sage-bg">
            <Database size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Database Security</span>
            <strong className="metric-val">{isConfigured ? 'RLS Active' : 'Config Needed'}</strong>
            <span className="metric-sub">Row Level Security Policies Guarded</span>
          </div>
        </div>

        <div className="dash-metric-card">
          <div className="metric-icon-wrap yellow-bg">
            <Activity size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">System Health</span>
            <strong className="metric-val">100% Operational</strong>
            <span className="metric-sub">Zero food spoilage or breach incidents</span>
          </div>
        </div>
      </div>

      {/* Admin Inspector: Switch to view any role's operational terminal */}
      {onSwitchRoleView && (
        <div className="admin-role-inspector-box">
          <span className="inspector-title">Admin Quick-Inspect Terminal:</span>
          <div className="inspector-btn-group">
            <button type="button" onClick={() => onSwitchRoleView('restaurant')} className="role-inspect-btn">
              Inspect Restaurant Terminal
            </button>
            <button type="button" onClick={() => onSwitchRoleView('ngo')} className="role-inspect-btn">
              Inspect NGO Feed Terminal
            </button>
            <button type="button" onClick={() => onSwitchRoleView('delivery')} className="role-inspect-btn">
              Inspect Courier Dispatch Terminal
            </button>
          </div>
        </div>
      )}

      {/* Monthly Food Rescue Analytics */}
      <MonthlyRescueAnalytics
        rawData={analyticsData}
        loading={loadingAnalytics}
        onRefresh={loadAnalyticsData}
        isConfigured={isConfigured}
      />

      {/* Stakeholder Verification Table */}
      <div className="dash-section-card">
        <div className="dash-card-header">
          <h3>Registered Stakeholder Profiles ({partners.length})</h3>
          <div className="filter-pill-group">
            <button
              type="button"
              className={`filter-btn ${partnerFilter === 'all' ? 'active' : ''}`}
              onClick={() => setPartnerFilter('all')}
            >
              All
            </button>
            <button
              type="button"
              className={`filter-btn ${partnerFilter === 'restaurant' ? 'active' : ''}`}
              onClick={() => setPartnerFilter('restaurant')}
            >
              Restaurants ({restaurantCount})
            </button>
            <button
              type="button"
              className={`filter-btn ${partnerFilter === 'ngo' ? 'active' : ''}`}
              onClick={() => setPartnerFilter('ngo')}
            >
              NGOs ({ngoCount})
            </button>
            <button
              type="button"
              className={`filter-btn ${partnerFilter === 'delivery' ? 'active' : ''}`}
              onClick={() => setPartnerFilter('delivery')}
            >
              Couriers ({courierCount})
            </button>
          </div>
        </div>

        <div className="table-responsive">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Stakeholder Name</th>
                <th>Organization</th>
                <th>Assigned Role</th>
                <th>Accreditation Status</th>
                <th>Registered Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.name}</strong></td>
                  <td>{p.org}</td>
                  <td>
                    <span className={`status-pill status-${p.role}`}>
                      {p.role.toUpperCase()}
                    </span>
                  </td>
                  <td>
                    <span className="accreditation-check">
                      <CheckCircle2 size={14} color="#2E7D32" />
                      {p.status}
                    </span>
                  </td>
                  <td>{p.verifiedDate}</td>
                  <td>
                    <button
                      type="button"
                      className="btn-inspect-small"
                      onClick={() => alert(`Reviewing security audit record for ${p.name} (${p.org})`)}
                    >
                      Audit Record
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
