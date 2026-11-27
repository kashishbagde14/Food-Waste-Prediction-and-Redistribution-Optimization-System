import React from 'react';
import { PlusCircle, Navigation, Users, ArrowUpRight, Sparkles } from 'lucide-react';

export default function QuickActions({ onNavigateTab, onOpenAddDonation }) {
  // 3D card tilt
  const handleMouseMove = (e) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -6;
    const rotateY = ((x - centerX) / centerX) * 6;
    card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-6px)`;
  };

  const handleMouseLeave = (e) => {
    e.currentTarget.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0)';
  };

  return (
    <section className="quick-actions-section" aria-labelledby="quick-actions-heading">
      <div className="quick-actions-header">
        <h3 id="quick-actions-heading">Quick Actions</h3>
        <span className="quick-sub">Rapid food rescue workflows</span>
      </div>

      <div className="quick-actions-grid">
        {/* Action A: Donate Surplus Food */}
        <div
          className="quick-action-card card-donate-surplus"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onClick={onOpenAddDonation}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onOpenAddDonation()}
        >
          <div className="action-card-top">
            <div className="action-icon-circle action-icon-forest">
              <PlusCircle size={22} />
            </div>
            <span className="action-arrow">
              <ArrowUpRight size={18} />
            </span>
          </div>

          <div className="action-card-content">
            <h4>Donate Surplus Food</h4>
            <p>Log a fresh batch from your kitchen before it goes unserved.</p>
          </div>

          <div className="action-card-badge">
            <Sparkles size={12} />
            <span>Instant Dispatch</span>
          </div>
        </div>

        {/* Action B: Track Pickups */}
        <div
          className="quick-action-card card-track-pickups"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onClick={() => onNavigateTab('tracking')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onNavigateTab('tracking')}
        >
          <div className="action-card-top">
            <div className="action-icon-circle action-icon-yellow">
              <Navigation size={22} />
            </div>
            <span className="action-arrow">
              <ArrowUpRight size={18} />
            </span>
          </div>

          <div className="action-card-content">
            <h4>Track Pickups</h4>
            <p>Monitor couriers en route to your kitchen bay in real-time.</p>
          </div>

          <div className="action-card-badge">
            <span>Live GPS ETA</span>
          </div>
        </div>

        {/* Action C: Explore NGOs */}
        <div
          className="quick-action-card card-explore-ngos"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onClick={() => onNavigateTab('explore-pune')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onNavigateTab('explore-pune')}
        >
          <div className="action-card-top">
            <div className="action-icon-circle action-icon-sage">
              <Users size={22} />
            </div>
            <span className="action-arrow">
              <ArrowUpRight size={18} />
            </span>
          </div>

          <div className="action-card-content">
            <h4>Explore Pune Restaurants</h4>
            <p>Discover city foodie hubs, verified partners, and peer kitchens.</p>
          </div>

          <div className="action-card-badge">
            <span>Community Network</span>
          </div>
        </div>
      </div>
    </section>
  );
}
