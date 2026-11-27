import React from 'react';
import {
  Leaf,
  Mail,
  Phone,
  MapPin,
  ArrowUp,
} from 'lucide-react';

const CURRENT_YEAR = 2026;

export default function Footer({ onOpenModal }) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToSection = (e, id) => {
    e.preventDefault();
    const elem = document.querySelector(id);
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <footer className="footer-main">
      <div className="footer-container">
        {/* Top Footer Grid */}
        <div className="footer-grid">
          {/* Brand & Mission Statement Column */}
          <div className="footer-col-brand">
            <a href="#home" className="footer-brand-logo" onClick={scrollToTop}>
              <div className="footer-logo-icon">
                <Leaf size={20} />
              </div>
              <span className="footer-brand-name">
                Feed<span>Forward</span>
              </span>
            </a>

            <p className="footer-mission-statement">
              FeedForward is on a mission to end food waste and local hunger through
              intelligent, rapid surplus redistribution. Connecting restaurants, volunteers,
              NGOs, and families into a transparent circle of care.
            </p>

            <div className="footer-social-links" aria-label="Social media channels">
              {/* Instagram */}
              <a
                href="#social"
                className="social-icon-btn"
                onClick={(e) => {
                  e.preventDefault();
                  alert('FeedForward Socials: Instagram channel placeholder.');
                }}
                aria-label="Instagram"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
                </svg>
              </a>

              {/* Twitter / X */}
              <a
                href="#social"
                className="social-icon-btn"
                onClick={(e) => {
                  e.preventDefault();
                  alert('FeedForward Socials: X / Twitter channel placeholder.');
                }}
                aria-label="Twitter / X"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4l11.733 16h4.267l-11.733 -16z" />
                  <path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772" />
                </svg>
              </a>

              {/* LinkedIn */}
              <a
                href="#social"
                className="social-icon-btn"
                onClick={(e) => {
                  e.preventDefault();
                  alert('FeedForward Socials: LinkedIn channel placeholder.');
                }}
                aria-label="LinkedIn"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/>
                  <rect x="2" y="9" width="4" height="12"/>
                  <circle cx="4" cy="4" r="2"/>
                </svg>
              </a>

              {/* Facebook */}
              <a
                href="#social"
                className="social-icon-btn"
                onClick={(e) => {
                  e.preventDefault();
                  alert('FeedForward Socials: Facebook channel placeholder.');
                }}
                aria-label="Facebook"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
                </svg>
              </a>
            </div>
          </div>

          {/* Quick Links Column */}
          <div className="footer-col">
            <h4 className="footer-col-title">Navigation</h4>
            <ul className="footer-links-list">
              <li>
                <a href="#home" onClick={(e) => scrollToSection(e, '#home')}>Home</a>
              </li>
              <li>
                <a href="#how-it-works" onClick={(e) => scrollToSection(e, '#how-it-works')}>How It Works</a>
              </li>
              <li>
                <a href="#our-impact" onClick={(e) => scrollToSection(e, '#our-impact')}>Our Impact (3D Flip)</a>
              </li>
              <li>
                <a href="#features" onClick={(e) => scrollToSection(e, '#features')}>Unique Features</a>
              </li>
              <li>
                <a href="#map-showcase" onClick={(e) => scrollToSection(e, '#map-showcase')}>Interactive Map</a>
              </li>
              <li>
                <a href="#environmental-impact" onClick={(e) => scrollToSection(e, '#environmental-impact')}>Environmental Impact</a>
              </li>
            </ul>
          </div>

          {/* Partner Links Column */}
          <div className="footer-col">
            <h4 className="footer-col-title">Partner Hubs</h4>
            <ul className="footer-links-list">
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => onOpenModal('category-restaurants')}
                >
                  For Restaurants &amp; Cafes
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => onOpenModal('category-ngos')}
                >
                  For NGOs &amp; Charities
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => onOpenModal('category-delivery')}
                >
                  For Delivery Couriers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => onOpenModal('category-communities')}
                >
                  Community Pantries
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => onOpenModal('partner')}
                >
                  Corporate ESG Sponsorships
                </button>
              </li>
            </ul>
          </div>

          {/* Contact Information Column */}
          <div className="footer-col">
            <h4 className="footer-col-title">Contact &amp; HQ</h4>
            <div className="footer-contact-block">
              <div className="footer-contact-item">
                <MapPin size={18} className="contact-icon" />
                <span>Greenwich Innovation Hub, Eco Boulevard, Suite 402</span>
              </div>
              <div className="footer-contact-item">
                <Mail size={18} className="contact-icon" />
                <span>hello@feedforward-rescue.org</span>
              </div>
              <div className="footer-contact-item">
                <Phone size={18} className="contact-icon" />
                <span>+1 (800) 456-FEED (3333)</span>
              </div>
            </div>

            <div className="footer-safe-badge">
              <span>🌱 100% Certified Food Hygiene Standard</span>
            </div>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Back to top */}
        <div className="footer-bottom-bar">
          <p className="copyright-text">
            &copy; {CURRENT_YEAR} FeedForward Inc. All rights reserved. Built with love for people and planet.
          </p>
          <div className="footer-bottom-actions">
            <span className="disclaimer-mini">Prototype Demonstration Project</span>
            <button
              type="button"
              className="back-to-top-btn"
              onClick={scrollToTop}
              aria-label="Scroll back to top of the page"
            >
              <span>Back to Top</span>
              <ArrowUp size={16} />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
