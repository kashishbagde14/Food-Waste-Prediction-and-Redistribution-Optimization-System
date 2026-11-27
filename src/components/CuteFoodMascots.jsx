import React, { useState, useEffect } from 'react';

/**
 * Delightful 2D Food Mascots & Earth Character
 * Styled in FeedForward palette: Forest Green (#174C3C), Sage (#A8C5A0),
 * Cream (#FAF9F2), Warm Beige (#F0EEDC), Soft Yellow (#F4D98B)
 */

export function CuteAppleMascot({ size = 48, className = '' }) {
  const [blinking, setBlinking] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setBlinking(true);
      setTimeout(() => setBlinking(false), 180);
    }, 3800);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className={`cute-mascot apple-mascot ${className}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="mascot-svg">
        {/* Shadow */}
        <ellipse cx="32" cy="58" rx="18" ry="4" fill="#103B30" opacity="0.15" />
        {/* Apple Body */}
        <path
          d="M32 18 C22 10, 10 18, 10 34 C10 48, 22 56, 32 54 C42 56, 54 48, 54 34 C54 18, 42 10, 32 18 Z"
          fill="#E53935"
        />
        {/* Apple Highlight */}
        <path d="M18 24 C14 30, 14 38, 18 42" stroke="#FF8A80" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
        {/* Stem */}
        <path d="M32 18 C33 12, 36 8, 38 6" stroke="#5D4037" strokeWidth="3" strokeLinecap="round" />
        {/* Cute Green Leaf */}
        <path d="M34 12 C40 10, 44 14, 42 16 C38 18, 34 15, 34 12 Z" fill="#4CAF50" />

        {/* Eyes */}
        {blinking ? (
          <g>
            <line x1="22" y1="32" x2="28" y2="32" stroke="#212121" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="36" y1="32" x2="42" y2="32" stroke="#212121" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <circle cx="25" cy="32" r="3" fill="#212121" />
            <circle cx="26" cy="31" r="1" fill="#FFFFFF" />
            <circle cx="39" cy="32" r="3" fill="#212121" />
            <circle cx="40" cy="31" r="1" fill="#FFFFFF" />
          </g>
        )}

        {/* Cheeks */}
        <circle cx="20" cy="36" r="3" fill="#FF8A80" opacity="0.6" />
        <circle cx="44" cy="36" r="3" fill="#FF8A80" opacity="0.6" />

        {/* Smile */}
        <path d="M28 36 Q32 41 36 36" stroke="#212121" strokeWidth="2" strokeLinecap="round" fill="none" />
      </svg>
    </div>
  );
}

export function CuteCarrotMascot({ size = 48, className = '' }) {
  const [blinking, setBlinking] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setBlinking(true);
      setTimeout(() => setBlinking(false), 200);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className={`cute-mascot carrot-mascot ${className}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="mascot-svg">
        <ellipse cx="32" cy="59" rx="14" ry="3.5" fill="#103B30" opacity="0.15" />
        {/* Carrot Greens */}
        <path d="M32 18 C30 10, 26 8, 24 6" stroke="#4CAF50" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M32 18 C32 8, 34 6, 36 4" stroke="#4CAF50" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M32 18 C35 10, 40 8, 42 7" stroke="#4CAF50" strokeWidth="2.5" strokeLinecap="round" />

        {/* Carrot Body */}
        <path d="M22 20 Q32 18 42 20 Q38 46 32 58 Q26 46 22 20 Z" fill="#FF7043" />
        {/* Texture lines */}
        <line x1="26" y1="28" x2="30" y2="27" stroke="#E64A19" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="34" y1="36" x2="38" y2="35" stroke="#E64A19" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="28" y1="44" x2="32" y2="43" stroke="#E64A19" strokeWidth="1.5" strokeLinecap="round" />

        {/* Eyes */}
        {blinking ? (
          <g>
            <line x1="28" y1="29" x2="31" y2="29" stroke="#212121" strokeWidth="2" strokeLinecap="round" />
            <line x1="35" y1="29" x2="38" y2="29" stroke="#212121" strokeWidth="2" strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <circle cx="29" cy="29" r="2.5" fill="#212121" />
            <circle cx="30" cy="28.5" r="0.8" fill="#FFFFFF" />
            <circle cx="36" cy="29" r="2.5" fill="#212121" />
            <circle cx="37" cy="28.5" r="0.8" fill="#FFFFFF" />
          </g>
        )}

        {/* Cheeks & Smile */}
        <circle cx="26" cy="33" r="2" fill="#FFA726" opacity="0.6" />
        <circle cx="39" cy="33" r="2" fill="#FFA726" opacity="0.6" />
        <path d="M30 33 Q32 37 35 33" stroke="#212121" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      </svg>
    </div>
  );
}

