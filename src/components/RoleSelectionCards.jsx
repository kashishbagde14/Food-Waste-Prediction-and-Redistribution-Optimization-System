import React from 'react';
import { Check } from 'lucide-react';
import { ROLES } from '../data/roles';

export default function RoleSelectionCards({ selectedRole, onSelectRole }) {
  return (
    <div className="role-selection-wrapper">
      <div className="role-grid" role="radiogroup" aria-label="Select your role in FeedForward">
        {ROLES.map((role) => {
          const isSelected = selectedRole === role.id;

          return (
            <div
              key={role.id}
              role="radio"
              aria-checked={isSelected}
              tabIndex={0}
              onClick={() => onSelectRole(role.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectRole(role.id);
                }
              }}
              className={`role-card ${role.themeClass} ${isSelected ? 'is-selected' : ''}`}
            >
              <div className="role-card-header">
                <div className="role-icon-box">
                  {role.icon}
                </div>
                <div className="role-badge-row">
                  <span className="role-badge-pill">{role.badge}</span>
                  <div className={`role-radio-check ${isSelected ? 'checked' : ''}`}>
                    {isSelected && <Check size={14} strokeWidth={3} />}
                  </div>
                </div>
              </div>

              <div className="role-card-body">
                <h4 className="role-title">{role.title}</h4>
                <span className="role-subtitle">{role.subtitle}</span>
                <p className="role-desc">{role.description}</p>
              </div>

              <div className="role-card-highlights">
                {role.highlights.map((h, i) => (
                  <span key={i} className="highlight-tag">
                    &bull; {h}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
