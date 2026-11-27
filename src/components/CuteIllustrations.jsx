import React from 'react';

/**
 * Cute 2D Cartoon SVG Illustrations
 * Styled in accordance with FeedForward palette:
 * Forest Green (#174C3C), Deep Green (#103B30), Sage Green (#A8C5A0),
 * Cream (#FAF9F2), Light Beige (#F0EEDC), Soft Yellow (#F4D98B), White (#FFFFFF)
 */

export function HeroScooterScene() {
  return (
    <div className="hero-scene-container" aria-label="Illustration of friendly delivery rider on electric scooter">
      <svg
        className="hero-svg"
        viewBox="0 0 620 440"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
      >
        <defs>
          <linearGradient id="skyGlow" x1="310" y1="0" x2="310" y2="400" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FAF9F2" stopOpacity="0.8" />
            <stop offset="1" stopColor="#F0EEDC" stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id="roadGrad" x1="0" y1="360" x2="620" y2="360" gradientUnits="userSpaceOnUse">
            <stop stopColor="#103B30" />
            <stop offset="0.5" stopColor="#174C3C" />
            <stop offset="1" stopColor="#103B30" />
          </linearGradient>
          <linearGradient id="scooterBodyGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#A8C5A0" />
            <stop offset="100%" stopColor="#174C3C" />
          </linearGradient>
          <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Backdrop Glow & Soft Mountain/Hills */}
        <circle cx="490" cy="110" r="85" fill="#F4D98B" opacity="0.35" filter="url(#softGlow)" />
        <path d="M-20 370 Q140 280 320 340 T640 330 L640 440 L-20 440 Z" fill="#E4EACF" opacity="0.6" />
        <path d="M-20 380 Q180 320 400 360 T640 370 L640 440 L-20 440 Z" fill="#C5DAB8" opacity="0.75" />

        {/* Cute Stylized Trees in the Background */}
        <g className="bg-trees">
          {/* Tree 1 */}
          <rect x="75" y="270" width="10" height="70" rx="5" fill="#7A5230" />
          <circle cx="80" cy="240" r="38" fill="#174C3C" />
          <circle cx="68" cy="225" r="24" fill="#A8C5A0" opacity="0.8" />
          <circle cx="94" cy="245" r="18" fill="#F4D98B" opacity="0.7" />

          {/* Tree 2 (Round Cute Tree) */}
          <rect x="525" y="260" width="12" height="80" rx="6" fill="#7A5230" />
          <ellipse cx="531" cy="230" rx="42" ry="46" fill="#174C3C" />
          <ellipse cx="522" cy="215" rx="28" ry="32" fill="#A8C5A0" opacity="0.85" />
          <circle cx="548" cy="235" r="16" fill="#F4D98B" opacity="0.7" />

          {/* Bushes */}
          <ellipse cx="140" cy="350" rx="28" ry="18" fill="#A8C5A0" />
          <ellipse cx="460" cy="355" rx="32" ry="20" fill="#A8C5A0" />
          <ellipse cx="485" cy="360" rx="22" ry="14" fill="#174C3C" opacity="0.7" />
        </g>

        {/* Floating Clouds */}
        <g className="hero-cloud-1">
          <ellipse cx="130" cy="90" rx="42" ry="22" fill="#FFFFFF" opacity="0.9" />
          <circle cx="115" cy="80" r="24" fill="#FFFFFF" opacity="0.9" />
          <circle cx="145" cy="82" r="19" fill="#FFFFFF" opacity="0.9" />
        </g>
        <g className="hero-cloud-2">
          <ellipse cx="410" cy="70" rx="36" ry="18" fill="#FFFFFF" opacity="0.85" />
          <circle cx="395" cy="62" r="20" fill="#FFFFFF" opacity="0.85" />
          <circle cx="425" cy="64" r="16" fill="#FFFFFF" opacity="0.85" />
        </g>

        {/* Road Surface */}
        <rect x="0" y="355" width="620" height="70" rx="6" fill="url(#roadGrad)" />
        {/* Road Curb */}
        <rect x="0" y="352" width="620" height="5" fill="#A8C5A0" opacity="0.5" />

        {/* Animated Road Dash Lines */}
        <g className="road-dash-lines">
          <line x1="20" y1="390" x2="80" y2="390" stroke="#FAF9F2" strokeWidth="6" strokeLinecap="round" strokeDasharray="35 30" />
          <line x1="140" y1="390" x2="200" y2="390" stroke="#FAF9F2" strokeWidth="6" strokeLinecap="round" strokeDasharray="35 30" />
          <line x1="260" y1="390" x2="320" y2="390" stroke="#FAF9F2" strokeWidth="6" strokeLinecap="round" strokeDasharray="35 30" />
          <line x1="380" y1="390" x2="440" y2="390" stroke="#FAF9F2" strokeWidth="6" strokeLinecap="round" strokeDasharray="35 30" />
          <line x1="500" y1="390" x2="560" y2="390" stroke="#FAF9F2" strokeWidth="6" strokeLinecap="round" strokeDasharray="35 30" />
        </g>

        {/* SCOOTER & RIDER GROUP (With Bounce Animation) */}
        <g className="hero-scooter-group">
          {/* Shadow on road */}
          <ellipse cx="300" cy="370" rx="145" ry="14" fill="#0C251E" opacity="0.45" />

          {/* BACK WHEEL */}
          <g className="back-wheel">
            <circle cx="205" cy="340" r="30" fill="#1C1F1E" stroke="#E0E0D6" strokeWidth="3" />
            <circle cx="205" cy="340" r="18" fill="#4A524F" />
            <circle cx="205" cy="340" r="8" fill="#F4D98B" />
            {/* Spokes */}
            <line x1="205" y1="312" x2="205" y2="368" stroke="#FFFFFF" strokeWidth="2.5" />
            <line x1="177" y1="340" x2="233" y2="340" stroke="#FFFFFF" strokeWidth="2.5" />
            <line x1="185" y1="320" x2="225" y2="360" stroke="#FFFFFF" strokeWidth="2" />
            <line x1="185" y1="360" x2="225" y2="320" stroke="#FFFFFF" strokeWidth="2" />
          </g>

          {/* FRONT WHEEL */}
          <g className="front-wheel">
            <circle cx="385" cy="340" r="30" fill="#1C1F1E" stroke="#E0E0D6" strokeWidth="3" />
            <circle cx="385" cy="340" r="18" fill="#4A524F" />
            <circle cx="385" cy="340" r="8" fill="#F4D98B" />
            {/* Spokes */}
            <line x1="385" y1="312" x2="385" y2="368" stroke="#FFFFFF" strokeWidth="2.5" />
            <line x1="357" y1="340" x2="413" y2="340" stroke="#FFFFFF" strokeWidth="2.5" />
            <line x1="365" y1="320" x2="405" y2="360" stroke="#FFFFFF" strokeWidth="2" />
            <line x1="365" y1="360" x2="405" y2="320" stroke="#FFFFFF" strokeWidth="2" />
          </g>

          {/* Mudguards */}
          <path d="M175 330 A32 32 0 0 1 235 330" stroke="#174C3C" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M355 330 A32 32 0 0 1 415 330" stroke="#174C3C" strokeWidth="6" fill="none" strokeLinecap="round" />

          {/* Scooter Chassis / Floorboard */}
          <path d="M205 340 L240 340 L260 325 L345 325 L365 305 L385 340" stroke="#103B30" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <rect x="250" y="318" width="85" height="12" rx="6" fill="#174C3C" />
          {/* Deck stripe */}
          <rect x="258" y="322" width="68" height="4" rx="2" fill="#A8C5A0" />

          {/* Steering Column & Handlebars */}
          <line x1="365" y1="305" x2="345" y2="195" stroke="#174C3C" strokeWidth="8" strokeLinecap="round" />
          <line x1="340" y1="195" x2="360" y2="195" stroke="#103B30" strokeWidth="7" strokeLinecap="round" />
          {/* Cute Headlight */}
          <path d="M360 215 L382 215 A8 8 0 0 1 382 231 L360 231 Z" fill="#F4D98B" stroke="#103B30" strokeWidth="2" />
          {/* Headlight beam */}
          <polygon points="385,218 510,185 520,270 385,228" fill="#F4D98B" opacity="0.22" />

          {/* FOOD DELIVERY BOX (On back luggage rack) */}
          <g className="delivery-box">
            <rect x="155" y="240" width="70" height="65" rx="14" fill="#FAF9F2" stroke="#174C3C" strokeWidth="4" />
            <rect x="150" y="235" width="80" height="12" rx="6" fill="#174C3C" />
            {/* Box straps */}
            <line x1="172" y1="247" x2="172" y2="305" stroke="#A8C5A0" strokeWidth="4" />
            <line x1="208" y1="247" x2="208" y2="305" stroke="#A8C5A0" strokeWidth="4" />
            {/* Cute Logo Badge on Box */}
            <circle cx="190" cy="275" r="14" fill="#F4D98B" />
            {/* Leaf inside badge */}
            <path d="M190 266 C195 268 198 273 197 278 C194 282 187 283 184 278 C183 273 186 268 190 266 Z" fill="#174C3C" />
            {/* Happy Steam / Aroma puff */}
            <path d="M185 225 Q188 215 183 205" stroke="#A8C5A0" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M195 228 Q200 218 196 208" stroke="#A8C5A0" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </g>

          {/* RIDER CHARACTER */}
          <g className="scooter-rider">
            {/* Back leg / foot on floorboard */}
            <path d="M260 270 L285 295 L295 320" stroke="#174C3C" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <ellipse cx="298" cy="322" rx="12" ry="5" fill="#103B30" />

            {/* Rider Body / Green Jacket */}
            <path d="M235 240 Q255 195 290 210 Q315 220 300 265 Q285 285 250 280 Z" fill="#A8C5A0" stroke="#174C3C" strokeWidth="3" />
            {/* Jacket collar and zipper */}
            <path d="M285 210 L265 260" stroke="#174C3C" strokeWidth="3" strokeLinecap="round" />
            <circle cx="270" cy="235" r="4" fill="#F4D98B" />

            {/* Rider Arm & Hand on Handlebars */}
            <path d="M280 220 Q315 220 348 202" stroke="#A8C5A0" strokeWidth="9" strokeLinecap="round" fill="none" />
            <circle cx="350" cy="201" r="6" fill="#F0EEDC" stroke="#174C3C" strokeWidth="2" />

            {/* Rider Head & Cute Smiling Face */}
            <circle cx="288" cy="175" r="21" fill="#FCD7B0" stroke="#174C3C" strokeWidth="3" />
            {/* Rosy Cheek */}
            <circle cx="298" cy="182" r="4.5" fill="#FFAAA6" opacity="0.7" />
            {/* Happy Eye */}
            <path d="M295 171 Q299 167 302 172" stroke="#103B30" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            {/* Smiling Mouth */}
            <path d="M294 182 Q300 188 304 180" stroke="#103B30" strokeWidth="2.2" strokeLinecap="round" fill="none" />

            {/* Cute Helmet */}
            <path d="M267 172 C267 150 285 146 303 150 C314 153 316 168 312 177 C305 178 274 180 267 172 Z" fill="#174C3C" stroke="#103B30" strokeWidth="2.5" />
            <path d="M280 152 Q295 149 310 158" stroke="#F4D98B" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            {/* Helmet Visor / Goggle strap */}
            <path d="M270 166 L311 168" stroke="#F0EEDC" strokeWidth="2.5" strokeLinecap="round" />
          </g>

          {/* Small Food Parcel strapped near rider */}
          <rect x="238" y="275" width="22" height="18" rx="4" fill="#F4D98B" stroke="#174C3C" strokeWidth="2" />
          <line x1="249" y1="275" x2="249" y2="293" stroke="#174C3C" strokeWidth="1.5" />

          {/* Speed Wind Lines behind */}
          <path d="M125 240 Q105 242 90 240" stroke="#A8C5A0" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
          <path d="M135 270 Q115 272 100 270" stroke="#A8C5A0" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
          <path d="M140 295 Q120 297 110 295" stroke="#A8C5A0" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        </g>

        {/* Floating Cartoon Leaves around rider */}
        <g className="hero-floating-leaves">
          <g className="float-leaf-1" transform="translate(110, 170)">
            <path d="M0 0 C8 -8 18 -2 15 10 C10 16 -2 10 0 0 Z" fill="#A8C5A0" />
            <path d="M0 0 L10 8" stroke="#174C3C" strokeWidth="1" />
          </g>
          <g className="float-leaf-2" transform="translate(470, 140)">
            <path d="M0 0 C-6 -7 -16 -1 -12 11 C-8 15 2 9 0 0 Z" fill="#75A47F" />
            <path d="M0 0 L-8 7" stroke="#174C3C" strokeWidth="1" />
          </g>
          <g className="float-leaf-3" transform="translate(380, 260)">
            <path d="M0 0 C6 -6 14 -1 11 8 C7 12 -1 7 0 0 Z" fill="#F4D98B" />
          </g>
        </g>
      </svg>
    </div>
  );
}

