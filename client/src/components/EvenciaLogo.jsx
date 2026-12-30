import React, { useId } from 'react';

export function EvenciaLogo({ size = 34, rounded = 11 }) {
  const gradId = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ borderRadius: rounded, flexShrink: 0, display: 'block' }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="52%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#EC4899" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx={Math.round((rounded / size) * 40)} fill={`url(#${gradId})`} />
      {/* Stylized AI Event Sparkle & Orbital Ring */}
      <circle cx="20" cy="20" r="11" stroke="rgba(255,255,255,0.34)" strokeWidth="1.6" />
      <path
        d="M20 9.5C20 15.2 24.8 20 30.5 20C24.8 20 20 24.8 20 30.5C20 24.8 15.2 20 9.5 20C15.2 20 20 15.2 20 9.5Z"
        fill="#FFFFFF"
      />
      <circle cx="28.5" cy="11.5" r="1.8" fill="rgba(255,255,255,0.9)" />
    </svg>
  );
}