export function CuteBreadMascot({ size = 48, className = '' }) {
  return (
    <div className={`cute-mascot bread-mascot ${className}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="mascot-svg">
        <ellipse cx="32" cy="57" rx="16" ry="4" fill="#103B30" opacity="0.15" />
        {/* Loaf Body */}
        <path
          d="M16 26 C16 16, 24 14, 32 14 C40 14, 48 16, 48 26 L48 48 C48 52, 44 54, 40 54 L24 54 C20 54, 16 52, 16 48 Z"
          fill="#D7CCC8"
        />
        <path
          d="M14 26 C14 14, 23 12, 32 12 C41 12, 50 14, 50 26 C50 32, 48 34, 48 48 C48 53, 43 55, 38 55 L26 55 C21 55, 16 53, 16 48 C16 34, 14 32, 14 26 Z"
          fill="#8D6E63"
        />
        <path
          d="M18 27 C18 18, 25 16, 32 16 C39 16, 46 18, 46 27 L46 47 C46 51, 42 53, 38 53 L26 53 C22 53, 18 51, 18 47 Z"
          fill="#D7CCC8"
        />
        {/* Bread Crust Cuts */}
        <path d="M24 19 Q26 23 28 20" stroke="#8D6E63" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        <path d="M34 19 Q36 23 38 20" stroke="#8D6E63" strokeWidth="1.5" strokeLinecap="round" fill="none" />

        {/* Happy Face */}
        <path d="M23 31 Q26 27 29 31" stroke="#212121" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M35 31 Q38 27 41 31" stroke="#212121" strokeWidth="2" strokeLinecap="round" fill="none" />
        <circle cx="22" cy="35" r="2.5" fill="#FFAB91" opacity="0.6" />
        <circle cx="42" cy="35" r="2.5" fill="#FFAB91" opacity="0.6" />
        <path d="M29 35 Q32 40 35 35" stroke="#212121" strokeWidth="2" strokeLinecap="round" fill="none" />
      </svg>
    </div>
  );
}

export function CuteEarthMascot({ size = 56, className = '' }) {
  const [blinking, setBlinking] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setBlinking(true);
      setTimeout(() => setBlinking(false), 200);
    }, 4200);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className={`cute-mascot earth-mascot ${className}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 72 72" fill="none" xmlns="http://www.w3.org/2000/svg" className="mascot-svg">
        <ellipse cx="36" cy="65" rx="22" ry="5" fill="#103B30" opacity="0.15" />
        {/* Ocean Body */}
        <circle cx="36" cy="36" r="28" fill="#42A5F5" />

        {/* Continents */}
        <path
          d="M20 28 C22 22, 30 20, 36 24 C40 27, 44 26, 48 30 C50 33, 50 38, 44 40 C38 42, 34 38, 30 42 C26 46, 20 44, 20 38 Z"
          fill="#66BB6A"
        />
        <path
          d="M38 46 C44 44, 52 48, 50 56 C44 58, 36 54, 38 46 Z"
          fill="#66BB6A"
        />
        <circle cx="24" cy="48" r="4" fill="#66BB6A" />

        {/* Heart shaped leaf sprout on head */}
        <g className="earth-sprout">
          <path d="M36 8 C36 4, 39 2, 42 4 C44 6, 42 10, 36 10 Z" fill="#2E7D32" />
          <path d="M36 8 C36 4, 33 2, 30 4 C28 6, 30 10, 36 10 Z" fill="#4CAF50" />
          <line x1="36" y1="8" x2="36" y2="12" stroke="#2E7D32" strokeWidth="1.5" strokeLinecap="round" />
        </g>

        {/* Eyes */}
        {blinking ? (
          <g>
            <line x1="26" y1="34" x2="31" y2="34" stroke="#0D47A1" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="41" y1="34" x2="46" y2="34" stroke="#0D47A1" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <circle cx="28" cy="34" r="3" fill="#0D47A1" />
            <circle cx="29" cy="33" r="1" fill="#FFFFFF" />
            <circle cx="44" cy="34" r="3" fill="#0D47A1" />
            <circle cx="45" cy="33" r="1" fill="#FFFFFF" />
          </g>
        )}

        {/* Cheeks */}
        <circle cx="24" cy="39" r="3" fill="#FF8A80" opacity="0.6" />
        <circle cx="48" cy="39" r="3" fill="#FF8A80" opacity="0.6" />

        {/* Big Happy Smile */}
        <path d="M31 38 Q36 44 41 38" stroke="#0D47A1" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      </svg>
    </div>
  );
}

export function CuteGrowingPlant({ step = 3, size = 64, className = '' }) {
  // Step 1: tiny seed / sprout, Step 2: two leaves, Step 3: full plant with flower
  return (
    <div className={`cute-growing-plant plant-step-${step} ${className}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="plant-svg">
        {/* Soil pot */}
        <path d="M18 42 L22 58 C22 60, 24 61, 26 61 L38 61 C40 61, 42 60, 42 58 L46 42 Z" fill="#8D6E63" />
        <rect x="16" y="38" width="32" height="6" rx="3" fill="#6D4C41" />
        <ellipse cx="32" cy="40" rx="14" ry="2" fill="#4E342E" />

        {/* Growing Stem */}
        <path
          className="plant-stem"
          d="M32 40 C32 30, 31 22, 32 16"
          stroke="#2E7D32"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Leaves */}
        <path
          className="plant-leaf leaf-left"
          d="M32 30 C22 28, 16 20, 22 18 C28 16, 31 24, 32 30 Z"
          fill="#4CAF50"
        />
        <path
          className="plant-leaf leaf-right"
          d="M32 24 C42 22, 48 14, 42 12 C36 10, 33 18, 32 24 Z"
          fill="#66BB6A"
        />

        {/* Flower Blossom on top */}
        <g className="plant-flower">
          <circle cx="32" cy="14" r="5" fill="#F4D98B" />
          <circle cx="32" cy="8" r="4" fill="#FF8A65" />
          <circle cx="38" cy="14" r="4" fill="#FF8A65" />
          <circle cx="32" cy="20" r="4" fill="#FF8A65" />
          <circle cx="26" cy="14" r="4" fill="#FF8A65" />
          <circle cx="32" cy="14" r="3" fill="#F4D98B" />
        </g>
      </svg>
    </div>
  );
}