/**
 * 3D Flip Card 1: Meals Rescued Illustration
 * Cute smiling bento box with fresh wholesome food
 */
export function MealBoxIllustration() {
  return (
    <svg viewBox="0 0 160 160" width="120" height="120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="80" cy="140" rx="60" ry="12" fill="#E4EACF" opacity="0.7" />
      {/* Box base */}
      <rect x="25" y="55" width="110" height="75" rx="20" fill="#FAF9F2" stroke="#174C3C" strokeWidth="4" />
      {/* Inner compartments */}
      <rect x="33" y="63" width="44" height="60" rx="12" fill="#F0EEDC" />
      <rect x="83" y="63" width="44" height="27" rx="10" fill="#A8C5A0" opacity="0.4" />
      <rect x="83" y="96" width="44" height="27" rx="10" fill="#F4D98B" opacity="0.5" />
      
      {/* Cute rice onigiri with seaweed smile */}
      <path d="M55 75 Q42 105 45 112 Q55 116 65 112 Q68 105 55 75 Z" fill="#FFFFFF" stroke="#174C3C" strokeWidth="2" />
      <rect x="50" y="98" width="10" height="14" rx="2" fill="#174C3C" />
      {/* Little blushing cheeks on rice */}
      <circle cx="48" cy="94" r="2" fill="#FFAAA6" />
      <circle cx="62" cy="94" r="2" fill="#FFAAA6" />
      
      {/* Veggies: Broccoli florets & carrot flower */}
      <circle cx="95" cy="76" r="7" fill="#174C3C" />
      <circle cx="106" cy="74" r="8" fill="#588B5B" />
      <circle cx="114" cy="78" r="6" fill="#A8C5A0" />
      {/* Carrot flower */}
      <circle cx="104" cy="110" r="8" fill="#FF8A65" stroke="#174C3C" strokeWidth="1.5" />
      <circle cx="104" cy="110" r="3" fill="#FAF9F2" />

      {/* Steam Hearts */}
      <path d="M72 40 C72 35 77 32 80 36 C83 32 88 35 88 40 C88 46 80 50 80 50 C80 50 72 46 72 40 Z" fill="#FFAAA6" />
      <path d="M96 28 C96 24 100 22 102 25 C104 22 108 24 108 28 C108 33 102 36 102 36 C102 36 96 33 96 28 Z" fill="#A8C5A0" />
    </svg>
  );
}

