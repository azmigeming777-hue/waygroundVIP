import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  X,
  Send,
  RefreshCw,
  Sliders,
  Search,
  Check,
  ShieldBan,
  ShieldCheck,
  Volume2,
  Zap,
  Sparkles,
} from 'lucide-react';
import {
  UserProfile,
  BroadcastSoundType,
  TrollEffectType,
  SoundboardType,
  CustomBadgeFileItem,
  OnlineUserSummary,
  CustomTitleColor,
} from '../types';
import {
  fetchGodOnlineOverview,
  fetchGodUsers,
  fetchCustomBadgesList,
  sendGodBroadcast,
  sendGodTroll,
  sendGodSoundboard,
  sendGodBlessSmite,
  sendGodDivineGift,
  godBanUser,
  godToggleGhostMode,
} from '../utils/api';
import { CustomBadgeEmojiPicker } from './CustomBadgeEmojiPicker';
import { RichGodText } from './RichGodText';
import { CUSTOM_TITLE_COLOR_PRESETS } from './OwnerBadge';
import { soundManager } from '../utils/audio';
import { getGodStyleConfig, resolvePrimaryGodStyle } from '../utils/godStyles';

export interface GodModQuickDockProps {
  currentUser: UserProfile;
  activeRoomCode?: string | null;
  silentSpectate?: boolean;
  onToggleSilentSpectate?: (next: boolean) => void;
  onQuickSpectateRoom?: (roomCode: string) => void;
  onSpectateRoom?: (roomCode: string) => void;
  onOpenFullAdminModal: () => void;
  onUserUpdated: (updated: UserProfile) => void;
}

const DOCK_POS_STORAGE_KEY = 'wayground_quick_dock_pos_v2';
const SILENT_SPECTATE_KEY = 'wayground_silent_spectate';

type QuickTabId = 'broadcast' | 'spectate' | 'chaos' | 'moderate';
type ModerateSubTab = 'ban' | 'bless-smite' | 'gift';

const BROADCAST_TEXT_EFFECTS: { id: string; label: string }[] = [
  { id: 'crimson-inferno', label: 'Crimson Inferno' },
  { id: 'seraphic-white', label: 'Seraphic Pearl White' },
  { id: 'titanium-ash', label: 'Titanium Chrome Ash' },
  { id: 'obsidian-black', label: 'Obsidian Eclipse Black' },
  { id: 'sovereign-gold', label: 'Sovereign Gold' },
  { id: 'cyberpunk-rgb', label: 'Cyberpunk RGB' },
  { id: 'holographic', label: 'Holographic Prism' },
  { id: 'emerald-matrix', label: 'Emerald Matrix' },
  { id: 'fire-lava', label: 'Fire Lava' },
  { id: 'diamond-ice', label: 'Diamond Ice' },
];

const BROADCAST_SOUNDS: { id: BroadcastSoundType; label: string }[] = [
  { id: 'royal-trumpet', label: 'Royal Trumpet' },
  { id: 'epic-gong', label: 'Epic Gong' },
  { id: 'dramatic-boom', label: 'Sub Boom' },
  { id: 'thunder', label: 'Thunder' },
  { id: 'siren', label: 'Siren' },
  { id: 'silent', label: 'Tanpa Suara' },
];

const SOUNDBOARD_ITEMS: { id: SoundboardType; label: string; icon: string }[] = [
  { id: 'royal-trumpet', label: 'Trumpet', icon: '/icons/royal_trumpet.svg' },
  { id: 'dramatic-boom', label: 'Boom', icon: '/icons/sound_wave.svg' },
  { id: 'thunder', label: 'Petir', icon: '/icons/time_freeze.svg' },
  { id: 'sad-trombone', label: 'Trombone', icon: '/icons/sound_wave.svg' },
  { id: 'victory-fanfare', label: 'Victory', icon: '/icons/divine_gift.svg' },
  { id: 'applause', label: 'Tepuk Tangan', icon: '/icons/sound_wave.svg' },
];

const TROLL_ITEMS: { id: TrollEffectType; label: string; desc: string; icon: string }[] = [
  {
    id: 'flip-screen',
    label: 'Flip Screen 180°',
    desc: 'Balik layar selama 6 detik',
    icon: '/icons/chaos_glitch.svg',
  },
  {
    id: 'runaway-button',
    label: 'Runaway Button',
    desc: 'Tombol opsi menghindar 3x',
    icon: '/icons/chaos_glitch.svg',
  },
  {
    id: 'badge-storm',
    label: 'Badge Storm',
    desc: 'Hujan custom badge 5 detik',
    icon: '/icons/divine_gift.svg',
  },
  {
    id: 'fake-glitch',
    label: 'System Glitch',
    desc: 'Distorsi RGB singkat 3 detik',
    icon: '/icons/chaos_glitch.svg',
  },
];

// Crisp minimalist 24x24 geometric Crown vector for GOD trigger & header
const MinimalCrownIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M3.5 17.5L5.2 7.8L9.6 12L12 5.5L14.4 12L18.8 7.8L20.5 17.5H3.5Z" />
    <path d="M5 20.2H19" />
  </svg>
);

