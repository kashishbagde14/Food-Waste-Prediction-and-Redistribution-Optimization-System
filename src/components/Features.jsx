import React, { useState } from 'react';
import {
  Compass,
  Navigation,
  Clock,
  Flame,
  Route,
  BarChart3,
  Sparkles,
} from 'lucide-react';
import { useCinematicReveal } from '../lib/useCinematicMotion';

const FEATURES = [
  {
    id: 'matching',
    title: 'Smart NGO Matching',
    subtitle: 'Demand-aware pairing',
    description:
      'Matches surplus donations with the closest accredited NGOs according to real-time distance, dietary demand profiles, and cold-storage capacity.',
    icon: <Compass size={24} />,
    tag: 'Automated AI',
    interactivePreview: {
      type: 'match',
      metric: '98.4%',
      label: 'Optimal Route Match Score',
    },
  },
  {
    id: 'tracking',
    title: 'Real-Time GPS Tracking',
    subtitle: 'Live transit visibility',
    description:
      'Tracks delivery partners during active transit with turn-by-turn ETA updates, route adjustments, and live status verification for donors and receivers.',
    icon: <Navigation size={24} />,
    tag: 'Live Telemetry',
    interactivePreview: {
      type: 'gps',
      metric: '7 mins',
      label: 'Avg Arrival to Pickup',
    },
  },
  {
    id: 'countdown',
    title: 'Food Rescue Countdown',
    subtitle: 'Safety first timeline',
    description:
      'Highlights donations approaching their safe consumption and pickup deadlines to prioritize swift redistribution before safety windows expire.',
    icon: <Clock size={24} />,
    tag: 'Food Safety',
    interactivePreview: {
      type: 'timer',
      metric: '01:42:30',
      label: 'Safe Window Countdown',
    },
  },
  {
    id: 'heatmaps',
    title: 'Demand Heatmaps',
    subtitle: 'Predictive hunger mapping',
    description:
      'Visualizes NGO-provided community demand data and seasonal requirements to position volunteer couriers exactly where hungry families reside.',
    icon: <Flame size={24} />,
    tag: 'Data Visualization',
    interactivePreview: {
      type: 'heat',
      metric: '14 Zones',
      label: 'High Need Neighborhoods',
    },
  },
  {
    id: 'routes',
    title: 'Smart Route Optimization',
    subtitle: 'Eco multi-stop routes',
    description:
      'Empowers delivery couriers with consolidated multi-pickup routes, avoiding traffic bottlenecks and lowering EV battery consumption.',
    icon: <Route size={24} />,
    tag: 'Green Routing',
    interactivePreview: {
      type: 'route',
      metric: '-32%',
      label: 'Lower Travel Emissions',
    },
  },
  {
    id: 'analytics',
    title: 'Sustainability Analytics',
    subtitle: 'ESG & carbon reporting',
    description:
      'Measures food rescued, municipal landfill diversion, and water savings with downloadable ESG certification reports for enterprise partners.',
    icon: <BarChart3 size={24} />,
    tag: 'ESG Verified',
    interactivePreview: {
      type: 'analytics',
      metric: '24.6 tons',
      label: 'CO2e Landfill Offset',
    },
  },
];

export default function Features() {
  const [activeFeature, setActiveFeature] = useState(FEATURES[0].id);
  // Cinematic scroll-triggered reveal on feature cards
  const featuresGridRef = useCinematicReveal({ selector: '.feature-card', stagger: 0.09, duration: 0.9, y: 20 });

  return (
    <section id="features" className="features-section" aria-labelledby="features-heading">
      <div className="features-container">
        {/* Section Header */}
        <div className="section-header">
          <div className="section-pill">
            <Sparkles size={16} className="pill-icon" />
            <span>Platform Capabilities</span>
          </div>
          <h2 id="features-heading" className="section-title">
            Engineered for Efficient Food Rescue
          </h2>
          <p className="section-subtitle">
            Our platform combines predictive logistics, automated matching, and strict hygiene
            deadlines so wholesome meals find the right tables safely and promptly.
          </p>
        </div>

        {/* 6 Features Grid */}
        <div className="features-grid" ref={featuresGridRef}>
          {FEATURES.map((feat) => {
            const isSelected = activeFeature === feat.id;

            return (
              <div
                key={feat.id}
                className={`feature-card ${isSelected ? 'is-selected' : ''}`}
                onClick={() => setActiveFeature(feat.id)}
                onMouseEnter={() => setActiveFeature(feat.id)}
              >
                <div className="feature-card-header">
                  <div className="feature-icon-wrapper">
                    {feat.icon}
                  </div>
                  <span className="feature-tag">{feat.tag}</span>
                </div>

                <h3 className="feature-title">{feat.title}</h3>
                <span className="feature-subtitle">{feat.subtitle}</span>
                <p className="feature-description">{feat.description}</p>

                {/* Interactive Metric Preview Box */}
                <div className="feature-preview-bar">
                  <div className="feature-metric-number">
                    {feat.interactivePreview.metric}
                  </div>
                  <div className="feature-metric-label">
                    {feat.interactivePreview.label}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