/**
 * 3D Flip Card 2: Food Donors Illustration
 * Cute restaurant/cafe with awning and warm hospitality
 */
export function RestaurantIllustration() {
  return (
    <svg viewBox="0 0 160 160" width="120" height="120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="80" cy="142" rx="60" ry="12" fill="#E4EACF" opacity="0.7" />
      {/* Building Body */}
      <rect x="35" y="58" width="90" height="78" rx="14" fill="#FAF9F2" stroke="#174C3C" strokeWidth="4" />
      
      {/* Awning */}
      <path d="M28 58 L132 58 L126 76 C126 80 120 83 115 83 C110 83 106 80 106 76 C106 80 100 83 95 83 C90 83 86 80 86 76 C86 80 80 83 75 83 C70 83 66 80 66 76 C66 80 60 83 55 83 C50 83 45 80 45 76 C45 80 40 83 35 83 C30 83 25 80 25 76 Z" fill="#174C3C" stroke="#103B30" strokeWidth="2" />
      {/* Awning stripes */}
      <path d="M40 58 L48 58 L46 76 C46 80 41 83 37 83 L36 83 Z" fill="#FAF9F2" />
      <path d="M70 58 L78 58 L76 76 C76 80 71 83 67 83 L66 83 Z" fill="#FAF9F2" />
      <path d="M100 58 L108 58 L106 76 C106 80 101 83 97 83 L96 83 Z" fill="#FAF9F2" />

      {/* Door */}
      <rect x="68" y="94" width="24" height="42" rx="6" fill="#174C3C" />
      <circle cx="86" cy="115" r="3" fill="#F4D98B" />

      {/* Windows */}
      <rect x="42" y="90" width="18" height="22" rx="4" fill="#F4D98B" stroke="#174C3C" strokeWidth="2" />
      <rect x="100" y="90" width="18" height="22" rx="4" fill="#F4D98B" stroke="#174C3C" strokeWidth="2" />

      {/* Cute hanging sign: Coffee cup with steam */}
      <rect x="70" y="32" width="20" height="18" rx="6" fill="#F4D98B" stroke="#174C3C" strokeWidth="2" />
      <path d="M75 41 Q80 46 85 41" stroke="#174C3C" strokeWidth="2" fill="none" />
      <line x1="80" y1="24" x2="80" y2="32" stroke="#174C3C" strokeWidth="2" />

      {/* Cute potted plant next to door */}
      <path d="M124 126 L134 126 L131 136 L127 136 Z" fill="#B36B46" />
      <circle cx="129" cy="122" r="6" fill="#A8C5A0" />
      <circle cx="126" cy="118" r="4" fill="#174C3C" />
    </svg>
  );
}

