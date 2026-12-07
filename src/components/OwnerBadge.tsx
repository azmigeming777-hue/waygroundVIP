import React from 'react';
import { getOwnerBadge } from '../utils/badges';
import { Star, Sparkles } from 'lucide-react';
import { GodStyleId, CustomTitleColor } from '../types';
import { getGodStyleConfig } from '../utils/godStyles';

interface OwnerBadgeProps {
  badgeId?: string;
  isOwner?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showLabel?: boolean;
  className?: string;
  glow?: boolean;
  offsetYClass?: string;
}

export const OwnerBadge: React.FC<OwnerBadgeProps> = ({
  badgeId,
  isOwner = true,
  size = 'md',
  showLabel = false,
  className = '',
  offsetYClass,
}) => {
  const uid = React.useId().replace(/:/g, '');
  if (!isOwner) return null;

  const badgeDef = getOwnerBadge(badgeId) || getOwnerBadge('owner_crown')!;
  const goldTextGradId = `owner-badge-text-${uid}`;
  const goldGlintGradId = `owner-badge-glint-${uid}`;
  const goldWingGradId = `owner-badge-wing-${uid}`;

  // Strict locked layout footprint
  const footprintClasses = {
    xs: 'w-[18px] h-[18px] min-w-[18px]',
    sm: 'w-[22px] h-[22px] min-w-[22px]',
    md: 'w-[26px] h-[26px] min-w-[26px]',
    lg: 'w-[32px] h-[32px] min-w-[32px]',
    xl: 'w-[42px] h-[42px] min-w-[42px]',
  };

  // Custom badge is enlarged (2.2x), whereas built-in web badges keep normal standard size (1.0x)
  const scaleClasses = badgeDef.isCustom
    ? 'scale-[2.2] hover:scale-[2.4]'
    : 'scale-100 hover:scale-105';

  const sizeTranslateY = {
    xs: '-translate-y-[0.5px]',
    sm: '-translate-y-[1px]',
    md: '-translate-y-2.5',
    lg: '-translate-y-2',
    xl: '-translate-y-2.5',
  };

  const verticalOffset = offsetYClass ?? sizeTranslateY[size];

  const pillSizeClasses = {
    xs: 'px-2 py-0.5',
    sm: 'px-2.5 py-0.5',
    md: 'px-3 py-0.5',
    lg: 'px-3.5 py-1',
    xl: 'px-4 py-1',
  };

  const svgSizeClasses = {
    xs: 'w-[62px] h-[18px] -my-0.5',
    sm: 'w-[72px] h-[22px] -my-0.5',
    md: 'w-[86px] h-[26px] -my-0.5',
    lg: 'w-[100px] h-[32px]',
    xl: 'w-[118px] h-[38px]',
  };

  return (
    <span
      className={`inline-flex items-center shrink-0 self-center select-none ${className}`}
      title={`OWNER: ${badgeDef.name} — ${badgeDef.title}`}
    >
      {/* Container with fixed footprint and overflow-visible */}
      <span className={`${footprintClasses[size]} relative shrink-0 inline-flex items-center justify-center overflow-visible mx-0.5`}>
        <img
          src={badgeDef.iconPath}
          alt={badgeDef.name}
          className={`w-full h-full object-contain shrink-0 block origin-center ${scaleClasses} ${verticalOffset} transition-transform duration-200 z-10`}
          onError={(e) => {
            e.currentTarget.src = '/icons/owner_crown.svg';
          }}
          loading="eager"
          decoding="async"
        />
      </span>

      {showLabel && (
        <span
          className={`ml-1.5 relative inline-flex items-center justify-center shrink-0 self-center rounded-full bg-gradient-to-b from-[#291b03] via-[#130c01] to-[#241702] border border-amber-400/85 animate-owner-royal-aura select-none overflow-visible ${pillSizeClasses[size]}`}
          title={badgeDef.title}
        >
          <svg
            viewBox="0 0 170 44"
            className={`relative z-10 overflow-visible ${svgSizeClasses[size]}`}
            aria-label="OWNER"
            role="img"
          >
            <defs>
              <linearGradient id={goldTextGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#fffbeb" />
                <stop offset="28%" stopColor="#fde047" />
                <stop offset="66%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>

              <linearGradient id={goldGlintGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#fde047" stopOpacity="0" />
                <stop offset="45%" stopColor="#fef9c3" stopOpacity="0.65" />
                <stop offset="50%" stopColor="#ffffff" stopOpacity="0.95" />
                <stop offset="55%" stopColor="#fde047" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#fde047" stopOpacity="0" />
                <animate attributeName="x1" values="-100%;150%" dur="2.8s" repeatCount="indefinite" />
                <animate attributeName="x2" values="0%;250%" dur="2.8s" repeatCount="indefinite" />
              </linearGradient>

              <linearGradient id={goldWingGradId} x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#92400e" />
                <stop offset="50%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#fef08a" />
              </linearGradient>
            </defs>

            {/* Left Sweeping Royal Sovereign Wing */}
            <path
              d="M27 29 C16 27, 6 19, -2 4 C8 9, 18 14, 28 19 C22 14, 18 8, 15 2 C22 7, 29 14, 34 22 C30 24, 28 26, 27 29 Z"
              fill={`url(#${goldWingGradId})`}
            />

            {/* Right Sweeping Royal Sovereign Wing */}
            <path
              d="M143 29 C154 27, 164 19, 172 4 C162 9, 152 14, 142 19 C148 14, 152 8, 155 2 C148 7, 141 14, 136 22 C140 24, 142 26, 143 29 Z"
              fill={`url(#${goldWingGradId})`}
            />

            {/* Pure Stroke-Free Molten Gold "OWNER" Typography */}
            <text
              x="85"
              y="32"
              textAnchor="middle"
              fill={`url(#${goldTextGradId})`}
              style={{
                fontFamily: "'Cinzel Decorative', 'Lexend', serif",
                fontWeight: 900,
                fontSize: '23px',
                letterSpacing: '2px',
              }}
            >
              OWNER
            </text>

            {/* Active Diamond-Gold Glint Over OWNER Letters */}
            <text
              x="85"
              y="32"
              textAnchor="middle"
              fill={`url(#${goldGlintGradId})`}
              style={{
                fontFamily: "'Cinzel Decorative', 'Lexend', serif",
                fontWeight: 900,
                fontSize: '23px',
                letterSpacing: '2px',
              }}
            >
              OWNER
            </text>
          </svg>
        </span>
      )}
    </span>
  );
};

export interface VipBadgeProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export const VipBadge: React.FC<VipBadgeProps> = ({
  size = 'sm',
  showLabel = true,
  className = '',
}) => {
  const sizeClasses = {
    xs: 'text-[9px] px-1.5 py-0.5 gap-1',
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-0.5 gap-1.5',
    lg: 'text-sm px-3 py-1 gap-1.5',
  };

  const starSizes = {
    xs: 'w-2.5 h-2.5',
    sm: 'w-3 h-3',
    md: 'w-3.5 h-3.5',
    lg: 'w-4 h-4',
  };

  return (
    <span
      className={`inline-flex items-center shrink-0 rounded-full font-bold uppercase tracking-wider bg-purple-950/90 text-amber-300 border border-purple-400/50 shadow-[0_0_10px_rgba(168,85,247,0.35)] select-none hover:scale-105 transition-transform ${sizeClasses[size]} ${className}`}
      title="Member VIP Wayground"
    >
      <Star className={`${starSizes[size]} text-amber-300 fill-amber-300 shrink-0`} />
      {showLabel && (
        <span className="font-extrabold tracking-wide text-amber-200 leading-none">
          VIP
        </span>
      )}
    </span>
  );
};

export interface GodBadgeProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  godStyle?: GodStyleId;
  displayRole?: 'god' | 'owner' | 'vip';
  badgeId?: string;
}

export const GodBadge: React.FC<GodBadgeProps> = ({
  size = 'sm',
  className = '',
  godStyle,
  displayRole = 'god',
  badgeId,
}) => {
  const uid = React.useId().replace(/:/g, '');

  if (displayRole === 'owner') {
    return (
      <OwnerBadge
        badgeId={badgeId || 'owner_crown'}
        isOwner={true}
        size={size}
        showLabel
        className={className}
      />
    );
  }

  if (displayRole === 'vip') {
    return (
      <VipBadge
        size={size === 'xl' ? 'lg' : size}
        showLabel
        className={className}
      />
    );
  }

  const cfg = getGodStyleConfig(godStyle);
  const textGradId = `god-text-${uid}`;
  const glintGradId = `god-glint-${uid}`;
  const hornGradId = `god-horn-${uid}`;

  const pillSizeClasses = {
    xs: 'px-2.5 py-0.5',
    sm: 'px-3 py-0.5',
    md: 'px-3.5 py-1',
    lg: 'px-4 py-1',
    xl: 'px-5 py-1.5',
  };

  const svgSizeClasses = {
    xs: 'w-[58px] h-[22px] -my-0.5',
    sm: 'w-[68px] h-[26px] -my-0.5',
    md: 'w-[84px] h-[32px] -my-0.5',
    lg: 'w-[98px] h-[38px]',
    xl: 'w-[116px] h-[44px]',
  };

  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 self-center rounded-full backdrop-blur-xl border shadow-[inset_0_1px_1px_rgba(255,255,255,0.45)] select-none overflow-visible ${cfg.badgePillClass} ${cfg.badgeAnimClass} ${pillSizeClasses[size]} ${className}`}
      title={`GOD — ${cfg.name} (${cfg.effectLabel})`}
    >
      {/* Floating Mini Elemental Crown Above GOD Badge */}
      <svg
        viewBox="0 0 44 26"
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -top-[7px] w-[19px] h-[12px] overflow-visible z-20 animate-god-crown-levitate"
        style={{
          filter: `drop-shadow(0 0 6px ${cfg.id === 'obsidian-black' ? cfg.swatchSecondary : cfg.swatchPrimary})`,
        }}
      >
        <path
          d="M22 1 C24.5 5, 26 8, 24.5 13 C23 14.5, 21 14.5, 19.5 13 C18 8, 19.5 5, 22 1 Z"
          fill={cfg.badgeCrownFlame}
          className="animate-god-crown-flame"
        />
        <path
          d="M9 22 L7 12 L15 16 L22 9 L29 16 L37 12 L35 22 Q22 25 9 22 Z"
          fill={cfg.badgeCrownFill}
          stroke={cfg.borderStrokeDark}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="22" cy="18.5" r="2.2" fill={cfg.badgeCrownGem} />
      </svg>

      <svg
        viewBox="0 0 144 48"
        className={`relative z-10 overflow-visible ${svgSizeClasses[size]}`}
        style={{
          filter: cfg.id === 'obsidian-black'
            ? `drop-shadow(0 0 5px rgba(186,194,218,0.55)) drop-shadow(0 0 12px rgba(120,128,154,0.38))`
            : `drop-shadow(0 0 6px ${cfg.swatchPrimary}dd) drop-shadow(0 0 12px ${cfg.swatchSecondary}88)`,
        }}
        aria-label="GOD"
        role="img"
      >
        <defs>
          <linearGradient id={textGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={cfg.badgeTextStops[0]} />
            <stop offset="22%" stopColor={cfg.badgeTextStops[1]} />
            <stop offset="56%" stopColor={cfg.badgeTextStops[2]} />
            <stop offset="100%" stopColor={cfg.badgeTextStops[3]} />
          </linearGradient>

          <linearGradient id={glintGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={cfg.swatchPrimary} stopOpacity="0" />
            <stop offset="45%" stopColor={cfg.badgeGlintColor} stopOpacity="0.55" />
            <stop offset="50%" stopColor={cfg.badgeGlintColor} stopOpacity="0.82" />
            <stop offset="55%" stopColor={cfg.swatchSecondary} stopOpacity="0.5" />
            <stop offset="100%" stopColor={cfg.swatchPrimary} stopOpacity="0" />
            <animate attributeName="x1" values="-100%;150%" dur="2.4s" repeatCount="indefinite" />
            <animate attributeName="x2" values="0%;250%" dur="2.4s" repeatCount="indefinite" />
          </linearGradient>

          <linearGradient id={hornGradId} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={cfg.badgeHornStops[0]} />
            <stop offset="48%" stopColor={cfg.badgeHornStops[1]} />
            <stop offset="100%" stopColor={cfg.badgeHornStops[2]} />
          </linearGradient>
        </defs>

        {/* Left Dramatic Curved Dragon Horn */}
        <path
          d="M36 27 C22 25, 8 15, 1 -4 C12 4, 24 11, 41 18 C38 21, 36 24, 36 27 Z"
          fill={`url(#${hornGradId})`}
        />

        {/* Right Dramatic Curved Dragon Horn */}
        <path
          d="M108 27 C122 25, 136 15, 143 -4 C132 4, 120 11, 103 18 C106 21, 108 24, 108 27 Z"
          fill={`url(#${hornGradId})`}
        />

        {/* Elemental "GOD" Typography (subtle smoked bevel for Obsidian Black) */}
        <text
          x="72"
          y="36"
          textAnchor="middle"
          fill={`url(#${textGradId})`}
          stroke={cfg.badgeTextStroke || 'none'}
          strokeWidth={cfg.badgeTextStroke ? '0.65' : undefined}
          paintOrder={cfg.badgeTextStroke ? 'stroke fill' : undefined}
          style={{
            fontFamily: "'New Rocker', 'Cinzel Decorative', serif",
            fontWeight: 900,
            fontSize: '28px',
            letterSpacing: '2.5px',
          }}
        >
          GOD
        </text>

        {/* Active Elemental Glint Over GOD Letters */}
        <text
          x="72"
          y="36"
          textAnchor="middle"
          fill={`url(#${glintGradId})`}
          style={{
            fontFamily: "'New Rocker', 'Cinzel Decorative', serif",
            fontWeight: 900,
            fontSize: '28px',
            letterSpacing: '2.5px',
          }}
        >
          GOD
        </text>
      </svg>
    </span>
  );
};

export interface CustomTitleColorPreset {
  id: CustomTitleColor;
  label: string;
  badgeClass: string;
  iconClass: string;
  swatchClass: string;
}

export const CUSTOM_TITLE_COLOR_PRESETS: Record<CustomTitleColor, CustomTitleColorPreset> = {
  gold: {
    id: 'gold',
    label: 'Royal Gold',
    badgeClass:
      'bg-gradient-to-r from-amber-950/90 via-yellow-900/75 to-amber-950/90 border-amber-400/75 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.35)]',
    iconClass: 'text-amber-300',
    swatchClass: 'from-amber-300 via-yellow-400 to-orange-500',
  },
  crimson: {
    id: 'crimson',
    label: 'Crimson Flame',
    badgeClass:
      'bg-gradient-to-r from-red-950/95 via-rose-900/75 to-red-950/95 border-red-400/75 text-red-200 shadow-[0_0_12px_rgba(239,68,68,0.4)]',
    iconClass: 'text-red-300',
    swatchClass: 'from-red-500 via-rose-500 to-orange-500',
  },
  cyan: {
    id: 'cyan',
    label: 'Frost Cyan',
    badgeClass:
      'bg-gradient-to-r from-cyan-950/90 via-sky-900/75 to-cyan-950/90 border-cyan-400/75 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.35)]',
    iconClass: 'text-cyan-300',
    swatchClass: 'from-cyan-300 via-sky-400 to-blue-500',
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    badgeClass:
      'bg-gradient-to-r from-emerald-950/90 via-teal-900/75 to-emerald-950/90 border-emerald-400/75 text-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.35)]',
    iconClass: 'text-emerald-300',
    swatchClass: 'from-emerald-300 via-green-400 to-teal-500',
  },
  violet: {
    id: 'violet',
    label: 'Cosmic Violet',
    badgeClass:
      'bg-gradient-to-r from-violet-950/90 via-purple-900/75 to-indigo-950/90 border-violet-400/75 text-violet-200 shadow-[0_0_12px_rgba(167,139,250,0.4)]',
    iconClass: 'text-violet-300',
    swatchClass: 'from-violet-400 via-purple-500 to-fuchsia-500',
  },
  rose: {
    id: 'rose',
    label: 'Sakura Pink',
    badgeClass:
      'bg-gradient-to-r from-pink-950/90 via-fuchsia-900/75 to-rose-950/90 border-pink-400/75 text-pink-200 shadow-[0_0_12px_rgba(244,114,182,0.38)]',
    iconClass: 'text-pink-300',
    swatchClass: 'from-pink-300 via-rose-400 to-fuchsia-500',
  },
  rainbow: {
    id: 'rainbow',
    label: 'Prismatic',
    badgeClass:
      'bg-gradient-to-r from-rose-950/90 via-indigo-950/90 to-emerald-950/90 border-cyan-300/75 text-white shadow-[0_0_14px_rgba(56,189,248,0.4)]',
    iconClass: 'text-amber-300',
    swatchClass: 'from-rose-400 via-amber-300 to-sky-400',
  },
  white: {
    id: 'white',
    label: 'Pure White',
    badgeClass:
      'bg-gradient-to-r from-[#222228]/90 via-[#2c2c34]/85 to-[#222228]/90 border-white/65 text-white shadow-[0_0_12px_rgba(255,255,255,0.28)]',
    iconClass: 'text-white',
    swatchClass: 'from-white via-zinc-100 to-zinc-300',
  },
  ash: {
    id: 'ash',
    label: 'Titanium Ash',
    badgeClass:
      'bg-gradient-to-r from-[#1e2128]/95 via-[#2e333e]/85 to-[#1e2128]/95 border-slate-400/60 text-slate-200 shadow-[0_0_10px_rgba(148,155,168,0.28)]',
    iconClass: 'text-slate-300',
    swatchClass: 'from-slate-200 via-slate-400 to-slate-600',
  },
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian Black',
    badgeClass:
      'bg-gradient-to-r from-[#060608]/95 via-[#131317]/95 to-[#060608]/95 border-zinc-600/70 text-zinc-200 shadow-[0_0_12px_rgba(161,161,175,0.2)]',
    iconClass: 'text-zinc-400',
    swatchClass: 'from-zinc-600 via-zinc-900 to-black',
  },
};