const FloatingGodSigil: React.FC<{
  styleId: string;
  primary: string;
  secondary: string;
  highlight: string;
  isObsidian: boolean;
  isOpen: boolean;
  isGhost: boolean;
}> = ({ styleId, primary, secondary, highlight, isObsidian, isOpen, isGhost }) => {
  const uid = React.useId().replace(/:/g, '');
  const metalGrad = `god-dock-metal-${uid}`;
  const wingGrad = `god-dock-wing-${uid}`;
  const coreGrad = `god-dock-core-${uid}`;
  const isWhite = styleId === 'divine-white';
  const isTitanium = styleId === 'titanium-ash';

  // Harmonized contour shadow — rich elemental tone or deep smoked onyx (never harsh white)
  const shadowInner = isObsidian
    ? 'rgba(54, 59, 74, 0.85)'
    : isTitanium
    ? 'rgba(100, 108, 124, 0.72)'
    : isWhite
    ? 'rgba(182, 189, 204, 0.55)'
    : `${primary}cc`;
  const shadowOuter = isObsidian
    ? 'rgba(12, 14, 20, 0.96)'
    : isTitanium
    ? 'rgba(42, 47, 58, 0.82)'
    : isWhite
    ? 'rgba(120, 128, 145, 0.35)'
    : `${secondary}aa`;

  const accentStroke = isObsidian ? '#6b7285' : isTitanium ? '#9aa2b2' : secondary;
  const strokeEdge = isObsidian ? '#2c303c' : '#090a0f';

  return (
    <svg
      viewBox="0 0 80 80"
      aria-hidden="true"
      className={`w-[58px] h-[58px] sm:w-[64px] sm:h-[64px] overflow-visible pointer-events-none transition-transform duration-200 ${
        isOpen ? 'scale-105' : 'group-hover:scale-110 group-active:scale-95'
      }`}
      style={{
        filter: isOpen
          ? `drop-shadow(0 0 7px ${shadowInner}) drop-shadow(0 0 18px ${shadowOuter}) drop-shadow(0 6px 14px rgba(0,0,0,0.92))`
          : `drop-shadow(0 0 5px ${shadowInner}) drop-shadow(0 0 13px ${shadowOuter}) drop-shadow(0 5px 12px rgba(0,0,0,0.88))`,
      }}
    >
      <defs>
        <linearGradient id={metalGrad} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={isObsidian ? '#646a7d' : highlight} />
          <stop offset="38%" stopColor={isObsidian ? '#262934' : secondary} />
          <stop offset="76%" stopColor={isObsidian ? '#0c0d12' : primary} />
          <stop offset="100%" stopColor={isObsidian ? '#323645' : secondary} />
        </linearGradient>
        <linearGradient id={wingGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={isObsidian ? '#525768' : highlight} />
          <stop offset="55%" stopColor={isObsidian ? '#181a22' : primary} />
          <stop offset="100%" stopColor={isObsidian ? '#08090d' : secondary} />
        </linearGradient>
        <radialGradient id={coreGrad} cx="50%" cy="38%" r="60%">
          <stop offset="0%" stopColor={isObsidian ? '#9aa2b6' : highlight} />
          <stop offset="52%" stopColor={isObsidian ? '#3c4152' : secondary} />
          <stop offset="100%" stopColor={isObsidian ? '#12141b' : primary} />
        </radialGradient>
      </defs>

      {/* Subtle Sacred Orbit Ring Arc behind emblem */}
      <circle
        cx="40"
        cy="42"
        r="27"
        fill="none"
        stroke={accentStroke}
        strokeWidth="1.2"
        strokeDasharray="10 7 3 7"
        opacity={isOpen ? '0.78' : '0.42'}
      />

      {/* Left & Right Sweeping Imperial Dragon-Wings */}
      <path
        d="M19 46 C9 42, 3 31, 5 18 C11 26, 17 30, 24 32 C19 25, 17 19, 17 12 C23 19, 28 27, 30 37 Z"
        fill={`url(#${wingGrad})`}
        stroke={strokeEdge}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M61 46 C71 42, 77 31, 75 18 C69 26, 63 30, 56 32 C61 25, 63 19, 63 12 C57 19, 52 27, 50 37 Z"
        fill={`url(#${wingGrad})`}
        stroke={strokeEdge}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Sculpted 5-Spire Sovereign Crown Crest */}
      <path
        d="M19 52 L14 29 L28 38 L40 16 L52 38 L66 29 L61 52 Q40 60 19 52 Z"
        fill={`url(#${metalGrad})`}
        stroke={strokeEdge}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* Top Floating Apex Diamond Star */}
      <polygon
        points="40,5 43.5,11 40,16.5 36.5,11"
        fill={`url(#${coreGrad})`}
        stroke={strokeEdge}
        strokeWidth="0.9"
      />

      {/* Inner Crown Facet Highlight */}
      <path
        d="M23 49 L40 24 L57 49 Q40 54 23 49 Z"
        fill="none"
        stroke={accentStroke}
        strokeOpacity="0.55"
        strokeWidth="1.1"
      />

      {/* Central Luminous Core Relic Gem */}
      <polygon
        points="40,34 46.5,43 40,51.5 33.5,43"
        fill={`url(#${coreGrad})`}
        stroke={strokeEdge}
        strokeWidth="1.2"
      />

      {/* Bottom Sovereign Chevron Tail */}
      <path
        d="M26 57 Q40 63 54 57 L40 69 Z"
        fill={`url(#${metalGrad})`}
        stroke={strokeEdge}
        strokeWidth="1.3"
        strokeLinejoin="round"
      />

      {/* Subtle Ghost / Active Status Jewel at Apex Base */}
      {isGhost && (
        <circle
          cx="40"
          cy="64.5"
          r="3.2"
          fill="#c084fc"
          stroke="#0b0d12"
          strokeWidth="1.1"
        />
      )}
    </svg>
  );
};

const FloatingModSigil: React.FC<{ isOpen: boolean; isGhost: boolean }> = ({ isOpen, isGhost }) => {
  const uid = React.useId().replace(/:/g, '');
  const shieldGrad = `mod-dock-shield-${uid}`;
  const coreGrad = `mod-dock-core-${uid}`;

  return (
    <svg
      viewBox="0 0 80 80"
      aria-hidden="true"
      className={`w-[54px] h-[54px] sm:w-[60px] sm:h-[60px] overflow-visible pointer-events-none transition-transform duration-200 ${
        isOpen ? 'scale-105' : 'group-hover:scale-110 group-active:scale-95'
      }`}
      style={{
        filter: isOpen
          ? 'drop-shadow(0 0 7px rgba(14,165,233,0.9)) drop-shadow(0 0 18px rgba(3,105,161,0.85)) drop-shadow(0 6px 14px rgba(0,0,0,0.9))'
          : 'drop-shadow(0 0 5px rgba(14,165,233,0.75)) drop-shadow(0 0 13px rgba(3,105,161,0.65)) drop-shadow(0 5px 12px rgba(0,0,0,0.85))',
      }}
    >
      <defs>
        <linearGradient id={shieldGrad} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#bae6fd" />
          <stop offset="40%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0369a1" />
        </linearGradient>
        <radialGradient id={coreGrad} cx="50%" cy="35%" r="60%">
          <stop offset="0%" stopColor="#bae6fd" />
          <stop offset="55%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0284c7" />
        </radialGradient>
      </defs>
      {/* Side Cyber Wings */}
      <path d="M18 32 L5 24 L11 40 L21 44 Z" fill={`url(#${shieldGrad})`} stroke="#082f49" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M62 32 L75 24 L69 40 L59 44 Z" fill={`url(#${shieldGrad})`} stroke="#082f49" strokeWidth="1.3" strokeLinejoin="round" />
      {/* Faceted Aegis Shield */}
      <path
        d="M40 10 L62 20 L58 47 C56 58, 48 66, 40 71 C32 66, 24 58, 22 47 L18 20 Z"
        fill={`url(#${shieldGrad})`}
        stroke="#082f49"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M40 16 L56 24 L53 45 C51 54, 46 60, 40 64 C34 60, 29 54, 27 45 L24 24 Z"
        fill="#082f49"
        fillOpacity="0.45"
      />
      <polygon points="40,25 48,39 40,53 32,39" fill={`url(#${coreGrad})`} />
      {isGhost && <circle cx="40" cy="64" r="3.2" fill="#c084fc" stroke="#082f49" strokeWidth="1.1" />}
    </svg>
  );
};

