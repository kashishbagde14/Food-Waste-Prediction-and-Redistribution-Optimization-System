import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, Leaf, Sparkles, AlertCircle } from 'lucide-react';

export default function Modal({ isOpen, mode, onClose }) {
  if (!isOpen) return null;

  return <ModalDialogContent mode={mode} onClose={onClose} />;
}

function ModalDialogContent({ mode, onClose }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'Restaurant',
    organization: '',
    mealsCount: '30',
    notes: '',
  });
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    // Disable body scroll when modal is open
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const getModalTitle = () => {
    if (mode === 'login') return 'Login to FeedForward';
    if (mode === 'donate') return 'Log Surplus Food Donation';
    if (mode === 'partner') return 'Join as an Accredited Partner';
    if (mode === 'category-restaurants') return 'Restaurant Onboarding';
    if (mode === 'category-ngos') return 'NGO & Charity Registration';
    if (mode === 'category-delivery') return 'Delivery Courier Signup';
    if (mode === 'category-communities') return 'Community Food Access';
    return 'Get Started with FeedForward';
  };

  return (
    <div
      className="modal-backdrop-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-headline"
    >
      <div
        className="modal-card-box"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="modal-close-icon-btn"
          onClick={onClose}
          aria-label="Close modal dialog"
        >
          <X size={20} />
        </button>

        <div className="modal-header">
          <div className="modal-icon-badge">
            <Leaf size={20} className="modal-leaf" />
          </div>
          <h3 id="modal-headline" className="modal-title">
            {getModalTitle()}
          </h3>
          <p className="modal-subtitle">
            Experience our simulated food rescue workflow. All inputs test interactive UX.
          </p>
        </div>

        {submitted ? (
          <div className="modal-success-state">
            <div className="success-icon-wrap">
              <CheckCircle2 size={48} className="success-icon" />
            </div>
            <h4 className="success-heading">Simulation Submitted Successfully!</h4>
            <p className="success-desc">
              Thank you for exploring FeedForward. In the live production version, our automated
              engine immediately matches your food listing with verified local relief partners.
            </p>
            <div className="sample-receipt-box">
              <div className="receipt-line">
                <span>Contact:</span>
                <strong>{formData.name || 'Sample Partner'}</strong>
              </div>
              <div className="receipt-line">
                <span>Role:</span>
                <strong>{formData.role}</strong>
              </div>
              <div className="receipt-line">
                <span>Status:</span>
                <span className="receipt-status-pill">Simulated Match Active</span>
              </div>
            </div>
            <button
              type="button"
              className="modal-done-btn"
              onClick={onClose}
            >
              Back to Website
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="modal-form">
            {mode === 'login' ? (
              <>
                <div className="form-group">
                  <label htmlFor="loginEmail">Email Address</label>
                  <input
                    id="loginEmail"
                    type="email"
                    required
                    placeholder="partner@kitchen.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="loginPassword">Password</label>
                  <input
                    id="loginPassword"
                    type="password"
                    required
                    placeholder="••••••••••••"
                  />
                </div>
                <div className="prototype-note">
                  <AlertCircle size={14} />
                  <span>Prototype Login: Click below to sign in with simulated credentials.</span>
                </div>
                <button type="submit" className="modal-submit-btn">
                  <span>Sign In to Dashboard</span>
                </button>
              </>
            ) : (
              <>
                <div className="form-row-duo">
                  <div className="form-group">
                    <label htmlFor="fullName">Full Name</label>
                    <input
                      id="fullName"
                      type="text"
                      required
                      placeholder="Chef Alex Rivera"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="userEmail">Work Email</label>
                    <input
                      id="userEmail"
                      type="email"
                      required
                      placeholder="alex@olivebistro.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-row-duo">
                  <div className="form-group">
                    <label htmlFor="userRole">I am registering as</label>
                    <select
                      id="userRole"
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    >
                      <option value="Restaurant">Restaurant / Cafe Donor</option>
                      <option value="NGO">NGO / Charity Center</option>
                      <option value="Delivery Partner">Green Delivery Courier</option>
                      <option value="Community Member">Community Volunteer</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="orgName">Organization / Brand</label>
                    <input
                      id="orgName"
                      type="text"
                      placeholder="Olive & Sage Bistro"
                      value={formData.organization}
                      onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                    />
                  </div>
                </div>

                {mode === 'donate' && (
                  <div className="form-group">
                    <label htmlFor="mealCount">Estimated Surplus Meals Available</label>
                    <input
                      id="mealCount"
                      type="number"
                      min="5"
                      max="500"
                      value={formData.mealsCount}
                      onChange={(e) => setFormData({ ...formData, mealsCount: e.target.value })}
                    />
                  </div>
                )}

                <div className="form-group">
                  <label htmlFor="notes">Notes &amp; Dietary Specifications</label>
                  <textarea
                    id="notes"
                    rows="2"
                    placeholder="E.g., 40 Vegetarian Bento boxes prepared today at 14:00, stored in chiller."
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  />
                </div>

                <div className="prototype-note">
                  <AlertCircle size={14} />
                  <span>Prototype Note: Form submission demonstrates real-time state flow without backend writes.</span>
                </div>

                <button type="submit" className="modal-submit-btn">
                  <Sparkles size={16} />
                  <span>Submit Simulated Registration</span>
                </button>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