/**
 * 3D Flip Card 3: NGO Partners Illustration
 * Two caring hands holding a glowing heart
 */
export function HandsHeartIllustration() {
  return (
    <svg viewBox="0 0 160 160" width="120" height="120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="80" cy="142" rx="55" ry="12" fill="#E4EACF" opacity="0.7" />
      {/* Soft Glow behind heart */}
      <circle cx="80" cy="70" r="36" fill="#F4D98B" opacity="0.35" />

      {/* Heart */}
      <path
        d="M80 88 C70 76 46 62 46 45 C46 33 55 25 67 25 C74 25 78 28 80 32 C82 28 86 25 93 25 C105 25 114 33 114 45 C114 62 90 76 80 88 Z"
        fill="#FF8A65"
        stroke="#174C3C"
        strokeWidth="3.5"
      />
      {/* Cute Face on Heart */}
      <path d="M69 46 Q73 42 77 46" stroke="#174C3C" strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M83 46 Q87 42 91 46" stroke="#174C3C" strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M76 54 Q80 58 84 54" stroke="#174C3C" strokeWidth="2" strokeLinecap="round" fill="none" />
      <circle cx="68" cy="52" r="3" fill="#FFAAA6" />
      <circle cx="92" cy="52" r="3" fill="#FFAAA6" />

      {/* Left Hand cradling */}
      <path
        d="M26 122 Q40 100 60 96 Q70 100 78 108 L72 124 Q50 128 32 135 Z"
        fill="#FAF9F2"
        stroke="#174C3C"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Right Hand cradling */}
      <path
        d="M134 122 Q120 100 100 96 Q90 100 82 108 L88 124 Q110 128 128 135 Z"
        fill="#FAF9F2"
        stroke="#174C3C"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      
      {/* Floating Sparkles & Leaves */}
      <path d="M42 35 L44 41 L50 43 L44 45 L42 51 L40 45 L34 43 L40 41 Z" fill="#F4D98B" />
      <path d="M120 38 L122 43 L127 45 L122 47 L120 52 L118 47 L113 45 L118 43 Z" fill="#A8C5A0" />
    </svg>
  );
}

