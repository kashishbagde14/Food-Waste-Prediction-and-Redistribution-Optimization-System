import React from 'react';
import { Leaf, LogOut, ShieldCheck, User, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import ThemeToggle from '../../components/ThemeToggle';
import SupabaseSetupBanner from '../../components/SupabaseSetupBanner';

export default function DashboardLayout({ children, onNavigate }) {
  const { user, profile, signOut } = useAuth();

  const role = profile?.role || user?.user_metadata?.role || 'restaurant';
  const fullName = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Food Hero';
  const orgName = profile?.organization_name || user?.user_metadata?.organization || '';

  // If role is restaurant, RestaurantDashboard provides its own premium dark forest-green sidebar & custom top header
  if (role === 'restaurant') {
    return (
      <div className="restaurant-dashboard-root-layout">
        {React.Children.map(children, (child) => {
          if (React.isValidElement(child)) {
            return React.cloneElement(child, { onNavigate });
          }
          return child;
        })}
      </div>
    );
  }

  const getRoleBadge = (r) => {
    switch (r) {
      case 'restaurant': return { label: 'Restaurant Donor', class: 'badge-restaurant' };
      case 'ngo': return { label: 'NGO Relief Partner', class: 'badge-ngo' };
      case 'delivery': return { label: 'Green Courier', class: 'badge-delivery' };
      case 'admin': return { label: 'Platform Admin', class: 'badge-admin' };
      default: return { label: 'Member', class: 'badge-restaurant' };
    }
  };

  const badgeInfo = getRoleBadge(role);

  return (
    <div className="dashboard-shell">
      {/* Top Bar */}
      <header className="dashboard-topbar">
        <div className="dashboard-topbar-left">
          <button
            type="button"
            className="btn-back-home"
            onClick={() => onNavigate('landing')}
            title="Return to Public Landing Page"
          >
            <ArrowLeft size={16} />
            <span>Public Site</span>
          </button>

          <div className="dash-brand">
            <div className="logo-icon-wrapper mini">
              <Leaf size={16} />
            </div>
            <span className="brand-name mini">Feed<span>Forward</span></span>
          </div>

          <div className={`user-role-chip ${badgeInfo.class}`}>
            <ShieldCheck size={14} />
            <span>{badgeInfo.label}</span>
          </div>
        </div>

        <div className="dashboard-topbar-right">
          <SupabaseSetupBanner />

          <ThemeToggle />

          <div className="user-profile-menu">
            <div className="user-avatar-circle">
              <User size={16} />
            </div>
            <div className="user-meta-text">
              <span className="user-name">{fullName}</span>
              {orgName && <small className="user-org">{orgName}</small>}
            </div>
          </div>

          <button
            type="button"
            className="dash-logout-btn"
            onClick={async () => {
              await signOut();
              onNavigate('landing');
            }}
            title="Sign Out of FeedForward"
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Dashboard Workspace */}
      <main className="dashboard-main-body">
        {children}
      </main>
    </div>
  );
}
