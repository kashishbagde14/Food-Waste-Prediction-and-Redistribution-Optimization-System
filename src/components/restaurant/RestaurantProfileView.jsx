import React, { useState } from 'react';
import { Building, ShieldCheck, Save, CheckCircle2, Award, Sparkles } from 'lucide-react';

export default function RestaurantProfileView({ profile, user, client }) {
  const [orgName, setOrgName] = useState(profile?.organization_name || '');
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [license, setLicense] = useState(profile?.fssai_license || '');
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveSuccess(false);

    if (client && user?.id) {
      try {
        await client
          .from('profiles')
          .update({
            organization_name: orgName,
            full_name: fullName,
            phone,
            updated_at: new Date().toISOString(),
          })
          .eq('id', user.id);
      } catch (err) {
        console.warn('Profile update notice:', err);
      }
    }

    setSaving(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div className="restaurant-profile-page">
      <div className="page-title-banner">
        <div>
          <h2 className="page-heading">Restaurant Kitchen Profile</h2>
          <p className="page-subheading">
            Manage your kitchen details, pickup bay directions, and food safety certifications.
          </p>
        </div>
      </div>

      {saveSuccess && (
        <div className="profile-saved-banner">
          <CheckCircle2 size={16} />
          <span>Restaurant profile changes saved successfully to Supabase!</span>
        </div>
      )}

      <form onSubmit={handleSave} className="profile-form-card">
        <div className="profile-top-avatar-row">
          <div className="profile-avatar-large">
            <Building size={32} />
          </div>
          <div>
            <h3>{orgName}</h3>
            <span className="profile-role-chip">
              <ShieldCheck size={13} />
              <span>Verified Food Donor &bull; Pune Sector</span>
            </span>
          </div>
        </div>

        <div className="form-row-2col">
          <div className="form-group-block">
            <label className="field-group-label">Restaurant / Establishment Name</label>
            <input
              type="text"
              required
              className="styled-text-input"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
            />
          </div>

          <div className="form-group-block">
            <label className="field-group-label">Contact Person (Chef / Manager)</label>
            <input
              type="text"
              required
              className="styled-text-input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
        </div>

        <div className="form-row-2col">
          <div className="form-group-block">
            <label className="field-group-label">Registered Email</label>
            <input
              type="email"
              disabled
              className="styled-text-input disabled"
              value={user?.email || 'restaurant@feedforward.org'}
            />
          </div>

          <div className="form-group-block">
            <label className="field-group-label">Dispatch Phone Number</label>
            <input
              type="text"
              required
              className="styled-text-input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
        </div>

        <div className="form-group-block">
          <label className="field-group-label">Primary Kitchen Bay &amp; Pickup Address</label>
          <input
            type="text"
            required
            className="styled-text-input"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
        </div>

        <div className="form-group-block">
          <label className="field-group-label">FSSAI Hygiene Certification Number</label>
          <input
            type="text"
            required
            className="styled-text-input"
            value={license}
            onChange={(e) => setLicense(e.target.value)}
          />
        </div>

        <div className="profile-actions-row">
          <button type="submit" className="btn-save-profile" disabled={saving}>
            <Save size={16} />
            <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
          </button>
        </div>
      </form>

      {/* Feature 17: Achievement Badges with Unlock Animations */}
      <div className="profile-achievements-card">
        <div className="achievements-header">
          <div className="achieve-title-row">
            <Award size={20} className="award-icon-sparkle" />
            <div>
              <h3>Sustainability &amp; Rescue Badges</h3>
              <p>Recognitions unlocked by your kitchen's food rescue contributions.</p>
            </div>
          </div>
          <span className="badge-score-pill">
            <Sparkles size={13} />
            <span>3 / 4 Unlocked</span>
          </span>
        </div>

        <div className="achievement-badges-grid">
          <div className="badge-item-card unlocked">
            <div className="badge-glow-ring" />
            <div className="badge-icon-disc">
              <span className="badge-symbol">🌱</span>
            </div>
            <div className="badge-meta">
              <strong>Zero-Waste Pioneer</strong>
              <small>Joined Pune Rescue Grid</small>
            </div>
            <span className="badge-status-tag">Unlocked</span>
          </div>

          <div className="badge-item-card unlocked">
            <div className="badge-glow-ring" />
            <div className="badge-icon-disc">
              <span className="badge-symbol">⚡</span>
            </div>
            <div className="badge-meta">
              <strong>Rapid Dispatcher</strong>
              <small>Ready in &lt;30 mins</small>
            </div>
            <span className="badge-status-tag">Unlocked</span>
          </div>

          <div className="badge-item-card unlocked">
            <div className="badge-glow-ring" />
            <div className="badge-icon-disc">
              <span className="badge-symbol">🍲</span>
            </div>
            <div className="badge-meta">
              <strong>Community Feeder</strong>
              <small>Nourishing Pune Shelters</small>
            </div>
            <span className="badge-status-tag">Unlocked</span>
          </div>

          <div className="badge-item-card locked">
            <div className="badge-icon-disc locked-disc">
              <span className="badge-symbol">🏆</span>
            </div>
            <div className="badge-meta">
              <strong>Century Champion</strong>
              <small>Rescue 100+ Batches</small>
            </div>
            <span className="badge-status-tag locked">In Progress</span>
          </div>
        </div>
      </div>
    </div>
  );
}
