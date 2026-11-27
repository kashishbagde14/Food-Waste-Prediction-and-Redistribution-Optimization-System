import React, { useState } from 'react';
import { Settings, Bell, Globe, Moon, Sun, Shield, CheckCircle2 } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export default function RestaurantSettingsView() {
  const { theme, toggleTheme } = useTheme();
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [courierSms, setCourierSms] = useState(true);
  const [urgencyBuffer, setUrgencyBuffer] = useState('2');
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="restaurant-settings-page">
      <div className="page-title-banner">
        <div>
          <h2 className="page-heading">Platform &amp; Kitchen Settings</h2>
          <p className="page-subheading">
            Configure notification channels, countdown buffers, and interface preferences.
          </p>
        </div>
      </div>

      {saved && (
        <div className="profile-saved-banner">
          <CheckCircle2 size={16} />
          <span>Preferences successfully updated!</span>
        </div>
      )}

      <form onSubmit={handleSave} className="settings-cards-stack">
        {/* Card 1: Timezone & Expiry */}
        <div className="settings-card">
          <div className="settings-card-title-row">
            <Globe size={18} />
            <h3>Regional &amp; Food Safety Standards</h3>
          </div>

          <div className="settings-item-row">
            <div>
              <strong>Platform Timezone</strong>
              <p>All availability countdowns and timestamps conform to this timezone.</p>
            </div>
            <span className="setting-val-chip">Asia/Kolkata (IST &bull; UTC+05:30)</span>
          </div>

          <div className="settings-item-row">
            <div>
              <strong>Expiry Urgency Alert Buffer</strong>
              <p>Highlight batches as "Urgent" when remaining time falls below this window.</p>
            </div>
            <select
              className="styled-text-input small-select"
              value={urgencyBuffer}
              onChange={(e) => setUrgencyBuffer(e.target.value)}
            >
              <option value="1">1 Hour Remaining</option>
              <option value="2">2 Hours Remaining (Recommended)</option>
              <option value="3">3 Hours Remaining</option>
            </select>
          </div>
        </div>

        {/* Card 2: Notifications */}
        <div className="settings-card">
          <div className="settings-card-title-row">
            <Bell size={18} />
            <h3>Rescue Network Notifications</h3>
          </div>

          <div className="settings-toggle-row">
            <div>
              <strong>Instant NGO Match Alerts</strong>
              <p>Receive immediate alerts when an NGO claims your surplus food batch.</p>
            </div>
            <input
              type="checkbox"
              className="styled-checkbox"
              checked={emailAlerts}
              onChange={(e) => setEmailAlerts(e.target.checked)}
            />
          </div>

          <div className="settings-toggle-row">
            <div>
              <strong>Courier Arrival SMS / WhatsApp</strong>
              <p>Notify kitchen reception when EV green courier is 5 minutes from arrival.</p>
            </div>
            <input
              type="checkbox"
              className="styled-checkbox"
              checked={courierSms}
              onChange={(e) => setCourierSms(e.target.checked)}
            />
          </div>
        </div>

        {/* Card 3: Theme */}
        <div className="settings-card">
          <div className="settings-card-title-row">
            {theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
            <h3>Appearance &amp; Theme</h3>
          </div>

          <div className="settings-item-row">
            <div>
              <strong>Active Theme</strong>
              <p>Toggle between Forest Light Mode (warm cream) and Deep Forest Dark Mode.</p>
            </div>
            <button
              type="button"
              className="btn-theme-switch-setting"
              onClick={toggleTheme}
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              <span>Switch to {theme === 'dark' ? 'Light Theme' : 'Dark Theme'}</span>
            </button>
          </div>
        </div>

        <div className="profile-actions-row">
          <button type="submit" className="btn-save-profile">
            Save Preferences
          </button>
        </div>
      </form>
    </div>
  );
}
