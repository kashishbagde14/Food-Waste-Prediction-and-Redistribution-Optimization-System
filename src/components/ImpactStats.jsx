import React, { useState, useEffect } from 'react';
import { Sparkles, RotateCcw, HelpCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import {
  MealBoxIllustration,
  RestaurantIllustration,
  HandsHeartIllustration,
  GrowingPlantIllustration,
} from './CuteIllustrations';
import { useCinematicReveal } from '../lib/useCinematicMotion';

// Counter hook that counts up from 0 to target value when card flips to back
function AnimatedNumber({ target, suffix = '', isVisible, duration = 1200 }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isVisible) {
      return;
    }

    let animationFrameId;
    const start = 0;
    const end = target;
    const startTime = performance.now();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      const currentVal = Math.floor(easeProgress * (end - start) + start);
      setCount(currentVal);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animate);
      } else {
        setCount(end);
      }
    };

    animationFrameId = requestAnimationFrame(animate);
    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [isVisible, target, duration]);

  if (!isVisible) {
    return <span>0{suffix}</span>;
  }

  return (
    <span>
      {count.toLocaleString()}
      {suffix}
    </span>
  );
}

const CARDS_DATA = [
  {
    id: 'meals',
    category: 'Meals Rescued',
    frontHint: 'Tap to discover',
    illustration: <MealBoxIllustration />,
    targetValue: 12500,
    suffix: '+',
    unit: '',
    backTitle: '12,500+',
    backLabel: 'Meals Rescued',
    backDescription:
      'Fresh, high-quality portions redirected from premier dining partners to neighborhood community shelters.',
    badge: 'Zero Hunger Goal',
  },
  {
    id: 'donors',
    category: 'Food Donors',
    frontHint: 'Tap to discover',
    illustration: <RestaurantIllustration />,
    targetValue: 180,
    suffix: '+',
    unit: '',
    backTitle: '180+',
    backLabel: 'Food Donors',
    backDescription:
      'Local cafes, artisan bakeries, banquet halls, and farm-to-table restaurants sharing their edible surplus daily.',
    badge: 'Verified Partners',
  },
  {
    id: 'ngos',
    category: 'NGO Partners',
    frontHint: 'Tap to discover',
    illustration: <HandsHeartIllustration />,
    targetValue: 45,
    suffix: '+',
    unit: '',
    backTitle: '45+',
    backLabel: 'NGO Partners',
    backDescription:
      'Grassroots welfare centers, youth food banks, and elderly nourishment programs coordinating targeted deliveries.',
    badge: 'Direct Relief',
  },
  {
    id: 'waste',
    category: 'Food Waste Prevented',
    frontHint: 'Tap to discover',
    illustration: <GrowingPlantIllustration />,
    targetValue: 8200,
    suffix: '+ kg',
    unit: 'kg',
    backTitle: '8,200+ kg',
    backLabel: 'Food Waste Prevented',
    backDescription:
      'Massive reduction in landfill decay, conserving municipal water and mitigating greenhouse methane emissions.',
    badge: 'Climate Impact',
  },
];

