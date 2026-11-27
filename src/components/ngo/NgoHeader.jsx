import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  User,
  LogOut,
  Settings,
  ShieldCheck,
  Building2,
  CheckCircle2,
  Clock,
  Sparkles,
  Database,
  ChevronDown,
  Flame,
  Truck
} from 'lucide-react';
import ThemeToggle from '../ThemeToggle';

export default function NgoHeader({
  ngoName = 'Annamrita Pune Food Relief',
  contactPerson = 'Relief Coordinator',
  dbSyncStatus = '',
  unreadNotifsCount = 2,
  onOpenNotifications,
  onNavigateTab,
  onSignOut,
}) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const profileRef = useRef(null);
  const notifRef = useRef(null);

  // Close dropdowns on click outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setIsProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const NOTIFICATIONS_LIST = [
    {
      id: 'notif-ngo-1',
      title: 'Surplus Claim Dispatched',
      message: 'EV Courier Rahul More is en route to Olive & Sage Trattoria for pickup.',
      time: '12m ago',
      type: 'delivery',
      unread: true,
    },
    {
      id: 'notif-ngo-2',
      title: 'Urgent Surplus Alert: 65 Meals',
      message: 'Spice Route Banquet Hall logged Paneer Tikka expiring in 2h.',
      time: '35m ago',
      type: 'urgent',
      unread: true,
    },
    {
      id: 'notif-ngo-3',
      title: 'Relief Partner Verified',
      message: 'Your Pune NGO credentials & cold storage compliance are certified active.',
      time: '1d ago',
      type: 'system',
      unread: false,
    },
  ];

  return (
    <header className="ngo-dashboard-top-header">
      {/* LEFT: Personalized Welcome Section */}
      <div className="ngo-header-left">
        <div className="ngo-welcome-meta">
          <div className="ngo-welcome-row">
            <h1 className="ngo-welcome-title">
              {getGreeting()},{' '}
              <span className="ngo-name-highlight">{ngoName}</span> ! 🤝
            </h1>
          </div>
          <p className="ngo-welcome-subtitle">
            Connecting certified restaurant surplus with vulnerable Pune shelters, orphanages &amp; community tables.
          </p>
        </div>
      </div>

      {/* RIGHT: Actions, Theme Toggle, Notification Bell, Profile Pill */}
      <div className="ngo-header-right">
        {/* Supabase status badge */}
        {dbSyncStatus ? (
          <div className="ngo-db-badge" title={dbSyncStatus}>
            <Database size={13} />
            <span>Supabase Sync Active</span>
          </div>
        ) : (
          <div className="ngo-db-badge online" title="Pune Rescue Network Connected">
            <CheckCircle2 size={13} />
            <span>Pune Grid Online</span>
          </div>
        )}

        {/* Quick action button */}
        <button
          type="button"
          className="btn-header-quick-action"
          onClick={() => onNavigateTab && onNavigateTab('expiring')}
          title="Jump to time-critical surplus"
        >
          <Flame size={15} className="quick-action-flame" />
          <span>Priority Surplus</span>
        </button>

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* NOTIFICATION BELL WITH UNREAD BADGE & PANEL */}
        <div className="ngo-notif-dropdown-wrapper" ref={notifRef}>
          <button
            type="button"
            className={`btn-header-notif-bell ${isNotifOpen ? 'active' : ''}`}
            onClick={() => setIsNotifOpen((prev) => !prev)}
            aria-label="View NGO Notifications"
          >
            <Bell size={18} />
            {unreadNotifsCount > 0 && (
              <span className="notif-badge-bubble">{unreadNotifsCount}</span>
            )}
          </button>

          {isNotifOpen && (
            <div className="ngo-notif-panel animate-dropdown-fade">
              <div className="notif-panel-header">
                <div>
                  <strong>Relief Grid Notifications</strong>
                  <small>Real-time Pune dispatches</small>
                </div>
                <span className="notif-count-tag">{unreadNotifsCount} New</span>
              </div>

              <div className="notif-list-items">
                {NOTIFICATIONS_LIST.map((item) => (
                  <div key={item.id} className={`notif-item-row ${item.unread ? 'is-unread' : ''}`}>
                    <div className="notif-item-icon">
                      {item.type === 'delivery' && <Truck size={14} className="icon-blue" />}
                      {item.type === 'urgent' && <Flame size={14} className="icon-amber" />}
                      {item.type === 'system' && <ShieldCheck size={14} className="icon-green" />}
                    </div>
                    <div className="notif-item-content">
                      <strong className="notif-item-title">{item.title}</strong>
                      <p className="notif-item-msg">{item.message}</p>
                      <small className="notif-item-time">{item.time}</small>
                    </div>
                  </div>
                ))}
              </div>

              <div className="notif-panel-footer">
                <button
                  type="button"
                  className="btn-mark-all-read"
                  onClick={() => setIsNotifOpen(false)}
                >
                  Mark All as Read
                </button>
              </div>
            </div>
          )}
        </div>

        {/* PROFILE AVATAR PILL WITH DROPDOWN */}
        <div className="ngo-profile-dropdown-wrapper" ref={profileRef}>
          <button
            type="button"
            className={`ngo-profile-pill-btn ${isProfileOpen ? 'active' : ''}`}
            onClick={() => setIsProfileOpen((prev) => !prev)}
            aria-expanded={isProfileOpen}
          >
            <div className="ngo-avatar-circle">
              <Building2 size={16} />
            </div>
            <div className="ngo-profile-pill-text">
              <strong className="ngo-pill-title">{ngoName}</strong>
              <small className="ngo-pill-badge">
                <ShieldCheck size={11} /> Verified Relief Center
              </small>
            </div>
            <ChevronDown size={14} className={`chevron-icon ${isProfileOpen ? 'rotate' : ''}`} />
          </button>

          {isProfileOpen && (
            <div className="ngo-profile-menu-dropdown animate-dropdown-fade">
              <div className="profile-menu-top">
                <strong>{ngoName}</strong>
                <small>{contactPerson}</small>
                <div className="menu-trust-chip">
                  <ShieldCheck size={12} />
                  <span>FSSAI Partner #NGO-MH-9921</span>
                </div>
              </div>

              <div className="profile-menu-links">
                <button
                  type="button"
                  className="profile-menu-item"
                  onClick={() => {
                    setIsProfileOpen(false);
                    onNavigateTab && onNavigateTab('profile');
                  }}
                >
                  <Building2 size={15} />
                  <span>Organization Profile</span>
                </button>

                <button
                  type="button"
                  className="profile-menu-item"
                  onClick={() => {
                    setIsProfileOpen(false);
                    onNavigateTab && onNavigateTab('settings');
                  }}
                >
                  <Settings size={15} />
                  <span>Redistribution Preferences</span>
                </button>

                <div className="menu-divider" />

                <button
                  type="button"
                  className="profile-menu-item item-logout"
                  onClick={() => {
                    setIsProfileOpen(false);
                    if (onSignOut) onSignOut();
                  }}
                >
                  <LogOut size={15} />
                  <span>Log Out of FeedForward</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