/**
 * 3D Flip Card 4: Food Waste Prevented Illustration
 * Cute plant growing in a happy terracotta pot
 */
export function GrowingPlantIllustration() {
  return (
    <svg viewBox="0 0 160 160" width="120" height="120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="80" cy="142" rx="55" ry="12" fill="#E4EACF" opacity="0.7" />
      {/* Pot */}
      <path d="M52 95 L108 95 L101 136 L59 136 Z" fill="#B36B46" stroke="#174C3C" strokeWidth="3.5" strokeLinejoin="round" />
      <rect x="47" y="86" width="66" height="12" rx="5" fill="#C87A54" stroke="#174C3C" strokeWidth="3" />
      
      {/* Cute face on pot */}
      <circle cx="70" cy="112" r="2.5" fill="#174C3C" />
      <circle cx="90" cy="112" r="2.5" fill="#174C3C" />
      <path d="M77 118 Q80 122 83 118" stroke="#174C3C" strokeWidth="2" strokeLinecap="round" fill="none" />
      <circle cx="66" cy="116" r="3" fill="#FFAAA6" opacity="0.8" />
      <circle cx="94" cy="116" r="3" fill="#FFAAA6" opacity="0.8" />

      {/* Main Sprout Stem */}
      <path d="M80 86 Q80 50 80 35" stroke="#174C3C" strokeWidth="4.5" strokeLinecap="round" fill="none" />
      
      {/* Leaf 1 (Left) */}
      <path d="M80 62 Q50 56 46 38 Q66 40 80 55" fill="#A8C5A0" stroke="#174C3C" strokeWidth="3" />
      <path d="M55 45 Q68 50 78 58" stroke="#174C3C" strokeWidth="1.5" fill="none" />

      {/* Leaf 2 (Right) */}
      <path d="M80 48 Q110 42 114 24 Q94 26 80 42" fill="#174C3C" stroke="#103B30" strokeWidth="3" />
      <path d="M105 31 Q92 36 82 44" stroke="#FAF9F2" strokeWidth="1.5" fill="none" />

      {/* Top Little Sprout Leaf */}
      <path d="M80 35 Q74 20 80 12 Q86 20 80 35" fill="#F4D98B" stroke="#174C3C" strokeWidth="2.5" />

      {/* Dew drops */}
      <circle cx="48" cy="40" r="3" fill="#8CE0F0" />
      <circle cx="112" cy="28" r="3" fill="#8CE0F0" />
    </svg>
  );
}

