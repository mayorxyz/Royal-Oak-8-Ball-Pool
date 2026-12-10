import React from 'react';
import type { TrophyMotif } from '../../modes/tournaments/types';

interface TournamentTrophySvgProps {
  motif: TrophyMotif;
  primary: string;
  secondary: string;
  size?: number;
  locked?: boolean;
  className?: string;
}

export const TournamentTrophySvg: React.FC<TournamentTrophySvgProps> = ({
  motif,
  primary,
  secondary,
  size = 96,
  locked = false,
  className = '',
}) => {
  const uid = `trophy_${motif}_${size}_${locked ? 'l' : 'u'}`;
  const metalLight = locked ? '#D4D4D8' : primary;
  const metalAccent = locked ? '#A1A1AA' : secondary;
  const baseDark = locked ? '#71717A' : '#18181B';
  const sheen = locked ? '#E4E4E7' : '#FFF7D6';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}_grad`} x1="28" y1="14" x2="92" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={sheen} />
          <stop offset="42%" stopColor={metalLight} />
          <stop offset="100%" stopColor={metalAccent} />
        </linearGradient>
        <linearGradient id={`${uid}_cup`} x1="34" y1="22" x2="86" y2="76" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={sheen} stopOpacity="0.95" />
          <stop offset="50%" stopColor={metalLight} />
          <stop offset="100%" stopColor={metalAccent} stopOpacity="0.92" />
        </linearGradient>
      </defs>

      {/* Pedestal shared base */}
      <rect x="34" y="96" width="52" height="10" rx="3" fill={baseDark} />
      <rect x="40" y="90" width="40" height="7" rx="2" fill={`url(#${uid}_grad)`} opacity={locked ? 0.55 : 0.9} />
      <rect x="46" y="99" width="28" height="3" rx="1.5" fill={metalLight} opacity={locked ? 0.35 : 0.8} />

      {motif === 'rio' && (
        <>
          {/* Sunburst crown rays */}
          {[0, 30, 60, 90, 120, 150, 180].map((deg) => {
            const rad = ((deg - 180) * Math.PI) / 180;
            const x1 = 60 + Math.cos(rad) * 26;
            const y1 = 36 + Math.sin(rad) * 22;
            const x2 = 60 + Math.cos(rad) * 38;
            const y2 = 36 + Math.sin(rad) * 30;
            return (
              <line
                key={deg}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={metalLight}
                strokeWidth="3"
                strokeLinecap="round"
                opacity={locked ? 0.45 : 0.85}
              />
            );
          })}
          {/* Sweeping samba handles */}
          <path
            d="M37 32C24 32 21 50 34 55"
            stroke={metalLight}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M83 32C96 32 99 50 86 55"
            stroke={metalLight}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          {/* Tropical goblet bowl */}
          <path
            d="M36 26H84L79 56C77 67 69 73 60 73C51 73 43 67 41 56L36 26Z"
            fill={`url(#${uid}_cup)`}
          />
          <rect x="55" y="72" width="10" height="19" rx="3" fill={`url(#${uid}_grad)`} />
          {/* Emerald medallion */}
          <circle cx="60" cy="46" r="9" fill={metalAccent} stroke={sheen} strokeWidth="2" />
          <circle cx="60" cy="46" r="4" fill={sheen} opacity="0.85" />
        </>
      )}

      {motif === 'amsterdam' && (
        <>
          {/* Canal lantern crown */}
          <path d="M48 22L60 12L72 22Z" fill={metalAccent} stroke={sheen} strokeWidth="1.5" />
          <rect x="44" y="22" width="32" height="5" rx="2.5" fill={metalLight} />
          {/* Curved brass handles */}
          <path d="M40 32C28 35 28 54 41 59" stroke={metalAccent} strokeWidth="4" strokeLinecap="round" />
          <path d="M80 32C92 35 92 54 79 59" stroke={metalAccent} strokeWidth="4" strokeLinecap="round" />
          {/* Faceted lantern glass chalice */}
          <path
            d="M41 27H79L75 63C73 71 67 75 60 75C53 75 47 71 45 63L41 27Z"
            fill={`url(#${uid}_cup)`}
          />
          <line x1="53" y1="29" x2="55" y2="71" stroke={sheen} strokeWidth="2" opacity="0.55" />
          <line x1="67" y1="29" x2="65" y2="71" stroke={sheen} strokeWidth="2" opacity="0.55" />
          <path d="M53 74H67L64 90H56L53 74Z" fill={`url(#${uid}_grad)`} />
        </>
      )}

      {motif === 'barcelona' && (
        <>
          {/* Modernista mosaic finial */}
          <circle cx="60" cy="17" r="5" fill={metalLight} />
          <path d="M44 26L52 18L60 24L68 18L76 26Z" fill={metalAccent} />
          {/* Vine scrollwork handles */}
          <path d="M36 33C22 29 22 54 39 58" stroke={metalAccent} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M84 33C98 29 98 54 81 58" stroke={metalAccent} strokeWidth="4.5" strokeLinecap="round" />
          {/* Grand palace chalice */}
          <path
            d="M36 26H84L77 60C74 70 67 75 60 75C53 75 46 70 43 60L36 26Z"
            fill={`url(#${uid}_cup)`}
          />
          {/* Mosaic diamond inlay */}
          <polygon points="60,34 69,47 60,60 51,47" fill={metalAccent} stroke={sheen} strokeWidth="1.8" />
          <rect x="55" y="74" width="10" height="17" rx="3" fill={`url(#${uid}_grad)`} />
        </>
      )}

      {motif === 'tokyo' && (
        <>
          {/* Cyber prism spire wings */}
          <polygon points="60,10 74,40 60,78 46,40" fill={`url(#${uid}_cup)`} />
          <polygon points="44,34 30,52 46,66" fill={metalAccent} opacity={locked ? 0.55 : 0.85} />
          <polygon points="76,34 90,52 74,66" fill={metalAccent} opacity={locked ? 0.55 : 0.85} />
          <polygon points="60,22 66,40 60,62 54,40" fill={sheen} opacity="0.65" />
          {/* Neon circuit stem */}
          <rect x="56" y="75" width="8" height="15" fill={`url(#${uid}_grad)`} />
          <line x1="40" y1="84" x2="80" y2="84" stroke={metalLight} strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}

      {motif === 'singapore' && (
        <>
          {/* Imperial dragon crest horns */}
          <path
            d="M37 28C22 20 18 46 35 55C39 57 42 54 41 49"
            stroke={metalLight}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M83 28C98 20 102 46 85 55C81 57 78 54 79 49"
            stroke={metalLight}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          {/* Jade octagonal vessel */}
          <polygon
            points="40,26 80,26 84,48 72,72 48,72 36,48"
            fill={`url(#${uid}_cup)`}
          />
          <circle cx="60" cy="48" r="11" fill={metalAccent} stroke={sheen} strokeWidth="2" />
          <polygon points="60,39 67,48 60,57 53,48" fill={sheen} opacity="0.85" />
          <path d="M52 72H68L65 90H55L52 72Z" fill={`url(#${uid}_grad)`} />
        </>
      )}

      {motif === 'monaco' && (
        <>
          {/* Royal Riviera Crown spire */}
          <path
            d="M42 25L45 13L53 21L60 10L67 21L75 13L78 25Z"
            fill={`url(#${uid}_grad)`}
          />
          <circle cx="60" cy="10" r="2.8" fill={sheen} />
          <circle cx="45" cy="13" r="2.2" fill={metalSecondaryColor(metalAccent)} />
          <circle cx="75" cy="13" r="2.2" fill={metalSecondaryColor(metalAccent)} />
          {/* Sculpted championship handles */}
          <path d="M35 30C19 29 19 57 38 61" stroke={`url(#${uid}_grad)`} strokeWidth="5" strokeLinecap="round" />
          <path d="M85 30C101 29 101 57 82 61" stroke={`url(#${uid}_grad)`} strokeWidth="5" strokeLinecap="round" />
          {/* Grand fluted cup */}
          <path
            d="M35 27H85L79 62C76 72 68 77 60 77C52 77 44 72 41 62L35 27Z"
            fill={`url(#${uid}_cup)`}
          />
          <circle cx="60" cy="49" r="10" fill={metalAccent} stroke={sheen} strokeWidth="2.2" />
          <path d="M56 49L60 43L64 49L60 55Z" fill={sheen} />
          <path d="M53 76H67L64 90H56L53 76Z" fill={`url(#${uid}_grad)`} />
        </>
      )}
    </svg>
  );
};

function metalSecondaryColor(c: string): string {
  return c;
}