export const CUSTOM_TITLE_SUGGESTIONS: string[] = [
  'LEGEND',
  'CHAMPION',
  'PRO PLAYER',
  'MODERATOR',
  'ELITE',
  'MVP',
  'SULTAN',
  'PARTNER',
];

export interface CustomTitleBadgeProps {
  title?: string;
  color?: CustomTitleColor;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

export const CustomTitleBadge: React.FC<CustomTitleBadgeProps> = ({
  title,
  color = 'gold',
  size = 'xs',
  className = '',
}) => {
  const cleanTitle = (title || '').trim();
  if (!cleanTitle) return null;

  const preset = CUSTOM_TITLE_COLOR_PRESETS[color] || CUSTOM_TITLE_COLOR_PRESETS.gold;
  const sizeClasses = {
    xs: 'text-[9px] px-1.5 py-0.5 gap-1',
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-0.5 gap-1.5',
  };
  const iconSizes = {
    xs: 'w-2.5 h-2.5',
    sm: 'w-3 h-3',
    md: 'w-3.5 h-3.5',
  };

  return (
    <span
      className={`inline-flex items-center shrink-0 rounded-md border font-extrabold uppercase tracking-wider select-none leading-none ${preset.badgeClass} ${sizeClasses[size]} ${className}`}
      title={`Title Khusus dari GOD: ${cleanTitle}`}
    >
      <Sparkles className={`${iconSizes[size]} ${preset.iconClass} shrink-0`} />
      <span className={color === 'rainbow' ? 'bg-gradient-to-r from-amber-200 via-cyan-200 to-pink-200 bg-clip-text text-transparent font-black' : ''}>
        {cleanTitle}
      </span>
    </span>
  );
};

export interface ModBadgeProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export const ModBadge: React.FC<ModBadgeProps> = React.memo(
  ({ size = 'sm', showLabel = true, className = '' }) => {
    const sizeClasses = {
      xs: 'text-[9px] px-1.5 py-0.5 gap-1',
      sm: 'text-[10px] px-2 py-0.5 gap-1',
      md: 'text-xs px-2.5 py-0.5 gap-1.5',
      lg: 'text-sm px-3 py-1 gap-1.5',
    };
    const iconSizes = {
      xs: 'w-3 h-3',
      sm: 'w-3.5 h-3.5',
      md: 'w-4 h-4',
      lg: 'w-5 h-5',
    };

    return (
      <span
        className={`inline-flex items-center shrink-0 rounded-md font-bold uppercase tracking-wider bg-cyan-950/90 text-cyan-200 border border-cyan-400/60 shadow-[0_0_10px_rgba(34,211,238,0.3)] select-none ${sizeClasses[size]} ${className}`}
        title="Moderator Resmi Arena Wayground"
      >
        <img
          src="/icons/mod_shield.svg"
          alt="MOD"
          className={`${iconSizes[size]} object-contain shrink-0`}
          loading="lazy"
          decoding="async"
        />
        {showLabel && (
          <span className="font-extrabold tracking-wide text-cyan-200 leading-none">
            MOD
          </span>
        )}
      </span>
    );
  }
);
ModBadge.displayName = 'ModBadge';
