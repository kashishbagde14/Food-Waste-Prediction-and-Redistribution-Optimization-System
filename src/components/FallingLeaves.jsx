import React, { useMemo, useState } from 'react';

/**
 * Website-wide subtle falling leaf animation
 * Lightweight SVG leaves, random horizontal drift, gentle rotation
 * pointer-events: none, respects prefers-reduced-motion
 */
export default function FallingLeaves() {
  const [leavesEnabled, setLeavesEnabled] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return true;
  });

  // Pre-generate 18 leaf instances with varying parameters
  const leaves = useMemo(() => {
    const leafTypes = [
      // Leaf SVG path variant 1
      'M12 2C8 7 6 14 12 22C18 14 16 7 12 2Z',
      // Leaf SVG path variant 2 (curved)
      'M3 21C3 21 8 16 10 10C12 4 19 2 19 2C19 2 17 8 14 13C11 18 3 21 3 21Z',
      // Leaf SVG path variant 3 (maple-ish round)
      'M12 3C15 8 20 10 20 15C20 19 16 22 12 22C8 22 4 19 4 15C4 10 9 8 12 3Z',
    ];

    const leafColors = [
      '#A8C5A0', // Sage green
      '#174C3C', // Forest green
      '#87AD7E', // Mid green
      '#F4D98B', // Soft gold autumn leaf
      '#C5DAB8', // Pale sage
    ];

    return Array.from({ length: 18 }).map((_, i) => ({
      id: i,
      left: `${(i * 5.6 + Math.sin(i * 3) * 3) % 96}%`,
      animationDuration: `${10 + (i % 6) * 2.2}s`,
      animationDelay: `${(i * 0.9) % 8}s`,
      size: 16 + (i % 4) * 6,
      opacity: 0.35 + (i % 3) * 0.18,
      path: leafTypes[i % leafTypes.length],
      color: leafColors[i % leafColors.length],
      swayClass: i % 2 === 0 ? 'leaf-sway-left' : 'leaf-sway-right',
    }));
  }, []);

  if (!leavesEnabled) {
    return (
      <button
        type="button"
        className="leaves-toggle-badge"
        onClick={() => setLeavesEnabled(true)}
        title="Enable ambient falling leaves"
        aria-label="Enable falling leaves"
      >
        🍃 Leaves: Off
      </button>
    );
  }

  return (
    <>
      <div className="falling-leaves-container" aria-hidden="true">
        {leaves.map((leaf) => (
          <div
            key={leaf.id}
            className={`falling-leaf-wrapper ${leaf.swayClass}`}
            style={{
              left: leaf.left,
              animationDuration: leaf.animationDuration,
              animationDelay: leaf.animationDelay,
            }}
          >
            <svg
              width={leaf.size}
              height={leaf.size}
              viewBox="0 0 24 24"
              fill={leaf.color}
              style={{ opacity: leaf.opacity }}
              className="falling-leaf-svg"
            >
              <path d={leaf.path} />
            </svg>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="leaves-toggle-badge"
        onClick={() => setLeavesEnabled(false)}
        title="Disable ambient falling leaves"
        aria-label="Disable falling leaves"
      >
        🍃 Leaves: On
      </button>
    </>
  );
}
