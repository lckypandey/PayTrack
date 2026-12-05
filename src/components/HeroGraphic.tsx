import React from 'react';

/**
 * Custom crisp SVG illustration matching the PayTrack Home header visual:
 * Calendar with green check + stacked gold rupee coins + emerald wallet + mint-trimmed analog clock + leaves.
 */
export const HeroGraphic: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <svg
      viewBox="0 0 280 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="hg-mint" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1BF5AD" />
          <stop offset="100%" stopColor="#00B876" />
        </linearGradient>
        <linearGradient id="hg-mint-dark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="100%" stopColor="#065F46" />
        </linearGradient>
        <linearGradient id="hg-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#EA8C15" />
        </linearGradient>
        <linearGradient id="hg-cal-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <filter id="hg-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Subtle backdrop foliage leaves */}
      <path d="M52 96 C26 78, 22 44, 46 36 C56 54, 60 76, 52 96Z" fill="#059669" opacity="0.7" />
      <path d="M138 66 C132 34, 148 14, 162 24 C166 44, 152 60, 138 66Z" fill="#10B981" opacity="0.85" />
      <path d="M242 98 C252 68, 272 52, 276 70 C274 88, 258 98, 242 98Z" fill="#10B981" opacity="0.85" />
      <path d="M236 98 C246 78, 268 74, 272 86 C266 96, 250 100, 236 98Z" fill="#00E599" opacity="0.9" />

      {/* Calendar Card (tilted slightly) */}
      <g transform="translate(52, 14) rotate(-2)">
        <rect x="0" y="6" width="76" height="68" rx="12" fill="url(#hg-cal-bg)" />
        <path d="M0 18 C0 11.4 5.4 6 12 6 H64 C70.6 6 76 11.4 76 18 V26 H0 V18Z" fill="url(#hg-mint)" />
        {/* Calendar binder rings */}
        <rect x="14" y="0" width="5" height="14" rx="2.5" fill="#065F46" />
        <rect x="30" y="0" width="5" height="14" rx="2.5" fill="#065F46" />
        <rect x="46" y="0" width="5" height="14" rx="2.5" fill="#065F46" />
        <rect x="60" y="0" width="5" height="14" rx="2.5" fill="#065F46" />
        {/* Calendar grid squares */}
        <g fill="#94A3B8" opacity="0.55">
          <rect x="10" y="34" width="11" height="9" rx="2" />
          <rect x="26" y="34" width="11" height="9" rx="2" />
          <rect x="42" y="34" width="11" height="9" rx="2" />
          <rect x="57" y="34" width="10" height="9" rx="2" />
          <rect x="10" y="48" width="11" height="9" rx="2" />
          <rect x="26" y="48" width="11" height="9" rx="2" />
          <rect x="42" y="48" width="11" height="9" rx="2" />
          <rect x="10" y="60" width="11" height="8" rx="2" />
          <rect x="26" y="60" width="11" height="8" rx="2" />
        </g>
        {/* Check badge on calendar */}
        <circle cx="62" cy="59" r="11" fill="url(#hg-mint)" stroke="#062925" strokeWidth="2" />
        <path d="M57 59.5 L60.5 63 L67.5 55.5" stroke="#062925" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Emerald Wallet behind coins */}
      <g transform="translate(132, 42)">
        <rect x="0" y="10" width="66" height="50" rx="10" fill="url(#hg-mint-dark)" stroke="#1BF5AD" strokeWidth="1.5" />
        <path d="M6 10 L56 4 C61 3.5 66 7 66 12 V20 H0 V16 C0 12.5 2.5 10.4 6 10Z" fill="url(#hg-mint)" />
        <rect x="42" y="27" width="24" height="16" rx="6" fill="#043D33" stroke="#1BF5AD" strokeWidth="1.2" />
        <circle cx="51" cy="35" r="3" fill="#1BF5AD" />
      </g>

      {/* Gold Coin Stack & Front Rupee Coin */}
      <g transform="translate(106, 58)">
        {/* Stacked coins behind */}
        <ellipse cx="44" cy="44" rx="15" ry="5" fill="#B45309" />
        <rect x="29" y="36" width="30" height="8" fill="#D97706" />
        <ellipse cx="44" cy="36" rx="15" ry="5" fill="#FBBF24" />
        <rect x="29" y="28" width="30" height="8" fill="#D97706" />
        <ellipse cx="44" cy="28" rx="15" ry="5" fill="#FDE047" />
        <rect x="29" y="20" width="30" height="8" fill="#EAB308" />
        <ellipse cx="44" cy="20" rx="15" ry="5" fill="#FEF08A" />
        <rect x="29" y="12" width="30" height="8" fill="#EAB308" />
        <ellipse cx="44" cy="12" rx="15" ry="5" fill="#FEF08A" />

        {/* Front Upright Rupee Coin */}
        <circle cx="22" cy="34" r="18" fill="url(#hg-gold)" stroke="#FEF08A" strokeWidth="2" />
        <circle cx="22" cy="34" r="13.5" fill="none" stroke="#B45309" strokeWidth="1" opacity="0.45" />
        <text
          x="22"
          y="40"
          textAnchor="middle"
          fill="#78350F"
          fontWeight="800"
          fontSize="17"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          ₹
        </text>
      </g>

      {/* Mint-Trimmed Analog Clock */}
      <g transform="translate(182, 12)">
        <circle cx="42" cy="46" r="41" fill="url(#hg-mint)" filter="url(#hg-glow)" opacity="0.25" />
        <circle cx="42" cy="46" r="39" fill="url(#hg-mint)" />
        <circle cx="42" cy="46" r="31.5" fill="#F8FAFC" />
        {/* Clock hour ticks */}
        <line x1="42" y1="19" x2="42" y2="23" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="42" y1="69" x2="42" y2="73" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="15" y1="46" x2="19" y2="46" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="65" y1="46" x2="69" y2="46" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
        {/* Sub ticks */}
        <circle cx="55.5" cy="23.5" r="1.4" fill="#64748B" />
        <circle cx="64.5" cy="32.5" r="1.4" fill="#64748B" />
        <circle cx="64.5" cy="59.5" r="1.4" fill="#64748B" />
        <circle cx="55.5" cy="68.5" r="1.4" fill="#64748B" />
        <circle cx="28.5" cy="68.5" r="1.4" fill="#64748B" />
        <circle cx="19.5" cy="59.5" r="1.4" fill="#64748B" />
        <circle cx="19.5" cy="32.5" r="1.4" fill="#64748B" />
        <circle cx="28.5" cy="23.5" r="1.4" fill="#64748B" />
        {/* Hands */}
        <line x1="42" y1="46" x2="42" y2="26" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
        <line x1="42" y1="46" x2="56" y2="55" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="42" cy="46" r="3.2" fill="#00C47D" stroke="#0F172A" strokeWidth="1.5" />
      </g>
    </svg>
  );
};
