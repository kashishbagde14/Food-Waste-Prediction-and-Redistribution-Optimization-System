import React from 'react';
import { ArrowRight, Utensils, HeartHandshake, Users, Sparkles, ShieldCheck } from 'lucide-react';
import { HeroScooterScene } from './CuteIllustrations';
import { useCinematicReveal } from '../lib/useCinematicMotion';

export default function Hero({ onOpenModal }) {
  const scrollToSection = (e, id) => {
    e.preventDefault();
    const elem = document.querySelector(id);
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Cinematic reveal on hero text column
  const heroTextRef = useCinematicReveal({ selector: '.cinematic-fade-item', stagger: 0.1, duration: 1.0, y: 20, delay: 0.15 });

  return (
    <section id="home" className="hero-section">
      {/* Decorative ambient background blur blobs */}
      <div className="hero-ambient-blob-1" aria-hidden="true" />
      <div className="hero-ambient-blob-2" aria-hidden="true" />

      <div className="hero-content-wrapper">
        <div className="hero-grid">
          {/* Left Column: Heading, description, CTA, Trust indicators */}
          <div className="hero-text-col" ref={heroTextRef}>
            <div className="hero-badge cinematic-fade-item">
              <Sparkles size={16} className="hero-badge-sparkle" />
              <span>Smart Food Rescue &amp; Redistribution Platform</span>
            </div>

            <h1 className="hero-heading cinematic-fade-item">
              Good Food Deserves<br />
              <span className="hero-heading-highlight">A Second Journey.</span>
            </h1>

            <p className="hero-description cinematic-fade-item">
              Every meal saved is a step towards a better tomorrow. Connect surplus food
              with communities that need it through intelligent food rescue.
            </p>

            <div className="hero-cta-group cinematic-fade-item">
              <button
                type="button"
                className="btn-primary-hero"
                onClick={() => onOpenModal('donate')}
              >
                <span>Start Donating</span>
                <ArrowRight size={18} className="btn-icon" />
              </button>

              <a
                href="#our-impact"
                className="btn-secondary-hero"
                onClick={(e) => scrollToSection(e, '#our-impact')}
              >
                <span>Explore Our Mission</span>
              </a>
            </div>

            {/* Trust Indicators */}
            <div className="hero-trust-indicators">
              <div className="trust-pill">
                <div className="trust-icon-box restaurant-tone">
                  <Utensils size={15} />
                </div>
                <span>For Restaurants</span>
              </div>

              <div className="trust-pill">
                <div className="trust-icon-box ngo-tone">
                  <HeartHandshake size={15} />
                </div>
                <span>For NGOs</span>
              </div>

              <div className="trust-pill">
                <div className="trust-icon-box community-tone">
                  <Users size={15} />
                </div>
                <span>For Communities</span>
              </div>
            </div>

            <div className="hero-stats-quick-bar">
              <div className="quick-stat-item">
                <ShieldCheck size={18} className="quick-stat-icon" />
                <div className="quick-stat-text">
                  <strong>100% Safe Handling</strong>
                  <small>Strict health &amp; temperature standards</small>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Prominent Cute Scooter Illustration */}
          <div className="hero-visual-col">
            <div className="hero-illustration-wrapper">
              <HeroScooterScene />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
