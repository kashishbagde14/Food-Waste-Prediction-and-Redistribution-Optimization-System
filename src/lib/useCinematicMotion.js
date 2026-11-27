/**
 * FeedForward Cinematic Motion Engine
 * Powered by Lenis Smooth Scroll + GSAP + ScrollTrigger
 *
 * Implements slow, subtle, smooth, controlled, editorial motion (0.7s - 1.4s).
 * Fully respects prefers-reduced-motion and ensures ScrollTrigger / Lenis synchronization.
 */

import { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Register GSAP plugins
gsap.registerPlugin(ScrollTrigger);

let globalLenisInstance = null;

export function getLenis() {
  return globalLenisInstance;
}

/**
 * Initializes the unified Lenis + GSAP ScrollTrigger runtime.
 */
export function initCinematicMotion() {
  if (typeof window === 'undefined') return () => {};

  // Respect user preference for reduced motion
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) {
    console.info('Cinematic motion: prefers-reduced-motion detected. Disabling smooth scroll.');
    return () => {};
  }

  if (globalLenisInstance) {
    return () => {};
  }

  const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    orientation: 'vertical',
    gestureOrientation: 'vertical',
    smoothWheel: true,
    wheelMultiplier: 0.9,
    touchMultiplier: 1.5,
  });

  globalLenisInstance = lenis;

  // Synchronize Lenis scroll position with GSAP ScrollTrigger
  lenis.on('scroll', ScrollTrigger.update);

  const tickerCallback = (time) => {
    lenis.raf(time * 1000);
  };

  gsap.ticker.add(tickerCallback);
  gsap.ticker.lagSmoothing(0);

  return () => {
    gsap.ticker.remove(tickerCallback);
    lenis.destroy();
    globalLenisInstance = null;
    ScrollTrigger.getAll().forEach((st) => st.kill());
  };
}

/**
 * Hook to apply cinematic entry animation to a container ref.
 * Animates opacity, subtle translateY, with slow ease (0.8s - 1.1s).
 */
export function useCinematicReveal(options = {}) {
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof window === 'undefined') return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const {
      delay = 0.05,
      duration = 0.9,
      y = 16,
      stagger = 0.08,
      selector = '.cinematic-fade-item',
    } = options;

    const items = el.querySelectorAll(selector);
    const targets = items.length > 0 ? items : [el];

    const ctx = gsap.context(() => {
      gsap.fromTo(
        targets,
        {
          opacity: 0,
          y,
        },
        {
          opacity: 1,
          y: 0,
          duration,
          delay,
          stagger,
          ease: 'power2.out',
          clearProps: 'transform',
        }
      );
    }, el);

    return () => ctx.revert();
  }, [options]);

  return containerRef;
}

/**
 * Animated number counter using GSAP
 */
export function animateCounter(targetElement, endValue, duration = 1.0, isDecimal = false) {
  if (!targetElement) return;
  const obj = { val: 0 };
  gsap.to(obj, {
    val: endValue,
    duration,
    ease: 'power2.out',
    onUpdate: () => {
      targetElement.textContent = isDecimal
        ? obj.val.toFixed(1)
        : Math.round(obj.val).toLocaleString();
    },
  });
}
