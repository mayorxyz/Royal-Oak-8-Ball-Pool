import React from 'react';
import { Crown, Lock, Star } from 'lucide-react';
import type { ChampionshipDef, ChampionshipProgressRecord } from '../../modes/championships';
import { formatNumber } from '../../utils/format';
import { FullTableCardCanvas, getTableCardGeometry } from './FullTableCardCanvas';

export const CHAMPIONSHIP_FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Abril+Fatface&family=Audiowide&family=Bangers&family=Bebas+Neue&family=Bungee&family=Chakra+Petch:wght@700&family=Cinzel:wght@700;900&family=Cormorant+Garamond:ital,wght@0,700;1,700&family=Fredoka:wght@600;700&family=Lobster&family=Monoton&family=Orbitron:wght@700;900&family=Oswald:wght@700&family=Pacifico&family=Permanent+Marker&family=Playfair+Display:ital,wght@0,700;1,700&family=Press+Start+2P&family=Righteous&family=Rye&family=Syne:wght@800&display=swap';

type DecorKind =
  | 'stitched'
  | 'artDeco'
  | 'nautical'
  | 'clockwork'
  | 'starlight'
  | 'aztec'
  | 'ballroom'
  | 'glacier'
  | 'ember'
  | 'laurel'
  | 'ripples'
  | 'steel'
  | 'bamboo'
  | 'sunset'
  | 'velvet'
  | 'arcade'
  | 'alpine'
  | 'imperial'
  | 'volcano'
  | 'masters';

type LayoutKind = 'classic' | 'marquee' | 'splitBanner' | 'hud' | 'plaque';

interface ChampionshipVisualTheme {
  line: string;
  decor: DecorKind;
  layout: LayoutKind;
  selectionRing: string;
  selectionGlow: string;
  accent: string;
  secondary: string;
  scrim: string;
  titleStyle: React.CSSProperties;
  subLabelClass: string;
  taglineClass: string;
  badgeClass: string;
  starBadgeClass: string;
  progressTrackClass: string;
  progressFillStyle: React.CSSProperties;
  lockAccent: string;
}