/**
 * Cute Earth Character hugging a sprout
 * Used in Environmental Impact section
 */
export function EarthCharacterIllustration() {
  return (
    <svg viewBox="0 0 280 260" width="220" height="205" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="140" cy="245" rx="90" ry="15" fill="#E4EACF" opacity="0.6" />
      {/* Earth Body */}
      <circle cx="140" cy="130" r="95" fill="#6FB3D2" stroke="#174C3C" strokeWidth="5" />
      
      {/* Continents (Sage & Forest Green) */}
      <path d="M80 75 Q105 60 125 78 Q115 110 85 105 Q70 95 80 75 Z" fill="#A8C5A0" stroke="#174C3C" strokeWidth="3" />
      <path d="M150 65 Q190 60 205 90 Q195 125 160 115 Q145 90 150 65 Z" fill="#A8C5A0" stroke="#174C3C" strokeWidth="3" />
      <path d="M100 160 Q130 145 155 170 Q145 205 110 200 Q90 185 100 160 Z" fill="#174C3C" opacity="0.85" />
      <path d="M175 165 Q210 160 220 185 Q205 210 180 195 Z" fill="#A8C5A0" />

      {/* Cute Earth Face */}
      {/* Eyes */}
      <ellipse cx="120" cy="120" rx="5" ry="7" fill="#103B30" />
      <circle cx="122" cy="118" r="2" fill="#FFFFFF" />
      <ellipse cx="160" cy="120" rx="5" ry="7" fill="#103B30" />
      <circle cx="162" cy="118" r="2" fill="#FFFFFF" />
      
      {/* Rosy Cheeks */}
      <ellipse cx="110" cy="132" rx="9" ry="6" fill="#FFAAA6" opacity="0.75" />
      <ellipse cx="170" cy="132" rx="9" ry="6" fill="#FFAAA6" opacity="0.75" />
      
      {/* Big Warm Smile */}
      <path d="M130 132 Q140 144 150 132" stroke="#103B30" strokeWidth="3.5" strokeLinecap="round" fill="none" />

      {/* Earth Hands hugging a little plant */}
      <ellipse cx="102" cy="160" rx="14" ry="9" fill="#FAF9F2" stroke="#174C3C" strokeWidth="3" />
      <ellipse cx="178" cy="160" rx="14" ry="9" fill="#FAF9F2" stroke="#174C3C" strokeWidth="3" />

      {/* Little green plant nestled in Earth's hands */}
      <path d="M140 170 L140 142" stroke="#174C3C" strokeWidth="4" strokeLinecap="round" />
      <path d="M140 155 Q125 145 125 135 Q138 140 140 150" fill="#A8C5A0" stroke="#174C3C" strokeWidth="2" />
      <path d="M140 148 Q155 138 155 128 Q142 133 140 145" fill="#174C3C" stroke="#103B30" strokeWidth="2" />

      {/* Orbiting Sparkles */}
      <circle cx="48" cy="85" r="4" fill="#F4D98B" />
      <circle cx="230" cy="75" r="5" fill="#F4D98B" />
      <circle cx="235" cy="155" r="3.5" fill="#A8C5A0" />
    </svg>
  );
}

/**
 * Food Basket Illustration
 */
