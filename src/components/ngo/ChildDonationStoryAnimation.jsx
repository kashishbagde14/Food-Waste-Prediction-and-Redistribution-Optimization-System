import React, { useState, useEffect } from 'react';
import { RotateCcw, Play, Pause, Heart, Sparkles, CheckCircle2 } from 'lucide-react';

/**
 * Child Food Donation Animation Component
 * 
 * Animation Sequence:
 * 1. A sad child is sitting on a bench/curb, waiting for food with an empty bowl.
 * 2. Reusing the EXACT delivery van/scooter asset from the landing page.
 * 3. The van enters from the same direction (from the left, moving left-to-right) and starting position.
 * 4. The van approaches the child and stops smoothly.
 * 5. A warm food package is delivered to the child.
 * 6. The child eats and gradually becomes happy (smiles, cheeks blush, tears disappear, warm steam/hearts).
 * 7. Show the message: "Your contributions bring smiles."
 * 
 * Features:
 * - Smooth CSS & SVG keyframes transitions
 * - Interactive controls: Replay & Pause/Resume
 * - Responsive for mobile and desktop (scales viewBox 0 0 760 380)
 * - Respects prefers-reduced-motion
 */
export default function ChildDonationStoryAnimation() {
  const [isPlaying, setIsPlaying] = useState(true);
  const [replayKey, setReplayKey] = useState(0);

  const handleReplay = () => {
    setReplayKey((prev) => prev + 1);
    setIsPlaying(true);
  };

  const togglePlay = () => {
    setIsPlaying((prev) => !prev);
  };

  return (
    <div
      className={`child-story-card ${!isPlaying ? 'is-paused' : ''}`}
      aria-label="Emotionally engaging story of a delivery courier delivering food to a hungry child who becomes happy"
    >
      <div className="story-card-top-bar">
        <div className="story-badge-indicator">
          <Sparkles size={15} className="sparkle-gold" />
          <span>Surplus to Smiles &bull; Live Story</span>
        </div>

        <div className="story-controls">
          <button
            type="button"
            className="story-btn-icon"
            onClick={togglePlay}
            title={isPlaying ? 'Pause Animation' : 'Resume Animation'}
            aria-label={isPlaying ? 'Pause Animation' : 'Resume Animation'}
          >
            {isPlaying ? <Pause size={14} /> : <Play size={14} />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            className="story-btn-icon replay-btn"
            onClick={handleReplay}
            title="Replay Story Sequence"
            aria-label="Replay Story Sequence"
          >
            <RotateCcw size={14} />
            <span>Replay Story</span>
          </button>
        </div>
      </div>

      {/* SVG Canvas for the Full Animated Scene */}
      <div className="story-canvas-container" key={replayKey}>
        <svg
          className="story-svg-stage"
          viewBox="0 0 780 360"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Background Sky & Warm Glow */}
            <linearGradient id="ngoStorySkyGrad" x1="390" y1="0" x2="390" y2="360" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FAF9F2" />
              <stop offset="0.65" stopColor="#F2F6ED" />
              <stop offset="1" stopColor="#E5EFE3" />
            </linearGradient>

            {/* Road Gradient matching landing page */}
            <linearGradient id="ngoRoadGrad" x1="0" y1="300" x2="780" y2="300" gradientUnits="userSpaceOnUse">
              <stop stopColor="#103B30" />
              <stop offset="0.5" stopColor="#174C3C" />
              <stop offset="1" stopColor="#103B30" />
            </linearGradient>

            {/* Sun / Sunset Glow */}
            <radialGradient id="ngoSunGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F4D98B" stopOpacity="0.8" />
              <stop offset="60%" stopColor="#F4D98B" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#FAF9F2" stopOpacity="0" />
            </radialGradient>

            {/* Soft Shadow Filter */}
            <filter id="storySoftShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur in="SourceAlpha" stdDeviation="4" />
              <feOffset dx="0" dy="3" />
              <feComponentTransfer><feFuncA type="linear" slope="0.18" /></feComponentTransfer>
              <feMerge>
                <feMergeNode />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* BACKDROP: Sky & Warm Sunset Glow */}
          <rect width="780" height="360" rx="16" fill="url(#ngoStorySkyGrad)" />
          <circle cx="560" cy="110" r="110" fill="url(#ngoSunGlow)" />

          {/* BACKGROUND HILLS & FOLIAGE */}
          <path d="M0 290 Q200 230 420 270 T780 250 L780 360 L0 360 Z" fill="#DDE9D9" opacity="0.75" />
          <path d="M0 300 Q260 250 520 280 T780 270 L780 360 L0 360 Z" fill="#C5DAB8" opacity="0.65" />

          {/* CUTE TREES & BACKGROUND ELEMENTS */}
          {/* Background Tree Left */}
          <rect x="70" y="220" width="8" height="65" rx="4" fill="#7A5230" />
          <circle cx="74" cy="195" r="32" fill="#174C3C" />
          <circle cx="64" cy="180" r="20" fill="#A8C5A0" opacity="0.85" />
          <circle cx="86" cy="198" r="14" fill="#F4D98B" opacity="0.7" />

          {/* Background Tree Right behind child */}
          <rect x="690" y="200" width="10" height="85" rx="5" fill="#7A5230" />
          <ellipse cx="695" cy="170" rx="36" ry="42" fill="#174C3C" />
          <ellipse cx="688" cy="155" rx="24" ry="28" fill="#A8C5A0" opacity="0.85" />
          <circle cx="710" cy="175" r="15" fill="#F4D98B" opacity="0.7" />

          {/* Cozy Lamp Post near child */}
          <g className="story-lamp-post" transform="translate(580, 150)">
            <rect x="7" y="50" width="6" height="95" rx="3" fill="#174C3C" />
            <path d="M2 50 L18 50 L15 35 L5 35 Z" fill="#103B30" />
            <circle cx="10" cy="42" r="6" fill="#F4D98B" opacity="0.9" />
            <ellipse cx="10" cy="142" rx="30" ry="8" fill="#F4D98B" opacity="0.22" />
          </g>

          {/* Soft Clouds */}
          <g className="story-cloud-1" opacity="0.85">
            <ellipse cx="160" cy="70" rx="35" ry="16" fill="#FFFFFF" />
            <circle cx="145" cy="62" r="18" fill="#FFFFFF" />
            <circle cx="172" cy="64" r="14" fill="#FFFFFF" />
          </g>
          <g className="story-cloud-2" opacity="0.8">
            <ellipse cx="380" cy="55" rx="30" ry="14" fill="#FFFFFF" />
            <circle cx="368" cy="48" r="15" fill="#FFFFFF" />
            <circle cx="392" cy="50" r="12" fill="#FFFFFF" />
          </g>

          {/* ROAD SURFACE & CURB (Same styling as landing page) */}
          <rect x="0" y="295" width="780" height="65" fill="url(#ngoRoadGrad)" />
          <rect x="0" y="292" width="780" height="4" fill="#A8C5A0" opacity="0.6" />

          {/* Road White Dash Lines */}
          <g className="story-road-dashes">
            <line x1="20" y1="328" x2="80" y2="328" stroke="#FAF9F2" strokeWidth="5" strokeLinecap="round" strokeDasharray="30 25" />
            <line x1="130" y1="328" x2="190" y2="328" stroke="#FAF9F2" strokeWidth="5" strokeLinecap="round" strokeDasharray="30 25" />
            <line x1="240" y1="328" x2="300" y2="328" stroke="#FAF9F2" strokeWidth="5" strokeLinecap="round" strokeDasharray="30 25" />
            <line x1="350" y1="328" x2="410" y2="328" stroke="#FAF9F2" strokeWidth="5" strokeLinecap="round" strokeDasharray="30 25" />
            <line x1="460" y1="328" x2="520" y2="328" stroke="#FAF9F2" strokeWidth="5" strokeLinecap="round" strokeDasharray="30 25" />
          </g>

          {/* BENCH / STONE LEDGE WHERE THE CHILD SITS (Right side: x=610 to 690) */}
          <g className="story-bench" transform="translate(620, 248)">
            {/* Wooden seat plank */}
            <rect x="0" y="24" width="75" height="10" rx="3" fill="#8D5B32" stroke="#5E381A" strokeWidth="1.5" />
            {/* Legs */}
            <rect x="10" y="34" width="6" height="18" rx="2" fill="#3E2714" />
            <rect x="58" y="34" width="6" height="18" rx="2" fill="#3E2714" />
            {/* Shadow on ground */}
            <ellipse cx="37" cy="51" rx="42" ry="6" fill="#0C251E" opacity="0.3" />
          </g>

          {/* =================================================================
              1. THE CHILD CHARACTER (Sits on bench at x=640, y=210)
              - Initially sad with slump and tear
              - Then receives food and blooms with joy and smiles
             ================================================================= */}
          <g className="story-child-character" transform="translate(635, 205)">
            {/* Shadow under child */}
            <ellipse cx="22" cy="74" rx="20" ry="5" fill="#0C251E" opacity="0.35" />

            {/* Child Body & Clothes (Warm Mustard/Cream sweater) */}
            <g className="child-body-group">
              {/* Legs hanging from bench */}
              <rect x="14" y="52" width="6" height="18" rx="3" fill="#3B5998" />
              <rect x="24" y="52" width="6" height="18" rx="3" fill="#3B5998" />
              {/* Little shoes */}
              <ellipse cx="17" cy="70" rx="6" ry="3" fill="#8D5B32" />
              <ellipse cx="27" cy="70" rx="6" ry="3" fill="#8D5B32" />

              {/* Torso / Cozy Sweater */}
              <rect x="10" y="28" width="24" height="26" rx="8" fill="#F4D98B" stroke="#D1B358" strokeWidth="1.5" />
              {/* Collar */}
              <path d="M18 28 Q22 34 26 28" stroke="#174C3C" strokeWidth="2" fill="none" />
            </g>

            {/* Child Arms & Hands holding the empty bowl (initially) */}
            <g className="child-arms-group">
              {/* Left arm */}
              <path d="M12 36 Q18 46 22 46" stroke="#F4D98B" strokeWidth="5" strokeLinecap="round" fill="none" />
              {/* Right arm */}
              <path d="M32 36 Q26 46 22 46" stroke="#F4D98B" strokeWidth="5" strokeLinecap="round" fill="none" />

              {/* Empty Bowl (Initially sitting empty in child's hands) */}
              <g className="child-bowl">
                <ellipse cx="22" cy="46" rx="14" ry="7" fill="#E0D7C6" stroke="#174C3C" strokeWidth="1.5" />
                <path d="M8 46 Q22 60 36 46 Z" fill="#C8BDA8" stroke="#174C3C" strokeWidth="1.5" />
                {/* Inside empty bottom */}
                <ellipse cx="22" cy="45" rx="10" ry="4" fill="#FAF9F2" />
              </g>

              {/* FOOD CONTENTS & NOURISHMENT (Becomes filled and hot when food arrives) */}
              <g className="child-food-filling">
                <ellipse cx="22" cy="45" rx="11" ry="5" fill="#D97706" />
                {/* Fluffy warm rice & veggies */}
                <circle cx="18" cy="44" r="3" fill="#FAF9F2" />
                <circle cx="23" cy="43" r="3" fill="#FAF9F2" />
                <circle cx="26" cy="44" r="2.5" fill="#10B981" />
                <circle cx="20" cy="46" r="2" fill="#EF4444" />
                {/* Hot aromatic steam */}
                <g className="child-food-steam">
                  <path d="M18 38 Q20 32 17 26" stroke="#174C3C" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.75" />
                  <path d="M24 38 Q26 31 23 25" stroke="#174C3C" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.75" />
                </g>
              </g>

              {/* Small Wooden Spoon Child eats with */}
              <g className="child-spoon">
                <path d="M26 42 Q30 35 24 31" stroke="#8D5B32" strokeWidth="2" strokeLinecap="round" fill="none" />
                <ellipse cx="23" cy="30" rx="3" ry="2" fill="#8D5B32" />
              </g>
            </g>

            {/* Child Head & Hair */}
            <g className="child-head-group">
              {/* Cute round head */}
              <circle cx="22" cy="18" r="15" fill="#FCD7B0" stroke="#174C3C" strokeWidth="1.5" />

              {/* Soft dark curly hair */}
              <path d="M8 17 C6 8 13 4 22 4 C31 4 37 8 36 17 C34 10 28 8 22 8 C16 8 10 10 8 17 Z" fill="#2D2118" />
              <circle cx="10" cy="12" r="4" fill="#2D2118" />
              <circle cx="16" cy="7" r="4.5" fill="#2D2118" />
              <circle cx="24" cy="6" r="4.5" fill="#2D2118" />
              <circle cx="32" cy="10" r="4" fill="#2D2118" />

              {/* Ears */}
              <circle cx="7" cy="18" r="2.5" fill="#FCD7B0" />
              <circle cx="37" cy="18" r="2.5" fill="#FCD7B0" />

              {/* ----------------- SAD FACE (Initial State) ----------------- */}
              <g className="face-sad">
                {/* Sad Drooping Eyes */}
                <ellipse cx="17" cy="17" rx="1.8" ry="2" fill="#1C1F1E" />
                <ellipse cx="27" cy="17" rx="1.8" ry="2" fill="#1C1F1E" />
                {/* Sad eyebrows tilted down */}
                <path d="M14 13 L19 14.5" stroke="#2D2118" strokeWidth="1.2" strokeLinecap="round" />
                <path d="M30 13 L25 14.5" stroke="#2D2118" strokeWidth="1.2" strokeLinecap="round" />
                {/* Sad downturned mouth */}
                <path d="M18 24 Q22 21 26 24" stroke="#174C3C" strokeWidth="1.8" strokeLinecap="round" fill="none" />
                {/* Tear drop glistening and sliding */}
                <g className="sad-teardrop">
                  <path d="M27 19 Q29 23 27 25 Q25 23 27 19 Z" fill="#38BDF8" opacity="0.9" />
                </g>
              </g>

              {/* ----------------- HAPPY FACE (Delivered State) ----------------- */}
              <g className="face-happy">
                {/* Happy curved eyes (^ ^) */}
                <path d="M14 17 Q17 13 20 17" stroke="#174C3C" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                <path d="M24 17 Q27 13 30 17" stroke="#174C3C" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                {/* Happy lifted eyebrows */}
                <path d="M14 12 Q17 10 20 12" stroke="#2D2118" strokeWidth="1.2" strokeLinecap="round" fill="none" />
                <path d="M24 12 Q27 10 30 12" stroke="#2D2118" strokeWidth="1.2" strokeLinecap="round" fill="none" />
                {/* Big radiant happy smile */}
                <path d="M17 21 Q22 28 27 21 Z" fill="#EF4444" stroke="#174C3C" strokeWidth="1.5" />
                <path d="M19 21 Q22 23 25 21" stroke="#FAF9F2" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                {/* Cute rosy flushed cheeks */}
                <ellipse cx="13" cy="20" rx="3.5" ry="2" fill="#FFAAA6" opacity="0.85" />
                <ellipse cx="31" cy="20" rx="3.5" ry="2" fill="#FFAAA6" opacity="0.85" />
              </g>
            </g>

            {/* FLOATING JOY PARTICLES (Hearts & Sparkles that rise above happy child) */}
            <g className="joy-particles">
              {/* Pink Heart 1 */}
              <g className="joy-heart-1">
                <path d="M22 0 C22 -4 17 -6 15 -2 C13 -6 8 -4 8 0 C8 6 15 10 15 10 C15 10 22 6 22 0 Z" fill="#FF8A65" transform="scale(0.8) translate(10, -30)" />
              </g>
              {/* Gold Sparkle 2 */}
              <g className="joy-sparkle-2">
                <polygon points="35,-20 37,-15 42,-13 37,-11 35,-6 33,-11 28,-13 33,-15" fill="#F4D98B" />
              </g>
              {/* Sage Heart 3 */}
              <g className="joy-heart-3">
                <path d="M12 -10 C12 -13 9 -14 7 -11 C5 -14 2 -13 2 -10 C2 -6 7 -3 7 -3 C7 -3 12 -6 12 -10 Z" fill="#10B981" transform="scale(0.7) translate(-10, -40)" />
              </g>
            </g>
          </g>

          {/* =================================================================
              2. EXACT DELIVERY VAN / SCOOTER ASSET FROM LANDING PAGE
              - Enters from left: moves left-to-right (same direction as hero)
              - Approaches the child and smoothly halts at x=190
              - Rider delivers the warm food parcel to child
             ================================================================= */}
          <g className="story-delivery-vehicle-group">
            {/* Ground contact shadow */}
            <ellipse cx="140" cy="305" rx="90" ry="10" fill="#0C251E" opacity="0.4" />

            {/* BACK WHEEL (EXACT ASSET FROM CuteIllustrations.jsx) */}
            <g className="story-back-wheel">
              <circle cx="85" cy="285" r="22" fill="#1C1F1E" stroke="#E0E0D6" strokeWidth="2.5" />
              <circle cx="85" cy="285" r="13" fill="#4A524F" />
              <circle cx="85" cy="285" r="6" fill="#F4D98B" />
              {/* Spokes */}
              <line x1="85" y1="265" x2="85" y2="305" stroke="#FFFFFF" strokeWidth="2" />
              <line x1="65" y1="285" x2="105" y2="285" stroke="#FFFFFF" strokeWidth="2" />
              <line x1="71" y1="271" x2="99" y2="299" stroke="#FFFFFF" strokeWidth="1.8" />
              <line x1="71" y1="299" x2="99" y2="271" stroke="#FFFFFF" strokeWidth="1.8" />
            </g>

            {/* FRONT WHEEL (EXACT ASSET FROM CuteIllustrations.jsx) */}
            <g className="story-front-wheel">
              <circle cx="215" cy="285" r="22" fill="#1C1F1E" stroke="#E0E0D6" strokeWidth="2.5" />
              <circle cx="215" cy="285" r="13" fill="#4A524F" />
              <circle cx="215" cy="285" r="6" fill="#F4D98B" />
              {/* Spokes */}
              <line x1="215" y1="265" x2="215" y2="305" stroke="#FFFFFF" strokeWidth="2" />
              <line x1="195" y1="285" x2="235" y2="285" stroke="#FFFFFF" strokeWidth="2" />
              <line x1="201" y1="271" x2="229" y2="299" stroke="#FFFFFF" strokeWidth="1.8" />
              <line x1="201" y1="299" x2="229" y2="271" stroke="#FFFFFF" strokeWidth="1.8" />
            </g>

            {/* Mudguards */}
            <path d="M63 277 A24 24 0 0 1 107 277" stroke="#174C3C" strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <path d="M193 277 A24 24 0 0 1 237 277" stroke="#174C3C" strokeWidth="4.5" fill="none" strokeLinecap="round" />

            {/* Scooter Chassis & Green Floorboard */}
            <path d="M85 285 L110 285 L125 273 L185 273 L200 258 L215 285" stroke="#103B30" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <rect x="118" y="268" width="60" height="9" rx="4" fill="#174C3C" />
            <rect x="124" y="271" width="48" height="3" rx="1.5" fill="#A8C5A0" />

            {/* Steering Column & Handlebars */}
            <line x1="200" y1="258" x2="185" y2="175" stroke="#174C3C" strokeWidth="6" strokeLinecap="round" />
            <line x1="180" y1="175" x2="198" y2="175" stroke="#103B30" strokeWidth="5" strokeLinecap="round" />
            {/* Cute Headlight */}
            <path d="M196 190 L212 190 A6 6 0 0 1 212 202 L196 202 Z" fill="#F4D98B" stroke="#103B30" strokeWidth="1.8" />
            {/* Headlight beam */}
            <polygon points="214,192 310,170 320,240 214,200" fill="#F4D98B" opacity="0.25" />

            {/* FOOD DELIVERY BOX (On back luggage rack - EXACT ASSET) */}
            <g className="story-delivery-box">
              <rect x="50" y="210" width="52" height="48" rx="10" fill="#FAF9F2" stroke="#174C3C" strokeWidth="3" />
              <rect x="46" y="206" width="60" height="9" rx="4" fill="#174C3C" />
              {/* Box straps */}
              <line x1="62" y1="215" x2="62" y2="258" stroke="#A8C5A0" strokeWidth="3" />
              <line x1="90" y1="215" x2="90" y2="258" stroke="#A8C5A0" strokeWidth="3" />
              {/* FeedForward Logo Badge on Box */}
              <circle cx="76" cy="236" r="10" fill="#F4D98B" />
              <path d="M76 229 C80 231 82 235 81 239 C79 242 74 243 71 239 C70 235 73 231 76 229 Z" fill="#174C3C" />
              {/* Aroma puff */}
              <path d="M72 198 Q75 190 71 182" stroke="#A8C5A0" strokeWidth="2" fill="none" strokeLinecap="round" />
            </g>

            {/* RIDER CHARACTER (EXACT ASSET FROM CuteIllustrations.jsx) */}
            <g className="story-rider">
              {/* Rider Leg on Floorboard */}
              <path d="M125 235 L145 252 L152 270" stroke="#174C3C" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <ellipse cx="155" cy="272" rx="9" ry="4" fill="#103B30" />

              {/* Rider Green Jacket Body */}
              <path d="M106 212 Q120 178 147 189 Q166 197 155 232 Q144 247 118 243 Z" fill="#A8C5A0" stroke="#174C3C" strokeWidth="2.5" />
              <path d="M143 189 L128 228" stroke="#174C3C" strokeWidth="2" strokeLinecap="round" />
              <circle cx="132" cy="208" r="3" fill="#F4D98B" />

              {/* Rider Left Arm (Holding Handlebar) */}
              <path d="M138 197 Q165 197 190 181" stroke="#A8C5A0" strokeWidth="7" strokeLinecap="round" fill="none" />
              <circle cx="192" cy="180" r="4.5" fill="#F0EEDC" stroke="#174C3C" strokeWidth="1.5" />

              {/* Rider Head & Smiling Face */}
              <circle cx="145" cy="160" r="16" fill="#FCD7B0" stroke="#174C3C" strokeWidth="2.2" />
              <circle cx="153" cy="165" r="3.5" fill="#FFAAA6" opacity="0.75" />
              <path d="M150 157 Q153 154 156 158" stroke="#103B30" strokeWidth="2" strokeLinecap="round" fill="none" />
              <path d="M149 165 Q154 170 157 164" stroke="#103B30" strokeWidth="1.8" strokeLinecap="round" fill="none" />

              {/* Green Helmet with Yellow Stripe */}
              <path d="M129 157 C129 140 143 137 157 140 C165 142 167 154 164 161 C158 162 134 163 129 157 Z" fill="#174C3C" stroke="#103B30" strokeWidth="2" />
              <path d="M139 141 Q151 139 162 146" stroke="#F4D98B" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <path d="M131 152 L163 154" stroke="#F0EEDC" strokeWidth="2" strokeLinecap="round" />

              {/* RIDER'S EXTENDING RIGHT HAND WITH THE SURPLUS FOOD PARCEL */}
              <g className="story-rider-delivery-arm">
                <path d="M146 200 Q170 200 195 210" stroke="#A8C5A0" strokeWidth="6" strokeLinecap="round" fill="none" />
                <circle cx="196" cy="211" r="4" fill="#FCD7B0" />
              </g>
            </g>

            {/* FLYING / DELIVERING FOOD PARCEL:
                Floats across from delivery scooter to child's hands during seconds 3.8s - 5.5s */}
            <g className="story-flying-parcel">
              {/* Insulated food package */}
              <rect x="0" y="0" width="30" height="22" rx="6" fill="#FAF9F2" stroke="#174C3C" strokeWidth="2" />
              <rect x="-2" y="-3" width="34" height="6" rx="3" fill="#174C3C" />
              {/* Green ribbon & golden warm heart */}
              <line x1="15" y1="3" x2="15" y2="22" stroke="#A8C5A0" strokeWidth="2" />
              <circle cx="15" cy="11" r="5" fill="#F4D98B" />
              <path d="M15 9 C16 9.5 17 11 16 12 C15 13 14 13 13.5 12 C13 11 14 9.5 15 9 Z" fill="#174C3C" />
              {/* Warm glow & steam */}
              <circle cx="15" cy="11" r="18" fill="#F4D98B" opacity="0.2" />
            </g>
          </g>

          {/* =================================================================
              3. INSPIRATIONAL MESSAGE BANNER:
              "Your contributions bring smiles."
             ================================================================= */}
          <g className="story-message-banner" transform="translate(390, 48)">
            {/* Pill Banner Background */}
            <rect x="-190" y="-20" width="380" height="40" rx="20" fill="#174C3C" stroke="#A8C5A0" strokeWidth="2" filter="url(#storySoftShadow)" />
            {/* Little heart & check icons */}
            <circle cx="-165" cy="0" r="10" fill="#F4D98B" />
            <path d="M-165 -3 C-165 -5 -168 -6 -169 -4 C-170 -6 -173 -5 -173 -3 C-173 0 -169 2 -169 2 C-169 2 -165 0 -165 -3 Z" fill="#174C3C" />
            
            {/* Main Headline Text */}
            <text x="0" y="5" textAnchor="middle" fill="#FAF9F2" fontSize="15" fontWeight="bold" fontFamily="inherit" letterSpacing="0.3">
              Your contributions bring smiles.
            </text>

            <circle cx="165" cy="0" r="10" fill="#A8C5A0" />
            <path d="M161 0 L164 3 L170 -3" stroke="#174C3C" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </g>
        </svg>
      </div>

      <div className="story-caption-bar">
        <div className="story-caption-text">
          <Heart size={16} className="caption-heart" />
          <span>
            Every verified food donation connects vulnerable Pune children &amp; shelter communities with fresh, hot meals.
          </span>
        </div>
        <div className="story-sync-tag">
          <CheckCircle2 size={13} />
          <span>Live Pune Food Rescue Network Active</span>
        </div>
      </div>
    </div>
  );
}