const CHAMPIONSHIP_THEMES: ChampionshipVisualTheme[] = [
  // 1. Rookie Hall — Steel Ball Championship (Stitched Emerald Hall)
  {
    line: 'Every legend starts here',
    decor: 'stitched',
    layout: 'classic',
    selectionRing: '#E5C168',
    selectionGlow: 'rgba(31, 107, 69, 0.5)',
    accent: '#FFE14D',
    secondary: '#A7F3D0',
    scrim: 'linear-gradient(160deg, rgba(8, 36, 22, 0.56) 0%, rgba(12, 46, 29, 0.16) 50%, rgba(6, 24, 15, 0.68) 100%)',
    titleStyle: {
      fontFamily: "'Bangers', cursive",
      color: '#FFE14D',
      letterSpacing: '0.07em',
      textShadow: '3px 3px 0 #0B2416, 0 4px 10px rgba(0,0,0,0.75)',
    },
    subLabelClass: 'text-[#D1FAE5] tracking-[0.16em]',
    taglineClass: 'text-[#FEF08A] font-extrabold',
    badgeClass: 'rounded-full bg-[#092819]/75 border border-[#E5C168]/60 text-[#FDE68A]',
    starBadgeClass: 'rounded-full bg-[#092819]/75 border border-[#E5C168]/60 text-white',
    progressTrackClass: 'rounded-full bg-black/50 border border-[#E5C168]/35',
    progressFillStyle: { background: 'linear-gradient(90deg, #F59E0B, #FDE047)' },
    lockAccent: '#FDE047',
  },
  // 2. Corner Club — Bronze Open (Art Deco Navy & Silver)
  {
    line: 'The house is watching',
    decor: 'artDeco',
    layout: 'marquee',
    selectionRing: '#CBD5E1',
    selectionGlow: 'rgba(59, 130, 246, 0.45)',
    accent: '#E2E8F0',
    secondary: '#93C5FD',
    scrim: 'radial-gradient(ellipse 85% 65% at 50% 25%, rgba(203,213,225,0.12) 0%, rgba(16,32,56,0.34) 52%, rgba(9,18,34,0.72) 100%)',
    titleStyle: {
      fontFamily: "'Lobster', cursive",
      color: '#FFFFFF',
      letterSpacing: '0.02em',
      textShadow: '0 3px 0 #1E3A5F, 0 5px 12px rgba(0,0,0,0.85)',
    },
    subLabelClass: 'text-[#CBD5E1] tracking-[0.22em]',
    taglineClass: 'text-[#BFDBFE] italic font-semibold',
    badgeClass: 'rounded-[4px] bg-[#0F1E36]/78 border border-[#CBD5E1]/55 text-[#E2E8F0]',
    starBadgeClass: 'rounded-[4px] bg-[#0F1E36]/78 border border-[#CBD5E1]/55 text-[#F8FAFC]',
    progressTrackClass: 'rounded-[3px] bg-[#091222]/65 border border-[#CBD5E1]/35',
    progressFillStyle: { background: 'linear-gradient(90deg, #60A5FA, #E2E8F0)' },
    lockAccent: '#CBD5E1',
  },
  // 3. Harbor Lounge — Silver Classic (Nautical Brass & Sea Teal)
  {
    line: 'Steady hand, calm waters',
    decor: 'nautical',
    layout: 'splitBanner',
    selectionRing: '#E6CF9F',
    selectionGlow: 'rgba(47, 111, 115, 0.5)',
    accent: '#F5E1B8',
    secondary: '#99F6E4',
    scrim: 'linear-gradient(180deg, rgba(13, 44, 48, 0.58) 0%, rgba(18, 56, 60, 0.16) 50%, rgba(8, 30, 34, 0.7) 100%)',
    titleStyle: {
      fontFamily: "'Cinzel', Georgia, serif",
      fontWeight: 900,
      color: '#F5E1B8',
      textTransform: 'uppercase',
      letterSpacing: '0.08em',
      textShadow: '0 2px 8px rgba(0,0,0,0.9)',
    },
    subLabelClass: 'text-[#99F6E4] tracking-[0.18em]',
    taglineClass: 'text-[#FDE68A] font-semibold',
    badgeClass: 'rounded-md bg-[#0A2C30]/78 border border-[#E6CF9F]/60 text-[#F5E1B8]',
    starBadgeClass: 'rounded-md bg-[#0A2C30]/78 border border-[#E6CF9F]/60 text-[#ECFEFF]',
    progressTrackClass: 'rounded-full bg-[#072024]/65 border border-[#E6CF9F]/35',
    progressFillStyle: { background: 'linear-gradient(90deg, #2DD4BF, #F5E1B8)' },
    lockAccent: '#E6CF9F',
  },
  // 4. Copper Parlor — Gold Masters (Clockwork Copper & Brass)
  {
    line: 'Gold or go home',
    decor: 'clockwork',
    layout: 'plaque',
    selectionRing: '#F59E0B',
    selectionGlow: 'rgba(200, 117, 51, 0.5)',
    accent: '#FDBA74',
    secondary: '#FDE68A',
    scrim: 'radial-gradient(circle at 50% 45%, rgba(232,154,90,0.14) 0%, rgba(56,22,12,0.42) 55%, rgba(28,10,5,0.74) 100%)',
    titleStyle: {
      fontFamily: "'Rye', Georgia, serif",
      color: '#FFE8C2',
      letterSpacing: '0.03em',
      textShadow: '2px 3px 0 #451A03, 0 4px 10px rgba(0,0,0,0.85)',
    },
    subLabelClass: 'text-[#FDBA74] tracking-[0.16em]',
    taglineClass: 'text-[#FED7AA] font-bold',
    badgeClass: 'rounded-[6px] bg-[#36160B]/80 border border-[#E89A5A]/70 text-[#FED7AA]',
    starBadgeClass: 'rounded-[6px] bg-[#36160B]/80 border border-[#E89A5A]/70 text-[#FFF7ED]',
    progressTrackClass: 'rounded-[4px] bg-[#240D06]/70 border border-[#E89A5A]/45',
    progressFillStyle: { background: 'linear-gradient(90deg, #C2410C, #F59E0B, #FDE68A)' },
    lockAccent: '#FDBA74',
  },
  // 5. Midnight Bar — Platinum Circuit (Celestial Starlight)
  {
    line: 'Lights on, nerves off',
    decor: 'starlight',
    layout: 'marquee',
    selectionRing: '#7DF9FF',
    selectionGlow: 'rgba(56, 189, 248, 0.48)',
    accent: '#7DF9FF',
    secondary: '#C8D4E8',
    scrim: 'radial-gradient(ellipse 80% 70% at 50% 35%, rgba(125,249,255,0.1) 0%, rgba(14,18,30,0.38) 54%, rgba(6,8,16,0.78) 100%)',
    titleStyle: {
      fontFamily: "'Monoton', cursive",
      color: '#7DF9FF',
      textTransform: 'uppercase',
      letterSpacing: '0.06em',
      textShadow: '0 0 12px rgba(0, 200, 255, 0.75)',
    },
    subLabelClass: 'text-[#CBD5E1] tracking-[0.22em]',
    taglineClass: 'text-[#BAE6FD] tracking-wide font-semibold',
    badgeClass: 'rounded-full bg-[#0A0F1D]/82 border border-[#7DF9FF]/50 text-[#A5F3FC]',
    starBadgeClass: 'rounded-full bg-[#0A0F1D]/82 border border-[#C8D4E8]/50 text-white',
    progressTrackClass: 'rounded-full bg-[#060912]/70 border border-[#7DF9FF]/35',
    progressFillStyle: { background: 'linear-gradient(90deg, #38BDF8, #7DF9FF)' },
    lockAccent: '#7DF9FF',
  },
  // 6. Desert Cantina — Obsidian Invitational (Aztec Sun & Turquoise)
  {
    line: 'High noon at the rail',
    decor: 'aztec',
    layout: 'splitBanner',
    selectionRing: '#2DD4BF',
    selectionGlow: 'rgba(63, 167, 160, 0.5)',
    accent: '#5EEAD4',
    secondary: '#FEF3C7',
    scrim: 'linear-gradient(180deg, rgba(58, 36, 14, 0.66) 0%, rgba(74, 48, 20, 0.34) 50%, rgba(42, 24, 8, 0.76) 100%)',
    titleStyle: {
      fontFamily: "'Permanent Marker', cursive",
      color: '#FFFBEB',
      transform: 'rotate(-1.8deg)',
      textShadow: '2px 3px 0 #0F766E, 0 4px 10px rgba(0,0,0,0.85)',
    },
    subLabelClass: 'text-[#5EEAD4] tracking-[0.16em]',
    taglineClass: 'text-[#FDE68A] font-extrabold',
    badgeClass: 'rounded-[4px] bg-[#3B230E]/82 border border-[#3FA7A0]/75 text-[#99F6E4]',
    starBadgeClass: 'rounded-[4px] bg-[#3B230E]/82 border border-[#F5D06B]/65 text-[#FEF3C7]',
    progressTrackClass: 'rounded-[3px] bg-[#291708]/75 border border-[#3FA7A0]/50',
    progressFillStyle: { background: 'linear-gradient(90deg, #14B8A6, #FBBF24)' },
    lockAccent: '#5EEAD4',
  },
  // 7. Royal Ballroom — Emerald Cup (Gilded Rose Ballroom)
  {
    line: 'Call it, then sink it',
    decor: 'ballroom',
    layout: 'plaque',
    selectionRing: '#E2BD45',
    selectionGlow: 'rgba(212, 175, 55, 0.5)',
    accent: '#F6D27A',
    secondary: '#F9A8D4',
    scrim: 'radial-gradient(ellipse 85% 65% at 50% 45%, rgba(226,189,69,0.12) 0%, rgba(56,14,34,0.38) 54%, rgba(30,6,18,0.74) 100%)',
    titleStyle: {
      fontFamily: "'Playfair Display', Georgia, serif",
      fontStyle: 'italic',
      fontWeight: 700,
      color: '#FEF3C7',
      letterSpacing: '0.03em',
      textShadow: '0 3px 10px rgba(0,0,0,0.9)',
    },
    subLabelClass: 'text-[#F6D27A] tracking-[0.2em]',
    taglineClass: 'text-[#FBCFE8] italic font-semibold',
    badgeClass: 'rounded-full bg-[#3A0E24]/80 border border-[#E2BD45]/65 text-[#FDE68A]',
    starBadgeClass: 'rounded-full bg-[#3A0E24]/80 border border-[#E2BD45]/65 text-[#FFFBEB]',
    progressTrackClass: 'rounded-full bg-[#240715]/68 border border-[#E2BD45]/40',
    progressFillStyle: { background: 'linear-gradient(90deg, #D97706, #FDE047)' },
    lockAccent: '#F6D27A',
  },
  // 8. Glacier Lodge — Crimson Crown (Arctic Frost Crystal)
  {
    line: 'Ice in your veins',
    decor: 'glacier',
    layout: 'marquee',
    selectionRing: '#E0F2FE',
    selectionGlow: 'rgba(125, 211, 252, 0.55)',
    accent: '#FFFFFF',
    secondary: '#BAE6FD',
    scrim: 'linear-gradient(180deg, rgba(15, 42, 64, 0.68) 0%, rgba(24, 58, 86, 0.42) 50%, rgba(12, 32, 52, 0.76) 100%)',
    titleStyle: {
      fontFamily: "'Syne', sans-serif",
      fontWeight: 800,
      color: '#F0F9FF',
      textTransform: 'uppercase',
      letterSpacing: '0.06em',
      textShadow: '0 0 12px rgba(125, 211, 252, 0.7), 0 2px 6px rgba(8, 28, 48, 0.95)',
    },
    subLabelClass: 'text-[#BAE6FD] tracking-[0.2em]',
    taglineClass: 'text-[#E0F2FE] font-bold',
    badgeClass: 'rounded-[6px] bg-[#0D2840]/80 border border-[#BAE6FD]/65 text-[#E0F2FE]',
    starBadgeClass: 'rounded-[6px] bg-[#0D2840]/80 border border-[#BAE6FD]/65 text-white',
    progressTrackClass: 'rounded-full bg-[#091D30]/70 border border-[#BAE6FD]/45',
    progressFillStyle: { background: 'linear-gradient(90deg, #38BDF8, #E0F2FE)' },
    lockAccent: '#BAE6FD',
  },
  // 9. Ember Arena — Arctic Trophy (Molten Volcanic Forge)
  {
    line: 'No room for a miss',
    decor: 'ember',
    layout: 'hud',
    selectionRing: '#FF7A2A',
    selectionGlow: 'rgba(255, 122, 42, 0.52)',
    accent: '#FB923C',
    secondary: '#FDE047',
    scrim: 'radial-gradient(ellipse 80% 70% at 50% 60%, rgba(255,122,42,0.16) 0%, rgba(36,10,10,0.44) 55%, rgba(18,4,4,0.8) 100%)',
    titleStyle: {
      fontFamily: "'Bungee', sans-serif",
      color: '#FF8A3D',
      letterSpacing: '0.04em',
      textShadow: '2px 3px 0 #260704, 0 0 12px rgba(255, 100, 30, 0.55)',
    },
    subLabelClass: 'text-[#FDBA74] tracking-[0.16em]',
    taglineClass: 'text-[#FEF08A] font-extrabold uppercase tracking-wider',
    badgeClass: 'rounded-[4px] bg-[#2B0B08]/85 border border-[#FF7A2A]/70 text-[#FED7AA]',
    starBadgeClass: 'rounded-[4px] bg-[#2B0B08]/85 border border-[#FF7A2A]/70 text-[#FFF7ED]',
    progressTrackClass: 'rounded-[3px] bg-[#1D0604]/75 border border-[#FF7A2A]/45',
    progressFillStyle: { background: 'linear-gradient(90deg, #DC2626, #F97316, #FDE047)' },
    lockAccent: '#FB923C',
  },
  // 10. Grand Championship — Velvet Premier (Olympic Laurel Gold)
  {
    line: 'Precision beats power',
    decor: 'laurel',
    layout: 'plaque',
    selectionRing: '#EDC14A',
    selectionGlow: 'rgba(237, 193, 74, 0.5)',
    accent: '#FDE047',
    secondary: '#5EEAD4',
    scrim: 'radial-gradient(ellipse 85% 65% at 50% 45%, rgba(237,193,74,0.14) 0%, rgba(8,52,52,0.38) 54%, rgba(4,28,30,0.74) 100%)',
    titleStyle: {
      fontFamily: "'Abril Fatface', Georgia, serif",
      color: '#FEF9C3',
      letterSpacing: '0.03em',
      textShadow: '0 3px 10px rgba(0,0,0,0.9)',
    },
    subLabelClass: 'text-[#FDE047] tracking-[0.2em]',
    taglineClass: 'text-[#99F6E4] font-bold',
    badgeClass: 'rounded-full bg-[#063232]/82 border border-[#EDC14A]/70 text-[#FEF08A]',
    starBadgeClass: 'rounded-full bg-[#063232]/82 border border-[#EDC14A]/70 text-white',
    progressTrackClass: 'rounded-full bg-[#042020]/70 border border-[#EDC14A]/45',
    progressFillStyle: { background: 'linear-gradient(90deg, #14B8A6, #FACC15)' },
    lockAccent: '#FDE047',
  },
  // 11. Lakeside Club — Sapphire Pro Series (Botanical Ripple Crest)
  {
    line: 'Smooth stroke, clean sweep',
    decor: 'ripples',
    layout: 'classic',
    selectionRing: '#D9EFE2',
    selectionGlow: 'rgba(46, 107, 79, 0.5)',
    accent: '#A7F3D0',
    secondary: '#FEF3C7',
    scrim: 'linear-gradient(150deg, rgba(14, 46, 32, 0.56) 0%, rgba(20, 60, 42, 0.16) 50%, rgba(10, 32, 22, 0.68) 100%)',
    titleStyle: {
      fontFamily: "'Pacifico', cursive",
      color: '#ECFDF5',
      textShadow: '0 3px 0 #14432E, 0 5px 10px rgba(0,0,0,0.75)',
    },
    subLabelClass: 'text-[#FEF3C7] tracking-[0.16em]',
    taglineClass: 'text-[#A7F3D0] font-bold',
    badgeClass: 'rounded-full bg-[#0E3323]/78 border border-[#A7F3D0]/55 text-[#D1FAE5]',
    starBadgeClass: 'rounded-full bg-[#0E3323]/78 border border-[#E6D3A3]/60 text-[#FEF3C7]',
    progressTrackClass: 'rounded-full bg-[#092116]/65 border border-[#A7F3D0]/35',
    progressFillStyle: { background: 'linear-gradient(90deg, #34D399, #FEF08A)' },
    lockAccent: '#A7F3D0',
  },
  // 12. Steel City — Diamond Classic (Industrial Riveted Girder)
  {
    line: 'Forged under bright steel',
    decor: 'steel',
    layout: 'hud',
    selectionRing: '#F2C94C',
    selectionGlow: 'rgba(242, 201, 76, 0.45)',
    accent: '#F2C94C',
    secondary: '#CBD5E1',
    scrim: 'linear-gradient(180deg, rgba(24, 30, 38, 0.64) 0%, rgba(34, 42, 52, 0.24) 50%, rgba(15, 19, 24, 0.78) 100%)',
    titleStyle: {
      fontFamily: "'Oswald', sans-serif",
      fontWeight: 700,
      color: '#F8FAFC',
      textTransform: 'uppercase',
      letterSpacing: '0.1em',
      textShadow: '0 3px 0 #111827, 0 4px 10px rgba(0,0,0,0.85)',
    },
    subLabelClass: 'text-[#F2C94C] tracking-[0.2em]',
    taglineClass: 'text-[#E2E8F0] uppercase tracking-wider font-bold',
    badgeClass: 'rounded-[3px] bg-[#171E26]/86 border border-[#F2C94C]/65 text-[#FDE68A]',
    starBadgeClass: 'rounded-[3px] bg-[#171E26]/86 border border-[#94A3B8]/60 text-white',
    progressTrackClass: 'rounded-[2px] bg-[#10151B]/80 border border-[#94A3B8]/40',
    progressFillStyle: { background: 'linear-gradient(90deg, #94A3B8, #F2C94C)' },
    lockAccent: '#F2C94C',
  },
  // 13. Jungle Den — Imperial Tour Open (Bamboo Canopy)
  {
    line: 'Rule the wild felt',
    decor: 'bamboo',
    layout: 'splitBanner',
    selectionRing: '#8FD6A4',
    selectionGlow: 'rgba(79, 174, 122, 0.5)',
    accent: '#BBF7D0',
    secondary: '#FDE047',
    scrim: 'linear-gradient(160deg, rgba(14, 38, 12, 0.6) 0%, rgba(22, 52, 18, 0.18) 50%, rgba(10, 26, 8, 0.72) 100%)',
    titleStyle: {
      fontFamily: "'Fredoka', sans-serif",
      fontWeight: 700,
      color: '#DCFCE7',
      letterSpacing: '0.04em',
      textShadow: '0 3px 0 #143611, 0 4px 10px rgba(0,0,0,0.85)',
    },
    subLabelClass: 'text-[#86EFAC] tracking-[0.16em]',
    taglineClass: 'text-[#FEF08A] font-bold',
    badgeClass: 'rounded-lg bg-[#122E10]/82 border border-[#8FD6A4]/65 text-[#BBF7D0]',
    starBadgeClass: 'rounded-lg bg-[#122E10]/82 border border-[#8FD6A4]/65 text-white',
    progressTrackClass: 'rounded-full bg-[#0C1F0A]/70 border border-[#8FD6A4]/40',
    progressFillStyle: { background: 'linear-gradient(90deg, #22C55E, #A3E635)' },
    lockAccent: '#86EFAC',
  },
  // 14. Sunset Pier — Shadow Slate Masters (Golden Hour Boardwalk)
  {
    line: 'Chase the golden horizon',
    decor: 'sunset',
    layout: 'marquee',
    selectionRing: '#FFD9A0',
    selectionGlow: 'rgba(249, 115, 22, 0.48)',
    accent: '#FFD9A0',
    secondary: '#FDBA74',
    scrim: 'linear-gradient(180deg, rgba(78, 28, 18, 0.62) 0%, rgba(110, 48, 28, 0.24) 50%, rgba(44, 16, 12, 0.76) 100%)',
    titleStyle: {
      fontFamily: "'Righteous', sans-serif",
      color: '#FFF3DC',
      letterSpacing: '0.04em',
      textShadow: '0 3px 0 #7C2D12, 0 5px 12px rgba(0,0,0,0.8)',
    },
    subLabelClass: 'text-[#FDE68A] tracking-[0.18em]',
    taglineClass: 'text-[#FED7AA] font-bold',
    badgeClass: 'rounded-full bg-[#4A1C10]/80 border border-[#FFD9A0]/65 text-[#FFEDD5]',
    starBadgeClass: 'rounded-full bg-[#4A1C10]/80 border border-[#FFD9A0]/65 text-white',
    progressTrackClass: 'rounded-full bg-[#331209]/70 border border-[#FFD9A0]/40',
    progressFillStyle: { background: 'linear-gradient(90deg, #F97316, #FDE047)' },
    lockAccent: '#FFD9A0',
  },
  // 15. Velvet Lounge — Royal Velvet Cup (Noir Amethyst & Rose Copper)
  {
    line: 'Black tie, cold blood',
    decor: 'velvet',
    layout: 'plaque',
    selectionRing: '#E0AB98',
    selectionGlow: 'rgba(168, 85, 247, 0.45)',
    accent: '#F5D0C5',
    secondary: '#D8B4FE',
    scrim: 'radial-gradient(ellipse 80% 65% at 50% 42%, rgba(224,171,152,0.14) 0%, rgba(36,14,48,0.4) 55%, rgba(18,6,26,0.78) 100%)',
    titleStyle: {
      fontFamily: "'Cormorant Garamond', Georgia, serif",
      fontStyle: 'italic',
      fontWeight: 700,
      color: '#FAF5FF',
      letterSpacing: '0.05em',
      textShadow: '0 3px 10px rgba(0,0,0,0.92)',
    },
    subLabelClass: 'text-[#E0AB98] tracking-[0.22em]',
    taglineClass: 'text-[#E9D5FF] italic font-semibold',
    badgeClass: 'rounded-md bg-[#240D32]/82 border border-[#E0AB98]/60 text-[#F5D0C5]',
    starBadgeClass: 'rounded-md bg-[#240D32]/82 border border-[#E0AB98]/60 text-white',
    progressTrackClass: 'rounded-full bg-[#180822]/72 border border-[#E0AB98]/40',
    progressFillStyle: { background: 'linear-gradient(90deg, #A855F7, #E0AB98)' },
    lockAccent: '#E0AB98',
  },
  // 16. Cobalt Arcade — Amber Heritage Open (Retro Cyber Arcade)
  {
    line: 'Insert skill to continue',
    decor: 'arcade',
    layout: 'hud',
    selectionRing: '#C9FF4D',
    selectionGlow: 'rgba(56, 189, 248, 0.5)',
    accent: '#C9FF4D',
    secondary: '#38BDF8',
    scrim: 'linear-gradient(135deg, rgba(12, 24, 48, 0.68) 0%, rgba(18, 36, 68, 0.28) 50%, rgba(8, 16, 36, 0.8) 100%)',
    titleStyle: {
      fontFamily: "'Audiowide', sans-serif",
      color: '#C9FF4D',
      textTransform: 'uppercase',
      letterSpacing: '0.05em',
      textShadow: '0 0 10px rgba(201, 255, 77, 0.55), 0 2px 6px #000',
    },
    subLabelClass: 'text-[#7DD3FC] font-mono tracking-[0.18em]',
    taglineClass: 'text-[#E0F2FE] font-mono font-bold',
    badgeClass: 'rounded-[3px] bg-[#0B1730]/86 border border-[#C9FF4D]/65 text-[#D9F99D] font-mono',
    starBadgeClass: 'rounded-[3px] bg-[#0B1730]/86 border border-[#38BDF8]/65 text-[#E0F2FE] font-mono',
    progressTrackClass: 'rounded-[2px] bg-[#060E1F]/80 border border-[#38BDF8]/45',
    progressFillStyle: { background: 'linear-gradient(90deg, #38BDF8, #C9FF4D)' },
    lockAccent: '#C9FF4D',
  },
  // 17. Alpine Hall — Solaris Championship (Summit Crest)
  {
    line: 'Thin air, razor focus',
    decor: 'alpine',
    layout: 'marquee',
    selectionRing: '#F1F6FB',
    selectionGlow: 'rgba(148, 163, 184, 0.5)',
    accent: '#F8FAFC',
    secondary: '#93C5FD',
    scrim: 'linear-gradient(180deg, rgba(22, 42, 58, 0.62) 0%, rgba(36, 58, 76, 0.24) 50%, rgba(16, 30, 44, 0.74) 100%)',
    titleStyle: {
      fontFamily: "'Chakra Petch', sans-serif",
      fontWeight: 700,
      color: '#F8FAFC',
      textTransform: 'uppercase',
      letterSpacing: '0.09em',
      textShadow: '0 2px 8px rgba(8, 20, 34, 0.92)',
    },
    subLabelClass: 'text-[#CBD5E1] tracking-[0.2em]',
    taglineClass: 'text-[#BAE6FD] font-bold',
    badgeClass: 'rounded-[4px] bg-[#16293A]/82 border border-[#E2E8F0]/60 text-[#F1F5F9]',
    starBadgeClass: 'rounded-[4px] bg-[#16293A]/82 border border-[#E2E8F0]/60 text-white',
    progressTrackClass: 'rounded-full bg-[#0E1C28]/70 border border-[#E2E8F0]/40',
    progressFillStyle: { background: 'linear-gradient(90deg, #60A5FA, #F8FAFC)' },
    lockAccent: '#E2E8F0',
  },
  // 18. Imperial Court — Monarch Masters (Crimson & Gold Dynasty)
  {
    line: 'Bow to the table crown',
    decor: 'imperial',
    layout: 'splitBanner',
    selectionRing: '#E8C14E',
    selectionGlow: 'rgba(232, 193, 78, 0.5)',
    accent: '#FEF08A',
    secondary: '#FCA5A5',
    scrim: 'radial-gradient(ellipse 80% 65% at 50% 45%, rgba(232,193,78,0.14) 0%, rgba(62,8,20,0.4) 55%, rgba(34,4,10,0.78) 100%)',
    titleStyle: {
      fontFamily: "'Bebas Neue', Impact, sans-serif",
      color: '#FEF08A',
      letterSpacing: '0.11em',
      textShadow: '0 2px 0 #3B0610, 0 4px 10px rgba(0,0,0,0.9)',
    },
    subLabelClass: 'text-[#FCA5A5] tracking-[0.2em]',
    taglineClass: 'text-[#FDE68A] font-bold uppercase tracking-wider',
    badgeClass: 'rounded-[4px] bg-[#3E0814]/84 border border-[#E8C14E]/75 text-[#FEF08A]',
    starBadgeClass: 'rounded-[4px] bg-[#3E0814]/84 border border-[#E8C14E]/75 text-[#FFFBEB]',
    progressTrackClass: 'rounded-[3px] bg-[#29040C]/75 border border-[#E8C14E]/45',
    progressFillStyle: { background: 'linear-gradient(90deg, #DC2626, #FACC15)' },
    lockAccent: '#FDE047',
  },
  // 19. Volcano Room — Grand Final Championship (Topographic Magma Pulse)
  {
    line: 'The final boss break',
    decor: 'volcano',
    layout: 'hud',
    selectionRing: '#FF66C4',
    selectionGlow: 'rgba(255, 102, 196, 0.45)',
    accent: '#FF8A3D',
    secondary: '#FF66C4',
    scrim: 'radial-gradient(circle at 50% 50%, rgba(255,138,61,0.16) 0%, rgba(28,8,10,0.48) 54%, rgba(12,3,4,0.84) 100%)',
    titleStyle: {
      fontFamily: "'Press Start 2P', monospace",
      fontSize: '0.68em',
      lineHeight: 1.45,
      color: '#FF66C4',
      textShadow: '3px 3px 0 #2B0A3D, 0 0 10px rgba(255, 102, 196, 0.5)',
    },
    subLabelClass: 'text-[#FDBA74] font-mono tracking-[0.16em]',
    taglineClass: 'text-[#FED7AA] font-mono font-bold',
    badgeClass: 'rounded-[3px] bg-[#21090B]/88 border border-[#FF8A3D]/70 text-[#FED7AA] font-mono',
    starBadgeClass: 'rounded-[3px] bg-[#21090B]/88 border border-[#FF66C4]/70 text-[#FCE7F3] font-mono',
    progressTrackClass: 'rounded-[2px] bg-[#140506]/82 border border-[#FF8A3D]/45',
    progressFillStyle: { background: 'linear-gradient(90deg, #FF8A3D, #FF66C4)' },
    lockAccent: '#FF8A3D',
  },
  // 20. Nine Ball Masters — Apex Legend Cup (Crowned Sapphire & Gold)
  {
    line: 'Only legends run this rack',
    decor: 'masters',
    layout: 'plaque',
    selectionRing: '#F0C24A',
    selectionGlow: 'rgba(240, 194, 74, 0.58)',
    accent: '#FEF08A',
    secondary: '#7DD3FC',
    scrim: 'radial-gradient(ellipse 80% 70% at 50% 45%, rgba(240,194,74,0.16) 0%, rgba(8,40,68,0.4) 55%, rgba(4,18,34,0.8) 100%)',
    titleStyle: {
      fontFamily: "'Orbitron', sans-serif",
      fontWeight: 900,
      color: '#FEF9C3',
      textTransform: 'uppercase',
      letterSpacing: '0.08em',
      textShadow: '0 0 12px rgba(240, 194, 74, 0.65), 0 3px 8px rgba(0,0,0,0.92)',
    },
    subLabelClass: 'text-[#FACC15] tracking-[0.22em]',
    taglineClass: 'text-[#BAE6FD] font-bold tracking-wide',
    badgeClass: 'rounded-full bg-[#072540]/85 border border-[#F0C24A]/80 text-[#FEF08A]',
    starBadgeClass: 'rounded-full bg-[#072540]/85 border border-[#F0C24A]/80 text-white',
    progressTrackClass: 'rounded-full bg-[#041628]/78 border border-[#F0C24A]/50',
    progressFillStyle: { background: 'linear-gradient(90deg, #38BDF8, #FACC15, #FEF08A)' },
    lockAccent: '#FACC15',
  },
];

