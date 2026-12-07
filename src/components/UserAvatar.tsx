import React from 'react';
import {
  Sparkles,
  Diamond,
  Swords,
  Hexagon,
  Flame,
  Crown,
  Star,
  Zap,
  Shield,
  Sun,
  Triangle,
  Gem,
} from 'lucide-react';
import { GodStyleId } from '../types';
import { getGodStyleConfig } from '../utils/godStyles';

export interface SymbolDefinition {
  id: string;
  symbol: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  bg: string;
  border: string;
}

export const UNIQUE_SYMBOLS: SymbolDefinition[] = [
  { id: 'sparkles', symbol: '✦', label: 'Nova Spark', icon: Sparkles, color: 'text-amber-400', bg: 'bg-amber-950/50', border: 'border-amber-500/50' },
  { id: 'diamond', symbol: '◈', label: 'Diamond Core', icon: Diamond, color: 'text-cyan-400', bg: 'bg-cyan-950/50', border: 'border-cyan-500/50' },
  { id: 'swords', symbol: '⚔', label: 'Dual Blades', icon: Swords, color: 'text-rose-400', bg: 'bg-rose-950/50', border: 'border-rose-500/50' },
  { id: 'hexagon', symbol: '⬡', label: 'Hex Matrix', icon: Hexagon, color: 'text-purple-400', bg: 'bg-purple-950/50', border: 'border-purple-500/50' },
  { id: 'crest', symbol: '❖', label: 'Solar Crest', icon: Flame, color: 'text-orange-400', bg: 'bg-orange-950/50', border: 'border-orange-500/50' },
  { id: 'crown', symbol: '♛', label: 'Royal Crown', icon: Crown, color: 'text-yellow-400', bg: 'bg-yellow-950/50', border: 'border-yellow-500/50' },
  { id: 'star', symbol: '⯎', label: 'Cyber Star', icon: Star, color: 'text-emerald-400', bg: 'bg-emerald-950/50', border: 'border-emerald-500/50' },
  { id: 'zap', symbol: 'ϟ', label: 'Volt Pulse', icon: Zap, color: 'text-yellow-300', bg: 'bg-amber-950/50', border: 'border-yellow-400/50' },
  { id: 'shield', symbol: '⛨', label: 'Aegis Shield', icon: Shield, color: 'text-blue-400', bg: 'bg-blue-950/50', border: 'border-blue-500/50' },
  { id: 'astral', symbol: '✧', label: 'Astral Light', icon: Sun, color: 'text-pink-400', bg: 'bg-pink-950/50', border: 'border-pink-500/50' },
  { id: 'delta', symbol: '▲', label: 'Apex Delta', icon: Triangle, color: 'text-indigo-400', bg: 'bg-indigo-950/50', border: 'border-indigo-500/50' },
  { id: 'gem', symbol: '⟡', label: 'Prism Gem', icon: Gem, color: 'text-teal-400', bg: 'bg-teal-950/50', border: 'border-teal-500/50' },
];

export const EMOJI_TO_SYMBOL: Record<string, string> = {
  '🐱': '✦',
  '👑': '♛',
  '🚀': '▲',
  '🦊': '⯎',
  '🎯': '◈',
  '💎': '⟡',
  '🦄': '✧',
  '🐉': '❖',
  '🎮': '⚔',
  '🦁': '⬡',
  '🤖': '⯎',
  '⚡': 'ϟ',
  '🛡': '⛨',
};

export const isImageAvatar = (raw: string | undefined): boolean => {
  if (!raw || typeof raw !== 'string') return false;
  return (
    raw.startsWith('data:image/') ||
    raw.startsWith('/custom-avatars/') ||
    raw.startsWith('/custom-badges/') ||
    raw.startsWith('http://') ||
    raw.startsWith('https://')
  );
};

export const sanitizeAvatarSymbol = (raw: string | undefined): string => {
  if (!raw) return '✦';
  if (isImageAvatar(raw)) return raw;
  if (EMOJI_TO_SYMBOL[raw]) return EMOJI_TO_SYMBOL[raw];
  const found = UNIQUE_SYMBOLS.find((s) => s.symbol === raw || s.id === raw);
  if (found) return found.symbol;
  // If raw is an emoji (codepoint > 255 or contains surrogate), fallback to ✦
  if (/[\uD800-\uDFFF\u2600-\u27BF]/.test(raw)) {
    return '✦';
  }
  return raw;
};

// Apply active theme color and typography style here: dynamic avatar symbol configuration
export const getSymbolConfig = (raw: string | undefined): SymbolDefinition => {
  if (isImageAvatar(raw)) {
    return UNIQUE_SYMBOLS[0];
  }
  const sym = sanitizeAvatarSymbol(raw);
  const found = UNIQUE_SYMBOLS.find((s) => s.symbol === sym || s.id === raw);
  return found || UNIQUE_SYMBOLS[0];
};

interface GodFireAvatarFrameProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  radiusClass?: string;
  innerRadiusClass?: string;
  className?: string;
  godStyle?: GodStyleId;
  children: React.ReactNode;
}

