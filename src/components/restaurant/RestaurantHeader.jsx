import React, { useState } from 'react';
import {
  Bell,
  Plus,
  User,
  ChevronDown,
  LogOut,
  ExternalLink,
  Settings as SettingsIcon,
  Compass
} from 'lucide-react';
import ThemeToggle from '../ThemeToggle';
import NotificationPanel from './NotificationPanel';

export default function RestaurantHeader({
  restaurantName,
  fullName,
  onOpenAddDonation,
  onSelectTab,
  onSignOut,
  onNavigatePublic,
  notifications = [],
  onMarkAsRead,
  onClearAll,
}) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  // Time-based greeting in Asia/Kolkata context
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header className="restaurant-top-header" aria-label="Restaurant Header">
      {/* Personalized Greeting */}
      <div className="header-greeting-block">
        <h1 className="header-greeting-title">
          {getGreeting()},{' '}
          <span className="resto-name-highlight">
            {restaurantName || 'Kitchen Partner'}
          </span>
          ! 👋
        </h1>
        <p className="header-greeting-subtitle">
          Let's make sure no good food goes to waste today.
        </p>
      </div>

      {/* Header Actions */}
      <div className="header-actions-flex">
        {/* Quick Donate Button */}
        <button
          type="button"
          className="btn-header-donate"
          onClick={onOpenAddDonation}
        >
          <Plus size={16} />
          <span>Donate Surplus Food</span>
        </button>

        {/* Light / Dark Mode Switcher with Sun-to-Moon Morph Animation */}
        <ThemeToggle className="header-theme-toggle" />

        {/* Notification Bell with Gentle Swing Animation & Dropdown */}
        <div className="notification-bell-wrapper">
          <button
            type="button"
            className={`header-icon-circle-btn notif-bell-btn ${unreadCount > 0 ? 'has-unread' : ''}`}
            onClick={() => setShowNotifications(!showNotifications)}
            title="Notifications"
            aria-label="Open notifications"
          >
            <Bell size={18} className="bell-icon-svg" />
            {unreadCount > 0 && (
              <span className="notif-badge-dot" aria-label={`${unreadCount} unread notifications`}>
                {unreadCount}
              </span>
            )}
          </button>

          <NotificationPanel
            isOpen={showNotifications}
            onClose={() => setShowNotifications(false)}
            notifications={notifications}
            onMarkAsRead={onMarkAsRead}
            onClearAll={onClearAll}
          />
        </div>

        {/* Restaurant Profile Dropdown */}
        <div className="header-profile-dropdown-wrap">
          <button
            type="button"
            className="header-profile-trigger"
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            aria-expanded={showProfileMenu}
          >
            <div className="header-avatar-circle">
              <User size={16} />
            </div>
            <div className="header-profile-meta">
              <span className="header-resto-label">{restaurantName}</span>
              <small className="header-role-label">Verified Kitchen</small>
            </div>
            <ChevronDown size={14} className="profile-chevron" />
          </button>

          {showProfileMenu && (
            <div className="profile-dropdown-menu">
              <div className="dropdown-header">
                <strong>{restaurantName}</strong>
                <small>{fullName}</small>
              </div>

              <div className="dropdown-divider" />

              <button
                type="button"
                className="dropdown-item"
                onClick={() => {
                  setShowProfileMenu(false);
                  onSelectTab('profile');
                }}
              >
                <User size={15} />
                <span>Kitchen Profile</span>
              </button>

              <button
                type="button"
                className="dropdown-item"
                onClick={() => {
                  setShowProfileMenu(false);
                  onSelectTab('explore-pune');
                }}
              >
                <Compass size={15} />
                <span>Explore Pune Hub</span>
              </button>

              <button
                type="button"
                className="dropdown-item"
                onClick={() => {
                  setShowProfileMenu(false);
                  onSelectTab('settings');
                }}
              >
                <SettingsIcon size={15} />
                <span>Settings</span>
              </button>

              <button
                type="button"
                className="dropdown-item"
                onClick={() => {
                  setShowProfileMenu(false);
                  onNavigatePublic();
                }}
              >
                <ExternalLink size={15} />
                <span>Public Landing Site</span>
              </button>

              <div className="dropdown-divider" />

              <button
                type="button"
                className="dropdown-item logout"
                onClick={() => {
                  setShowProfileMenu(false);
                  onSignOut();
                }}
              >
                <LogOut size={15} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