export const GodModQuickDock: React.FC<GodModQuickDockProps> = ({
  currentUser,
  activeRoomCode,
  silentSpectate: silentSpectateProp,
  onToggleSilentSpectate,
  onQuickSpectateRoom,
  onSpectateRoom,
  onOpenFullAdminModal,
  onUserUpdated,
}) => {
  const isGod = Boolean(currentUser.isGod);
  const perms = isGod
    ? {
        canBan: true,
        canBroadcast: true,
        canSpectate: true,
        canIntervene: true,
        canTroll: true,
        canBlessSmite: true,
        canGhostMode: true,
      }
    : {
        canBan: Boolean(currentUser.moderatorPermissions?.canBan),
        canBroadcast: Boolean(currentUser.moderatorPermissions?.canBroadcast ?? true),
        canSpectate: Boolean(currentUser.moderatorPermissions?.canSpectate ?? true),
        canIntervene: Boolean(currentUser.moderatorPermissions?.canIntervene),
        canTroll: Boolean(currentUser.moderatorPermissions?.canTroll),
        canBlessSmite: Boolean(currentUser.moderatorPermissions?.canBlessSmite),
        canGhostMode: Boolean(currentUser.moderatorPermissions?.canGhostMode),
      };

  const triggerSpectate = onQuickSpectateRoom || onSpectateRoom;

  const [internalSilent, setInternalSilent] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SILENT_SPECTATE_KEY) === '1';
    } catch {
      return Boolean(currentUser.isGhostMode);
    }
  });
  const silentSpectate = typeof silentSpectateProp === 'boolean' ? silentSpectateProp : internalSilent;

  const handleToggleSilent = () => {
    const next = !silentSpectate;
    setInternalSilent(next);
    try {
      localStorage.setItem(SILENT_SPECTATE_KEY, next ? '1' : '0');
    } catch {
      // ignore
    }
    if (onToggleSilentSpectate) {
      onToggleSilentSpectate(next);
    }
  };

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<QuickTabId>(
    perms.canSpectate
      ? 'spectate'
      : perms.canBroadcast
      ? 'broadcast'
      : perms.canBan || perms.canBlessSmite
      ? 'moderate'
      : 'chaos'
  );
  const [moderateSubTab, setModerateSubTab] = useState<ModerateSubTab>(
    perms.canBan ? 'ban' : perms.canBlessSmite ? 'bless-smite' : 'gift'
  );

  // Draggable position (bottom-right default, persisted in localStorage)
  const [pos, setPos] = useState<{ right: number; bottom: number }>(() => {
    try {
      const saved = localStorage.getItem(DOCK_POS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.right === 'number' && typeof parsed.bottom === 'number') {
          return {
            right: Math.max(12, Math.min(window.innerWidth - 160, parsed.right)),
            bottom: Math.max(12, Math.min(window.innerHeight - 76, parsed.bottom)),
          };
        }
      }
    } catch {
      // ignore
    }
    return { right: 20, bottom: 20 };
  });

  const [isDragging, setIsDragging] = useState(false);
  const triggerBtnRef = useRef<HTMLButtonElement | null>(null);
  const popupPanelRef = useRef<HTMLDivElement | null>(null);
  const dragRafRef = useRef<number | null>(null);

  const dragRef = useRef({
    dragging: false,
    moved: false,
    startX: 0,
    startY: 0,
    initialRight: 20,
    initialBottom: 20,
    currentRight: 20,
    currentBottom: 20,
    minRight: 12,
    maxRight: 1200,
    minBottom: 12,
    maxBottom: 800,
  });

  // Live overview + ALL registered users
  const [onlineUsers, setOnlineUsers] = useState<OnlineUserSummary[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [activeRooms, setActiveRooms] = useState<any[]>([]);
  const [customBadges, setCustomBadges] = useState<CustomBadgeFileItem[]>([]);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [statusToast, setStatusToast] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  // Target Scope & Search
  const [targetScope, setTargetScope] = useState<'all' | 'room' | 'user'>(
    activeRoomCode ? 'room' : 'all'
  );
  const [targetRoomCode, setTargetRoomCode] = useState<string>(activeRoomCode || '');
  const [targetUsername, setTargetUsername] = useState<string>('');
  const [userSearch, setUserSearch] = useState('');

  // Quick Broadcast states
  const [bcTitle, setBcTitle] = useState('');
  const [bcMessage, setBcMessage] = useState('');
  const [bcEffect, setBcEffect] = useState('sovereign-gold');
  const [bcSound, setBcSound] = useState<BroadcastSoundType>('royal-trumpet');
  const [bcDuration, setBcDuration] = useState(10);
  const [sendingBc, setSendingBc] = useState(false);
  const bcInputRef = useRef<HTMLTextAreaElement | null>(null);

  // Ban states
  const [banReason, setBanReason] = useState('');
  const [banning, setBanning] = useState(false);
  const banInputRef = useRef<HTMLTextAreaElement | null>(null);

  // Bless / Smite states
  const [divineMode, setDivineMode] = useState<'blessing' | 'smite'>('blessing');
  const [divineMessage, setDivineMessage] = useState('');
  const [blessingMinutes, setBlessingMinutes] = useState(10);
  const [sendingDivine, setSendingDivine] = useState(false);
  const divineInputRef = useRef<HTMLTextAreaElement | null>(null);

  // Divine Gift states
  const [giftType, setGiftType] = useState<'badge' | 'title'>('badge');
  const [giftBadgeFilename, setGiftBadgeFilename] = useState('');
  const [giftTitle, setGiftTitle] = useState('');
  const [giftTitleColor, setGiftTitleColor] = useState<CustomTitleColor>('gold');
  const [giftMessage, setGiftMessage] = useState('');
  const [sendingGift, setSendingGift] = useState(false);

  // Chaos & Soundboard
  const [sendingChaos, setSendingChaos] = useState(false);

  const showToast = useCallback((text: string, tone: 'ok' | 'err' = 'ok') => {
    setStatusToast({ text, tone });
    window.setTimeout(() => {
      setStatusToast((prev) => (prev?.text === text ? null : prev));
    }, 3400);
  }, []);

  const refreshOverview = useCallback(async () => {
    setLoadingOverview(true);
    const [overviewRes, usersRes, badgesList] = await Promise.all([
      fetchGodOnlineOverview(currentUser.username),
      fetchGodUsers(currentUser.username),
      fetchCustomBadgesList(false),
    ]);

    if (overviewRes.success) {
      setOnlineUsers(overviewRes.onlineUsers || []);
      setActiveRooms(overviewRes.rooms || []);
      if (!targetRoomCode && overviewRes.rooms?.length > 0) {
        setTargetRoomCode(overviewRes.rooms[0].code);
      }
    }
    if (usersRes.success && Array.isArray(usersRes.users)) {
      setAllUsers(usersRes.users);
    }
    setCustomBadges(badgesList);
    if (!giftBadgeFilename && badgesList.length > 0) {
      setGiftBadgeFilename(badgesList[0].filename);
    }
    setLoadingOverview(false);
  }, [currentUser.username, targetRoomCode, giftBadgeFilename]);

  useEffect(() => {
    if (activeRoomCode) {
      setTargetRoomCode(activeRoomCode);
    }
  }, [activeRoomCode]);

  useEffect(() => {
    if (!isOpen) return;
    refreshOverview();
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        refreshOverview();
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [isOpen, refreshOverview]);

  // Combine ALL registered users + live online status (excludes self; excludes GOD if actor is Moderator)
  const onlineMap = useMemo(() => {
    const map = new Map<string, OnlineUserSummary>();
    for (const ou of onlineUsers) {
      map.set(ou.username.toLowerCase(), ou);
    }
    return map;
  }, [onlineUsers]);

  const selectableUsers = useMemo(() => {
    const myKey = currentUser.username.toLowerCase();
    const combined = new Map<
      string,
      {
        username: string;
        displayName: string;
        isOnline: boolean;
        roomCode: string | null;
        isBanned: boolean;
        banReason?: string;
        isGod: boolean;
        isModerator: boolean;
        isVip: boolean;
      }
    >();

    for (const u of allUsers) {
      const k = u.username.toLowerCase();
      if (k === myKey) continue;
      if (!isGod && u.isGod) continue;
      const online = onlineMap.get(k);
      combined.set(k, {
        username: u.username,
        displayName: u.displayName || u.username,
        isOnline: Boolean(online),
        roomCode: online?.roomCode || null,
        isBanned: Boolean(u.isBanned),
        banReason: u.banReason,
        isGod: Boolean(u.isGod),
        isModerator: Boolean(u.isModerator),
        isVip: Boolean(u.isVip),
      });
    }

    for (const ou of onlineUsers) {
      const k = ou.username.toLowerCase();
      if (k === myKey || combined.has(k)) continue;
      if (!isGod && ou.isGod) continue;
      combined.set(k, {
        username: ou.username,
        displayName: ou.displayName || ou.username,
        isOnline: true,
        roomCode: ou.roomCode || null,
        isBanned: Boolean(ou.isBanned),
        isGod: Boolean(ou.isGod),
        isModerator: Boolean(ou.isModerator),
        isVip: Boolean(ou.isVip),
      });
    }

    const list = Array.from(combined.values());
    list.sort((a, b) => {
      if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
      if (a.isBanned !== b.isBanned) return a.isBanned ? 1 : -1;
      return a.displayName.localeCompare(b.displayName);
    });
    return list;
  }, [allUsers, onlineUsers, onlineMap, currentUser.username, isGod]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return selectableUsers;
    return selectableUsers.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q)
    );
  }, [selectableUsers, userSearch]);

  const selectedTargetInfo = useMemo(() => {
    if (!targetUsername) return null;
    return selectableUsers.find((u) => u.username.toLowerCase() === targetUsername.toLowerCase()) || null;
  }, [selectableUsers, targetUsername]);

  // Auto-select first user if none selected
  useEffect(() => {
    if (!targetUsername && selectableUsers.length > 0) {
      setTargetUsername(selectableUsers[0].username);
    }
  }, [targetUsername, selectableUsers]);

  // GPU-composited zero-lag drag handlers (0ms transition, 0 React re-renders per frame)
  const applyDragTransform = useCallback((dx: number, dy: number) => {
    const btn = triggerBtnRef.current;
    if (!btn) return;
    const d = dragRef.current;
    const clampedRight = Math.max(d.minRight, Math.min(d.maxRight, d.initialRight - dx));
    const clampedBottom = Math.max(d.minBottom, Math.min(d.maxBottom, d.initialBottom - dy));
    d.currentRight = clampedRight;
    d.currentBottom = clampedBottom;

    // Convert clamped right/bottom delta back to exact translate3d pixels
    const tx = d.initialRight - clampedRight;
    const ty = d.initialBottom - clampedBottom;
    btn.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    if (popupPanelRef.current) {
      popupPanelRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    }
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const btn = e.currentTarget;
    btn.setPointerCapture(e.pointerId);
    const btnWidth = btn.offsetWidth || 168;
    const btnHeight = btn.offsetHeight || 58;
    dragRef.current = {
      dragging: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      initialRight: pos.right,
      initialBottom: pos.bottom,
      currentRight: pos.right,
      currentBottom: pos.bottom,
      minRight: 10,
      maxRight: Math.max(10, window.innerWidth - btnWidth - 10),
      minBottom: 10,
      maxBottom: Math.max(10, window.innerHeight - btnHeight - 10),
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d.dragging) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
      d.moved = true;
    }
    if (dragRafRef.current !== null) {
      window.cancelAnimationFrame(dragRafRef.current);
    }
    dragRafRef.current = window.requestAnimationFrame(() => {
      dragRafRef.current = null;
      applyDragTransform(dx, dy);
    });
  };

  const finishDrag = (e: React.PointerEvent<HTMLButtonElement>, cancelled = false) => {
    const d = dragRef.current;
    if (!d.dragging) return;
    if (dragRafRef.current !== null) {
      window.cancelAnimationFrame(dragRafRef.current);
      dragRafRef.current = null;
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    const wasMoved = d.moved;
    d.dragging = false;
    setIsDragging(false);

    if (triggerBtnRef.current) {
      triggerBtnRef.current.style.transform = '';
    }
    if (popupPanelRef.current) {
      popupPanelRef.current.style.transform = '';
    }

    if (wasMoved) {
      const finalPos = { right: Math.round(d.currentRight), bottom: Math.round(d.currentBottom) };
      setPos(finalPos);
      try {
        localStorage.setItem(DOCK_POS_STORAGE_KEY, JSON.stringify(finalPos));
      } catch {
        // ignore
      }
    } else if (!cancelled) {
      setIsOpen((prev) => !prev);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => finishDrag(e, false);
  const handlePointerCancel = (e: React.PointerEvent<HTMLButtonElement>) => finishDrag(e, true);

  const insertTokenAtCursor = (
    ref: React.RefObject<HTMLTextAreaElement | null>,
    currentVal: string,
    setter: (v: string) => void,
    token: string
  ) => {
    const el = ref.current;
    if (!el) {
      setter(`${currentVal}${currentVal.endsWith(' ') || !currentVal ? '' : ' '}${token} `);
      return;
    }
    const start = el.selectionStart ?? currentVal.length;
    const end = el.selectionEnd ?? currentVal.length;
    const next = `${currentVal.slice(0, start)}${token} ${currentVal.slice(end)}`;
    setter(next);
    window.requestAnimationFrame(() => {
      el.focus({ preventScroll: true });
      const caret = start + token.length + 1;
      el.setSelectionRange(caret, caret);
    });
  };

  // Actions
  const handleToggleGhost = async () => {
    if (!perms.canGhostMode) return;
    const res = await godToggleGhostMode(currentUser.username, !currentUser.isGhostMode);
    if (res.success && res.user) {
      onUserUpdated(res.user);
      showToast(res.isGhostMode ? 'Ghost Mode aktif' : 'Ghost Mode nonaktif');
    } else {
      showToast(res.message || 'Gagal mengubah Ghost Mode', 'err');
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bcMessage.trim() || sendingBc) return;
    setSendingBc(true);
    const res = await sendGodBroadcast({
      actorUsername: currentUser.username,
      title: bcTitle.trim() || undefined,
      message: bcMessage.trim(),
      targetScope,
      targetRoomCode: targetScope === 'room' ? targetRoomCode : undefined,
      targetUsername: targetScope === 'user' ? targetUsername : undefined,
      textEffect: bcEffect,
      sound: bcSound,
      durationSeconds: bcDuration,
    });
    setSendingBc(false);
    if (res.success) {
      setBcMessage('');
      showToast('Broadcast terkirim');
    } else {
      showToast(res.message || 'Gagal mengirim broadcast', 'err');
    }
  };

  const handleTriggerSound = async (soundId: SoundboardType) => {
    if (sendingChaos) return;
    setSendingChaos(true);
    soundManager.playSoundboard(soundId);
    const res = await sendGodSoundboard({
      actorUsername: currentUser.username,
      sound: soundId,
      targetScope,
      targetRoomCode: targetScope === 'room' ? targetRoomCode : undefined,
      targetUsername: targetScope === 'user' ? targetUsername : undefined,
    });
    setSendingChaos(false);
    showToast(res.success ? `SFX ${soundId} dikirim` : res.message || 'Gagal memutar SFX', res.success ? 'ok' : 'err');
  };

  const handleTriggerTroll = async (effectType: TrollEffectType) => {
    if (sendingChaos) return;
    if (targetScope === 'user' && !targetUsername) {
      showToast('Pilih user target terlebih dahulu', 'err');
      return;
    }
    setSendingChaos(true);
    const res = await sendGodTroll({
      actorUsername: currentUser.username,
      effectType,
      targetScope,
      targetRoomCode: targetScope === 'room' ? targetRoomCode : undefined,
      targetUsername: targetScope === 'user' ? targetUsername : undefined,
    });
    setSendingChaos(false);
    showToast(res.success ? `Efek ${effectType} aktif` : res.message || 'Gagal memicu efek', res.success ? 'ok' : 'err');
  };

  const handleBanAction = async (shouldBan: boolean) => {
    if (!targetUsername || banning) {
      showToast('Pilih akun pengguna terlebih dahulu', 'err');
      return;
    }
    if (shouldBan && !banReason.trim()) {
      showToast('Masukkan alasan ban terlebih dahulu', 'err');
      return;
    }
    setBanning(true);
    const res = await godBanUser(
      currentUser.username,
      targetUsername,
      shouldBan,
      shouldBan ? banReason.trim() : undefined
    );
    setBanning(false);
    if (res.success) {
      if (shouldBan) setBanReason('');
      showToast(
        shouldBan
          ? `@${targetUsername} berhasil dibanned`
          : `Ban @${targetUsername} berhasil dicabut`
      );
      refreshOverview();
    } else {
      showToast(res.message || 'Gagal memproses status ban', 'err');
    }
  };

  const handleSendBlessSmite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sendingDivine) return;
    if (divineMode === 'smite' && !targetUsername) {
      showToast('Pilih user target untuk Smite', 'err');
      return;
    }
    setSendingDivine(true);
    const res = await sendGodBlessSmite({
      actorUsername: currentUser.username,
      mode: divineMode,
      targetScope: divineMode === 'smite' ? 'user' : targetScope,
      targetRoomCode: divineMode === 'blessing' && targetScope === 'room' ? targetRoomCode : undefined,
      targetUsername: divineMode === 'smite' || targetScope === 'user' ? targetUsername : undefined,
      message: divineMessage.trim() || undefined,
      durationMinutes: divineMode === 'blessing' ? blessingMinutes : undefined,
      sound: divineMode === 'smite' ? 'thunder' : 'royal-trumpet',
    });
    setSendingDivine(false);
    if (res.success) {
      setDivineMessage('');
      showToast(res.message || (divineMode === 'smite' ? 'Smite terkirim' : 'Blessing 2x aktif'));
    } else {
      showToast(res.message || 'Gagal menjalankan aksi', 'err');
    }
  };

  const handleSendGift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUsername || sendingGift) {
      showToast('Pilih user penerima terlebih dahulu', 'err');
      return;
    }
    if (giftType === 'badge' && !giftBadgeFilename) {
      showToast('Pilih badge terlebih dahulu', 'err');
      return;
    }
    if (giftType === 'title' && !giftTitle.trim()) {
      showToast('Masukkan teks gelar terlebih dahulu', 'err');
      return;
    }
    setSendingGift(true);
    const res = await sendGodDivineGift({
      actorUsername: currentUser.username,
      targetUsername,
      giftType,
      badgeFilename: giftType === 'badge' ? giftBadgeFilename : undefined,
      customTitle: giftType === 'title' ? giftTitle.trim() : undefined,
      customTitleColor: giftType === 'title' ? giftTitleColor : undefined,
      message: giftMessage.trim() || undefined,
    });
    setSendingGift(false);
    if (res.success) {
      setGiftTitle('');
      setGiftMessage('');
      showToast(`Hadiah dikirim ke @${targetUsername}`);
    } else {
      showToast(res.message || 'Gagal mengirim hadiah', 'err');
    }
  };

  const allTabs: { id: QuickTabId; label: string; iconSrc?: string; show: boolean }[] = [
    { id: 'spectate', label: 'Spectate', iconSrc: '/icons/spectate_eye.svg', show: perms.canSpectate },
    { id: 'broadcast', label: 'Broadcast', iconSrc: '/icons/royal_trumpet.svg', show: perms.canBroadcast },
    { id: 'chaos', label: 'Chaos & SFX', iconSrc: '/icons/chaos_glitch.svg', show: perms.canTroll || perms.canBroadcast },
    {
      id: 'moderate',
      label: 'Ban & Divine',
      iconSrc: '/icons/divine_gift.svg',
      show: perms.canBan || perms.canBlessSmite || isGod,
    },
  ];
  const tabs = allTabs.filter((t) => t.show);

  // Reusable compact searchable user picker (ALL registered users, not just online!)
  const renderUserPicker = (labelText = 'Pilih Akun Target') => (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-zinc-400">
        <span className="font-medium text-zinc-300">{labelText}</span>
        <span>
          {selectableUsers.length} akun · {onlineUsers.filter((u) => u.username.toLowerCase() !== currentUser.username.toLowerCase()).length} online
        </span>
      </div>

      <div className="relative">
        <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={userSearch}
          onChange={(e) => setUserSearch(e.target.value)}
          placeholder="Cari username atau nama..."
          className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#141720] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/25"
        />
      </div>

      <div className="max-h-36 overflow-y-auto rounded-lg border border-white/[0.08] bg-[#10121A] divide-y divide-white/[0.06] custom-scrollbar">
        {filteredUsers.length === 0 ? (
          <div className="py-4 px-3 text-center text-xs text-zinc-500">
            {loadingOverview ? 'Memuat daftar pengguna...' : 'Tidak ada akun lain ditemukan.'}
          </div>
        ) : (
          filteredUsers.map((u) => {
            const isSelected = targetUsername.toLowerCase() === u.username.toLowerCase();
            return (
              <button
                key={u.username}
                type="button"
                onClick={() => setTargetUsername(u.username)}
                className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors ${
                  isSelected
                    ? isGod
                      ? 'bg-[#E5B85B]/12 text-white'
                      : 'bg-sky-400/12 text-white'
                    : 'hover:bg-white/[0.04] text-zinc-300'
                }`}
              >
                <div className="min-w-0 flex items-center gap-2">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      u.isBanned ? 'bg-rose-500' : u.isOnline ? 'bg-emerald-400' : 'bg-zinc-600'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-medium truncate text-zinc-100">{u.displayName}</div>
                    <div className="text-[11px] text-zinc-500 truncate">
                      @{u.username}
                      {u.isBanned
                        ? ' · Dibanned'
                        : u.roomCode
                        ? ` · Room ${u.roomCode}`
                        : u.isOnline
                        ? ' · Online'
                        : ' · Offline'}
                    </div>
                  </div>
                </div>
                {isSelected && (
                  <Check className={`w-3.5 h-3.5 shrink-0 ${isGod ? 'text-[#E5B85B]' : 'text-sky-400'}`} />
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );

  // Scope bar for Broadcast & Chaos
  const renderScopeBar = () => (
    <div className="space-y-2 pb-3 border-b border-white/[0.08]">
      <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#141720] border border-white/[0.06]">
        {(['all', 'room', 'user'] as const).map((sc) => (
          <button
            key={sc}
            type="button"
            onClick={() => setTargetScope(sc)}
            className={`py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              targetScope === sc
                ? 'bg-white/[0.12] text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {sc === 'all' ? 'Semua User' : sc === 'room' ? 'Per Room' : '1 User'}
          </button>
        ))}
      </div>

      {targetScope === 'room' && (
        <select
          value={targetRoomCode}
          onChange={(e) => setTargetRoomCode(e.target.value)}
          className="w-full px-3 py-2 rounded-lg bg-[#141720] border border-white/10 text-xs text-white focus:outline-none focus:border-white/25"
        >
          {activeRooms.length === 0 ? (
            <option value="">Belum ada room aktif</option>
          ) : (
            activeRooms.map((r) => (
              <option key={r.code} value={r.code}>
                [{r.code}] {r.name} · {r.playerCount} pemain
              </option>
            ))
          )}
        </select>
      )}

      {targetScope === 'user' && renderUserPicker('Target User')}
    </div>
  );

  const activeGodDockCfg = useMemo(
    () => (isGod ? getGodStyleConfig(resolvePrimaryGodStyle(currentUser)) : null),
    [isGod, currentUser]
  );

  return (
    <>
      {/* Pure Floating Glowing Emblem Toggle — Zero Box Container, 120 FPS GPU Drag */}
      <button
        ref={triggerBtnRef}
        type="button"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        style={{
          position: 'fixed',
          right: `${pos.right}px`,
          bottom: `${pos.bottom}px`,
          zIndex: 90,
          touchAction: 'none',
          willChange: 'transform',
        }}
        aria-label={isGod ? 'Buka GOD Command Panel' : 'Buka Moderator Panel'}
        title={`${isGod ? 'GOD Command' : 'Mod Panel'}${currentUser.isGhostMode ? ' (Ghost Aktif)' : ''} · Klik buka · Geser pindah posisi`}
        className={`group relative flex items-center justify-center p-1 bg-transparent border-0 outline-none select-none cursor-grab active:cursor-grabbing ${
          isDragging ? 'transition-none' : 'transition-transform duration-150'
        }`}
      >
        {isGod && activeGodDockCfg ? (
          <FloatingGodSigil
            styleId={activeGodDockCfg.id}
            primary={activeGodDockCfg.swatchPrimary}
            secondary={activeGodDockCfg.swatchSecondary}
            highlight={activeGodDockCfg.swatchHighlight}
            isObsidian={activeGodDockCfg.id === 'obsidian-black'}
            isOpen={isOpen}
            isGhost={Boolean(currentUser.isGhostMode)}
          />
        ) : (
          <FloatingModSigil isOpen={isOpen} isGhost={Boolean(currentUser.isGhostMode)} />
        )}
      </button>

      {/* Minimalist Obsidian Command Pop-up */}
      {isOpen && (
        <div
          ref={popupPanelRef}
          style={{
            position: 'fixed',
            right: `${Math.min(Math.max(12, pos.right), Math.max(12, window.innerWidth - 452))}px`,
            bottom: `${Math.min(pos.bottom + 74, Math.max(16, window.innerHeight - 560))}px`,
            zIndex: 89,
            contain: 'layout style paint',
            willChange: 'transform',
          }}
          className="w-[calc(100vw-24px)] max-w-[440px] max-h-[82vh] flex flex-col rounded-2xl bg-[#0B0D12] border border-white/12 shadow-[0_20px_50px_rgba(0,0,0,0.8)] overflow-hidden text-zinc-100"
        >
          {/* Header */}
          <div className="px-4 py-3.5 border-b border-white/[0.08] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                  isGod
                    ? 'bg-[#E5B85B]/10 border-[#E5B85B]/25 text-[#E5B85B]'
                    : 'bg-sky-400/10 border-sky-400/25 text-sky-400'
                }`}
              >
                {isGod ? (
                  <MinimalCrownIcon className="w-4 h-4" />
                ) : (
                  <img src="/icons/mod_shield.svg" alt="Mod" className="w-4 h-4 object-contain" />
                )}
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-white truncate">
                  {isGod ? 'GOD Command' : 'Moderator Panel'}
                </h3>
                <p className="text-[11px] text-zinc-400 truncate">
                  {onlineUsers.length} online · {activeRooms.length} room aktif · {allUsers.length} total akun
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {perms.canGhostMode && (
                <button
                  type="button"
                  onClick={handleToggleGhost}
                  title={currentUser.isGhostMode ? 'Nonaktifkan Ghost Mode' : 'Aktifkan Ghost Mode'}
                  className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                    currentUser.isGhostMode
                      ? 'bg-violet-500/15 border-violet-400/40 text-violet-200'
                      : 'bg-transparent border-white/10 text-zinc-400 hover:text-zinc-200 hover:border-white/20'
                  }`}
                >
                  <img src="/icons/ghost_cloak.svg" alt="Ghost" className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Ghost</span>
                </button>
              )}

              {(isGod || perms.canBan) && (
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onOpenFullAdminModal();
                  }}
                  title="Buka Manajemen Akun Lengkap"
                  className="w-8 h-8 rounded-lg border border-white/10 hover:border-white/20 text-zinc-400 hover:text-white flex items-center justify-center transition-colors"
                >
                  <Sliders className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={refreshOverview}
                title="Segarkan data"
                className="w-8 h-8 rounded-lg border border-white/10 hover:border-white/20 text-zinc-400 hover:text-white flex items-center justify-center transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Tutup"
                className="w-8 h-8 rounded-lg border border-white/10 hover:border-white/20 text-zinc-400 hover:text-white flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Segmented Tabs */}
          <div className="px-3 py-2 border-b border-white/[0.08] flex items-center gap-1 bg-[#0E1017]">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 h-9 px-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white/[0.11] text-white'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
                  }`}
                >
                  {tab.iconSrc && (
                    <img src={tab.iconSrc} alt="" className="w-3.5 h-3.5 shrink-0 opacity-90" />
                  )}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Inline Toast */}
          {statusToast && (
            <div
              className={`px-4 py-2 text-xs font-medium border-b flex items-center justify-between ${
                statusToast.tone === 'ok'
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/20 text-rose-300'
              }`}
            >
              <span>{statusToast.text}</span>
              <button
                type="button"
                onClick={() => setStatusToast(null)}
                className="text-current opacity-70 hover:opacity-100"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Scrollable Tab Content */}
          <div className="p-4 overflow-y-auto space-y-4 custom-scrollbar">
            {/* ==================== TAB 1: SPECTATE ==================== */}
            {activeTab === 'spectate' && perms.canSpectate && (
              <div className="space-y-4">
                {/* Silent Spectate Toggle */}
                <div className="flex items-center justify-between gap-3 py-2 border-b border-white/[0.08]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img src="/icons/ghost_cloak.svg" alt="" className="w-4 h-4 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-zinc-100">Silent Spectate</div>
                      <div className="text-[11px] text-zinc-500">Masuk arena tanpa notifikasi ke pemain</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleSilent}
                    className={`w-10 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
                      silentSpectate ? 'bg-violet-500' : 'bg-zinc-700'
                    }`}
                    aria-label="Toggle Silent Spectate"
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white transition-transform ${
                        silentSpectate ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Active PvP Rooms List */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span className="font-medium text-zinc-300">Room PvP Aktif</span>
                    <span>{activeRooms.length} arena</span>
                  </div>

                  {activeRooms.length === 0 ? (
                    <div className="py-6 text-center rounded-xl border border-white/[0.06] bg-[#10121A] text-xs text-zinc-500">
                      Belum ada room PvP yang sedang berjalan.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {activeRooms.map((room) => (
                        <div
                          key={room.code}
                          className="p-3 rounded-xl bg-[#12151E] border border-white/[0.08] flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">
                              {room.name}
                            </div>
                            <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                              {room.code} · {room.playerCount} pemain · {room.status === 'in_game' ? 'Sedang Main' : 'Lobby'}
                              {room.isTimeFrozen ? ' · Frozen' : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (triggerSpectate) {
                                triggerSpectate(room.code);
                                setIsOpen(false);
                              }
                            }}
                            className="h-9 px-3 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-xs font-medium text-white inline-flex items-center gap-1.5 shrink-0 transition-colors"
                          >
                            <img src="/icons/spectate_eye.svg" alt="" className="w-3.5 h-3.5" />
                            <span>Tonton</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==================== TAB 2: BROADCAST ==================== */}
            {activeTab === 'broadcast' && perms.canBroadcast && (
              <form onSubmit={handleSendBroadcast} className="space-y-3.5">
                {renderScopeBar()}

                <div className="space-y-2">
                  <input
                    type="text"
                    value={bcTitle}
                    onChange={(e) => setBcTitle(e.target.value)}
                    placeholder="Judul pengumuman (opsional)"
                    className="w-full px-3 py-2 rounded-lg bg-[#141720] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/25"
                  />
                  <textarea
                    ref={bcInputRef}
                    rows={3}
                    value={bcMessage}
                    onChange={(e) => setBcMessage(e.target.value)}
                    placeholder="Tulis pesan broadcast... klik custom badge di bawah untuk menyisipkan emoji."
                    className="w-full px-3 py-2 rounded-lg bg-[#141720] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/25 resize-none"
                  />
                </div>

                <CustomBadgeEmojiPicker
                  compact
                  label="Custom Badge Emoji"
                  previewText={bcMessage}
                  onSelectBadgeToken={(token) =>
                    insertTokenAtCursor(bcInputRef, bcMessage, setBcMessage, token)
                  }
                />

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={bcEffect}
                    onChange={(e) => setBcEffect(e.target.value)}
                    className="px-2.5 py-2 rounded-lg bg-[#141720] border border-white/10 text-xs text-zinc-200 focus:outline-none"
                  >
                    {BROADCAST_TEXT_EFFECTS.map((ef) => (
                      <option key={ef.id} value={ef.id}>
                        {ef.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={bcSound}
                    onChange={(e) => setBcSound(e.target.value as BroadcastSoundType)}
                    className="px-2.5 py-2 rounded-lg bg-[#141720] border border-white/10 text-xs text-zinc-200 focus:outline-none"
                  >
                    {BROADCAST_SOUNDS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span>Durasi tampil</span>
                  <div className="flex items-center gap-1">
                    {[6, 10, 15, 20].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setBcDuration(sec)}
                        className={`px-2 py-1 rounded-md text-xs transition-colors ${
                          bcDuration === sec
                            ? 'bg-white/[0.12] text-white'
                            : 'text-zinc-500 hover:text-zinc-300'
                        }`}
                      >
                        {sec}d
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={sendingBc || !bcMessage.trim()}
                  className={`w-full h-10 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-40 ${
                    isGod
                      ? 'bg-[#E5B85B] hover:bg-[#ecc573] text-[#0B0D12]'
                      : 'bg-sky-400 hover:bg-sky-300 text-[#0B0D12]'
                  }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sendingBc ? 'Mengirim...' : 'Kirim Broadcast'}</span>
                </button>
              </form>
            )}

            {/* ==================== TAB 3: CHAOS & SOUNDBOARD ==================== */}
            {activeTab === 'chaos' && (perms.canTroll || perms.canBroadcast) && (
              <div className="space-y-4">
                {renderScopeBar()}

                {/* Soundboard */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                    <Volume2 className="w-3.5 h-3.5 text-zinc-400" />
                    <span>Live Soundboard</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {SOUNDBOARD_ITEMS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        disabled={sendingChaos}
                        onClick={() => handleTriggerSound(item.id)}
                        className="h-10 px-2 rounded-lg bg-[#141720] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-medium text-zinc-200 inline-flex items-center justify-center gap-1.5 transition-colors active:scale-95"
                      >
                        <img src={item.icon} alt="" className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Chaos / Troll Controls */}
                {perms.canTroll && (
                  <div className="space-y-2 pt-3 border-t border-white/[0.08]">
                    <div className="text-xs font-medium text-zinc-300">Efek Chaos / Troll</div>
                    <div className="grid grid-cols-2 gap-2">
                      {TROLL_ITEMS.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          disabled={sendingChaos}
                          onClick={() => handleTriggerTroll(t.id)}
                          className="p-3 rounded-xl bg-[#141720] hover:bg-white/[0.08] border border-white/[0.08] text-left transition-colors active:scale-[0.98]"
                        >
                          <div className="flex items-center gap-2">
                            <img src={t.icon} alt="" className="w-4 h-4 shrink-0" />
                            <span className="text-xs font-medium text-white truncate">{t.label}</span>
                          </div>
                          <p className="text-[11px] text-zinc-500 mt-1">{t.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ==================== TAB 4: BAN, BLESS/SMITE & GIFT ==================== */}
            {activeTab === 'moderate' && (perms.canBan || perms.canBlessSmite || isGod) && (
              <div className="space-y-4">
                {/* Sub-mode switcher */}
                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#141720] border border-white/[0.06]">
                  {perms.canBan && (
                    <button
                      type="button"
                      onClick={() => setModerateSubTab('ban')}
                      className={`py-1.5 rounded-md text-xs font-medium transition-colors ${
                        moderateSubTab === 'ban'
                          ? 'bg-rose-500/20 text-rose-200'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Ban / Unban
                    </button>
                  )}
                  {perms.canBlessSmite && (
                    <button
                      type="button"
                      onClick={() => setModerateSubTab('bless-smite')}
                      className={`py-1.5 rounded-md text-xs font-medium transition-colors ${
                        moderateSubTab === 'bless-smite'
                          ? 'bg-white/[0.12] text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Bless / Smite
                    </button>
                  )}
                  {isGod && (
                    <button
                      type="button"
                      onClick={() => setModerateSubTab('gift')}
                      className={`py-1.5 rounded-md text-xs font-medium transition-colors ${
                        moderateSubTab === 'gift'
                          ? 'bg-white/[0.12] text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Divine Gift
                    </button>
                  )}
                </div>

                {/* Shared ALL-USER searchable list */}
                {renderUserPicker('Pilih Akun (Semua Pengguna Terdaftar)')}

                {/* --- SUB-TAB: BAN / UNBAN --- */}
                {moderateSubTab === 'ban' && perms.canBan && (
                  <div className="space-y-3 pt-2 border-t border-white/[0.08]">
                    {selectedTargetInfo?.isBanned ? (
                      <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-rose-200">
                            @{selectedTargetInfo.username} sedang Dibanned
                          </span>
                        </div>
                        {selectedTargetInfo.banReason && (
                          <div className="text-xs text-zinc-200 bg-[#0B0D12]/80 rounded-lg p-2.5 border border-white/[0.06]">
                            <RichGodText text={selectedTargetInfo.banReason} />
                          </div>
                        )}
                        <button
                          type="button"
                          disabled={banning}
                          onClick={() => handleBanAction(false)}
                          className="w-full h-10 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#0B0D12] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>{banning ? 'Memproses...' : `Cabut Ban @${selectedTargetInfo.username}`}</span>
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-zinc-300 block">
                            Alasan Ban {selectedTargetInfo ? `untuk @${selectedTargetInfo.username}` : ''}
                          </label>
                          <textarea
                            ref={banInputRef}
                            rows={2}
                            value={banReason}
                            onChange={(e) => setBanReason(e.target.value)}
                            placeholder="Tulis alasan ban... sisipkan custom badge emoji di bawah."
                            className="w-full px-3 py-2 rounded-lg bg-[#141720] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-rose-400/50 resize-none"
                          />
                        </div>

                        <CustomBadgeEmojiPicker
                          compact
                          label="Custom Badge Emoji untuk Alasan Ban"
                          previewText={banReason}
                          onSelectBadgeToken={(token) =>
                            insertTokenAtCursor(banInputRef, banReason, setBanReason, token)
                          }
                        />

                        <button
                          type="button"
                          disabled={banning || !targetUsername || !banReason.trim()}
                          onClick={() => handleBanAction(true)}
                          className="w-full h-10 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                        >
                          <ShieldBan className="w-4 h-4" />
                          <span>
                            {banning
                              ? 'Memproses Ban...'
                              : targetUsername
                              ? `Ban @${targetUsername}`
                              : 'Pilih User Terlebih Dahulu'}
                          </span>
                        </button>
                      </>
                    )}
                  </div>
                )}

                {/* --- SUB-TAB: BLESSING & SMITE --- */}
                {moderateSubTab === 'bless-smite' && perms.canBlessSmite && (
                  <form onSubmit={handleSendBlessSmite} className="space-y-3 pt-2 border-t border-white/[0.08]">
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDivineMode('blessing')}
                        className={`h-9 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                          divineMode === 'blessing'
                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                            : 'bg-[#141720] border-white/[0.08] text-zinc-400'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Blessing 2x</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDivineMode('smite')}
                        className={`h-9 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                          divineMode === 'smite'
                            ? 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                            : 'bg-[#141720] border-white/[0.08] text-zinc-400'
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>Smite (Petir)</span>
                      </button>
                    </div>

                    {divineMode === 'blessing' && (
                      <div className="flex items-center justify-between text-xs text-zinc-400">
                        <span>Durasi 2x Poin</span>
                        <div className="flex items-center gap-1">
                          {[5, 10, 15, 30].map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setBlessingMinutes(m)}
                              className={`px-2 py-1 rounded-md text-xs ${
                                blessingMinutes === m
                                  ? 'bg-white/[0.12] text-white'
                                  : 'text-zinc-500 hover:text-zinc-300'
                              }`}
                            >
                              {m}m
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <textarea
                      ref={divineInputRef}
                      rows={2}
                      value={divineMessage}
                      onChange={(e) => setDivineMessage(e.target.value)}
                      placeholder={
                        divineMode === 'smite'
                          ? 'Pesan peringatan petir (opsional)...'
                          : 'Pesan berkah 2x poin (opsional)...'
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#141720] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/25 resize-none"
                    />

                    <CustomBadgeEmojiPicker
                      compact
                      label="Custom Badge Emoji"
                      previewText={divineMessage}
                      onSelectBadgeToken={(token) =>
                        insertTokenAtCursor(divineInputRef, divineMessage, setDivineMessage, token)
                      }
                    />

                    <button
                      type="submit"
                      disabled={sendingDivine || (divineMode === 'smite' && !targetUsername)}
                      className={`w-full h-10 rounded-lg text-xs font-semibold transition-colors disabled:opacity-40 ${
                        divineMode === 'smite'
                          ? 'bg-rose-600 hover:bg-rose-500 text-white'
                          : 'bg-emerald-500 hover:bg-emerald-400 text-[#0B0D12]'
                      }`}
                    >
                      {sendingDivine
                        ? 'Mengirim...'
                        : divineMode === 'smite'
                        ? `Kirim Smite ke @${targetUsername || '...'}`
                        : `Aktifkan Blessing 2x (${blessingMinutes} menit)`}
                    </button>
                  </form>
                )}

                {/* --- SUB-TAB: DIVINE GIFT --- */}
                {moderateSubTab === 'gift' && isGod && (
                  <form onSubmit={handleSendGift} className="space-y-3 pt-2 border-t border-white/[0.08]">
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setGiftType('badge')}
                        className={`h-9 rounded-lg border text-xs font-medium ${
                          giftType === 'badge'
                            ? 'bg-white/[0.12] border-white/20 text-white'
                            : 'bg-[#141720] border-white/[0.08] text-zinc-400'
                        }`}
                      >
                        Hadiah Badge
                      </button>
                      <button
                        type="button"
                        onClick={() => setGiftType('title')}
                        className={`h-9 rounded-lg border text-xs font-medium ${
                          giftType === 'title'
                            ? 'bg-white/[0.12] border-white/20 text-white'
                            : 'bg-[#141720] border-white/[0.08] text-zinc-400'
                        }`}
                      >
                        Hadiah Gelar
                      </button>
                    </div>

                    {giftType === 'badge' ? (
                      <div className="grid grid-cols-6 gap-1.5 max-h-28 overflow-y-auto p-2 rounded-lg bg-[#10121A] border border-white/[0.08]">
                        {customBadges.map((b) => (
                          <button
                            key={b.filename}
                            type="button"
                            onClick={() => setGiftBadgeFilename(b.filename)}
                            className={`p-1.5 rounded-lg border flex items-center justify-center transition-colors ${
                              giftBadgeFilename === b.filename
                                ? 'bg-[#E5B85B]/15 border-[#E5B85B]/60'
                                : 'bg-[#141720] border-white/[0.06] hover:border-white/20'
                            }`}
                          >
                            <img src={b.url} alt={b.filename} className="w-6 h-6 object-contain" />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={giftTitle}
                          onChange={(e) => setGiftTitle(e.target.value)}
                          placeholder="Teks gelar eksklusif (mis. Sang Juara)"
                          className="w-full px-3 py-2 rounded-lg bg-[#141720] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none"
                        />
                        <select
                          value={giftTitleColor}
                          onChange={(e) => setGiftTitleColor(e.target.value as CustomTitleColor)}
                          className="w-full px-3 py-2 rounded-lg bg-[#141720] border border-white/10 text-xs text-zinc-200 focus:outline-none"
                        >
                          {Object.values(CUSTOM_TITLE_COLOR_PRESETS).map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <input
                      type="text"
                      value={giftMessage}
                      onChange={(e) => setGiftMessage(e.target.value)}
                      placeholder="Catatan hadiah (opsional)"
                      className="w-full px-3 py-2 rounded-lg bg-[#141720] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none"
                    />

                    <button
                      type="submit"
                      disabled={sendingGift || !targetUsername}
                      className="w-full h-10 rounded-lg bg-[#E5B85B] hover:bg-[#ecc573] disabled:opacity-40 text-[#0B0D12] text-xs font-semibold transition-colors"
                    >
                      {sendingGift ? 'Mengirim Hadiah...' : `Kirim Hadiah ke @${targetUsername || '...'}`}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
