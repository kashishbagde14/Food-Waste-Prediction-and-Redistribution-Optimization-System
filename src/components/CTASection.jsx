import React from 'react';
import { ArrowRight, Sparkles, Building2 } from 'lucide-react';
import { EarthCharacterIllustration } from './CuteIllustrations';

export default function CTASection({ onOpenModal }) {
  return (
    <section className="cta-section" aria-labelledby="cta-heading">
      <div className="cta-container">
        <div className="cta-banner-card">
          {/* Ambient Background Glows */}
          <div className="cta-bg-glow-1" aria-hidden="true" />
          <div className="cta-bg-glow-2" aria-hidden="true" />

          <div className="cta-content-grid">
            <div className="cta-text-side">
              <div className="cta-pill">
                <Sparkles size={16} />
                <span>Join the Movement</span>
              </div>

              <h2 id="cta-heading" className="cta-title">
                Be Part of the Food Rescue Movement.
              </h2>

              <p className="cta-description">
                Whether you donate, deliver or distribute, every contribution matters.
                Join thousands of food heroes creating a sustainable world without hunger.
              </p>

              <div className="cta-buttons-row">
                <button
                  type="button"
                  className="cta-btn-primary"
                  onClick={() => onOpenModal('join')}
                >
                  <span>Join FeedForward</span>
                  <ArrowRight size={18} />
                </button>

                <button
                  type="button"
                  className="cta-btn-secondary"
                  onClick={() => onOpenModal('partner')}
                >
                  <Building2 size={18} />
                  <span>Become a Partner</span>
                </button>
              </div>

              <div className="cta-quick-features">
                <div className="cta-feat-item">
                  <span className="cta-check-dot" />
                  <span>Free onboarding for non-profits</span>
                </div>
                <div className="cta-feat-item">
                  <span className="cta-check-dot" />
                  <span>Instant food donor tax certification</span>
                </div>
                <div className="cta-feat-item">
                  <span className="cta-check-dot" />
                  <span>EV courier carbon rewards</span>
                </div>
              </div>
            </div>

            <div className="cta-visual-side">
              <div className="cta-illustration-frame">
                <EarthCharacterIllustration />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