export const GodFireAvatarFrame: React.FC<GodFireAvatarFrameProps> = ({
  size = 'md',
  radiusClass,
  innerRadiusClass,
  className = '',
  godStyle,
  children,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const cfg = getGodStyleConfig(godStyle);
  const goldGradId = `god-drg-gold-${uid}`;
  const goldDarkId = `god-drg-gold-dk-${uid}`;
  const crimsonGradId = `god-drg-crim-${uid}`;
  const wingGradId = `god-drg-wing-${uid}`;
  const rubyGradId = `god-drg-ruby-${uid}`;
  const clawGradId = `god-drg-claw-${uid}`;
  const eyeGlowId = `god-drg-eye-${uid}`;
  const flameGlowId = `god-drg-flame-${uid}`;

  const defaultOuterRadius = {
    xs: 'rounded-[6px]',
    sm: 'rounded-[9px]',
    md: 'rounded-[11px]',
    lg: 'rounded-[14px]',
    xl: 'rounded-[18px]',
  };

  const defaultInnerRadius = {
    xs: 'rounded-[4px]',
    sm: 'rounded-[7px]',
    md: 'rounded-[8px]',
    lg: 'rounded-[11px]',
    xl: 'rounded-[14px]',
  };

  const borderThickness = {
    xs: 'p-[1.5px]',
    sm: 'p-[2px]',
    md: 'p-[2.5px]',
    lg: 'p-[3px]',
    xl: 'p-[4px]',
  };

  const outerRadius = radiusClass || defaultOuterRadius[size];
  const innerRadius = innerRadiusClass || defaultInnerRadius[size];
  const showDragonFrame = size !== 'xs';

  const conicGradientStyle: React.CSSProperties = {
    background: `conic-gradient(from 0deg, ${cfg.borderStrokeDark} 0%, ${cfg.borderDragonStops[0]} 16%, ${cfg.borderMetalStops[1]} 30%, ${cfg.borderMetalStops[0]} 36%, ${cfg.borderMetalStops[3]} 48%, ${cfg.borderStrokeDark} 62%, ${cfg.borderFlameStops[1]} 76%, ${cfg.borderMetalStops[2]} 89%, ${cfg.borderMetalStops[4]} 95%, ${cfg.borderStrokeDark} 100%)`,
  };

  return (
    <div
      style={{ ['--god-eye-glow' as any]: cfg.borderEyeStops[1] }}
      className={`relative inline-flex items-center justify-center shrink-0 overflow-visible ${cfg.borderEffectClass} ${className}`}
    >
      {/* 1. Outer Elemental Blazing Fire / Energy Glow Aura */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-[4px] ${outerRadius} ${cfg.borderAuraClass} z-0`}
        style={{
          background: `radial-gradient(circle at 50% 45%, ${cfg.borderFlameStops[1]}55 0%, ${cfg.borderFlameStops[2]}30 55%, transparent 78%)`,
        }}
      />

      {/* 1b. Animated Blazing Flame / Energy Halo Ring */}
      {showDragonFrame && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-[6px] ${outerRadius} blur-[5px] opacity-85 ${cfg.borderAuraClass} z-0`}
          style={{
            background: `conic-gradient(from 45deg, transparent 0%, ${cfg.borderFlameStops[1]}aa 18%, ${cfg.borderFlameStops[0]}dd 26%, transparent 44%, ${cfg.borderFlameStops[2]}aa 68%, ${cfg.borderFlameStops[1]}dd 78%, transparent 100%)`,
          }}
        />
      )}

      {/* 2. Core Elemental Double Bezel Shell */}
      <div
        className={`relative z-10 w-full h-full ${outerRadius} ${borderThickness[size]} overflow-hidden`}
        style={{ boxShadow: cfg.borderGlowShadow }}
      >
        <div
          aria-hidden="true"
          style={conicGradientStyle}
          className="pointer-events-none absolute left-1/2 top-1/2 w-[230%] h-[230%] god-avatar-conic-crest"
        />
        {/* Inner Avatar Well */}
        <div
          className={`relative z-10 w-full h-full ${innerRadius} bg-[#09090c] overflow-hidden flex items-center justify-center ring-1 ${cfg.borderInnerRingClass}`}
          style={{ boxShadow: `inset 0 0 10px ${cfg.borderDragonStops[2]}cc` }}
        >
          {children}
        </div>
      </div>

      {/* 3. Full Elemental Dragon, Blazing Fire Aura Wisps, Claws, Wing-Fins, Filigree, 6 Gems & Bottom Dragon Eye */}
      {showDragonFrame && (
        <svg
          viewBox="-34 -38 168 176"
          aria-hidden="true"
          className="pointer-events-none absolute -left-[34%] -right-[34%] -top-[38%] -bottom-[38%] w-[168%] h-[176%] overflow-visible z-20"
          style={{
            filter: `drop-shadow(0 3px 8px rgba(0,0,0,0.85)) drop-shadow(0 0 8px ${cfg.swatchPrimary}aa)`,
          }}
        >
          <defs>
            <linearGradient id={goldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={cfg.borderMetalStops[0]} />
              <stop offset="28%" stopColor={cfg.borderMetalStops[1]} />
              <stop offset="62%" stopColor={cfg.borderMetalStops[2]} />
              <stop offset="88%" stopColor={cfg.borderMetalStops[3]} />
              <stop offset="100%" stopColor={cfg.borderMetalStops[4]} />
            </linearGradient>
            <linearGradient id={goldDarkId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={cfg.borderMetalDarkStops[0]} />
              <stop offset="50%" stopColor={cfg.borderMetalDarkStops[1]} />
              <stop offset="100%" stopColor={cfg.borderMetalDarkStops[2]} />
            </linearGradient>
            <linearGradient id={crimsonGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={cfg.borderDragonStops[0]} />
              <stop offset="40%" stopColor={cfg.borderDragonStops[1]} />
              <stop offset="82%" stopColor={cfg.borderDragonStops[2]} />
              <stop offset="100%" stopColor={cfg.borderDragonStops[3]} />
            </linearGradient>
            <linearGradient id={wingGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={cfg.borderWingStops[0]} />
              <stop offset="52%" stopColor={cfg.borderWingStops[1]} />
              <stop offset="100%" stopColor={cfg.borderWingStops[2]} />
            </linearGradient>
            <radialGradient id={rubyGradId} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor={cfg.borderGemStops[0]} />
              <stop offset="26%" stopColor={cfg.borderGemStops[1]} />
              <stop offset="70%" stopColor={cfg.borderGemStops[2]} />
              <stop offset="100%" stopColor={cfg.borderGemStops[3]} />
            </radialGradient>
            <linearGradient id={clawGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="50%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
            <radialGradient id={eyeGlowId} cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor={cfg.borderEyeStops[0]} />
              <stop offset="45%" stopColor={cfg.borderEyeStops[1]} />
              <stop offset="100%" stopColor={cfg.borderEyeStops[2]} />
            </radialGradient>
            <linearGradient id={flameGlowId} x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor={cfg.borderFlameStops[2]} stopOpacity="0.92" />
              <stop offset="55%" stopColor={cfg.borderFlameStops[1]} stopOpacity="0.95" />
              <stop offset="100%" stopColor={cfg.borderFlameStops[0]} stopOpacity="0.98" />
            </linearGradient>
          </defs>

          {/* === ANIMATED BLAZING FIRE / ELEMENTAL ENERGY WISPS AROUND DRAGON BORDER === */}
          <g className="god-border-flame-wisps" opacity="0.88">
            <path
              d="M -26 24 C -36 12, -34 -6, -24 -18 C -27 -4, -22 6, -16 14 Z"
              fill={`url(#${flameGlowId})`}
            />
            <path
              d="M 126 24 C 136 12, 134 -6, 124 -18 C 127 -4, 122 6, 116 14 Z"
              fill={`url(#${flameGlowId})`}
            />
            <path
              d="M -24 72 C -34 84, -34 102, -22 114 C -24 100, -19 92, -14 84 Z"
              fill={`url(#${flameGlowId})`}
            />
            <path
              d="M 124 72 C 134 84, 134 102, 122 114 C 124 100, 119 92, 114 84 Z"
              fill={`url(#${flameGlowId})`}
            />
            {/* Top Crown Energy Flame Flickers behind Dragon Horns */}
            <path
              d="M 50 -39 C 56 -31, 58 -24, 52 -18 C 48 -18, 44 -24, 50 -39 Z"
              fill={`url(#${flameGlowId})`}
            />
          </g>

          {/* === 4 SWEEPING ELEMENTAL DRAGON WING FINS AT ALL 4 CORNERS === */}
          {/* Top-Left Dragon Wing Fin */}
          <path
            d="M 10 -4 C -8 -2, -20 -10, -24 -22 C -31 -6, -32 14, -22 36 C -21 20, -16 12, -10 10 C -14 2, -6 -2, 10 -4 Z"
            fill={`url(#${wingGradId})`}
            stroke={cfg.borderStrokeDark}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M -22 -14 C -26 0, -25 14, -20 26"
            fill="none"
            stroke={cfg.borderFlameStops[0]}
            strokeWidth="1.1"
            strokeOpacity="0.7"
          />

          {/* Top-Right Dragon Wing Fin */}
          <path
            d="M 90 -4 C 108 -2, 120 -10, 124 -22 C 131 -6, 132 14, 122 36 C 121 20, 116 12, 110 10 C 114 2, 106 -2, 90 -4 Z"
            fill={`url(#${wingGradId})`}
            stroke={cfg.borderStrokeDark}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M 122 -14 C 126 0, 125 14, 120 26"
            fill="none"
            stroke={cfg.borderFlameStops[0]}
            strokeWidth="1.1"
            strokeOpacity="0.7"
          />

          {/* Bottom-Left Dragon Wing Fin */}
          <path
            d="M -22 64 C -32 86, -31 106, -24 122 C -18 110, -8 106, 6 112 C 12 117, 22 121, 32 121 C 18 113, 10 108, 6 102 C -8 98, -15 88, -14 78 C -19 76, -21 71, -22 64 Z"
            fill={`url(#${wingGradId})`}
            stroke={cfg.borderStrokeDark}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M -23 76 C -26 90, -26 104, -21 115"
            fill="none"
            stroke={cfg.borderFlameStops[0]}
            strokeWidth="1.1"
            strokeOpacity="0.65"
          />

          {/* Bottom-Right Dragon Wing Fin */}
          <path
            d="M 122 64 C 132 86, 131 106, 124 122 C 118 110, 108 106, 94 112 C 88 117, 78 121, 68 121 C 82 113, 90 108, 94 102 C 108 98, 115 88, 114 78 C 119 76, 121 71, 122 64 Z"
            fill={`url(#${wingGradId})`}
            stroke={cfg.borderStrokeDark}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M 123 76 C 126 90, 126 104, 121 115"
            fill="none"
            stroke={cfg.borderFlameStops[0]}
            strokeWidth="1.1"
            strokeOpacity="0.65"
          />

          {/* === MAIN DOUBLE METALLIC & ELEMENTAL FRAME CHANNEL === */}
          <rect
            x="-9"
            y="-9"
            width="118"
            height="118"
            rx="19"
            fill="none"
            stroke={`url(#${goldGradId})`}
            strokeWidth="8.5"
          />
          <rect
            x="-9"
            y="-9"
            width="118"
            height="118"
            rx="19"
            fill="none"
            stroke={cfg.borderDragonStops[3]}
            strokeWidth="4.2"
          />
          <rect
            x="-9"
            y="-9"
            width="118"
            height="118"
            rx="19"
            fill="none"
            stroke={cfg.borderDragonStops[1]}
            strokeWidth="2.4"
          />
          <rect
            x="-4.5"
            y="-4.5"
            width="109"
            height="109"
            rx="15"
            fill="none"
            stroke={`url(#${goldGradId})`}
            strokeWidth="2.2"
          />
          <rect
            x="-13"
            y="-13"
            width="126"
            height="126"
            rx="22"
            fill="none"
            stroke={cfg.borderStrokeDark}
            strokeWidth="1.2"
          />

          {/* === SCULPTED BAROQUE FLOURISHES AT ALL 4 CORNERS === */}
          {/* Top-Left Flourish */}
          <path
            d="M -16 32 C -17 16, -21 8, -14 -4 C -8 -14, 4 -15, 16 -12 C 6 -8, -4 -2, -6 10 C -8 18, -11 25, -16 32 Z"
            fill={`url(#${goldGradId})`}
            stroke={cfg.borderStrokeDark}
            strokeWidth="1.2"
          />
          {/* Top-Right Flourish */}
          <path
            d="M 116 32 C 117 16, 121 8, 114 -4 C 108 -14, 96 -15, 84 -12 C 94 -8, 104 -2, 106 10 C 108 18, 111 25, 116 32 Z"
            fill={`url(#${goldGradId})`}
            stroke={cfg.borderStrokeDark}
            strokeWidth="1.2"
          />
          {/* Bottom-Left Flourish */}
          <path
            d="M -16 68 C -17 84, -21 92, -14 104 C -8 114, 4 115, 16 112 C 6 108, -4 102, -6 90 C -8 82, -11 75, -16 68 Z"
            fill={`url(#${goldGradId})`}
            stroke={cfg.borderStrokeDark}
            strokeWidth="1.2"
          />
          {/* Bottom-Right Flourish */}
          <path
            d="M 116 68 C 117 84, 121 92, 114 104 C 108 114, 96 115, 84 112 C 94 108, 104 102, 106 90 C 108 82, 111 75, 116 68 Z"
            fill={`url(#${goldGradId})`}
            stroke={cfg.borderStrokeDark}
            strokeWidth="1.2"
          />

          {/* === 4 LARGE FACETED CORNER GEMS === */}
          {[
            { cx: -2, cy: -2 },
            { cx: 102, cy: -2 },
            { cx: -2, cy: 102 },
            { cx: 102, cy: 102 },
          ].map((gem, idx) => (
            <g key={idx}>
              <circle
                cx={gem.cx}
                cy={gem.cy}
                r="6.2"
                fill={`url(#${goldGradId})`}
                stroke={cfg.borderStrokeDark}
                strokeWidth="1.2"
              />
              <circle
                cx={gem.cx}
                cy={gem.cy}
                r="4.3"
                fill={`url(#${rubyGradId})`}
                stroke={cfg.borderGemStops[0]}
                strokeWidth="0.6"
              />
              <circle cx={gem.cx - 1.3} cy={gem.cy - 1.3} r="1.2" fill={cfg.borderGemStops[0]} opacity="0.9" />
            </g>
          ))}

          {/* === 2 MID-SIDE GEMS WITH ORNATE CURLS === */}
          {/* Mid-Left */}
          <path
            d="M -9 38 C -13 42, -13 45, -9 46 M -9 62 C -13 58, -13 55, -9 54"
            fill="none"
            stroke={`url(#${goldGradId})`}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="-9" cy="50" r="4.6" fill={`url(#${goldGradId})`} stroke={cfg.borderStrokeDark} strokeWidth="1" />
          <circle cx="-9" cy="50" r="3" fill={`url(#${rubyGradId})`} />
          <circle cx="-9.8" cy="49.2" r="0.9" fill={cfg.borderGemStops[0]} />

          {/* Mid-Right */}
          <path
            d="M 109 38 C 113 42, 113 45, 109 46 M 109 62 C 113 58, 113 55, 109 54"
            fill="none"
            stroke={`url(#${goldGradId})`}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="109" cy="50" r="4.6" fill={`url(#${goldGradId})`} stroke={cfg.borderStrokeDark} strokeWidth="1" />
          <circle cx="109" cy="50" r="3" fill={`url(#${rubyGradId})`} />
          <circle cx="108.2" cy="49.2" r="0.9" fill={cfg.borderGemStops[0]} />

          {/* === LEFT & RIGHT SCALY DRAGON CLAWS GRIPPING TOP FRAME === */}
          {/* Left Dragon Paw + 3 Silver Talons */}
          <g>
            <path
              d="M 0 -9 C 1 -19, 8 -23, 14 -20 C 17 -23, 24 -20, 24 -12 L 22 -5 L 2 -5 Z"
              fill={`url(#${crimsonGradId})`}
              stroke={cfg.borderStrokeDark}
              strokeWidth="1.4"
            />
            <path d="M 3 -9 L 0 0 L 6 -5 Z" fill={`url(#${clawGradId})`} stroke="#1e293b" strokeWidth="0.9" />
            <path d="M 11 -11 L 9 1 L 15 -6 Z" fill={`url(#${clawGradId})`} stroke="#1e293b" strokeWidth="0.9" />
            <path d="M 19 -11 L 20 0 L 24 -8 Z" fill={`url(#${clawGradId})`} stroke="#1e293b" strokeWidth="0.9" />
          </g>

          {/* Right Dragon Paw + 3 Silver Talons */}
          <g>
            <path
              d="M 100 -9 C 99 -19, 92 -23, 86 -20 C 83 -23, 76 -20, 76 -12 L 78 -5 L 98 -5 Z"
              fill={`url(#${crimsonGradId})`}
              stroke={cfg.borderStrokeDark}
              strokeWidth="1.4"
            />
            <path d="M 97 -9 L 100 0 L 94 -5 Z" fill={`url(#${clawGradId})`} stroke="#1e293b" strokeWidth="0.9" />
            <path d="M 89 -11 L 91 1 L 85 -6 Z" fill={`url(#${clawGradId})`} stroke="#1e293b" strokeWidth="0.9" />
            <path d="M 81 -11 L 80 0 L 76 -8 Z" fill={`url(#${clawGradId})`} stroke="#1e293b" strokeWidth="0.9" />
          </g>

          {/* === TOP CENTER FIERCE ELEMENTAL DRAGON HEAD === */}
          <g>
            {/* Sweeping Twin Curved Dragon Horns */}
            <path
              d="M 42 -20 C 36 -26, 35 -33, 39 -37 C 39 -31, 43 -27, 47 -23 Z"
              fill={`url(#${crimsonGradId})`}
              stroke={cfg.borderStrokeDark}
              strokeWidth="1.3"
            />
            <path
              d="M 58 -20 C 64 -26, 65 -33, 61 -37 C 61 -31, 57 -27, 53 -23 Z"
              fill={`url(#${crimsonGradId})`}
              stroke={cfg.borderStrokeDark}
              strokeWidth="1.3"
            />
            {/* Jagged Lateral Cheek Frills / Spines */}
            <path
              d="M 39 -19 L 29 -24 L 35 -14 L 28 -11 L 37 -7 L 42 -3 Z"
              fill={`url(#${wingGradId})`}
              stroke={cfg.borderStrokeDark}
              strokeWidth="1.2"
            />
            <path
              d="M 61 -19 L 71 -24 L 65 -14 L 72 -11 L 63 -7 L 58 -3 Z"
              fill={`url(#${wingGradId})`}
              stroke={cfg.borderStrokeDark}
              strokeWidth="1.2"
            />
            {/* Armored Dragon Skull & Snout */}
            <path
              d="M 41 -23 L 50 -26 L 59 -23 L 64 -14 L 61 -4 L 56 3 L 54 10 L 50 14 L 46 10 L 44 3 L 39 -4 L 36 -14 Z"
              fill={`url(#${crimsonGradId})`}
              stroke={cfg.borderStrokeDark}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Armored Forehead Scale Ridges */}
            <path
              d="M 46 -22 L 50 -16 L 54 -22 M 44 -15 L 50 -10 L 56 -15"
              fill="none"
              stroke={cfg.borderMetalStops[0]}
              strokeWidth="1.1"
              strokeOpacity="0.6"
            />
            {/* Glowing Piercing Slanted Dragon Eyes */}
            <g className="god-dragon-eye-pulse">
              <polygon points="40,-13 47,-10 45,-7 40,-9" fill={cfg.borderFlameStops[0]} stroke={cfg.borderStrokeDark} strokeWidth="0.8" />
              <polygon points="60,-13 53,-10 55,-7 60,-9" fill={cfg.borderFlameStops[0]} stroke={cfg.borderStrokeDark} strokeWidth="0.8" />
            </g>
            {/* Snarling Dark Mouth & Razor White Fangs */}
            <path d="M 44 1 Q 50 -1 56 1 L 54 8 Q 50 10 46 8 Z" fill="#09090c" />
            <polygon points="45.5,1 47.5,1 46.5,5.5" fill="#ffffff" />
            <polygon points="54.5,1 52.5,1 53.5,5.5" fill="#ffffff" />
            <polygon points="48.5,1.5 50,1.5 49.2,4.2" fill="#f8fafc" />
            <polygon points="51.5,1.5 50,1.5 50.8,4.2" fill="#f8fafc" />
            {/* Nostrils */}
            <circle cx="47.8" cy="-3.2" r="0.9" fill="#09090c" />
            <circle cx="52.2" cy="-3.2" r="0.9" fill="#09090c" />
          </g>

          {/* === BOTTOM CENTER ORNATE CREST & GLOWING SLIT-PUPIL DRAGON EYE === */}
          <g>
            {/* Sweeping Crest Wings & Curved Bottom Prongs */}
            <path
              d="M 24 109 C 34 106, 40 101, 44 96 C 46 102, 54 102, 56 96 C 60 101, 66 106, 76 109 C 66 114, 60 118, 56 128 C 53 122, 52 119, 50 119 C 48 119, 47 122, 44 128 C 40 118, 34 114, 24 109 Z"
              fill={`url(#${goldGradId})`}
              stroke={cfg.borderStrokeDark}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {/* Glowing Horizontal Elemental Dragon Eye Jewel */}
            <ellipse
              cx="50"
              cy="110"
              rx="11.5"
              ry="6.6"
              fill={`url(#${eyeGlowId})`}
              stroke={`url(#${goldDarkId})`}
              strokeWidth="1.8"
              className="god-dragon-eye-pulse"
            />
            {/* Vertical Black Slit Dragon Pupil */}
            <path
              d="M 50 104 C 51.8 107.5, 51.8 112.5, 50 116 C 48.2 112.5, 48.2 107.5, 50 104 Z"
              fill="#070709"
            />
            {/* Specular Glint on Dragon Eye */}
            <ellipse cx="46.2" cy="107.8" rx="2.2" ry="1.1" fill={cfg.borderEyeStops[0]} opacity="0.85" />
          </g>
        </svg>
      )}
    </div>
  );
};

interface GodDragonCardFrameProps {
  className?: string;
  godStyle?: GodStyleId;
  children: React.ReactNode;
}

/**
 * Exclusive Rectangular Elemental Dragon & Ornate Relic Border Frame
 * for GOD Profile Showcase Cards, with blazing fire/elemental glow aura.
 */
export const GodDragonCardFrame: React.FC<GodDragonCardFrameProps> = ({
  className = '',
  godStyle,
  children,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const cfg = getGodStyleConfig(godStyle);
  const gGold = `gdc-gold-${uid}`;
  const gCrim = `gdc-crim-${uid}`;
  const gRuby = `gdc-ruby-${uid}`;
  const gClaw = `gdc-claw-${uid}`;

  return (
    <div
      style={{ ['--god-eye-glow' as any]: cfg.borderEyeStops[1] }}
      className={`relative mt-6 mb-5 mx-1 sm:mx-2 overflow-visible ${cfg.borderEffectClass} ${className}`}
    >
      {/* Outer Elemental Blazing Fire / Energy Glow Aura */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-[5px] rounded-[28px] bg-gradient-to-br ${cfg.borderCardShellGradient} opacity-90 ${cfg.borderAuraClass}`}
        style={{ boxShadow: cfg.borderGlowShadow }}
      />
      {/* Enamel Channel + Inner Metallic Bezel */}
      <div className={`relative z-10 rounded-[24px] p-[5px] bg-gradient-to-b ${cfg.borderCardChannelBg} ring-2 ${cfg.borderCardRingClass} shadow-[inset_0_0_16px_rgba(0,0,0,0.85)]`}>
        <div className={`relative rounded-[20px] border-2 ${cfg.borderCardRingClass} bg-gradient-to-br ${cfg.borderCardInnerBg} backdrop-blur-2xl overflow-visible`}>
          {children}
        </div>
      </div>

      {/* Top Center Dragon Head & Gripping Claws Crest */}
      <svg
        viewBox="0 0 180 56"
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-[28px] w-[156px] sm:w-[178px] h-[48px] sm:h-[54px] overflow-visible z-30"
        style={{
          filter: `drop-shadow(0 4px 10px rgba(0,0,0,0.9)) drop-shadow(0 0 10px ${cfg.swatchPrimary}bb)`,
        }}
      >
        <defs>
          <linearGradient id={gGold} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={cfg.borderMetalStops[0]} />
            <stop offset="40%" stopColor={cfg.borderMetalStops[1]} />
            <stop offset="100%" stopColor={cfg.borderMetalStops[3]} />
          </linearGradient>
          <linearGradient id={gCrim} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={cfg.borderDragonStops[0]} />
            <stop offset="48%" stopColor={cfg.borderDragonStops[1]} />
            <stop offset="100%" stopColor={cfg.borderDragonStops[3]} />
          </linearGradient>
          <radialGradient id={gRuby} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor={cfg.borderGemStops[0]} />
            <stop offset="30%" stopColor={cfg.borderGemStops[1]} />
            <stop offset="100%" stopColor={cfg.borderGemStops[3]} />
          </radialGradient>
          <linearGradient id={gClaw} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
        </defs>

        {/* Left & Right Corner Gems Flanking Dragon */}
        <circle cx="14" cy="30" r="7" fill={`url(#${gGold})`} stroke={cfg.borderStrokeDark} strokeWidth="1.2" />
        <circle cx="14" cy="30" r="4.6" fill={`url(#${gRuby})`} />
        <circle cx="166" cy="30" r="7" fill={`url(#${gGold})`} stroke={cfg.borderStrokeDark} strokeWidth="1.2" />
        <circle cx="166" cy="30" r="4.6" fill={`url(#${gRuby})`} />

        {/* Left Dragon Paw + 3 Claws */}
        <path d="M 32 28 C 33 17, 42 13, 49 16 C 53 13, 60 17, 60 26 L 56 32 L 34 32 Z" fill={`url(#${gCrim})`} stroke={cfg.borderStrokeDark} strokeWidth="1.4" />
        <path d="M 35 28 L 32 39 L 39 33 Z" fill={`url(#${gClaw})`} stroke="#1e293b" strokeWidth="0.9" />
        <path d="M 45 26 L 43 40 L 50 32 Z" fill={`url(#${gClaw})`} stroke="#1e293b" strokeWidth="0.9" />
        <path d="M 55 26 L 56 38 L 60 30 Z" fill={`url(#${gClaw})`} stroke="#1e293b" strokeWidth="0.9" />

        {/* Right Dragon Paw + 3 Claws */}
        <path d="M 148 28 C 147 17, 138 13, 131 16 C 127 13, 120 17, 120 26 L 124 32 L 146 32 Z" fill={`url(#${gCrim})`} stroke={cfg.borderStrokeDark} strokeWidth="1.4" />
        <path d="M 145 28 L 148 39 L 141 33 Z" fill={`url(#${gClaw})`} stroke="#1e293b" strokeWidth="0.9" />
        <path d="M 135 26 L 137 40 L 130 32 Z" fill={`url(#${gClaw})`} stroke="#1e293b" strokeWidth="0.9" />
        <path d="M 125 26 L 124 38 L 120 30 Z" fill={`url(#${gClaw})`} stroke="#1e293b" strokeWidth="0.9" />

        {/* Center Elemental Dragon Head */}
        <path d="M 80 18 C 72 12, 72 4, 77 0 C 77 7, 81 11, 86 15 Z" fill={`url(#${gCrim})`} stroke={cfg.borderStrokeDark} strokeWidth="1.3" />
        <path d="M 100 18 C 108 12, 108 4, 103 0 C 103 7, 99 11, 94 15 Z" fill={`url(#${gCrim})`} stroke={cfg.borderStrokeDark} strokeWidth="1.3" />
        <path d="M 78 18 L 66 13 L 73 24 L 66 28 L 76 32 Z" fill={cfg.borderDragonStops[2]} stroke={cfg.borderStrokeDark} strokeWidth="1.2" />
        <path d="M 102 18 L 114 13 L 107 24 L 114 28 L 104 32 Z" fill={cfg.borderDragonStops[2]} stroke={cfg.borderStrokeDark} strokeWidth="1.2" />
        <path d="M 79 14 L 90 10 L 101 14 L 106 24 L 102 35 L 96 42 L 94 49 L 90 54 L 86 49 L 84 42 L 78 35 L 74 24 Z" fill={`url(#${gCrim})`} stroke={cfg.borderStrokeDark} strokeWidth="1.5" />
        <g className="god-dragon-eye-pulse">
          <polygon points="79,25 87,28 85,31 79,29" fill={cfg.borderFlameStops[0]} stroke={cfg.borderStrokeDark} strokeWidth="0.8" />
          <polygon points="101,25 93,28 95,31 101,29" fill={cfg.borderFlameStops[0]} stroke={cfg.borderStrokeDark} strokeWidth="0.8" />
        </g>
        <path d="M 84 39 Q 90 37 96 39 L 94 47 Q 90 49 86 47 Z" fill="#120206" />
        <polygon points="85.5,39 87.5,39 86.5,44" fill="#ffffff" />
        <polygon points="94.5,39 92.5,39 93.5,44" fill="#ffffff" />
      </svg>

      {/* Bottom Center Slit-Pupil Elemental Dragon Eye Jewel */}
      <svg
        viewBox="0 0 120 38"
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 -bottom-[19px] w-[108px] sm:w-[120px] h-[34px] sm:h-[38px] overflow-visible z-30"
        style={{
          filter: `drop-shadow(0 4px 10px rgba(0,0,0,0.9)) drop-shadow(0 0 8px ${cfg.swatchPrimary}aa)`,
        }}
      >
        <path
          d="M 16 14 C 34 11, 44 6, 52 2 C 55 8, 65 8, 68 2 C 76 6, 86 11, 104 14 C 88 21, 78 26, 70 36 C 65 29, 63 26, 60 26 C 57 26, 55 29, 50 36 C 42 26, 32 21, 16 14 Z"
          fill={`url(#${gGold})`}
          stroke={cfg.borderStrokeDark}
          strokeWidth="1.4"
        />
        <ellipse
          cx="60"
          cy="16"
          rx="16"
          ry="8.5"
          fill={`url(#${gRuby})`}
          stroke={cfg.borderMetalDarkStops[1]}
          strokeWidth="1.8"
          className="god-dragon-eye-pulse"
        />
        <path d="M 60 8.5 C 62.5 13, 62.5 19, 60 23.5 C 57.5 19, 57.5 13, 60 8.5 Z" fill="#090102" />
        <ellipse cx="55" cy="13.5" rx="3" ry="1.3" fill={cfg.borderGemStops[0]} opacity="0.9" />
      </svg>
    </div>
  );
};

interface UserAvatarProps {
  avatar: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showBadge?: boolean;
  className?: string;
  glow?: boolean;
  accentColor?: string;
  matchTheme?: boolean;
  isGod?: boolean;
  godStyle?: GodStyleId;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  avatar,
  size = 'md',
  showBadge = true,
  className = '',
  glow = false,
  accentColor,
  matchTheme = false,
  isGod = false,
  godStyle,
}) => {
  const [imgError, setImgError] = React.useState(false);

  React.useEffect(() => {
    setImgError(false);
  }, [avatar]);

  const isPhoto = isImageAvatar(avatar);
  const hasValidPhoto = isPhoto && !imgError;
  const conf = getSymbolConfig(avatar);
  const sym = isPhoto ? '✦' : sanitizeAvatarSymbol(avatar);

  const sizeClasses = {
    xs: 'w-5 h-5 text-xs',
    sm: 'w-7 h-7 text-sm',
    md: 'w-9 h-9 text-base',
    lg: 'w-12 h-12 text-xl',
    xl: 'w-16 h-16 text-2xl',
  };

  const badgeRadius = {
    xs: 'rounded-md',
    sm: 'rounded-lg',
    md: 'rounded-xl',
    lg: 'rounded-2xl',
    xl: 'rounded-2xl',
  };

  // Apply active theme color and typography style here: dynamic theme alignment for icon and container
  const shouldUseTheme = (matchTheme || glow) && Boolean(accentColor);

  const badgeContainerStyles: React.CSSProperties | undefined = shouldUseTheme
    ? {
        backgroundColor: `${accentColor}25`,
        borderColor: `${accentColor}80`,
        boxShadow: glow ? `0 0 14px ${accentColor}70, 0 0 4px ${accentColor}` : undefined,
      }
    : glow && accentColor
    ? {
        boxShadow: `0 0 14px ${accentColor}70, 0 0 4px ${accentColor}`,
        borderColor: accentColor,
      }
    : undefined;

  const symbolSpanStyles: React.CSSProperties | undefined = shouldUseTheme
    ? {
        color: accentColor,
        textShadow: glow ? `0 0 8px ${accentColor}` : undefined,
      }
    : undefined;

  // Exclusive Elemental Dragon Border when isGod=true and showBadge=true
  if (isGod && showBadge) {
    const godCfg = getGodStyleConfig(godStyle);
    return (
      <GodFireAvatarFrame size={size} godStyle={godStyle} className={`${sizeClasses[size]} ${className}`}>
        {hasValidPhoto ? (
          <img
            src={avatar}
            alt="Foto Profil GOD"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover select-none block"
          />
        ) : (
          <span
            style={{
              color: godCfg.swatchHighlight,
              textShadow: `0 0 8px ${godCfg.swatchPrimary}, 0 0 14px ${godCfg.swatchSecondary}`,
            }}
            className="font-mono font-black select-none leading-none"
            title={conf.label}
          >
            {sym}
          </span>
        )}
      </GodFireAvatarFrame>
    );
  }

  if (hasValidPhoto) {
    if (!showBadge) {
      return (
        <img
          src={avatar}
          alt="Foto Profil"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`w-full h-full object-cover select-none block ${className.replace(/\btext-\S+/g, '').trim()}`}
        />
      );
    }

    return (
      <div
        style={badgeContainerStyles}
        className={`inline-flex items-center justify-center shrink-0 border overflow-hidden ${badgeRadius[size]} bg-slate-950 select-none shadow-sm transition-all duration-300 ${sizeClasses[size]} ${className}`}
        title="Foto Profil"
      >
        <img
          src={avatar}
          alt="Foto Profil"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover block"
        />
      </div>
    );
  }

  if (!showBadge) {
    return (
      <span
        style={symbolSpanStyles}
        className={`inline-flex items-center justify-center font-mono font-bold select-none ${
          shouldUseTheme ? '' : conf.color
        } ${className}`}
        title={conf.label}
      >
        {sym}
      </span>
    );
  }

  return (
    <div
      style={badgeContainerStyles}
      className={`inline-flex items-center justify-center shrink-0 border ${badgeRadius[size]} ${
        shouldUseTheme ? '' : `${conf.bg} ${conf.border} ${conf.color}`
      } font-mono font-bold select-none shadow-sm transition-all duration-300 ${sizeClasses[size]} ${className}`}
      title={conf.label}
    >
      <span style={symbolSpanStyles}>{sym}</span>
    </div>
  );
};
