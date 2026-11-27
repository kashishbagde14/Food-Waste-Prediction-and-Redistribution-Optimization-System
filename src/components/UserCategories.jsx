import React from 'react';
import { Utensils, HeartHandshake, Bike, Users, ArrowRight } from 'lucide-react';
import {
  RestaurantIllustration,
  HandsHeartIllustration,
  FoodBasketIllustration,
} from './CuteIllustrations';

const CATEGORIES = [
  {
    id: 'restaurants',
    title: 'Restaurants',
    quote: 'Turn your surplus into someone’s next meal.',
    description:
      'Reduce food inventory costs, claim sustainability tax credits, and boost community goodwill while eliminating edible kitchen waste.',
    icon: <Utensils size={24} />,
    illustration: <RestaurantIllustration />,
    ctaText: 'Partner as Restaurant',
    badge: 'Donors & Cafes',
    colorTheme: 'theme-forest',
  },
  {
    id: 'ngos',
    title: 'NGOs',
    quote: 'Find available donations and feed more communities.',
    description:
      'Receive instant notifications when verified surplus food is logged within your distribution zone. Feed shelter residents with dignity.',
    icon: <HeartHandshake size={24} />,
    illustration: <HandsHeartIllustration />,
    ctaText: 'Register as NGO',
    badge: 'Relief Charities',
    colorTheme: 'theme-cream',
  },
  {
    id: 'delivery',
    title: 'Delivery Partners',
    quote: 'Become the bridge between surplus and need.',
    description:
      'Use electric two-wheelers or vans during flexible shifts. Earn carbon rescue incentives while delivering warm meals to those who care.',
    icon: <Bike size={24} />,
    illustration: <FoodBasketIllustration />,
    ctaText: 'Ride for Good',
    badge: 'Green Couriers',
    colorTheme: 'theme-sage',
  },
  {
    id: 'communities',
    title: 'Communities',
    quote: 'Find food assistance and nearby distribution drives.',
    description:
      'Discover local pantry drives, volunteer at community kitchens, or request aid for neighborhood families in need without stigma.',
    icon: <Users size={24} />,
    illustration: <FoodBasketIllustration />,
    ctaText: 'Find Food Drives',
    badge: 'Local Neighborhoods',
    colorTheme: 'theme-yellow',
  },
];

export default function UserCategories({ onOpenModal }) {
  return (
    <section id="user-categories" className="categories-section" aria-labelledby="categories-heading">
      <div className="categories-container">
        {/* Section Header */}
        <div className="section-header">
          <div className="section-pill">
            <span>Our Ecosystem</span>
          </div>
          <h2 id="categories-heading" className="section-title">
            Built for Every Stakeholder
          </h2>
          <p className="section-subtitle">
            Whether you run a Michelin-starred kitchen, organize neighborhood relief, or ride
            an electric scooter—FeedForward unites all hands in the circle of nourishment.
          </p>
        </div>

        {/* 4 User Categories Cards */}
        <div className="categories-grid">
          {CATEGORIES.map((cat) => (
            <div key={cat.id} className={`category-card ${cat.colorTheme}`}>
              <div className="category-card-top">
                <div className="category-icon-bubble">
                  {cat.icon}
                </div>
                <span className="category-badge-chip">{cat.badge}</span>
              </div>

              <div className="category-illustration-slot">
                {cat.illustration}
              </div>

              <div className="category-content">
                <h3 className="category-card-title">{cat.title}</h3>
                <blockquote className="category-quote">
                  "{cat.quote}"
                </blockquote>
                <p className="category-description">{cat.description}</p>
              </div>

              <div className="category-footer">
                <button
                  type="button"
                  className="category-cta-btn"
                  onClick={() => onOpenModal('category-' + cat.id)}
                >
                  <span>{cat.ctaText}</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