const ChampionshipDecorLayer: React.FC<{ kind: DecorKind; accent: string; secondary: string }> = ({
  kind,
  accent,
  secondary,
}) => {
  switch (kind) {
    case 'stitched':
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-1.5 rounded-[6px] border border-dashed"
          style={{ borderColor: `${accent}66` }}
        />
      );

    case 'artDeco':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute inset-1.5 border border-[#CBD5E1]/40" />
          <svg viewBox="0 0 320 180" preserveAspectRatio="none" className="absolute inset-0 w-full h-full opacity-45">
            <path d="M6,34 A28,28 0 0,0 34,6 M6,22 A16,16 0 0,0 22,6" fill="none" stroke={accent} strokeWidth="1.2" />
            <path d="M314,34 A28,28 0 0,1 286,6 M314,22 A16,16 0 0,1 298,6" fill="none" stroke={accent} strokeWidth="1.2" />
            <path d="M6,146 A28,28 0 0,1 34,174 M6,158 A16,16 0 0,1 22,174" fill="none" stroke={accent} strokeWidth="1.2" />
            <path d="M314,146 A28,28 0 0,0 286,174 M314,158 A16,16 0 0,0 298,174" fill="none" stroke={accent} strokeWidth="1.2" />
          </svg>
        </div>
      );

    case 'nautical':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute inset-1.5 rounded-[5px] border border-[#E6CF9F]/45" />
          <svg viewBox="0 0 320 180" preserveAspectRatio="none" className="absolute inset-0 w-full h-full opacity-40">
            <line x1="160" y1="6" x2="160" y2="18" stroke={accent} strokeWidth="1.4" />
            <line x1="160" y1="162" x2="160" y2="174" stroke={accent} strokeWidth="1.4" />
            <line x1="6" y1="90" x2="18" y2="90" stroke={accent} strokeWidth="1.4" />
            <line x1="302" y1="90" x2="314" y2="90" stroke={accent} strokeWidth="1.4" />
          </svg>
        </div>
      );

    case 'clockwork':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <svg viewBox="0 0 320 180" preserveAspectRatio="none" className="absolute inset-0 w-full h-full opacity-35">
            <circle cx="16" cy="16" r="10" fill="none" stroke={accent} strokeWidth="1.4" strokeDasharray="3 2" />
            <circle cx="304" cy="16" r="10" fill="none" stroke={accent} strokeWidth="1.4" strokeDasharray="3 2" />
            <circle cx="16" cy="164" r="10" fill="none" stroke={accent} strokeWidth="1.4" strokeDasharray="3 2" />
            <circle cx="304" cy="164" r="10" fill="none" stroke={accent} strokeWidth="1.4" strokeDasharray="3 2" />
          </svg>
        </div>
      );

    case 'starlight':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <svg viewBox="0 0 320 180" preserveAspectRatio="none" className="absolute inset-0 w-full h-full opacity-55">
            <circle cx="34" cy="48" r="1.5" fill={accent} />
            <circle cx="66" cy="34" r="1.1" fill="#FFFFFF" />
            <circle cx="272" cy="44" r="1.6" fill={accent} />
            <circle cx="246" cy="130" r="1.2" fill="#FFFFFF" />
            <circle cx="52" cy="134" r="1.3" fill={secondary} />
            <line x1="34" y1="48" x2="66" y2="34" stroke={accent} strokeWidth="0.6" opacity="0.45" />
          </svg>
        </div>
      );

    case 'aztec':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <svg viewBox="0 0 320 180" preserveAspectRatio="none" className="absolute inset-0 w-full h-full opacity-65">
            <path d="M6,24 L6,6 L28,6 L28,12 L12,12 L12,24 Z" fill={accent} opacity="0.55" />
            <path d="M314,24 L314,6 L292,6 L292,12 L308,12 L308,24 Z" fill={accent} opacity="0.55" />
            <path d="M6,156 L6,174 L28,174 L28,168 L12,168 L12,156 Z" fill={accent} opacity="0.55" />
            <path d="M314,156 L314,174 L292,174 L292,168 L308,168 L308,156 Z" fill={accent} opacity="0.55" />
          </svg>
        </div>
      );

    case 'ballroom':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute inset-1.5 rounded-[7px] border border-[#E2BD45]/55" />
          <div className="absolute inset-[10px] rounded-[4px] border border-[#E2BD45]/25" />
        </div>
      );

    case 'glacier':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <svg viewBox="0 0 320 180" preserveAspectRatio="none" className="absolute inset-0 w-full h-full opacity-55">
            <polygon points="8,8 28,8 8,28" fill="#E0F2FE" opacity="0.45" />
            <polygon points="312,8 292,8 312,28" fill="#E0F2FE" opacity="0.45" />
            <polygon points="8,172 28,172 8,152" fill="#E0F2FE" opacity="0.45" />
            <polygon points="312,172 292,172 312,152" fill="#E0F2FE" opacity="0.45" />
          </svg>
        </div>
      );

    case 'ember':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 border-2 border-[#FF7A2A]/35 rounded-[8px]" />
          <div className="absolute bottom-0 inset-x-0 h-12 bg-gradient-to-t from-[#FF6A1A]/25 to-transparent" />
        </div>
      );

    case 'laurel':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute inset-1.5 rounded-[7px] border border-[#EDC14A]/55" />
          <div className="absolute top-1.5 left-1/4 right-1/4 h-[2px] bg-gradient-to-r from-transparent via-[#FDE047] to-transparent" />
          <div className="absolute bottom-1.5 left-1/4 right-1/4 h-[2px] bg-gradient-to-r from-transparent via-[#FDE047] to-transparent" />
        </div>
      );

    case 'ripples':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <svg viewBox="0 0 320 180" preserveAspectRatio="none" className="absolute inset-0 w-full h-full opacity-25">
            <ellipse cx="160" cy="90" rx="130" ry="64" fill="none" stroke={accent} strokeWidth="1.2" />
            <ellipse cx="160" cy="90" rx="95" ry="44" fill="none" stroke={accent} strokeWidth="0.9" />
          </svg>
        </div>
      );

    case 'steel':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute inset-1.5 border border-[#94A3B8]/45" />
          <span className="absolute top-2.5 left-2.5 w-1.5 h-1.5 rounded-full bg-[#F2C94C]/80" />
          <span className="absolute top-2.5 right-2.5 w-1.5 h-1.5 rounded-full bg-[#F2C94C]/80" />
          <span className="absolute bottom-2.5 left-2.5 w-1.5 h-1.5 rounded-full bg-[#F2C94C]/80" />
          <span className="absolute bottom-2.5 right-2.5 w-1.5 h-1.5 rounded-full bg-[#F2C94C]/80" />
        </div>
      );

    case 'bamboo':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute inset-y-2 left-1.5 w-[3px] rounded-full bg-gradient-to-b from-[#86EFAC]/70 via-[#22C55E]/30 to-[#86EFAC]/70" />
          <div className="absolute inset-y-2 right-1.5 w-[3px] rounded-full bg-gradient-to-b from-[#86EFAC]/70 via-[#22C55E]/30 to-[#86EFAC]/70" />
        </div>
      );

    case 'sunset':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#F97316] via-[#FDE047] to-[#F97316] opacity-80" />
          <div className="absolute bottom-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#F97316] via-[#FDBA74] to-[#F97316] opacity-70" />
        </div>
      );

    case 'velvet':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute inset-1.5 rounded-[6px] border border-[#E0AB98]/50" />
          <span className="absolute top-[3px] left-[3px] w-1.5 h-1.5 rotate-45 bg-[#E0AB98]/85" />
          <span className="absolute top-[3px] right-[3px] w-1.5 h-1.5 rotate-45 bg-[#E0AB98]/85" />
          <span className="absolute bottom-[3px] left-[3px] w-1.5 h-1.5 rotate-45 bg-[#E0AB98]/85" />
          <span className="absolute bottom-[3px] right-[3px] w-1.5 h-1.5 rotate-45 bg-[#E0AB98]/85" />
        </div>
      );

    case 'arcade':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="absolute inset-0 opacity-18"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(56,189,248,0.25) 0px, rgba(56,189,248,0.25) 1px, transparent 1px, transparent 5px)',
            }}
          />
          <span className="absolute top-1.5 left-1.5 w-3.5 h-3.5 border-t-2 border-l-2 border-[#C9FF4D]" />
          <span className="absolute top-1.5 right-1.5 w-3.5 h-3.5 border-t-2 border-r-2 border-[#38BDF8]" />
          <span className="absolute bottom-1.5 left-1.5 w-3.5 h-3.5 border-b-2 border-l-2 border-[#38BDF8]" />
          <span className="absolute bottom-1.5 right-1.5 w-3.5 h-3.5 border-b-2 border-r-2 border-[#C9FF4D]" />
        </div>
      );

    case 'alpine':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <svg viewBox="0 0 320 180" preserveAspectRatio="none" className="absolute inset-0 w-full h-full opacity-35">
            <polyline points="12,164 42,138 66,158 98,132 126,164" fill="none" stroke={accent} strokeWidth="1.2" />
            <polyline points="194,164 226,134 252,156 280,136 308,164" fill="none" stroke={accent} strokeWidth="1.2" />
          </svg>
        </div>
      );

    case 'imperial':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <svg viewBox="0 0 320 180" preserveAspectRatio="none" className="absolute inset-0 w-full h-full opacity-70">
            <path d="M6,24 L6,6 L28,6 L28,13 L13,13 L13,20 L20,20" fill="none" stroke={accent} strokeWidth="1.4" />
            <path d="M314,24 L314,6 L292,6 L292,13 L307,13 L307,20 L300,20" fill="none" stroke={accent} strokeWidth="1.4" />
            <path d="M6,156 L6,174 L28,174 L28,167 L13,167 L13,160 L20,160" fill="none" stroke={accent} strokeWidth="1.4" />
            <path d="M314,156 L314,174 L292,174 L292,167 L307,167 L307,160 L300,160" fill="none" stroke={accent} strokeWidth="1.4" />
          </svg>
        </div>
      );

    case 'volcano':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <span className="absolute top-1.5 left-1.5 w-4 h-4 border-t-2 border-l-2 border-[#FF8A3D]" />
          <span className="absolute top-1.5 right-1.5 w-4 h-4 border-t-2 border-r-2 border-[#FF66C4]" />
          <span className="absolute bottom-1.5 left-1.5 w-4 h-4 border-b-2 border-l-2 border-[#FF66C4]" />
          <span className="absolute bottom-1.5 right-1.5 w-4 h-4 border-b-2 border-r-2 border-[#FF8A3D]" />
        </div>
      );

    case 'masters':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute inset-1.5 rounded-[7px] border border-[#F0C24A]/65" />
          <div className="absolute inset-[10px] rounded-[4px] border border-dashed border-[#FEF08A]/30" />
          <div className="absolute top-1.5 left-1/4 right-1/4 h-[2px] bg-gradient-to-r from-transparent via-[#FEF08A] to-transparent" />
        </div>
      );
  }
};

