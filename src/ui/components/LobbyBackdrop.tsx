import React from 'react';

export const LobbyBackdrop: React.FC<{ children?: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  return (
    <div
      className={`relative h-dvh w-dvw overflow-hidden select-none font-lobby text-white ${className}`}
      style={{
        background:
          'linear-gradient(180deg, #091326 0%, #102546 40%, #18365E 60%, #431015 66%, #9C1814 78%, #6B0E0D 100%)',
      }}
    >
      {/* Atmospheric hall vignette and center radial stage light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 48% at 50% 34%, rgba(58, 125, 214, 0.28) 0%, rgba(12, 26, 52, 0) 70%), radial-gradient(ellipse 90% 50% at 50% 100%, rgba(0, 0, 0, 0.45) 0%, transparent 65%)',
        }}
      />

      {/* Drawn-in-code pool table rail & felt red horizon */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 360"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-[46dvh]"
      >
        <defs>
          <linearGradient id="lobbyWoodRail" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#7A3B1E" />
            <stop offset="45%" stopColor="#4F210D" />
            <stop offset="100%" stopColor="#2C1106" />
          </linearGradient>
          <linearGradient id="lobbyFeltRed" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#BA211B" />
            <stop offset="55%" stopColor="#891311" />
            <stop offset="100%" stopColor="#4A0708" />
          </linearGradient>
          <linearGradient id="lobbyGoldTrim" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#9A6820" />
            <stop offset="50%" stopColor="#F5C75B" />
            <stop offset="100%" stopColor="#8C5D1B" />
          </linearGradient>
          <radialGradient id="lobbyPocketShade" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#050608" />
            <stop offset="72%" stopColor="#12141A" />
            <stop offset="100%" stopColor="#3B0B0B" />
          </radialGradient>
        </defs>

        {/* Perspective wooden rail edge */}
        <polygon points="0,70 1200,48 1200,92 0,116" fill="url(#lobbyWoodRail)" />
        {/* Thin brass cushion trim */}
        <polygon points="0,112 1200,88 1200,94 0,118" fill="url(#lobbyGoldTrim)" opacity="0.82" />
        {/* Felt surface */}
        <polygon points="0,116 1200,92 1200,360 0,360" fill="url(#lobbyFeltRed)" />
        {/* Subtle felt sheen */}
        <ellipse cx="600" cy="185" rx="520" ry="90" fill="#FF6B5A" opacity="0.08" />

        {/* Corner pocket mouth on far right */}
        <ellipse cx="1095" cy="108" rx="54" ry="20" fill="url(#lobbyPocketShade)" />
        <path
          d="M 1038 106 Q 1095 82 1152 104"
          fill="none"
          stroke="#D7A140"
          strokeWidth="4"
          opacity="0.7"
        />

        {/* Subtle chalk/headspot baulk line on felt */}
        <line
          x1="120"
          y1="278"
          x2="1080"
          y2="255"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="2"
        />
      </svg>

      {/* Subtle ambient pool balls resting on left felt corner */}
      <svg
        aria-hidden="true"
        viewBox="0 0 180 120"
        className="pointer-events-none absolute left-[2%] bottom-[2%] w-[clamp(86px,14dvw,138px)] h-auto opacity-85"
      >
        <defs>
          <radialGradient id="ball1Gold" cx="34%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#FFE873" />
            <stop offset="60%" stopColor="#E69B0D" />
            <stop offset="100%" stopColor="#7C4A03" />
          </radialGradient>
          <radialGradient id="ball8Obsidian" cx="32%" cy="28%" r="70%">
            <stop offset="0%" stopColor="#4A5161" />
            <stop offset="48%" stopColor="#171A21" />
            <stop offset="100%" stopColor="#050608" />
          </radialGradient>
        </defs>
        {/* Shadows */}
        <ellipse cx="52" cy="88" rx="34" ry="11" fill="rgba(0,0,0,0.48)" />
        <ellipse cx="110" cy="94" rx="38" ry="12" fill="rgba(0,0,0,0.52)" />
        {/* 1-Ball */}
        <circle cx="48" cy="64" r="24" fill="url(#ball1Gold)" />
        <circle cx="52" cy="59" r="9.5" fill="#F8FAFC" />
        <text
          x="52"
          y="63"
          textAnchor="middle"
          fill="#111827"
          fontSize="12"
          fontWeight="800"
          fontFamily="Nunito, sans-serif"
        >
          1
        </text>
        {/* 8-Ball */}
        <circle cx="106" cy="70" r="27" fill="url(#ball8Obsidian)" />
        <circle cx="108" cy="64" r="10.5" fill="#F8FAFC" />
        <text
          x="108"
          y="68.5"
          textAnchor="middle"
          fill="#111827"
          fontSize="13"
          fontWeight="900"
          fontFamily="Nunito, sans-serif"
        >
          8
        </text>
      </svg>

      {children}
    </div>
  );
};
