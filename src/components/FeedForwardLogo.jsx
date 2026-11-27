import React from 'react';

/**
 * FeedForward Original Brand Mark & Wordmark
 *
 * Conceptual Architecture:
 * 1. The Circular Arc: Represents closed-loop food waste prevention & circular economy.
 * 2. The Forward Delta: Sweeps forward and upward signifying rapid redistribution & momentum.
 * 3. The Nourishment Droplet: A warm gold organic grain/droplet cradled at the center,
 *    symbolizing rescued nutrition delivered with dignity.
 */
export default function FeedForwardLogo({
  variant = 'full', // 'full' | 'icon' | 'mark' | 'badge'
  size = 36,
  light = false,
  className = '',
  style = {},
}) {
  const primaryColor = light ? '#FAF9F2' : '#174C3C';
  const secondaryColor = light ? '#A8C5A0' : '#2D6A4F';
  const goldColor = '#D4AF37';
  const goldLight = '#F4D98B';

  const markSvg = (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="feedforward-mark-svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ff-loop-grad" x1="8" y1="56" x2="56" y2="8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={primaryColor} />
          <stop offset="70%" stopColor={secondaryColor} />
          <stop offset="100%" stopColor="#3E8E68" />
        </linearGradient>
        <linearGradient id="ff-gold-grad" x1="26" y1="20" x2="42" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={goldLight} />
          <stop offset="100%" stopColor={goldColor} />
        </linearGradient>
        <filter id="ff-subtle-glow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#174C3C" floodOpacity="0.18" />
        </filter>
      </defs>

      {/* Main Circular Redistribution Ribbon: Sweeps in an unbroken Möbius-inspired trajectory */}
      <path
        d="M 14 36 C 10 24 18 12 32 12 C 44 12 52 20 54 32 C 55 41 48 50 38 52 C 28 54 18 48 16 40"
        stroke="url(#ff-loop-grad)"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />

      {/* Dynamic Forward Momentum Arrow: Accelerates out from the circular flow */}
      <path
        d="M 38 12 L 56 22 L 44 38"
        stroke="url(#ff-loop-grad)"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* The Central Nourishment Grain / Droplet: Cradled in the nexus of redistribution */}
      <path
        d="M 32 20 C 37 25 41 31 39 37 C 37 42 27 42 25 37 C 23 31 27 25 32 20 Z"
        fill="url(#ff-gold-grad)"
        filter="url(#ff-subtle-glow)"
      />

      {/* Inner Energy Core: Highlighting living vitality */}
      <circle cx="32" cy="34" r="2.5" fill="#FFFFFF" opacity="0.85" />
    </svg>
  );

  if (variant === 'icon' || variant === 'mark') {
    return (
      <div className={`feedforward-logo-icon ${className}`} style={{ display: 'inline-flex', alignItems: 'center', ...style }}>
        {markSvg}
      </div>
    );
  }

  return (
    <div
      className={`feedforward-logo-full ${light ? 'theme-light' : 'theme-dark'} ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.65rem',
        textDecoration: 'none',
        userSelect: 'none',
        ...style,
      }}
    >
      <div className="feedforward-logo-mark" style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
        {markSvg}
      </div>

      <div className="feedforward-brand-text" style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
        <span
          className="brand-wordmark-primary"
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontWeight: 700,
            fontSize: `${Math.max(16, size * 0.58)}px`,
            letterSpacing: '-0.02em',
            color: primaryColor,
          }}
        >
          Feed<span style={{ fontWeight: 800, color: goldColor, fontStyle: 'italic', marginLeft: '1px' }}>Forward</span>
        </span>
        <span
          className="brand-wordmark-tag"
          style={{
            fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
            fontSize: `${Math.max(8.5, size * 0.22)}px`,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            fontWeight: 600,
            color: light ? '#C8D8C4' : '#6A8A7A',
            marginTop: '2px',
          }}
        >
          Rescue &bull; Redistribute &bull; Relieve
        </span>
      </div>
    </div>
  );
}
