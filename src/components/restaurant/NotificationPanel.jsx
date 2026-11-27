import React, { useState } from 'react';
import { Bell, Check, Clock, Building2, Truck, AlertTriangle, ShieldCheck, X } from 'lucide-react';

export default function NotificationPanel({
  isOpen,
  onClose,
  notifications = [],
  onMarkAsRead,
  onClearAll,
}) {
  const [filter, setFilter] = useState('all');

  if (!isOpen) return null;

  const filtered = notifications.filter((n) => {
    if (filter === 'all') return true;
    return n.category === filter;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const getNotificationIcon = (category) => {
    switch (category) {
      case 'pickup':
        return <Truck size={16} className="notif-icon-courier" />;
      case 'ngo':
        return <Building2 size={16} className="notif-icon-ngo" />;
      case 'deadline':
        return <AlertTriangle size={16} className="notif-icon-alert" />;
      default:
        return <ShieldCheck size={16} className="notif-icon-system" />;
    }
  };

  return (
    <div className="notification-panel-tray" role="dialog" aria-label="Notifications Panel">
      <div className="notification-panel-header">
        <div className="notif-header-title">
          <Bell size={18} />
          <h4>Notifications</h4>
          {unreadCount > 0 && (
            <span className="notif-unread-count-pill">{unreadCount} New</span>
          )}
        </div>

        <div className="notif-header-actions">
          {unreadCount > 0 && (
            <button
              type="button"
              className="btn-notif-mark-read"
              onClick={onMarkAsRead}
              title="Mark all notifications as read"
            >
              <Check size={14} />
              <span>Mark all read</span>
            </button>
          )}
          <button
            type="button"
            className="btn-notif-close"
            onClick={onClose}
            aria-label="Close notifications"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Categories */}
      <div className="notif-filter-tabs">
        <button
          type="button"
          className={`notif-tab ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All
        </button>
        <button
          type="button"
          className={`notif-tab ${filter === 'pickup' ? 'active' : ''}`}
          onClick={() => setFilter('pickup')}
        >
          Pickups
        </button>
        <button
          type="button"
          className={`notif-tab ${filter === 'deadline' ? 'active' : ''}`}
          onClick={() => setFilter('deadline')}
        >
          Deadlines
        </button>
      </div>

      {/* List */}
      <div className="notif-list-scroll">
        {filtered.length === 0 ? (
          <div className="notif-empty-state">
            <p>No new notifications right now. You're all caught up!</p>
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className={`notif-item-card ${!item.read ? 'unread' : ''}`}
            >
              <div className="notif-item-icon-wrap">
                {getNotificationIcon(item.category)}
              </div>
              <div className="notif-item-body">
                <div className="notif-item-title-row">
                  <strong>{item.title}</strong>
                  <small>{item.time}</small>
                </div>
                <p>{item.message}</p>
              </div>
            </div>
          ))
        )}
      </div>

      {notifications.length > 0 && (
        <div className="notif-panel-footer">
          <button
            type="button"
            className="btn-clear-notifs"
            onClick={onClearAll}
          >
            Clear all notifications
          </button>
        </div>
      )}
    </div>
  );
}
