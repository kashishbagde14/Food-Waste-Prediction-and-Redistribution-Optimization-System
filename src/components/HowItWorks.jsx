import React, { useState } from 'react';
import { Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';
import {
  Step1Illustration,
  Step2Illustration,
  Step3Illustration,
  Step4Illustration,
} from './CuteIllustrations';
import { useCinematicReveal } from '../lib/useCinematicMotion';

const STEPS = [
  {
    step: '01',
    title: 'Food Donation',
    tagline: 'Instant Listing',
    description:
      'Restaurants, cafes and banquet halls log excess fresh food in seconds—specifying portions, preparation time, and dietary details.',
    illustration: <Step1Illustration />,
    highlight: 'Zero food goes to bins',
  },
  {
    step: '02',
    title: 'Smart Matching',
    tagline: 'Algorithm Pairing',
    description:
      'Our intelligent engine matches the donation with registered nearby NGOs based on distance, immediate demand, dietary needs, and storage capacity.',
    illustration: <Step2Illustration />,
    highlight: 'Optimized within minutes',
  },
  {
    step: '03',
    title: 'Food Collection',
    tagline: 'Reliable Pickup',
    description:
      'Verified delivery partners receive turn-by-turn route alerts, insulated thermal gear, and pickup coordinates to collect the meals securely.',
    illustration: <Step3Illustration />,
    highlight: 'Thermal safety guaranteed',
  },
  {
    step: '04',
    title: 'Food Distribution',
    tagline: 'Dignified Relief',
    description:
      'Wholesome, hot meals reach community kitchens, orphanages, and shelter centers directly to feed hungry individuals with care and dignity.',
    illustration: <Step4Illustration />,
    highlight: 'Nourishing local lives',
  },
];

export default function HowItWorks() {
  const [activeStep, setActiveStep] = useState(0);
  // Cinematic scroll-triggered reveal on step cards
  const stepsGridRef = useCinematicReveal({ selector: '.step-card', stagger: 0.1, duration: 0.95, y: 22 });

  return (
    <section id="how-it-works" className="how-it-works-section" aria-labelledby="how-it-works-heading">
      <div className="how-it-works-container">
        {/* Section Header */}
        <div className="section-header">
          <div className="section-pill">
            <Sparkles size={16} className="pill-icon" />
            <span>Seamless 4-Step Journey</span>
          </div>
          <h2 id="how-it-works-heading" className="section-title">
            How FeedForward Rescues Food
          </h2>
          <p className="section-subtitle">
            From commercial kitchens to community tables—our seamless platform makes food rescue
            as effortless as ordering a ride.
          </p>
        </div>

        {/* Steps Grid with Connectors */}
        <div className="steps-grid" ref={stepsGridRef}>
          {STEPS.map((item, index) => {
            const isSelected = activeStep === index;

            return (
              <div
                key={item.step}
                className={`step-card ${isSelected ? 'is-active-step' : ''}`}
                onClick={() => setActiveStep(index)}
                onMouseEnter={() => setActiveStep(index)}
              >
                <div className="step-card-header">
                  <span className="step-badge-number">{item.step}</span>
                  <span className="step-badge-tagline">{item.tagline}</span>
                </div>

                <div className="step-illustration-wrapper">
                  {item.illustration}
                </div>

                <h3 className="step-card-title">{item.title}</h3>
                <p className="step-card-description">{item.description}</p>

                <div className="step-card-footer">
                  <CheckCircle2 size={15} className="step-check-icon" />
                  <span>{item.highlight}</span>
                </div>

                {/* Animated Arrow Connector (hidden on last step) */}
                {index < STEPS.length - 1 && (
                  <div className="step-connector-arrow" aria-hidden="true">
                    <ArrowRight size={20} />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Interactive Step Detail Bar */}
        <div className="step-interactive-detail-bar">
          <div className="active-step-indicator">
            <span>Currently focused: </span>
            <strong>Step {STEPS[activeStep].step} – {STEPS[activeStep].title}</strong>
          </div>
          <div className="step-dots-group">
            {STEPS.map((s, idx) => (
              <button
                key={s.step}
                type="button"
                className={`step-dot ${activeStep === idx ? 'active' : ''}`}
                onClick={() => setActiveStep(idx)}
                aria-label={`Go to Step ${s.step}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
