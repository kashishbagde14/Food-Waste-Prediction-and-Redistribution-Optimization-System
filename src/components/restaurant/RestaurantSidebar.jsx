import React from 'react';
import {
  Leaf,
  LayoutDashboard,
  PlusCircle,
  Package,
  Compass,
  Navigation,
  History,
  User,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';

export default function RestaurantSidebar({
  activeTab,
  onSelectTab,
  isCollapsed,
  onToggleCollapse,
  restaurantName,
  fullName,
  onSignOut,
  onNavigatePublic,
}) {
  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'add-donation', label: 'Add Donation', icon: PlusCircle, isHighlight: true },
    { id: 'my-donations', label: 'My Donations', icon: Package },
    { id: 'explore-pune', label: 'Explore Pune Restaurants', icon: Compass },
    { id: 'tracking', label: 'Pickup Tracking', icon: Navigation },
    { id: 'history', label: 'Donation History', icon: History },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside
      className={`restaurant-dark-sidebar ${isCollapsed ? 'collapsed' : 'expanded'}`}
      aria-label="Restaurant Navigation"
    >
      {/* Top Branding */}
      <div className="sidebar-brand-header">
        <div className="sidebar-logo-lockup" onClick={() => onSelectTab('overview')} role="button" tabIndex={0}>
          <div className="brand-leaf-icon">
            <Leaf size={20} />
          </div>
          {!isCollapsed && (
            <div className="brand-text-block">
              <span className="brand-main-title">
                Feed<span>Forward</span>
              </span>
              <span className="brand-role-subtitle">Restaurant Partner</span>
            </div>
          )}
        </div>

        {/* Collapse Toggle */}
        <button
          type="button"
          className="btn-sidebar-collapse"
          onClick={onToggleCollapse}
          title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          aria-label={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Navigation List */}
      <nav className="sidebar-nav-container">
        <ul className="sidebar-nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <li key={item.id} className="nav-list-item">
                <button
                  type="button"
                  className={`sidebar-nav-btn ${isActive ? 'active' : ''} ${item.isHighlight ? 'highlight' : ''}`}
                  onClick={() => onSelectTab(item.id)}
                  title={isCollapsed ? item.label : undefined}
                >
                  <div className="nav-icon-wrapper">
                    <Icon size={19} />
                  </div>
                  {!isCollapsed && (
                    <span className="nav-label-text">{item.label}</span>
                  )}
                  {isActive && <span className="active-glow-indicator" />}
                </button>
                {/* Tooltip on collapsed */}
                {isCollapsed && (
                  <div className="collapsed-tooltip" role="tooltip">
                    {item.label}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Sidebar Footer with Restaurant Profile & Sign Out */}
      <div className="sidebar-footer-section">
        {/* Public Site Link */}
        <button
          type="button"
          className="sidebar-public-site-btn"
          onClick={onNavigatePublic}
          title="Return to Public Site"
        >
          <ExternalLink size={16} />
          {!isCollapsed && <span>Public Landing Page</span>}
        </button>

        {/* Profile User Chip */}
        <div
          className="sidebar-profile-card"
          onClick={() => onSelectTab('profile')}
          role="button"
          tabIndex={0}
          title="Manage Kitchen Profile"
        >
          <div className="sidebar-user-avatar">
            <User size={16} />
          </div>
          {!isCollapsed && (
            <div className="sidebar-user-info">
              <strong className="sidebar-resto-name" title={restaurantName}>
                {restaurantName}
              </strong>
              <small className="sidebar-chef-name">{fullName}</small>
            </div>
          )}
        </div>

        {/* Sign Out Button */}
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
