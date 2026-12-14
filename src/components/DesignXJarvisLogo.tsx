import React from 'react';

interface DesignXJarvisLogoProps {
  className?: string;
  size?: number;
}

/**
 * J.A.R.V.I.S.-inspired holographic arc-reactor HUD emblem with a precision
 * geometric "X" core for Design X.
 */
export const DesignXJarvisLogo: React.FC<DesignXJarvisLogoProps> = ({
  className = 'w-8 h-8',
  size,
}) => {
  return (
    <div
      className={`relative flex items-center justify-center rounded-xl bg-[#07101F] border border-cyan-400/35 shadow-[0_0_18px_rgba(34,211,238,0.28),inset_0_0_12px_rgba(56,189,248,0.18)] shrink-0 overflow-hidden ${className}`}
      style={size ? { width: size, height: size } : undefined}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        <defs>
          <radialGradient id="dxJarvisCore" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#67E8F9" stopOpacity="0.45" />
            <stop offset="55%" stopColor="#0EA5E9" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#07101F" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="dxJarvisRing" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#67E8F9" />
            <stop offset="50%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#818CF8" />
          </linearGradient>
          <linearGradient id="dxJarvisX" x1="12" y1="12" x2="28" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F0F9FF" />
            <stop offset="55%" stopColor="#67E8F9" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
        </defs>

        {/* Ambient Arc Core Glow */}
        <circle cx="20" cy="20" r="18" fill="url(#dxJarvisCore)" />

        {/* Outer Segmented J.A.R.V.I.S. HUD Telemetry Ring */}
        <g
          className="dx-anim-rotate"
          style={{
            transformOrigin: '20px 20px',
            animationDuration: '24s',
            animationIterationCount: 'infinite',
          }}
        >
          <circle
            cx="20"
            cy="20"
            r="15.5"
            stroke="url(#dxJarvisRing)"
            strokeWidth="1.35"
            strokeDasharray="16 6 8 6 20 6"
            strokeLinecap="round"
            opacity="0.92"
          />
        </g>

        {/* Counter-Segmented Inner HUD Ring */}
        <circle
          cx="20"
          cy="20"
          r="11.5"
          stroke="#22D3EE"
          strokeWidth="0.9"
          strokeDasharray="9 5 4 5"
          opacity="0.65"
        />

        {/* Cardinal HUD Reticle Ticks */}
        <path
          d="M20 2.5V5.5M20 34.5V37.5M2.5 20H5.5M34.5 20H37.5"
          stroke="#38BDF8"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.75"
        />

        {/* Precision Geometric "X" Core */}
        <path
          d="M14.2 14.2L25.8 25.8M25.8 14.2L14.2 25.8"
          stroke="url(#dxJarvisX)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        {/* Center Arc Node */}
        <circle cx="20" cy="20" r="2.2" fill="#ECFEFF" />
      </svg>
    </div>
  );
};