export default function ImpactStats() {
  // Each card's flip state is managed independently
  const [flippedCards, setFlippedCards] = useState({
    meals: false,
    donors: false,
    ngos: false,
    waste: false,
  });

  // Cinematic scroll-triggered reveal on flip card grid
  const flipCardsGridRef = useCinematicReveal({ selector: '.flip-card-perspective-wrapper', stagger: 0.11, duration: 0.95, y: 24 });

  const toggleCard = (id) => {
    setFlippedCards((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleKeyDown = (e, id) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleCard(id);
    }
  };

  const flipAllCards = () => {
    const allFlipped = Object.values(flippedCards).every(Boolean);
    setFlippedCards({
      meals: !allFlipped,
      donors: !allFlipped,
      ngos: !allFlipped,
      waste: !allFlipped,
    });
  };

  return (
    <section id="our-impact" className="impact-section" aria-labelledby="impact-heading">
      <div className="impact-container">
        {/* Section Header */}
        <div className="section-header">
          <div className="section-pill">
            <Sparkles size={16} className="pill-icon" />
            <span>Real-time Community Impact</span>
          </div>
          <h2 id="impact-heading" className="section-title">
            Measurable Change, Meal by Meal
          </h2>
          <p className="section-subtitle">
            Every rescue mission connects surplus supply with immediate hunger relief.
            Interact with the cards below to uncover our journey together.
          </p>
          <div className="impact-quick-action">
            <button
              type="button"
              onClick={flipAllCards}
              className="flip-all-btn"
              aria-label="Flip all impact cards at once"
            >
              <RotateCcw size={16} />
              <span>
                {Object.values(flippedCards).every(Boolean) ? 'Flip All Back' : 'Reveal All Statistics'}
              </span>
            </button>
          </div>
        </div>

        {/* 3D Flip Cards Grid */}
        <div className="flip-cards-grid" role="region" aria-label="Interactive 3D Impact Statistics Cards" ref={flipCardsGridRef}>
          {CARDS_DATA.map((card) => {
            const isFlipped = flippedCards[card.id];

            return (
              <div
                key={card.id}
                className="flip-card-perspective-wrapper"
              >
                <div
                  className={`flip-card-inner ${isFlipped ? 'is-flipped' : ''}`}
                  onClick={() => toggleCard(card.id)}
                  onKeyDown={(e) => handleKeyDown(e, card.id)}
                  tabIndex={0}
                  role="button"
                  aria-pressed={isFlipped}
                  aria-label={`${card.category}. ${isFlipped ? 'Revealed: ' + card.backTitle : 'Press Enter or Space to reveal statistics'}`}
                >
                  {/* FRONT SIDE */}
                  {/* Initially all cards show ONLY front: illustration, category, tap to discover hint */}
                  <div className="flip-card-face flip-card-front">
                    <div className="card-top-tag">
                      <span className="dot-indicator"></span>
                      <span>Prototype Metric</span>
                    </div>

                    <div className="front-illustration-box">
                      {card.illustration}
                    </div>

                    <div className="front-meta">
                      <h3 className="front-category-title">{card.category}</h3>
                      <div className="reveal-hint-pill">
                        <span>{card.frontHint}</span>
                        <ArrowRight size={14} className="hint-arrow" />
                      </div>
                    </div>
                  </div>

                  {/* BACK SIDE */}
                  {/* Revealed ONLY when user clicks */}
                  <div className="flip-card-face flip-card-back">
                    <div className="card-badge-row">
                      <span className="back-badge">
                        <ShieldCheck size={14} />
                        {card.badge}
                      </span>
                      <button
                        type="button"
                        className="flip-back-icon-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleCard(card.id);
                        }}
                        title="Flip back to front"
                        aria-label="Flip back to front"
                      >
                        <RotateCcw size={14} />
                      </button>
                    </div>

                    <div className="back-number-display">
                      <div className="back-counter-value">
                        <AnimatedNumber
                          target={card.targetValue}
                          suffix={card.suffix}
                          isVisible={isFlipped}
                        />
                      </div>
                      <h4 className="back-category-label">{card.backLabel}</h4>
                    </div>

                    <p className="back-description-text">{card.backDescription}</p>

                    <div className="back-card-footer">
                      <span className="back-click-return">Click anywhere to flip back</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Prototype Disclaimer as required */}
        <div className="prototype-disclaimer-banner">
          <HelpCircle size={18} className="disclaimer-icon" />
          <p>
            <strong>Prototype Notice:</strong> All statistics are illustrative sample figures for the
            prototype and must not be presented as verified real-world impact. Real telemetry will sync
            upon production release.
          </p>
        </div>
      </div>
    </section>
  );
}
