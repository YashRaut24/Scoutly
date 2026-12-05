// src/components/ThemeToggle.jsx
import React from 'react';
import { Sun, Moon } from 'lucide-react';
import './ThemeToggle.css';

export default function ThemeToggle({ theme, onToggle }) {
  const isLight = theme === 'light';
  const Icon = isLight ? Moon : Sun;

  return (
    <button
      className={`theme-toggle-btn ${isLight ? 'is-light' : 'is-dark'}`}
      onClick={onToggle}
      title={`Switch to ${isLight ? 'dark' : 'light'} mode`}
      aria-label="Toggle theme"
      aria-pressed={isLight}
    >
      <Icon className="theme-icon" aria-hidden="true" />
    </button>
  );
}
