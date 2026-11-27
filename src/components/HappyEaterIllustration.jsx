import React from 'react';

/**
 * Cute, High-Quality 2D Animated Illustration
 * A happy person enjoying a warm, delicious rescued meal with fork, steam hearts, and sparkles
 */
export default function HappyEaterIllustration({ width = 320, height = 300, className = '' }) {
  return (
    <div className={`happy-eater-container ${className}`} aria-label="Illustration of a happy person enjoying a warm rescued meal">
      <svg
        viewBox="0 0 340 320"
        width={width}
        height={height}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="happy-eater-svg"
      >
        <defs>
          <radialGradient id="tableGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FAF9F2" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#F0EEDC" stopOpacity="0.2" />
          </radialGradient>
          <linearGradient id="soupGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFB347" />
            <stop offset="100%" stopColor="#FF8A65" />
          </linearGradient>
          <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#103B30" floodOpacity="0.12" />
          </filter>
        </defs>

        {/* Ambient Backdrop Glow & Table Arc */}
        <circle cx="170" cy="160" r="130" fill="url(#tableGlow)" />
        <ellipse cx="170" cy="275" rx="145" ry="32" fill="#E4E1CF" opacity="0.6" />
        <rect x="35" y="270" width="270" height="20" rx="10" fill="#D6D1BC" opacity="0.4" />

        {/* PERSON BODY & CLOTHES */}
        <g className="person-torso">
          {/* Shoulders / Green Eco Sweater */}
          <path
            d="M95 270 Q105 185 170 185 Q235 185 245 270 Z"
            fill="#174C3C"
            stroke="#103B30"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Sage Green Collar */}
          <path
            d="M145 185 Q170 205 195 185"
            stroke="#A8C5A0"
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
          />
          {/* Cute leaf pin on sweater */}
          <path
            d="M130 220 C134 216 138 217 137 223 C135 228 130 227 130 220 Z"
            fill="#F4D98B"
          />
        </g>

        {/* NECK & HEAD */}
        <g className="person-head-group">
          {/* Neck */}
          <rect x="156" y="155" width="28" height="35" rx="6" fill="#FCD7B0" stroke="#174C3C" strokeWidth="2.5" />

          {/* Head Base */}
          <circle cx="170" cy="115" r="48" fill="#FCD7B0" stroke="#174C3C" strokeWidth="3.5" />

          {/* Cute Soft Hair */}
          <path
            d="M122 110 C120 70 145 55 170 55 C195 55 220 70 218 110 C210 95 190 85 170 85 C148 85 130 95 122 110 Z"
            fill="#4A3423"
            stroke="#174C3C"
            strokeWidth="3"
          />
          {/* Hair bangs curls */}
          <path d="M140 85 Q155 100 170 86 Q185 100 200 85" stroke="#4A3423" strokeWidth="6" strokeLinecap="round" fill="none" />

          {/* Smiling Eyes (Delighted closed arc eyes) */}
          <path
            d="M145 116 Q153 108 161 116"
            stroke="#103B30"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
            className="eye-blink"
          />
          <path
            d="M179 116 Q187 108 195 116"
            stroke="#103B30"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
            className="eye-blink"
          />

          {/* Cute Rosy Blushing Cheeks */}
          <circle cx="140" cy="126" r="8" fill="#FFAAA6" opacity="0.8" className="cheek-pulse" />
          <circle cx="200" cy="126" r="8" fill="#FFAAA6" opacity="0.8" className="cheek-pulse" />

          {/* Happy Open Smile & Yum Tongue */}
          <g className="mouth-happy">
            <path
              d="M158 128 Q170 144 182 128 Z"
              fill="#D64545"
              stroke="#103B30"
              strokeWidth="2.5"
            />
            {/* Tongue */}
            <path
              d="M165 137 Q170 142 175 137 Z"
              fill="#FF8A8A"
            />
          </g>

          {/* Cute Nose */}
          <path d="M170 118 Q173 124 170 125" stroke="#E2A676" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </g>

        {/* LEFT ARM HOLDING SPOON/FORK */}
        <g className="person-left-arm">
          <path
            d="M102 240 Q105 200 128 205 Q145 208 152 235"
            stroke="#174C3C"
            strokeWidth="20"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          {/* Hand */}
          <circle cx="150" cy="235" r="10" fill="#FCD7B0" stroke="#174C3C" strokeWidth="2.5" />
          {/* Spoon with yummy golden bite */}
          <path d="M146 230 L162 195" stroke="#A8C5A0" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="164" cy="192" rx="7" ry="5" fill="#F4D98B" stroke="#174C3C" strokeWidth="2" />
        </g>

        {/* RIGHT ARM RESTING ON TABLE */}
        <g className="person-right-arm">
          <path
            d="M238 240 Q235 205 215 210 Q198 215 192 245"
            stroke="#174C3C"
            strokeWidth="20"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          {/* Hand cradling bowl */}
          <circle cx="192" cy="246" r="10" fill="#FCD7B0" stroke="#174C3C" strokeWidth="2.5" />
        </g>

        {/* STEAMING DELICIOUS FOOD BOWL */}
        <g className="food-bowl-group" filter="url(#softShadow)">
          {/* Bowl Outer Shell (Cream with Forest trim) */}
          <path
            d="M120 238 C120 282 220 282 220 238 Z"
            fill="#FAF9F2"
            stroke="#174C3C"
            strokeWidth="4"
          />
          <ellipse cx="170" cy="238" rx="50" ry="14" fill="#FAF9F2" stroke="#174C3C" strokeWidth="3" />
          
          {/* Warm Golden Savory Soup / Rice Layer */}
          <ellipse cx="170" cy="238" rx="44" ry="11" fill="url(#soupGrad)" />

          {/* Wholesome Veggies in the Bowl */}
          {/* Broccoli */}
          <circle cx="150" cy="236" r="7" fill="#174C3C" />
          <circle cx="157" cy="233" r="6" fill="#2E7D32" />
          <circle cx="163" cy="237" r="5" fill="#A8C5A0" />

          {/* Carrot Flower */}
          <circle cx="184" cy="236" r="6" fill="#FF8A65" stroke="#B25E2D" strokeWidth="1.5" />
          <circle cx="184" cy="236" r="2" fill="#FAF9F2" />

          {/* Sweet corn & peas */}
          <circle cx="140" cy="238" r="3" fill="#F4D98B" />
          <circle cx="174" cy="241" r="3" fill="#A8C5A0" />
          <circle cx="195" cy="239" r="3.5" fill="#F4D98B" />

          {/* Cute leaf emblem on front of bowl */}
          <path
            d="M170 264 C175 258 178 262 176 268 C173 272 168 270 170 264 Z"
            fill="#A8C5A0"
          />
        </g>

        {/* ANIMATED STEAM HEARTS & AROMA PUFFS */}
        <g className="steam-aroma-group">
          <g className="steam-heart steam-1">
            <path
              d="M155 200 C155 194 161 190 165 195 C169 190 175 194 175 200 C175 208 165 213 165 213 C165 213 155 208 155 200 Z"
              fill="#FFAAA6"
              opacity="0.8"
            />
          </g>
          <g className="steam-heart steam-2">
            <path
              d="M185 185 C185 180 189 177 192 181 C195 177 199 180 199 185 C199 191 192 195 192 195 C192 195 185 191 185 185 Z"
              fill="#A8C5A0"
              opacity="0.75"
            />
          </g>
          <g className="steam-cloud steam-3">
            <path
              d="M168 180 Q172 165 166 150"
              stroke="#A8C5A0"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
              opacity="0.6"
            />
          </g>
        </g>

        {/* SPARKLES & NUTRITION STARS */}
        <g className="sparkles-group">
          {/* Gold Sparkle 1 */}
          <path
            d="M85 140 L88 147 L95 150 L88 153 L85 160 L82 153 L75 150 L82 147 Z"
            fill="#F4D98B"
            className="sparkle-twinkle"
          />
          {/* Sage Sparkle 2 */}
          <path
            d="M255 125 L257 130 L262 132 L257 134 L255 139 L253 134 L248 132 L253 130 Z"
            fill="#A8C5A0"
            className="sparkle-twinkle delay-1"
          />
          {/* Coral Sparkle 3 */}
          <circle cx="235" cy="180" r="3.5" fill="#FF8A65" className="sparkle-twinkle delay-2" />
          <circle cx="105" cy="190" r="3" fill="#F4D98B" className="sparkle-twinkle delay-3" />
        </g>
      </svg>
    </div>
  );
}
