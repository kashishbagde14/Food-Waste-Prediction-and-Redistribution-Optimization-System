import React, { useState, useEffect } from 'react';
import { Leaf, Menu, X, ArrowUpRight, LogIn, LayoutDashboard, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';

export default function Navbar({ onNavigate }) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, profile, signOut } = useAuth();

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Home', href: '#home' },
    { name: 'How It Works', href: '#how-it-works' },
    { name: 'Our Impact', href: '#our-impact' },
    { name: 'Features', href: '#features' },
    { name: 'About Us', href: '#environmental-impact' },
  ];

  const handleLinkClick = (e, href) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate('landing');
    setTimeout(() => {
      const element = document.querySelector(href);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 50);
  };

  const userRole = profile?.role || user?.user_metadata?.role || 'restaurant';

  return (
    <header className={`navbar-header ${isScrolled ? 'is-scrolled' : ''}`}>
      <div className="navbar-container">
        {/* LEFT: FeedForward Logo with integrated leaf */}
        <a
          href="#home"
          className="brand-logo"
          onClick={(e) => handleLinkClick(e, '#home')}
          aria-label="FeedForward Home"
        >
          <div className="logo-icon-wrapper">
            <Leaf className="logo-leaf-icon" size={20} />
          </div>
          <span className="brand-name">
            Feed<span className="brand-accent">Forward</span>
          </span>
        </a>

        {/* CENTRE: Nav Links */}
        <nav className="desktop-nav" aria-label="Main Navigation">
          <ul className="nav-links-list">
            {navLinks.map((link) => (
              <li key={link.name}>
                <a
                  href={link.href}
                  className="nav-link"
                  onClick={(e) => handleLinkClick(e, link.href)}
                >
                  {link.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* RIGHT: Action Buttons + Theme Toggle */}
        <div className="nav-actions">
          {/* Light / Dark Mode Toggle */}
          <ThemeToggle />

          {user ? (
            <>
              <button
                type="button"
                className="btn-dashboard-pill"
                onClick={() => onNavigate('dashboard')}
              >
                <LayoutDashboard size={16} />
                <span>My Dashboard ({userRole})</span>
              </button>
              <button
                type="button"
                className="btn-signout-mini"
                onClick={signOut}
                title="Sign Out"
              >
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="login-btn"
                onClick={() => onNavigate('auth-login')}
              >
                <LogIn size={16} />
                <span>Login</span>
              </button>
              <button
                type="button"
                className="get-started-btn"
                onClick={() => onNavigate('auth-signup')}
              >
                <span>Get Started</span>
                <ArrowUpRight size={16} />
              </button>
            </>
          )}

          {/* Mobile Menu Hamburger Button */}
          <button
            type="button"
            className="mobile-menu-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close Navigation Menu' : 'Open Navigation Menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* MOBILE MENU DROPDOWN */}
      <div className={`mobile-nav-drawer ${mobileMenuOpen ? 'is-open' : ''}`}>
        <ul className="mobile-links-list">
          {navLinks.map((link) => (
            <li key={link.name}>
              <a
                href={link.href}
                className="mobile-nav-link"
                onClick={(e) => handleLinkClick(e, link.href)}
              >
                {link.name}
              </a>
            </li>
          ))}
        </ul>
        <div className="mobile-actions-group">
          {user ? (
            <>
              <button
                type="button"
                className="mobile-action-started"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('dashboard');
                }}
              >
                <LayoutDashboard size={18} />
                <span>Open {userRole.toUpperCase()} Dashboard</span>
              </button>
              <button
                type="button"
                className="mobile-action-login"
                onClick={() => {
                  setMobileMenuOpen(false);
                  signOut();
                }}
              >
                <LogOut size={18} />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="mobile-action-login"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('auth-login');
                }}
              >
                <LogIn size={18} />
                <span>Login</span>
              </button>
              <button
                type="button"
                className="mobile-action-started"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('auth-signup');
                }}
              >
                <span>Get Started</span>
                <ArrowUpRight size={18} />
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
