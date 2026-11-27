import React from 'react';
import {
  LayoutDashboard,
  Flame,
  Sparkles,
  PackageCheck,
  MapPin,
  History,
  Building2,
  Settings,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  LogOut,
  Leaf,
  ShieldCheck
} from 'lucide-react';

export default function NgoSidebar({
  activeTab,
  onSelectTab,
  isCollapsed,
  onToggleCollapse,
  ngoName = 'Annamrita Pune Food Relief',
  onNavigateHome,
  onSignOut,
}) {
  const NAV_ITEMS = [
    {
      id: 'overview',
      label: 'Overview',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'expiring',
      label: 'Food Expiring Soon',
      icon: Flame,
      badge: 'Urgent',
      badgeClass: 'badge-urgent',
    },
    {
      id: 'matching',
      label: 'Smart Matching',
      icon: Sparkles,
      badge: 'AI',
      badgeClass: 'badge-ai',
    },
    {
      id: 'deliveries',
      label: 'Claimed Deliveries',
      icon: PackageCheck,
      badge: null,
    },
    {
      id: 'pune-network',
      label: 'Pune Rescue Grid',
      icon: MapPin,
      badge: 'Live',
      badgeClass: 'badge-live',
    },
    {
      id: 'history',
      label: 'Rescue History',
      icon: History,
      badge: null,
    },
    {
      id: 'profile',
      label: 'Organization Profile',
      icon: Building2,
      badge: null,
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
      badge: null,
    },
  ];

  return (
    <aside
      className={`ngo-dark-sidebar ${isCollapsed ? 'collapsed' : ''}`}
      aria-label="NGO Navigation Sidebar"
    >
      {/* BRAND & COLLAPSE TOGGLE */}
      <div className="sidebar-brand-header">
        <div className="brand-logo-container" onClick={() => onSelectTab('overview')}>
          <div className="brand-icon-wrapper">
            <Leaf size={18} />
          </div>
          {!isCollapsed && (
            <div className="brand-text-block">
              <span className="brand-title">Feed<span>Forward</span></span>
              <span className="brand-role-tag">NGO RELIEF PARTNER</span>
            </div>
          )}
        </div>

        <button
          type="button"
          className="sidebar-collapse-toggle-btn"
          onClick={onToggleCollapse}
          title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          aria-label={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* NAVIGATION ITEMS LIST */}
      <nav className="sidebar-navigation">
        <ul className="sidebar-menu-list">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;

            return (
              <li key={item.id} className="sidebar-menu-item">
                <button
                  type="button"
                  className={`sidebar-nav-btn ${isActive ? 'is-active' : ''}`}
                  onClick={() => onSelectTab(item.id)}
                  title={isCollapsed ? item.label : undefined}
                >
                  <div className="nav-btn-icon">
                    <Icon size={18} />
                  </div>

                  {!isCollapsed && (
                    <span className="nav-btn-label">{item.label}</span>
                  )}

                  {!isCollapsed && item.badge && (
                    <span className={`nav-btn-badge ${item.badgeClass}`}>
                      {item.badge}
                    </span>
                  )}

                  {isActive && <div className="nav-active-pill-glow" />}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* SIDEBAR FOOTER: PUBLIC SITE LINK & USER META */}
      <div className="sidebar-footer">
        {/* Return to Public Site Button */}
        <button
          type="button"
          className="sidebar-footer-link-btn"
          onClick={onNavigateHome}
          title="Return to Public FeedForward Landing Page"
        >
          <ExternalLink size={16} />
          {!isCollapsed && <span>Public Landing Page</span>}
        </button>

        {/* User / NGO Identity Pill */}
        <div className="sidebar-ngo-user-card">
          <div className="user-icon-circle">
            <Building2 size={16} />
          </div>
          {!isCollapsed && (
            <div className="user-info-text">
              <strong className="user-name">{ngoName}</strong>
              <small className="user-role-label">Verified NGO Relief</small>
            </div>
          )}
        </div>

        {/* Log Out Button */}
        <button
          type="button"
          className="sidebar-logout-btn"
          onClick={onSignOut}
          title="Sign Out of FeedForward"
        >
          <LogOut size={16} />
          {!isCollapsed && <span>Log Out</span>}
        </button>
      </div>
    </aside>
  );
}
