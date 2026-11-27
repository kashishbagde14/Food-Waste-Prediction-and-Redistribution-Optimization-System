import React, { useState } from 'react';
import { Leaf, Droplets, CloudRain, Heart, Sparkles, CheckCircle2 } from 'lucide-react';
import {
  EarthCharacterIllustration,
  TreesEcosystemIllustration,
  FoodBasketIllustration,
  GrowingPlantIllustration,
} from './CuteIllustrations';

export default function EnvironmentalImpact() {
  const [mealsSaved, setMealsSaved] = useState(250);

  // Approximate environmental multipliers:
  // 1 meal ~ 0.45 kg food waste prevented
  // 1 kg food waste in landfill ~ 2.5 kg CO2e
  // 1 meal saved ~ 350 liters of agricultural water saved
  const co2Prevented = Math.round(mealsSaved * 0.45 * 2.5);
  const waterSaved = Math.round(mealsSaved * 350);

  return (
    <section id="environmental-impact" className="eco-impact-section" aria-labelledby="eco-heading">
      <div className="eco-impact-container">
        {/* Header */}
        <div className="section-header">
          <div className="section-pill">
            <Leaf size={16} className="pill-icon" />
            <span>Planetary Responsibility</span>
          </div>
          <h2 id="eco-heading" className="section-title">
            Small Actions. A Greener Tomorrow.
          </h2>
          <p className="section-subtitle">
            Food waste is responsible for up to 10% of global greenhouse gases. By diverting
            edible food from decomposing in landfills, we nurture our planet while feeding
            our neighbors.
          </p>
        </div>

        {/* 4 Core Pillars Grid */}
        <div className="eco-pillars-grid">
          {/* Pillar 1: Reduce Food Waste */}
          <div className="eco-pillar-card">
            <div className="eco-card-visual">
              <FoodBasketIllustration />
            </div>
            <div className="eco-card-content">
              <div className="eco-pillar-badge">Pillar 01</div>
              <h3 className="eco-card-title">Reduce Food Waste</h3>
              <p className="eco-card-desc">
                Millions of tons of perfectly wholesome, chef-prepared food are discarded daily.
                We bridge the gap before fresh supplies reach their expiration window.
              </p>
              <div className="eco-card-fact">
                <CheckCircle2 size={16} className="fact-check" />
                <span>Zero edible food consigned to city incinerators</span>
              </div>
            </div>
          </div>

          {/* Pillar 2: Save Natural Resources */}
          <div className="eco-pillar-card">
            <div className="eco-card-visual">
              <GrowingPlantIllustration />
            </div>
            <div className="eco-card-content">
              <div className="eco-pillar-badge">Pillar 02</div>
              <h3 className="eco-card-title">Save Natural Resources</h3>
              <p className="eco-card-desc">
                Producing food demands vast quantities of clean freshwater, fertile topsoil,
                and fossil energy. Every rescue honors the hard labor invested into cultivation.
              </p>
              <div className="eco-card-fact">
                <CheckCircle2 size={16} className="fact-check" />
                <span>Conserving millions of liters of farm irrigation</span>
              </div>
            </div>
          </div>

          {/* Pillar 3: Reduce Avoidable Emissions */}
          <div className="eco-pillar-card">
            <div className="eco-card-visual">
              <TreesEcosystemIllustration />
            </div>
            <div className="eco-card-content">
              <div className="eco-pillar-badge">Pillar 03</div>
              <h3 className="eco-card-title">Reduce Avoidable Emissions</h3>
              <p className="eco-card-desc">
                When organic matter rots in municipal dumps, it releases methane—a greenhouse gas
                28x more potent than carbon dioxide. We shut down that lifecycle.
              </p>
              <div className="eco-card-fact">
                <CheckCircle2 size={16} className="fact-check" />
                <span>Measurable CO2e carbon abatement for businesses</span>
              </div>
            </div>
          </div>

          {/* Pillar 4: Support Communities */}
          <div className="eco-pillar-card">
            <div className="eco-card-visual">
              <EarthCharacterIllustration />
            </div>
            <div className="eco-card-content">
              <div className="eco-pillar-badge">Pillar 04</div>
              <h3 className="eco-card-title">Support Communities</h3>
              <p className="eco-card-desc">
                Hunger is rarely a production deficit; it is an allocation challenge.
                We transform surplus into dignity, warm dinners, and shared human kindness.
              </p>
              <div className="eco-card-fact">
                <CheckCircle2 size={16} className="fact-check" />
                <span>Grassroots nutrition for children, elderly, and families</span>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Eco Calculator */}
        <div className="eco-interactive-calculator-card">
          <div className="calc-left">
            <div className="calc-badge">
              <Sparkles size={16} />
              <span>Interactive Carbon &amp; Water Calculator</span>
            </div>
            <h3 className="calc-title">Simulate Your Community Impact</h3>
            <p className="calc-desc">
              Slide to adjust monthly rescued meals and see the direct environmental savings
              generated by your participation.
            </p>

            <div className="calc-slider-wrapper">
              <div className="slider-label-row">
                <span>Rescued Meals per Month:</span>
                <strong className="slider-val-tag">{mealsSaved.toLocaleString()} Meals</strong>
              </div>
              <input
                type="range"
                min="50"
                max="5000"
                step="50"
                value={mealsSaved}
                onChange={(e) => setMealsSaved(Number(e.target.value))}
                className="calc-range-slider"
                aria-label="Monthly Rescued Meals Slider"
              />
              <div className="slider-scale">
                <span>50</span>
                <span>1,000</span>
                <span>2,500</span>
                <span>5,000+</span>
              </div>
            </div>
          </div>

          <div className="calc-right">
            <div className="impact-calc-stats-grid">
              <div className="calc-stat-box">
                <div className="calc-stat-icon-wrap water-bg">
                  <Droplets size={22} className="water-icon" />
                </div>
                <div className="calc-stat-val">
                  {waterSaved.toLocaleString()} L
                </div>
                <div className="calc-stat-label">Agricultural Water Preserved</div>
              </div>

              <div className="calc-stat-box">
                <div className="calc-stat-icon-wrap co2-bg">
                  <CloudRain size={22} className="co2-icon" />
                </div>
                <div className="calc-stat-val">
                  {co2Prevented.toLocaleString()} kg
                </div>
                <div className="calc-stat-label">Landfill GHG Emissions Diverted</div>
              </div>

              <div className="calc-stat-box">
                <div className="calc-stat-icon-wrap heart-bg">
                  <Heart size={22} className="heart-icon" />
                </div>
                <div className="calc-stat-val">
                  {mealsSaved.toLocaleString()}
                </div>
                <div className="calc-stat-label">Smiles &amp; Nourished Plates</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