interface ChampionshipTableCardProps {
  champ: ChampionshipDef;
  idx: number;
  rec: ChampionshipProgressRecord;
  lockReason: string | null;
  cardBox: { width: number; height: number; vertical?: boolean };
  isSelected: boolean;
  onActivate: () => void;
}

export const ChampionshipTableCard: React.FC<ChampionshipTableCardProps> = ({
  champ,
  idx,
  rec,
  lockReason,
  cardBox,
  isSelected,
  onActivate,
}) => {
  const theme = CHAMPIONSHIP_THEMES[idx % CHAMPIONSHIP_THEMES.length];
  const unlocked = rec.unlocked;
  const target = champ.starsToUnlockNext;
  const pct = Math.max(0, Math.min(100, Math.round((rec.stars / Math.max(1, target)) * 100)));
  const maxed = rec.stars >= target;

  const { cornerRadius, feltPadX, feltPadY } = getTableCardGeometry(
    cardBox.width,
    cardBox.height,
    Boolean(cardBox.vertical)
  );
  const isCompact = cardBox.height < 220;

  const renderCenterSection = () => {
    const subtitle = maxed ? 'Championship cleared' : theme.line;

    switch (theme.layout) {
      case 'marquee':
        return (
          <div className="relative z-10 my-auto text-center px-2">
            {!isCompact && (
              <div className="flex items-center justify-center gap-1.5 mb-0.5">
                <span className="h-[1px] w-5 opacity-70" style={{ background: theme.accent }} />
                <span className={`text-[9.5px] sm:text-[10.5px] font-bold uppercase truncate ${theme.subLabelClass}`}>
                  {champ.tableSkin.name}
                </span>
                <span className="h-[1px] w-5 opacity-70" style={{ background: theme.accent }} />
              </div>
            )}
            <h3 className="text-[clamp(16px,3.1dvw,26px)] h-short:text-[16px] h-xs:text-[14px] leading-tight line-clamp-2">
              <span className="inline-block" style={theme.titleStyle}>
                {champ.name}
              </span>
            </h3>
            <div className={`mt-0.5 text-[10px] sm:text-[11px] h-xs:hidden drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] truncate ${theme.taglineClass}`}>
              {subtitle}
            </div>
          </div>
        );

      case 'splitBanner':
        return (
          <div className="relative z-10 my-auto px-2">
            <div
              className="flex flex-col items-center text-center py-1 px-2.5 rounded-md bg-black/28 border-y"
              style={{ borderColor: `${theme.accent}55` }}
            >
              {!isCompact && (
                <div className={`text-[9px] sm:text-[10px] font-bold uppercase truncate ${theme.subLabelClass}`}>
                  {champ.tableSkin.name}
                </div>
              )}
              <h3 className="text-[clamp(16px,3.1dvw,26px)] h-short:text-[16px] h-xs:text-[14px] leading-tight line-clamp-2">
                <span className="inline-block" style={theme.titleStyle}>
                  {champ.name}
                </span>
              </h3>
              <div className={`mt-0.5 text-[10px] sm:text-[11px] h-xs:hidden drop-shadow truncate ${theme.taglineClass}`}>
                {subtitle}
              </div>
            </div>
          </div>
        );

      case 'hud':
        return (
          <div className="relative z-10 my-auto px-1.5">
            <div
              className="px-2.5 py-1.5 bg-black/42 border-l-2 border-r-2 text-center"
              style={{
                borderLeftColor: theme.accent,
                borderRightColor: theme.secondary,
              }}
            >
              {!isCompact && (
                <div className={`text-[9px] sm:text-[10px] font-bold uppercase truncate ${theme.subLabelClass}`}>
                  // {champ.tableSkin.name}
                </div>
              )}
              <h3 className="mt-0.5 text-[clamp(15px,2.9dvw,24px)] h-short:text-[15px] h-xs:text-[13px] leading-tight line-clamp-2">
                <span className="inline-block" style={theme.titleStyle}>
                  {champ.name}
                </span>
              </h3>
              <div className={`mt-0.5 text-[9.5px] sm:text-[10.5px] h-xs:hidden truncate ${theme.taglineClass}`}>
                [{subtitle}]
              </div>
            </div>
          </div>
        );

      case 'plaque':
        return (
          <div className="relative z-10 my-auto text-center px-2">
            {!isCompact && (
              <div className={`inline-flex items-center gap-1 text-[9.5px] sm:text-[10.5px] font-bold uppercase ${theme.subLabelClass}`}>
                {champ.index === 20 && <Crown className="w-3 h-3 shrink-0" />}
                <span className="truncate">{champ.tableSkin.name}</span>
              </div>
            )}
            <h3 className="mt-0.5 text-[clamp(16px,3.1dvw,26px)] h-short:text-[16px] h-xs:text-[14px] leading-tight line-clamp-2">
              <span className="inline-block" style={theme.titleStyle}>
                {champ.name}
              </span>
            </h3>
            <div className="mt-0.5 flex items-center justify-center gap-1.5 h-xs:hidden">
              <span className="text-[9px]" style={{ color: theme.accent }}>◆</span>
              <span className={`text-[10px] sm:text-[11px] drop-shadow truncate ${theme.taglineClass}`}>
                {subtitle}
              </span>
              <span className="text-[9px]" style={{ color: theme.accent }}>◆</span>
            </div>
          </div>
        );

      case 'classic':
      default:
        return (
          <div className="relative z-10 my-auto text-center px-1.5">
            {!isCompact && (
              <div className={`text-[10px] sm:text-[11px] font-bold uppercase drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] truncate ${theme.subLabelClass}`}>
                {champ.tableSkin.name}
              </div>
            )}
            <h3 className="mt-0.5 text-[clamp(16px,3.2dvw,27px)] h-short:text-[16px] h-xs:text-[15px] leading-tight line-clamp-2">
              <span className="inline-block" style={theme.titleStyle}>
                {champ.name}
              </span>
            </h3>
            <div className={`mt-0.5 text-[10.5px] sm:text-[11px] h-xs:hidden drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] truncate ${theme.taglineClass}`}>
              {subtitle}
            </div>
          </div>
        );
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onActivate}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onActivate();
        }
      }}
      style={{
        borderRadius: `${cornerRadius}px`,
        boxShadow: isSelected
          ? `0 0 0 2.5px ${theme.selectionRing}, 0 20px 38px -10px ${theme.selectionGlow}`
          : '0 12px 24px -8px rgba(0, 0, 0, 0.36)',
      }}
      className={`group relative w-full h-full transition-shadow duration-200 select-none ${
        unlocked ? 'cursor-pointer' : 'cursor-not-allowed'
      }`}
    >
      {/* Actual Main Game Table Skin */}
      <FullTableCardCanvas
        skin={champ.tableSkin}
        width={cardBox.width}
        height={cardBox.height}
        vertical={Boolean(cardBox.vertical)}
      />

      {/* Championship Details Strictly Inside the Felt Bed (Rails & Pockets Uncovered) */}
      <div
        style={{
          top: `${feltPadY}px`,
          bottom: `${feltPadY}px`,
          left: `${feltPadX}px`,
          right: `${feltPadX}px`,
        }}
        className="absolute flex flex-col justify-between p-2.5 sm:p-3.5 h-short:p-1.5 text-white rounded-[8px] overflow-hidden"
      >
        {/* Per-table themed legibility scrim */}
        <div
          aria-hidden="true"
          style={{ background: theme.scrim }}
          className="pointer-events-none absolute inset-0"
        />

        {/* Per-table world motif ornament */}
        <ChampionshipDecorLayer
          kind={theme.decor}
          accent={theme.accent}
          secondary={theme.secondary}
        />

        {/* Top Felt Row: Stage + Ruleset & Star Progress */}
        <div className="relative z-10 flex items-center justify-between gap-1.5">
          <span
            className={`px-2 py-0.5 text-[10px] sm:text-[11.5px] font-num font-extrabold tracking-wide uppercase shadow-sm truncate ${theme.badgeClass}`}
          >
            #{champ.index} · {champ.gameType === 'nineBall' ? '9-Ball' : '8-Ball'} · {champ.pocketCallLabel}
          </span>

          <span
            className={`px-2 py-0.5 text-[10px] sm:text-[11.5px] font-num font-extrabold inline-flex items-center gap-1 shadow-sm shrink-0 ${theme.starBadgeClass}`}
          >
            <Star
              className="w-3 h-3 shrink-0"
              style={{ color: theme.accent, fill: theme.accent }}
              strokeWidth={2}
            />
            {formatNumber(rec.stars)}/{formatNumber(target)}
          </span>
        </div>

        {/* Center Stylized Championship Title & Table Metadata */}
        {renderCenterSection()}

        {/* Bottom Felt Row: Tap Prompt & Per-Table Themed Progress Bar */}
        <div className="relative z-10 space-y-1">
          <div className="flex items-center justify-between text-[10.5px] sm:text-[12px] font-num font-bold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
            <span className="truncate">
              {unlocked
                ? isSelected
                  ? maxed
                    ? 'Tap table · Cash match'
                    : 'Tap table to play'
                  : 'Tap to center'
                : 'Locked'}
            </span>
            <span className="shrink-0" style={{ color: theme.accent }}>
              {pct}%
            </span>
          </div>
          <div className={`h-1.5 sm:h-2 w-full overflow-hidden ${theme.progressTrackClass}`}>
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${pct}%`,
                ...theme.progressFillStyle,
              }}
            />
          </div>
        </div>

        {/* Lock Overlay Inside Felt Bed so Table Rails & Pockets Remain Visible */}
        {!unlocked && (
          <div className="absolute inset-0 z-20 bg-black/68 backdrop-blur-[1.5px] flex flex-col items-center justify-center gap-1.5 px-4 text-center rounded-[8px]">
            <div
              className="w-10 h-10 rounded-full bg-black/55 border flex items-center justify-center"
              style={{ borderColor: `${theme.lockAccent}88` }}
            >
              <Lock className="w-4 h-4" style={{ color: theme.lockAccent }} strokeWidth={2.2} />
            </div>
            <span className="text-[12px] font-bold text-white drop-shadow line-clamp-2">
              {lockReason ?? 'Locked Championship'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
