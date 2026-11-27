import React, { useState, useEffect } from 'react';
import { ShoppingBag, HeartHandshake, Clock, CheckCircle2, TrendingUp, Sparkles } from 'lucide-react';

// Hook for smooth count-up animation
function useCountUp(targetNumber, duration = 1200) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = parseInt(targetNumber, 10) || 0;
    if (end === 0) {
      setCount(0);
      return;
    }

    const startTime = performance.now();
    let frameId;

    const updateCount = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(eased * end));

      if (progress < 1) {
        frameId = requestAnimationFrame(updateCount);
      } else {
        setCount(end);
      }
    };

    frameId = requestAnimationFrame(updateCount);
    return () => cancelAnimationFrame(frameId);
  }, [targetNumber, duration]);

  return count;
}

function StatCard({ title, value, subtitle, icon: Icon, accentClass, trendText }) {
  const animatedValue = useCountUp(value);

  // 3D card tilt effect
  const handleMouseMove = (e) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -6;
    const rotateY = ((x - centerX) / centerX) * 6;
    card.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-5px)`;
  };

  const handleMouseLeave = (e) => {
    e.currentTarget.style.transform = 'perspective(800px) rotateX(0deg) rotateY(0deg) translateY(0)';
  };

  return (
    <div
      className={`stat-card-3d ${accentClass}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div className="stat-card-bg-glow" />
      <div className="stat-card-header">
        <span className="stat-card-title">{title}</span>
        <div className="stat-icon-wrapper">
          <Icon size={20} />
        </div>
      </div>

      <div className="stat-card-body">
        <div className="stat-number-row">
          <span className="stat-number">{animatedValue.toLocaleString()}</span>
          {trendText && (
            <span className="stat-trend-tag">
              <TrendingUp size={12} />
              <span>{trendText}</span>
            </span>
          )}
        </div>
        <p className="stat-subtitle">{subtitle}</p>
      </div>
    </div>
  );
}

export default function StatsCardDeck({ donations = [] }) {
  // 1. Total Donations: Total count of donations from this restaurant
  const totalDonations = donations.length;

  // 2. Meals Rescued: Quantities of completed donations (status 'delivered' or 'completed')
  // Consistently defined from completed records
  const mealsRescued = donations
    .filter((d) => d.status === 'delivered' || d.status === 'completed')
    .reduce((acc, curr) => acc + (Number(curr.portions) || 0), 0);

  // 3. Pending Pickups: Active matched or in_transit donations
  const pendingPickups = donations.filter(
    (d) => d.status === 'matched' || d.status === 'in_transit'
  ).length;

  // 4. Completed Donations: Number of completed rescue batches
  const completedDonations = donations.filter(
    (d) => d.status === 'delivered' || d.status === 'completed'
  ).length;

  return (
    <section className="stats-section-wrapper" aria-label="Restaurant Impact Statistics">
      <div className="stats-grid-4">
        <StatCard
          title="Total Donations"
          value={totalDonations}
          subtitle="All surplus batches logged"
          icon={ShoppingBag}
          accentClass="accent-forest"
          trendText="Verified Log"
        />

        <StatCard
          title="Meals Rescued"
          value={mealsRescued}
          subtitle="Confirmed distributed portions"
          icon={HeartHandshake}
          accentClass="accent-sage"
          trendText="Zero Waste"
        />

        <StatCard
          title="Pending Pickups"
          value={pendingPickups}
          subtitle="Awaiting courier or in transit"
          icon={Clock}
          accentClass="accent-yellow"
          trendText="Live Active"
        />

        <StatCard
          title="Completed Rescues"
          value={completedDonations}
          subtitle="Safely delivered to shelters"
          icon={CheckCircle2}
          accentClass="accent-teal"
          trendText="100% Impact"
        />
      </div>
    </section>
  );
}
