import React, { useEffect, useState } from 'react';

export default function ChefIllustration({ isCelebrating = false, onCelebrateEnd }) {
  const [blinking, setBlinking] = useState(false);

  // Periodic blinking effect
  useEffect(() => {
    const blinkInterval = setInterval(() => {
      setBlinking(true);
      setTimeout(() => setBlinking(false), 200);
    }, 4000);
    return () => clearInterval(blinkInterval);
  }, []);

  // Confetti particles for celebration mode
  const confettiItems = [
    { color: '#A8C5A0', left: '15%', size: 10, delay: '0s', rot: '25deg' },
    { color: '#F4D98B', left: '25%', size: 8, delay: '0.1s', rot: '60deg' },
    { color: '#174C3C', left: '35%', size: 12, delay: '0.2s', rot: '45deg' },
    { color: '#FF8A65', left: '48%', size: 9, delay: '0.05s', rot: '80deg' },
    { color: '#C5DAB8', left: '60%', size: 11, delay: '0.15s', rot: '30deg' },
    { color: '#F4D98B', left: '72%', size: 10, delay: '0.25s', rot: '70deg' },
    { color: '#174C3C', left: '82%', size: 9, delay: '0.12s', rot: '55deg' },
    { color: '#FF8A65', left: '90%', size: 12, delay: '0.18s', rot: '90deg' },
    { color: '#A8C5A0', left: '20%', size: 8, delay: '0.3s', rot: '40deg' },
    { color: '#F4D98B', left: '40%', size: 10, delay: '0.35s', rot: '15deg' },
    { color: '#174C3C', left: '65%', size: 8, delay: '0.4s', rot: '65deg' },
    { color: '#FF8A65', left: '80%', size: 11, delay: '0.28s', rot: '50deg' },
  ];

  return (
    <div className={`chef-scene-container ${isCelebrating ? 'celebrating' : ''}`}>
      {/* Confetti Explosion on celebration */}
      {isCelebrating && (
        <div className="confetti-container" aria-hidden="true">
          {confettiItems.map((c, idx) => (
            <div
              key={idx}
              className="confetti-piece"
              style={{
                backgroundColor: c.color,
                left: c.left,
                width: `${c.size}px`,
                height: `${c.size * 1.5}px`,
                animationDelay: c.delay,
                transform: `rotate(${c.rot})`,
              }}
            />
          ))}
        </div>
      )}

      {/* Floating Kitchen Ingredients & Sparkles */}
      <div className="floating-elements-layer" aria-hidden="true">
        {/* Floating Red Tomato */}
        <div className="float-item float-tomato">
          <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
            <circle cx="17" cy="19" r="13" fill="#E65100" />
            <circle cx="15" cy="18" r="13" fill="#FF5722" />
            <path d="M15 6 C16 9, 14 11, 15 13" stroke="#2E7D32" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M12 9 C14 10, 16 10, 18 8" stroke="#4CAF50" strokeWidth="2" strokeLinecap="round" />
            <circle cx="12" cy="15" r="2" fill="#FFA270" opacity="0.6" />
          </svg>
        </div>

        {/* Floating Fresh Carrot */}
        <div className="float-item float-carrot">
          <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
            <path d="M8 28 L24 10 C26 8, 28 8, 29 10 C30 11, 30 13, 28 15 L12 31 C10 33, 8 32, 8 28 Z" fill="#FF7043" />
            <path d="M26 11 L31 6 M28 9 L33 9 M29 12 L34 14" stroke="#4CAF50" strokeWidth="2" strokeLinecap="round" />
            <line x1="14" y1="21" x2="18" y2="19" stroke="#E64A19" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="18" y1="16" x2="22" y2="14" stroke="#E64A19" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>

        {/* Floating Basil Leaf */}
        <div className="float-item float-basil">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path d="M6 22 C6 14, 14 6, 22 6 C22 14, 14 22, 6 22 Z" fill="#66BB6A" />
            <path d="M7 21 C12 16, 17 11, 21 7" stroke="#2E7D32" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M12 16 C14 14, 16 15, 17 14" stroke="#2E7D32" strokeWidth="1" strokeLinecap="round" />
          </svg>
        </div>

        {/* Floating Sparkle Stars */}
        <div className="float-item float-sparkle-1">
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
            <path d="M11 0 L13 8 L21 11 L13 14 L11 22 L9 14 L1 11 L9 8 Z" fill="#F4D98B" />
          </svg>
        </div>
        <div className="float-item float-sparkle-2">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M9 0 L10.5 6.5 L17 9 L10.5 11.5 L9 18 L7.5 11.5 L1 9 L7.5 6.5 Z" fill="#A8C5A0" />
          </svg>
        </div>
      </div>

      {/* Main Chef & Kitchen SVG Illustration */}
      <svg
        className="chef-svg-canvas"
        viewBox="0 0 460 380"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Friendly animated chef preparing nutritious rescued meals in a modern kitchen"
      >
        <defs>
          {/* Gradients */}
          <linearGradient id="counterGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#E2D9BC" />
            <stop offset="50%" stopColor="#F5EFE0" />
            <stop offset="100%" stopColor="#E2D9BC" />
          </linearGradient>

          <linearGradient id="potGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E6551" />
            <stop offset="100%" stopColor="#103B30" />
          </linearGradient>

          <linearGradient id="soupGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FF7043" />
            <stop offset="100%" stopColor="#E64A19" />
          </linearGradient>

          <linearGradient id="chefJacketGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#F0EEDC" />
          </linearGradient>

          <linearGradient id="stoveGlow" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#FF9800" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#FF5722" stopOpacity="0" />
          </linearGradient>

          <filter id="softShadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#103B30" floodOpacity="0.12" />
          </filter>
        </defs>

        {/* Ambient Kitchen Background Glow */}
        <circle cx="230" cy="200" r="140" fill="#E5EFE3" opacity="0.6" />

        {/* Modern Wooden Countertop */}
        <g id="kitchen-counter">
          {/* Base cabinet */}
          <rect x="50" y="290" width="360" height="80" rx="14" fill="#174C3C" opacity="0.1" />
          {/* Counter Top Slab */}
          <rect x="40" y="275" width="380" height="24" rx="10" fill="url(#counterGrad)" filter="url(#softShadow)" />
          {/* Counter Top Edge Highlight */}
          <line x1="45" y1="277" x2="415" y2="277" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        </g>

        {/* Simmering Cooking Pot & Stove Burner */}
        <g id="cooking-pot-group" className="pot-group">
          {/* Burner Glow */}
          <ellipse cx="145" cy="275" rx="42" ry="7" fill="url(#stoveGlow)" className="stove-heat-glow" />
          <ellipse cx="145" cy="275" rx="36" ry="5" fill="#37474F" />

          {/* Pot Handles */}
          <rect x="94" y="222" width="12" height="6" rx="3" fill="#D4AF37" />
          <rect x="184" y="222" width="12" height="6" rx="3" fill="#D4AF37" />

          {/* Pot Body */}
          <rect x="102" y="205" width="86" height="68" rx="14" fill="url(#potGrad)" filter="url(#softShadow)" />
          {/* Pot Golden Trim */}
          <rect x="100" y="202" width="90" height="6" rx="3" fill="#F4D98B" />

          {/* Bubbling Soup Inside */}
          <ellipse cx="145" cy="207" rx="38" ry="7" fill="url(#soupGrad)" />
          <circle cx="132" cy="207" r="2.5" fill="#FFE0B2" className="soup-bubble b1" />
          <circle cx="152" cy="206" r="3" fill="#FFE0B2" className="soup-bubble b2" />
          <circle cx="142" cy="208" r="2" fill="#FFE0B2" className="soup-bubble b3" />

          {/* Animated Steam Puffs Rising */}
          <g className="steam-container">
            <path
              className="steam-puff steam-1"
              d="M135 195 C130 180, 140 165, 134 150 C128 135, 138 120, 130 105"
              stroke="#A8C5A0"
              strokeWidth="3.5"
              strokeLinecap="round"
              fill="none"
              opacity="0.7"
            />
            <path
              className="steam-puff steam-2"
              d="M148 195 C155 180, 145 162, 153 145 C160 130, 150 115, 158 98"
              stroke="#FAF9F2"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
              opacity="0.85"
            />
            <path
              className="steam-puff steam-3"
              d="M160 196 C168 182, 160 168, 166 152 C172 138, 165 125, 170 112"
              stroke="#A8C5A0"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
              opacity="0.6"
            />
          </g>
        </g>

        {/* Cutting Board with Fresh Ingredients on Counter */}
        <g id="cutting-board">
          <rect x="300" y="270" width="75" height="9" rx="4" fill="#C8A76B" />
          {/* Sliced Cucumber & Tomato */}
          <circle cx="320" cy="268" r="6" fill="#81C784" stroke="#388E3C" strokeWidth="1.5" />
          <circle cx="330" cy="267" r="6" fill="#81C784" stroke="#388E3C" strokeWidth="1.5" />
          <ellipse cx="350" cy="268" rx="7" ry="5" fill="#FF5722" />
        </g>

        {/* CHEF CHARACTER */}
        <g id="chef-character" className={`chef-avatar ${isCelebrating ? 'chef-celebrating' : 'chef-cooking'}`}>
          {/* Chef Body / Jacket */}
          <path
            d="M210 240 Q250 230 290 240 L305 310 Q250 320 195 310 Z"
            fill="url(#chefJacketGrad)"
            filter="url(#softShadow)"
          />

          {/* Jacket Collar / Green Neckerchief */}
          <path d="M230 232 L250 256 L270 232 Z" fill="#174C3C" />
          <circle cx="250" cy="254" r="3.5" fill="#F4D98B" />

          {/* Forest Green Double-Breasted Buttons */}
          <circle cx="238" cy="266" r="3" fill="#174C3C" />
          <circle cx="262" cy="266" r="3" fill="#174C3C" />
          <circle cx="239" cy="284" r="3" fill="#174C3C" />
          <circle cx="261" cy="284" r="3" fill="#174C3C" />

          {/* Chef Head & Face */}
          <g id="chef-head">
            {/* Soft Neck */}
            <rect x="238" y="215" width="24" height="22" rx="6" fill="#FFCCBC" />

            {/* Head Contour */}
            <circle cx="250" cy="180" r="42" fill="#FFE0B2" filter="url(#softShadow)" />

            {/* Cute Rosy Cheeks */}
            <ellipse cx="226" cy="190" rx="7" ry="4" fill="#FF8A65" opacity="0.45" />
            <ellipse cx="274" cy="190" rx="7" ry="4" fill="#FF8A65" opacity="0.45" />

            {/* Eyes (Blinking & Celebration variants) */}
            {isCelebrating ? (
              // Joyful celebration eyes (crescent arcs ^_^)
              <g className="chef-eyes-celebrating">
                <path d="M228 178 Q234 171 240 178" stroke="#103B30" strokeWidth="3" strokeLinecap="round" fill="none" />
                <path d="M260 178 Q266 171 272 178" stroke="#103B30" strokeWidth="3" strokeLinecap="round" fill="none" />
              </g>
            ) : blinking ? (
              // Blinking line eyes
              <g className="chef-eyes-blinking">
                <line x1="228" y1="176" x2="240" y2="176" stroke="#103B30" strokeWidth="3" strokeLinecap="round" />
                <line x1="260" y1="176" x2="272" y2="176" stroke="#103B30" strokeWidth="3" strokeLinecap="round" />
              </g>
            ) : (
              // Normal friendly bright eyes
              <g className="chef-eyes-normal">
                <circle cx="234" cy="176" r="4.5" fill="#103B30" />
                <circle cx="236" cy="174" r="1.5" fill="#FFFFFF" />
                <circle cx="266" cy="176" r="4.5" fill="#103B30" />
                <circle cx="268" cy="174" r="1.5" fill="#FFFFFF" />
                {/* Cute Eyebrows */}
                <path d="M228 168 Q234 165 240 168" stroke="#8D6E63" strokeWidth="2" strokeLinecap="round" fill="none" />
                <path d="M260 168 Q266 165 272 168" stroke="#8D6E63" strokeWidth="2" strokeLinecap="round" fill="none" />
              </g>
            )}

            {/* Cute Button Nose */}
            <circle cx="250" cy="182" r="3" fill="#FFAB91" />

            {/* Friendly Warm Smile / Celebration Mouth */}
            {isCelebrating ? (
              <path
                d="M240 190 Q250 205 260 190 Z"
                fill="#D32F2F"
                stroke="#103B30"
                strokeWidth="1.5"
              />
            ) : (
              <path
                d="M242 190 Q250 197 258 190"
                stroke="#103B30"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
            )}

            {/* Cute Chef Mustache (Optional French styling) */}
            <path
              d="M241 187 C244 186, 248 187, 250 188 C252 187, 256 186, 259 187"
              stroke="#6D4C41"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />
          </g>

          {/* Chef Hat (Toque Blanche) */}
          <g id="chef-hat" className="chef-hat-group">
            {/* Hat Band */}
            <rect x="222" y="140" width="56" height="15" rx="4" fill="#FAF9F2" stroke="#E0E0E0" strokeWidth="1" />
            <line x1="225" y1="147" x2="275" y2="147" stroke="#174C3C" strokeWidth="2" strokeLinecap="round" />

            {/* Puffy Hat Tops */}
            <path
              d="M222 140 
                 C210 120, 205 90, 230 85 
                 C240 70, 260 70, 270 85 
                 C295 90, 290 120, 278 140 Z"
              fill="#FFFFFF"
              filter="url(#softShadow)"
            />
            {/* Hat Pleats */}
            <path d="M234 138 C232 110, 235 95, 242 85" stroke="#E8E8E8" strokeWidth="2" strokeLinecap="round" />
            <path d="M250 138 C250 105, 251 90, 253 82" stroke="#E8E8E8" strokeWidth="2" strokeLinecap="round" />
            <path d="M266 138 C268 110, 265 95, 260 85" stroke="#E8E8E8" strokeWidth="2" strokeLinecap="round" />
          </g>

          {/* Animated Chef Arms */}
          {isCelebrating ? (
            // Both arms raised up celebrating!
            <g className="chef-arms-celebrating">
              {/* Left arm up */}
              <path
                d="M212 248 Q180 200 170 170"
                stroke="#FAF9F2"
                strokeWidth="16"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="170" cy="168" r="9" fill="#FFE0B2" />
              {/* Spatula in hand pointing up */}
              <rect x="165" y="130" width="6" height="35" rx="3" fill="#8D6E63" />
              <rect x="159" y="115" width="18" height="20" rx="4" fill="#78909C" />
              <line x1="165" y1="120" x2="165" y2="130" stroke="#FFFFFF" strokeWidth="1.5" />
              <line x1="171" y1="120" x2="171" y2="130" stroke="#FFFFFF" strokeWidth="1.5" />

              {/* Right arm up giving thumbs up! */}
              <path
                d="M288 248 Q320 200 330 170"
                stroke="#FAF9F2"
                strokeWidth="16"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="330" cy="168" r="9" fill="#FFE0B2" />
              {/* Thumbs up hand */}
              <rect x="328" y="152" width="7" height="15" rx="3" fill="#FFE0B2" />
            </g>
          ) : (
            // Normal cooking: Left hand stirring pot with wooden spoon, right hand seasoning with pinch gesture
            <g className="chef-arms-cooking">
              {/* Left arm reaching down into cooking pot stirring */}
              <g className="arm-stirring">
                <path
                  d="M215 248 Q170 240 155 220"
                  stroke="#FAF9F2"
                  strokeWidth="16"
                  strokeLinecap="round"
                  fill="none"
                />
                <circle cx="155" cy="220" r="8" fill="#FFE0B2" />

                {/* Wooden Cooking Spoon stirring in pot */}
                <g className="wooden-spoon-stir">
                  <line x1="155" y1="220" x2="148" y2="202" stroke="#8D6E63" strokeWidth="5" strokeLinecap="round" />
                  <ellipse cx="147" cy="204" rx="6" ry="4" fill="#A1887F" />
                </g>
              </g>

              {/* Right arm seasoning herbs with gentle pinch movement */}
              <g className="arm-seasoning">
                <path
                  d="M285 248 Q300 230 270 215"
                  stroke="#FAF9F2"
                  strokeWidth="15"
                  strokeLinecap="round"
                  fill="none"
                />
                <circle cx="270" cy="215" r="7.5" fill="#FFE0B2" />
                {/* Pinch fingers */}
                <path d="M268 215 Q262 212 260 218" stroke="#FFCCBC" strokeWidth="3" strokeLinecap="round" fill="none" />
                {/* Falling Herb Sprinkles into Pot */}
                <g className="herb-sprinkles-group">
                  <circle cx="258" cy="222" r="1.5" fill="#2E7D32" className="herb-dot h1" />
                  <circle cx="254" cy="227" r="1.2" fill="#388E3C" className="herb-dot h2" />
                  <circle cx="250" cy="232" r="1.4" fill="#4CAF50" className="herb-dot h3" />
                </g>
              </g>
            </g>
          )}
        </g>
      </svg>

      {/* Floating Success Speech Bubble when celebrating */}
      {isCelebrating && (
        <div className="chef-speech-bubble" role="status">
          <span className="bubble-icon">✨</span>
          <div className="bubble-text">
            <strong>Fresh Meal Rescued!</strong>
            <p>Your surplus batch is on its way to nourish lives!</p>
          </div>
        </div>
      )}
    </div>
  );
}