export function FoodBasketIllustration() {
  return (
    <svg viewBox="0 0 160 160" width="120" height="120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="80" cy="142" rx="55" ry="10" fill="#E4EACF" opacity="0.7" />
      {/* Basket Wicker Base */}
      <path d="M30 85 L130 85 L118 135 L42 135 Z" fill="#D4A373" stroke="#174C3C" strokeWidth="3.5" strokeLinejoin="round" />
      {/* Wicker cross hatch pattern */}
      <line x1="50" y1="85" x2="60" y2="135" stroke="#BA8553" strokeWidth="2" />
      <line x1="80" y1="85" x2="80" y2="135" stroke="#BA8553" strokeWidth="2" />
      <line x1="110" y1="85" x2="100" y2="135" stroke="#BA8553" strokeWidth="2" />
      <line x1="36" y1="102" x2="124" y2="102" stroke="#BA8553" strokeWidth="2" />
      <line x1="40" y1="118" x2="120" y2="118" stroke="#BA8553" strokeWidth="2" />

      {/* Basket Handle */}
      <path d="M35 85 C35 30 125 30 125 85" stroke="#A67345" strokeWidth="5" fill="none" strokeLinecap="round" />

      {/* Bread Baguette */}
      <path d="M45 88 L65 52 Q72 45 78 50 L58 88 Z" fill="#E7B169" stroke="#174C3C" strokeWidth="2.5" />
      <line x1="60" y1="58" x2="64" y2="64" stroke="#FAF9F2" strokeWidth="2" />
      <line x1="55" y1="68" x2="59" y2="74" stroke="#FAF9F2" strokeWidth="2" />

      {/* Red Apple */}
      <circle cx="85" cy="80" r="16" fill="#E76F51" stroke="#174C3C" strokeWidth="2.5" />
      <path d="M85 64 Q88 56 94 58" stroke="#174C3C" strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M90 60 Q98 56 96 64 Z" fill="#A8C5A0" />

      {/* Milk Carton or Juice */}
      <rect x="98" y="62" width="22" height="32" rx="4" fill="#FAF9F2" stroke="#174C3C" strokeWidth="2" />
      <polygon points="98,62 109,52 120,62" fill="#FAF9F2" stroke="#174C3C" strokeWidth="2" />
      <circle cx="109" cy="75" r="4" fill="#A8C5A0" />
    </svg>
  );
}

/**
 * Ecosystem Trees Illustration
 */
export function TreesEcosystemIllustration() {
  return (
    <svg viewBox="0 0 160 160" width="120" height="120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="80" cy="142" rx="60" ry="12" fill="#E4EACF" opacity="0.7" />
      {/* Left Tree */}
      <rect x="44" y="95" width="8" height="40" rx="4" fill="#7A5230" />
      <circle cx="48" cy="80" r="26" fill="#174C3C" />
      <circle cx="40" cy="72" r="16" fill="#A8C5A0" />

      {/* Right Tall Tree */}
      <rect x="100" y="80" width="9" height="55" rx="4" fill="#7A5230" />
      <ellipse cx="104" cy="65" rx="28" ry="34" fill="#A8C5A0" />
      <circle cx="114" cy="60" r="16" fill="#F4D98B" opacity="0.8" />
      <ellipse cx="96" cy="70" rx="16" ry="20" fill="#174C3C" opacity="0.9" />

      {/* Small shrub */}
      <ellipse cx="76" cy="130" rx="18" ry="12" fill="#174C3C" />
      <circle cx="70" cy="122" r="8" fill="#F4D98B" />
      <circle cx="82" cy="124" r="7" fill="#A8C5A0" />

      {/* Butterfly */}
      <path d="M72 48 Q64 40 68 52 Q72 54 74 50 Z" fill="#FFAAA6" />
      <path d="M76 48 Q84 40 80 52 Q76 54 74 50 Z" fill="#FFAAA6" />
    </svg>
  );
}

/**
 * Step 1 Illustration: Restaurant Uploading Food
 */
