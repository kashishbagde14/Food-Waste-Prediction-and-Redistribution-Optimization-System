import React, { useState } from 'react';
import {
  Leaf,
  ArrowLeft,
  Mail,
  Lock,
  User,
  Building2,
  ArrowRight,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  LogIn,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import RoleSelectionCards from '../components/RoleSelectionCards';
import { ROLES } from '../data/roles';
import HappyEaterIllustration from '../components/HappyEaterIllustration';
import ThemeToggle from '../components/ThemeToggle';
import SupabaseSetupBanner from '../components/SupabaseSetupBanner';

export default function AuthPage({ initialMode = 'login', onNavigate, onLoginSuccess }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'signup'
  const [selectedRole, setSelectedRole] = useState('restaurant');
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const { signIn, signUp, authError } = useAuth();

  const handleModeSwitch = (newMode) => {
    setMode(newMode);
    setLocalError('');
    setSuccessMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    setSuccessMessage('');

    if (mode === 'signup') {
      if (!fullName.trim()) {
        setLocalError('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setLocalError('Password must be at least 6 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setLocalError('Passwords do not match. Please re-check.');
        return;
      }
    }

    setSubmitting(true);

    try {
      if (mode === 'signup') {
        const result = await signUp({
          email: email.trim(),
          password,
          role: selectedRole,
          fullName: fullName.trim(),
          organization: organization.trim(),
        });

        setSuccessMessage(
          result?.session
            ? 'Account created and authenticated successfully!'
            : 'Account registered! Please check your email to verify your address or sign in.'
        );

        if (result?.session) {
          setTimeout(() => {
            onLoginSuccess(selectedRole);
          }, 1000);
        }
      } else {
        const result = await signIn({
          email: email.trim(),
          password,
        });

        const detectedRole =
          result?.user?.user_metadata?.role || selectedRole || 'restaurant';

        setSuccessMessage('Welcome back! Redirecting to your dashboard...');
        setTimeout(() => {
          onLoginSuccess(detectedRole);
        }, 800);
      }
    } catch (err) {
      console.error('Auth action error:', err);
      // Translate common Supabase errors into helpful guidance
      let friendlyMessage = err.message || 'Authentication failed. Please verify credentials.';
      if (friendlyMessage.includes('Invalid login credentials')) {
        friendlyMessage = 'Invalid email or password. Please verify your login details.';
      } else if (friendlyMessage.includes('Email not confirmed')) {
        friendlyMessage = 'Your email address is not confirmed yet. Please check your inbox for the Supabase confirmation link.';
      } else if (friendlyMessage.includes('User already registered')) {
        friendlyMessage = 'An account with this email address already exists. Please switch to Login.';
      }
      setLocalError(friendlyMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const currentRoleObj = ROLES.find((r) => r.id === selectedRole) || ROLES[0];

  return (
    <div className="auth-page-wrapper">
      {/* Top Navbar */}
      <header className="auth-navbar">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="auth-back-btn"
          aria-label="Return to Landing Page"
        >
          <ArrowLeft size={18} />
          <span>Back to FeedForward</span>
        </button>

        <a href="#home" onClick={(e) => { e.preventDefault(); onNavigate('landing'); }} className="auth-brand-logo">
          <div className="logo-icon-wrapper mini">
            <Leaf size={18} />
          </div>
          <span className="brand-name mini">
            Feed<span>Forward</span>
          </span>
        </a>

        <div className="auth-nav-right">
          <ThemeToggle />
        </div>
      </header>

      {/* Supabase connection status helper */}
      <div className="auth-status-container">
        <SupabaseSetupBanner />
      </div>

      {/* Main Auth Split Container */}
      <div className="auth-card-container">
        {/* Left Side: Rich Cute Illustration & Narrative */}
        <div className="auth-narrative-side">
          <div className="auth-narrative-header">
            <div className="auth-pill-badge">
              <Sparkles size={15} />
              <span>Zero Food Waste Movement</span>
            </div>
            <h2 className="narrative-heading">
              Nourishing Communities,<br />One Rescued Meal at a Time.
            </h2>
            <p className="narrative-copy">
              Join hundreds of restaurants, shelter networks, and green delivery partners
              uniting to rescue edible surplus and eradicate local hunger.
            </p>
          </div>

          {/* Cute 2D Animated Person Eating Meal Illustration */}
          <div className="auth-illustration-centerpiece">
            <HappyEaterIllustration width={300} height={280} />
          </div>

          <div className="auth-narrative-quote">
            <p>
              &ldquo;FeedForward helped us divert 400kg of gourmet surplus directly to our
              neighborhood shelter in our first week.&rdquo;
            </p>
            <div className="quote-author">
              <span className="author-name">Chef Antoine Laurent</span>
              <span className="author-org">Le Bistro Vert &bull; Certified Food Donor</span>
            </div>
          </div>
        </div>

        {/* Right Side: Tabbed Login / Signup Form with Role Selection */}
        <div className="auth-form-side">
          {/* Mode Switch Tabs */}
          <div className="auth-tabs-bar" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab-btn ${mode === 'login' ? 'is-active' : ''}`}
              onClick={() => handleModeSwitch('login')}
            >
              <LogIn size={16} />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              className={`auth-tab-btn ${mode === 'signup' ? 'is-active' : ''}`}
              onClick={() => handleModeSwitch('signup')}
            >
              <UserPlus size={16} />
              <span>Create Account</span>
            </button>
          </div>

          {/* Form Headline */}
          <div className="auth-form-header">
            <h1 className="auth-form-title">
              {mode === 'signup' ? 'Join the Rescue Circle' : 'Welcome Back'}
            </h1>
            <p className="auth-form-subtitle">
              {mode === 'signup'
                ? 'Select your organization role below to customize your command dashboard.'
                : 'Enter your credentials to access your protected partner dashboard.'}
            </p>
          </div>

          {/* Alerts */}
          {(localError || authError) && (
            <div className="auth-alert error" role="alert">
              <AlertCircle size={18} className="alert-icon" />
              <span>{localError || authError}</span>
            </div>
          )}

          {successMessage && (
            <div className="auth-alert success" role="alert">
              <CheckCircle2 size={18} className="alert-icon" />
              <span>{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-actual-form">
            {/* 1. ROLE SELECTION CARDS (Prominently animated during Sign Up) */}
            {mode === 'signup' && (
              <div className="form-section-role">
                <label className="section-field-label">
                  1. Choose Your Platform Role:
                  <span className="selected-role-name">({currentRoleObj.title})</span>
                </label>
                <RoleSelectionCards
                  selectedRole={selectedRole}
                  onSelectRole={setSelectedRole}
                />
              </div>
            )}

            {/* 2. FORM CREDENTIALS */}
            <div className="form-credentials-block">
              {mode === 'signup' && (
                <>
                  <label className="section-field-label">2. Account Information:</label>
                  <div className="form-row-duo">
                    <div className="auth-input-group">
                      <label htmlFor="authName">Full Name</label>
                      <div className="input-with-icon">
                        <User size={16} className="input-icon" />
                        <input
                          id="authName"
                          type="text"
                          required
                          placeholder="e.g. Maya Lin"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="auth-input-group">
                      <label htmlFor="authOrg">Organization / Establishment</label>
                      <div className="input-with-icon">
                        <Building2 size={16} className="input-icon" />
                        <input
                          id="authOrg"
                          type="text"
                          placeholder="e.g. Green Leaf Cafe"
                          value={organization}
                          onChange={(e) => setOrganization(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              <div className="auth-input-group">
                <label htmlFor="authEmail">Work Email Address</label>
                <div className="input-with-icon">
                  <Mail size={16} className="input-icon" />
                  <input
                    id="authEmail"
                    type="email"
                    required
                    placeholder="partner@feedforward.org"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-row-duo">
                <div className="auth-input-group">
                  <label htmlFor="authPass">Password</label>
                  <div className="input-with-icon">
                    <Lock size={16} className="input-icon" />
                    <input
                      id="authPass"
                      type="password"
                      required
                      placeholder="••••••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                </div>

                {mode === 'signup' && (
                  <div className="auth-input-group">
                    <label htmlFor="authConfirmPass">Confirm Password</label>
                    <div className="input-with-icon">
                      <Lock size={16} className="input-icon" />
                      <input
                        id="authConfirmPass"
                        type="password"
                        required
                        placeholder="••••••••••••"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={submitting}
              className={`auth-submit-btn ${submitting ? 'is-submitting' : ''}`}
            >
              <span>
                {submitting
                  ? 'Connecting to Supabase...'
                  : mode === 'signup'
                  ? `Register as ${currentRoleObj.title}`
                  : 'Sign In to Dashboard'}
              </span>
              <ArrowRight size={18} />
            </button>
          </form>

          {/* Switch Mode Footer */}
          <div className="auth-switch-footer">
            {mode === 'signup' ? (
              <p>
                Already registered with FeedForward?{' '}
                <button
                  type="button"
                  className="link-switch-mode"
                  onClick={() => handleModeSwitch('login')}
                >
                  Sign In here
                </button>
              </p>
            ) : (
              <p>
                New partner joining the movement?{' '}
                <button
                  type="button"
                  className="link-switch-mode"
                  onClick={() => handleModeSwitch('signup')}
                >
                  Create an account
                </button>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
