import React, { useState } from 'react';
import { X, CheckCircle2, Star, ShieldCheck, Heart, AlertCircle } from 'lucide-react';
import { advanceDeliveryStage } from '../../lib/deliveryService';

export default function DeliveryHandoverModal({
  isOpen,
  onClose,
  deliveryItem,
  client,
  user,
  userRole = 'courier', // 'courier' | 'ngo'
  onHandoverCompleted,
}) {
  const [foodQuality, setFoodQuality] = useState(5);
  const [punctuality, setPunctuality] = useState(5);
  const [packaging, setPackaging] = useState(5);
  const [overallRating, setOverallRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [sealConfirmed, setSealConfirmed] = useState(true);
  const [tempConfirmed, setTempConfirmed] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen || !deliveryItem) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!sealConfirmed || !tempConfirmed) {
      setErrorMsg('Please verify both thermal temperature and tamper-evident seal before confirming handover.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      // 1. Advance stage to 'delivered'
      await advanceDeliveryStage(
        client,
        user,
        deliveryItem.delivery_id || deliveryItem.id,
        deliveryItem.id,
        'delivered',
        {
          donorId: deliveryItem.donor_id,
          ngoId: deliveryItem.claimed_by_ngo_id,
          donationTitle: deliveryItem.title,
          notes: `Handover verified by ${userRole}. Overall: ${overallRating}/5. Feedback: ${feedback}`,
        }
      );

      // 2. Submit review to delivery_reviews table
      if (client && user?.id) {
        try {
          await client.from('delivery_reviews').insert([{
            donation_id: deliveryItem.id,
            delivery_id: deliveryItem.delivery_id || null,
            reviewer_id: user.id,
            reviewer_role: userRole,
            recipient_id: userRole === 'courier' ? deliveryItem.claimed_by_ngo_id : deliveryItem.assigned_courier_id,
            food_quality_rating: foodQuality,
            punctuality_rating: punctuality,
            packaging_rating: packaging,
            overall_rating: overallRating,
            feedback_text: feedback,
            created_at: new Date().toISOString(),
          }]);
        } catch (revErr) {
          console.info('Review submit note:', revErr);
        }
      }

      setSubmitting(false);
      if (onHandoverCompleted) onHandoverCompleted(deliveryItem);
      onClose();
    } catch (err) {
      setSubmitting(false);
      setErrorMsg(err.message || 'Failed to complete handover');
    }
  };

  return (
    <div className="ff-modal-backdrop" style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(16, 59, 48, 0.7)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2100,
      padding: '1rem',
    }}>
      <div className="ff-modal-card" style={{
        background: '#FAF9F2',
        borderRadius: '20px',
        maxWidth: '520px',
        width: '100%',
        maxHeight: '92vh',
        overflowY: 'auto',
        boxShadow: '0 24px 60px rgba(0,0,0,0.25)',
        border: '1px solid rgba(23, 76, 60, 0.15)',
        color: '#174C3C',
      }}>
        <div style={{
          padding: '1.4rem 1.5rem',
          borderBottom: '1px solid rgba(23, 76, 60, 0.1)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <div>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.12em', fontWeight: 700, color: '#2D6A4F' }}>
              Final Stage 10 &bull; Verification
            </span>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 700, fontFamily: 'Playfair Display, serif', margin: '2px 0 0' }}>
              Confirm Food Rescue Handover
            </h2>
          </div>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#174C3C' }}>
            <X size={20} />
          </button>
        </div>

        {errorMsg && (
          <div style={{ margin: '1rem 1.5rem 0', padding: '10px 14px', borderRadius: '10px', background: '#FEE2E2', color: '#991B1B', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
          {/* Donation Summary Card */}
          <div style={{ background: 'rgba(23, 76, 60, 0.05)', borderRadius: '12px', padding: '12px 16px', border: '1px solid rgba(23, 76, 60, 0.1)' }}>
            <strong style={{ display: 'block', fontSize: '14px', marginBottom: '4px' }}>{deliveryItem.title}</strong>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#475569' }}>
              <span>Quantity: <strong>{deliveryItem.portions} meals</strong></span>
              <span>Code: <strong>{deliveryItem.delivery_code || 'FF-PU-7741'}</strong></span>
            </div>
          </div>

          {/* Verification Checkboxes */}
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '8px' }}>
              Safety &amp; Compliance Checklist
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={sealConfirmed}
                  onChange={(e) => setSealConfirmed(e.target.checked)}
                  style={{ accentColor: '#174C3C', width: '16px', height: '16px' }}
                />
                <span>Tamper-evident food container seal intact upon handover</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={tempConfirmed}
                  onChange={(e) => setTempConfirmed(e.target.checked)}
                  style={{ accentColor: '#174C3C', width: '16px', height: '16px' }}
                />
                <span>Thermal holding temperature verified (safe edible state)</span>
              </label>
            </div>
          </div>

          {/* Rating */}
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>
              Overall Rescue Experience ({overallRating}/5)
            </label>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setOverallRating(star)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px' }}
                >
                  <Star
                    size={26}
                    fill={star <= overallRating ? '#D4AF37' : 'none'}
                    color={star <= overallRating ? '#D4AF37' : '#CBD5E1'}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Feedback */}
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
              Optional Handover Notes / Feedback
            </label>
            <textarea
              rows="3"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="e.g. Delivered on time, food warmly received by shelter manager..."
              style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', background: '#FFFFFF', resize: 'vertical' }}
            />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '0.5rem' }}>
            <button
              type="button"
              onClick={onClose}
              style={{ padding: '10px 18px', borderRadius: '10px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#475569', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: '10px 22px',
                borderRadius: '10px',
                border: 'none',
                background: '#174C3C',
                color: '#FAF9F2',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 14px rgba(23, 76, 60, 0.28)',
              }}
            >
              <CheckCircle2 size={16} />
              <span>{submitting ? 'Confirming...' : 'Mark Mission Completed'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