export function Step1Illustration() {
  return (
    <svg viewBox="0 0 140 140" width="90" height="90" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="70" cy="70" r="60" fill="#F0EEDC" />
      <rect x="42" y="38" width="56" height="72" rx="10" fill="#FFFFFF" stroke="#174C3C" strokeWidth="3" />
      <rect x="50" y="48" width="40" height="24" rx="6" fill="#A8C5A0" opacity="0.5" />
      {/* Bowl icon in screen */}
      <path d="M60 62 Q70 70 80 62 Z" fill="#174C3C" />
      {/* Text lines */}
      <line x1="50" y1="80" x2="84" y2="80" stroke="#174C3C" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="50" y1="90" x2="72" y2="90" stroke="#A8C5A0" strokeWidth="2" strokeLinecap="round" />
      {/* Upload arrow badge */}
      <circle cx="92" cy="94" r="16" fill="#174C3C" stroke="#FFFFFF" strokeWidth="2" />
      <path d="M92 100 L92 88 M87 93 L92 88 L97 93" stroke="#F4D98B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Step 2 Illustration: Smart Matching AI
 */
export function Step2Illustration() {
  return (
    <svg viewBox="0 0 140 140" width="90" height="90" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="70" cy="70" r="60" fill="#F0EEDC" />
      {/* Central Smart Node */}
      <circle cx="70" cy="70" r="22" fill="#174C3C" stroke="#FAF9F2" strokeWidth="3" />
      {/* Sparkle icon */}
      <path d="M70 58 L72 66 L80 70 L72 74 L70 82 L68 74 L60 70 L68 66 Z" fill="#F4D98B" />
      
      {/* Orbiting NGO nodes */}
      <circle cx="36" cy="46" r="13" fill="#A8C5A0" stroke="#174C3C" strokeWidth="2" />
      <circle cx="104" cy="46" r="13" fill="#A8C5A0" stroke="#174C3C" strokeWidth="2" />
      <circle cx="70" cy="112" r="13" fill="#FAF9F2" stroke="#174C3C" strokeWidth="2" />
      
      {/* Connection dashed rays */}
      <line x1="46" y1="53" x2="58" y2="61" stroke="#174C3C" strokeWidth="2" strokeDasharray="3 3" />
      <line x1="94" y1="53" x2="82" y2="61" stroke="#174C3C" strokeWidth="2" strokeDasharray="3 3" />
      <line x1="70" y1="92" x2="70" y2="99" stroke="#174C3C" strokeWidth="2" strokeDasharray="3 3" />
    </svg>
  );
}

/**
 * Step 3 Illustration: Delivery Partner Collection
 */
export function Step3Illustration() {
  return (
    <svg viewBox="0 0 140 140" width="90" height="90" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="70" cy="70" r="60" fill="#F0EEDC" />
      {/* Mini Scooter */}
      <circle cx="48" cy="85" r="12" fill="#174C3C" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="92" cy="85" r="12" fill="#174C3C" stroke="#FFFFFF" strokeWidth="2" />
      <path d="M48 85 L65 85 L72 72 L88 72 L92 85" stroke="#174C3C" strokeWidth="4" strokeLinecap="round" />
      {/* Box */}
      <rect x="36" y="55" width="22" height="22" rx="4" fill="#F4D98B" stroke="#174C3C" strokeWidth="2" />
      {/* Pin location */}
      <circle cx="75" cy="45" r="8" fill="#FF8A65" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="75" cy="45" r="3" fill="#FFFFFF" />
    </svg>
  );
}

/**
 * Step 4 Illustration: Food Reaching People in Need
 */
export function Step4Illustration() {
  return (
    <svg viewBox="0 0 140 140" width="90" height="90" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="70" cy="70" r="60" fill="#F0EEDC" />
      {/* Happy Family / Person with Warm Bowl */}
      <circle cx="70" cy="48" r="16" fill="#FCD7B0" stroke="#174C3C" strokeWidth="2" />
      <path d="M66 46 Q70 42 74 46" stroke="#174C3C" strokeWidth="1.5" fill="none" />
      <path d="M67 52 Q70 56 73 52" stroke="#174C3C" strokeWidth="1.5" fill="none" />
      <ellipse cx="64" cy="50" rx="2" ry="1.5" fill="#FFAAA6" />
      <ellipse cx="76" cy="50" rx="2" ry="1.5" fill="#FFAAA6" />
      
      {/* Body & Warm Bowl */}
      <path d="M48 98 Q52 74 70 74 Q88 74 92 98 Z" fill="#A8C5A0" stroke="#174C3C" strokeWidth="2" />
      <path d="M58 84 Q70 94 82 84 Z" fill="#F4D98B" stroke="#174C3C" strokeWidth="2" />
      {/* Steam */}
      <path d="M67 78 Q70 70 68 64" stroke="#174C3C" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      <path d="M73 78 Q76 70 74 64" stroke="#174C3C" strokeWidth="1.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}
