import React, { useState, useEffect } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import FallingLeaves from './components/FallingLeaves';
import ImpactStats from './components/ImpactStats';
import HowItWorks from './components/HowItWorks';
import UserCategories from './components/UserCategories';
import Features from './components/Features';
import MapShowcase from './components/MapShowcase';
import EnvironmentalImpact from './components/EnvironmentalImpact';
import CTASection from './components/CTASection';
import Footer from './components/Footer';
import Modal from './components/Modal';
import AuthPage from './pages/AuthPage';
import DashboardLayout from './pages/dashboards/DashboardLayout';
import RestaurantDashboard from './pages/dashboards/RestaurantDashboard';
import NgoDashboard from './pages/dashboards/NgoDashboard';
import DeliveryDashboard from './pages/dashboards/DeliveryDashboard';
import AdminDashboard from './pages/dashboards/AdminDashboard';
import { initCinematicMotion } from './lib/useCinematicMotion';
import './index.css';

function MainAppContent() {
  const [currentView, setCurrentView] = useState('landing'); // 'landing' | 'auth-login' | 'auth-signup' | 'dashboard'
  const [adminViewOverride, setAdminViewOverride] = useState(null); // Allows Admin to inspect other roles
  const [modalState, setModalState] = useState({
    isOpen: false,
    mode: 'getStarted',
  });

  const { user, profile, loading } = useAuth();

  // Initialize global Lenis + GSAP ScrollTrigger cinematic smooth motion
  useEffect(() => {
    const cleanupMotion = initCinematicMotion();
    return cleanupMotion;
  }, []);

  // Listen for browser hash changes
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash;
      if (hash === '#auth' || hash === '#login') {
        setCurrentView('auth-login');
      } else if (hash === '#signup' || hash === '#register') {
        setCurrentView('auth-signup');
      } else if (hash === '#dashboard' || hash.startsWith('#restaurant')) {
        setCurrentView('dashboard');
      } else if (hash === '#home' || hash === '') {
        setCurrentView('landing');
      }
    };

    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const handleNavigate = (view) => {
    setCurrentView(view);
    if (view === 'auth-login') {
      window.location.hash = '#login';
    } else if (view === 'auth-signup') {
      window.location.hash = '#signup';
    } else if (view === 'dashboard') {
      window.location.hash = '#dashboard';
    } else if (view === 'landing') {
      window.location.hash = '#home';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenModal = (mode = 'getStarted') => {
    if (mode === 'login') {
      handleNavigate('auth-login');
      return;
    }
    if (mode === 'join' || mode === 'partner' || mode === 'getStarted') {
      handleNavigate('auth-signup');
      return;
    }
    setModalState({ isOpen: true, mode });
  };

  const handleCloseModal = () => {
    setModalState({ isOpen: false, mode: 'getStarted' });
  };

  const handleLoginSuccess = (_userRole) => {
    setAdminViewOverride(null);
    setCurrentView('dashboard');
    window.location.hash = '#dashboard';
  };

  // Determine user role for dashboard routing
  const activeRole = profile?.role || user?.user_metadata?.role || 'restaurant';
  const displayedRole = (activeRole === 'admin' && adminViewOverride) ? adminViewOverride : activeRole;

  const renderDashboardByRole = () => {
    switch (displayedRole) {
      case 'restaurant':
        return <RestaurantDashboard />;
      case 'ngo':
        return <NgoDashboard />;
      case 'delivery':
        return <DeliveryDashboard />;
      case 'admin':
        return <AdminDashboard onSwitchRoleView={setAdminViewOverride} />;
      default:
        return <RestaurantDashboard />;
    }
  };

  // 1. AUTHENTICATION VIEW
  if (currentView === 'auth-login' || currentView === 'auth-signup') {
    return (
      <div className="feedforward-app-root">
        <FallingLeaves />
        <AuthPage
          initialMode={currentView === 'auth-signup' ? 'signup' : 'login'}
          onNavigate={handleNavigate}
          onLoginSuccess={handleLoginSuccess}
        />
      </div>
    );
  }

  // 2. PROTECTED ROLE DASHBOARD VIEW
  if (currentView === 'dashboard') {
    // Protected Route Check: If unauthenticated, redirect to Login
    if (!loading && !user) {
      return (
        <div className="feedforward-app-root">
          <FallingLeaves />
          <AuthPage
            initialMode="login"
            onNavigate={handleNavigate}
            onLoginSuccess={handleLoginSuccess}
          />
        </div>
      );
    }

    return (
      <div className="feedforward-app-root">
        <DashboardLayout onNavigate={handleNavigate}>
          {activeRole === 'admin' && adminViewOverride && (
            <div className="admin-override-banner">
              <span>Admin Preview Mode: Viewing {adminViewOverride.toUpperCase()} Terminal.</span>
              <button
                type="button"
                className="btn-reset-admin-view"
                onClick={() => setAdminViewOverride(null)}
              >
                Return to Admin Console
              </button>
            </div>
          )}
          {renderDashboardByRole()}
        </DashboardLayout>
      </div>
    );
  }

  // 3. PUBLIC LANDING PAGE VIEW (Default, preserved entirely)
  return (
    <div className="feedforward-app-root">
      {/* Website-wide subtle falling leaf animation */}
      <FallingLeaves />

      {/* Responsive Navigation Bar with ThemeToggle & Auth triggers */}
      <Navbar onNavigate={handleNavigate} />

      {/* Main Page Flow */}
      <main id="main-content">
        {/* Hero Section */}
        <Hero onOpenModal={handleOpenModal} />

        {/* 3D Flip Cards: Interactive Impact Statistics */}
        <ImpactStats />

        {/* 4-Step Journey: How It Works */}
        <HowItWorks />

        {/* User Categories: 4 Distinct Ecosystem Roles */}
        <UserCategories onOpenModal={handleOpenModal} />

        {/* Unique Features: 6 Highlights */}
        <Features />

        {/* Interactive Map Showcase */}
        <MapShowcase />

        {/* Environmental Impact: Small Actions. A Greener Tomorrow. */}
        <EnvironmentalImpact />

        {/* Final CTA Section */}
        <CTASection onOpenModal={handleOpenModal} />
      </main>

      {/* Comprehensive Footer */}
      <Footer onOpenModal={handleOpenModal} />

      {/* Interactive Prototype Modal */}
      <Modal
        isOpen={modalState.isOpen}
        mode={modalState.mode}
        onClose={handleCloseModal}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <MainAppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}
