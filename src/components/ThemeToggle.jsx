import React from 'react';
import { useTheme } from '../context/ThemeContext';

/**
 * Animated Light/Dark Mode Switcher
 * Featuring smooth sun-to-moon SVG morph, rotating rays, and crater animation
 */
export default function ThemeToggle({ className = '' }) {
  const { theme, toggleTheme, isDark } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`theme-toggle-btn ${isDark ? 'is-dark' : 'is-light'} ${className}`}
      title={`Switch to ${isDark ? 'Light' : 'Dark'} mode`}
      aria-label={`Toggle theme, current is ${theme}`}
    >
      <div className="theme-toggle-track">
        <div className="theme-toggle-thumb">
          <svg
            className="theme-icon-svg"
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {isDark ? (
              // Moon with subtle craters
              <g className="moon-group">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" fill="#F4D98B" stroke="#F4D98B" />
                <circle cx="12" cy="11" r="1.5" fill="#C4A648" />
                <circle cx="15" cy="15" r="1" fill="#C4A648" />
              </g>
            ) : (
              // Sun with rotating rays
              <g className="sun-group">
                <circle cx="12" cy="12" r="5" fill="#F4D98B" stroke="#174C3C" />
                <line x1="12" y1="1" x2="12" y2="3" stroke="#174C3C" />
                <line x1="12" y1="21" x2="12" y2="23" stroke="#174C3C" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" stroke="#174C3C" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" stroke="#174C3C" />
                <line x1="1" y1="12" x2="3" y2="12" stroke="#174C3C" />
                <line x1="21" y1="12" x2="23" y2="12" stroke="#174C3C" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" stroke="#174C3C" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" stroke="#174C3C" />
              </g>
            )}
          </svg>
        </div>
      </div>
      <span className="theme-toggle-label">{isDark ? 'Dark' : 'Light'}</span>
    </button>
  );
}
