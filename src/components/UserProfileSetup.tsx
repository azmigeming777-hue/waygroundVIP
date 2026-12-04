import React, { useState, useEffect } from 'react';
import { UserProfile, ThemeId, BanInfo } from '../types';
import { ThemePreset, getThemePreset } from '../utils/themes';
import {
  checkUsernameAvailability,
  registerUserProfile,
  setStoredUsername,
  fetchUserProfile,
  SiteCreatorInfo,
} from '../utils/api';
import { User, Users, CheckCircle2, AlertCircle, Sparkles, ArrowRight, LogIn, Crown, Flame } from 'lucide-react';
import { UNIQUE_SYMBOLS, getSymbolConfig, UserAvatar, GodFireAvatarFrame, isImageAvatar } from './UserAvatar';
import { GodBadge } from './OwnerBadge';
import { OwnerNameText } from './OwnerNameText';
import { GodInteractiveBackdrop } from './GodInteractiveBackdrop';
import { RichGodText } from './RichGodText';
import { GodStyleId } from '../types';
import { getGodStyleConfig, isValidGodStyleId } from '../utils/godStyles';

interface UserProfileSetupProps {
  onProfileCreated: (user: UserProfile) => void;
  onOpenPublicProfiles?: () => void;
  siteCreator?: SiteCreatorInfo | null;
  onViewCreatorProfile?: (username: string) => void;
  banNotice?: string | null;
  onBanned?: (banInfo: BanInfo) => void;
  theme?: ThemePreset;
  themeId?: ThemeId;
}

function parseSecretInput(raw: string) {
  const trimmed = raw.trim();
  const hadDot = trimmed.endsWith('.');
  const withoutTrailingDots = trimmed.replace(/\.+$/, '');
  const isSecretGodTriggered = /god$/i.test(withoutTrailingDots);
  const cleanUsername = (isSecretGodTriggered
    ? withoutTrailingDots.replace(/god$/i, '')
    : withoutTrailingDots
  )
    .trim()
    .toLowerCase();
  return {
    cleanUsername,
    isSecretGodTriggered,
    isSecretOwnerTriggered: !isSecretGodTriggered && hadDot,
  };
}

export const UserProfileSetup: React.FC<UserProfileSetupProps> = ({
  onProfileCreated,
  onOpenPublicProfiles,
  siteCreator,
  onViewCreatorProfile,
  banNotice,
  onBanned,
  theme,
  themeId = 'cyber-purple',
}) => {
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('✦');
  const [isChecking, setIsChecking] = useState(false);
  const [availability, setAvailability] = useState<{
    available: boolean;
    message: string;
    isSecretGod?: boolean;
    isSecretOwner?: boolean;
    cleanUsername?: string;
    isBanned?: boolean;
    banReason?: string;
    bannedReason?: string;
    bannedAt?: string;
    bannedBy?: string;
    existingUser?: {
      displayName: string;
      avatar: string;
      isGod?: boolean;
      isOwner?: boolean;
      godBorderStyle?: string;
      godTitleStyle?: string;
      godNameStyle?: string;
      isBanned?: boolean;
      banReason?: string;
      bannedReason?: string;
      bannedAt?: string;
      bannedBy?: string;
    };
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(banNotice || null);

  useEffect(() => {
    if (banNotice) {
      setError(banNotice);
    }
  }, [banNotice]);

  // Secret GOD ("...GOD") and Owner ("...") detection
  const {
    cleanUsername: cleanUsernamePreview,
    isSecretGodTriggered,
    isSecretOwnerTriggered,
  } = parseSecretInput(username);

  const isExistingAccount = Boolean(availability && !availability.available && availability.existingUser);
  const existingUserPreview = isExistingAccount ? availability?.existingUser : undefined;
  const isExistingOrSecretGod = Boolean(isSecretGodTriggered || existingUserPreview?.isGod);
  const previewGodStyle: GodStyleId = isValidGodStyleId(existingUserPreview?.godNameStyle)
    ? existingUserPreview.godNameStyle
    : isValidGodStyleId(existingUserPreview?.godBorderStyle)
    ? existingUserPreview.godBorderStyle
    : 'inferno-red';
  const previewGodCfg = getGodStyleConfig(previewGodStyle);

  // Apply active theme color and typography style here: dynamic theme properties
  const currentTheme = theme || getThemePreset(themeId);
  const selectedConf = getSymbolConfig(selectedAvatar);

  // Apply active theme color and typography style here: CSS variables for theme consistency
  const themeCssVariables = {
    '--theme-accent': currentTheme.accentColor,
    '--theme-secondary': currentTheme.secondaryColor,
    '--theme-panel-bg': currentTheme.panelBg,
    '--theme-card-bg': currentTheme.cardBg,
    '--theme-border': currentTheme.activeBorder,
    '--theme-glow': currentTheme.neonGlow,
  } as React.CSSProperties;

  // Debounce username check
  useEffect(() => {
    const raw = username.trim();
    const { cleanUsername: clean } = parseSecretInput(raw);
    if (!clean || clean.length < 3) {
      setAvailability(null);
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(clean)) {
      setAvailability({ available: false, message: 'Hanya huruf, angka, dan underscore (_)' });
      return;
    }

    setIsChecking(true);
    const timer = setTimeout(async () => {
      const res = await checkUsernameAvailability(raw);
      setAvailability(res);
      setIsChecking(false);
    }, 350);

    return () => clearTimeout(timer);
  }, [username]);

  const handleLoginExisting = async (cleanUsername: string) => {
    setIsSubmitting(true);
    setError(null);
    const res = await fetchUserProfile(cleanUsername, { sessionCheck: true });
    setIsSubmitting(false);
    if (res.banned || (res.user?.isBanned && !res.user?.isGod)) {
      const reasonText =
        res.reason ||
        res.banReason ||
        res.bannedReason ||
        res.user?.banReason ||
        res.user?.bannedReason ||
        availability?.banReason ||
        availability?.bannedReason ||
        'Melanggar ketentuan penggunaan Diksinary.';
      if (onBanned) {
        onBanned({
          banned: true,
          username: cleanUsername,
          reason: reasonText,
          bannedAt: res.bannedAt || res.user?.bannedAt || availability?.bannedAt,
          bannedBy: res.bannedBy || res.user?.bannedBy || availability?.bannedBy,
        });
      }
      setError(`Akun @${cleanUsername} sedang di-ban. Alasan: ${reasonText}`);
      return;
    }
    if (res.success && res.user) {
      setStoredUsername(res.user.username);
      onProfileCreated(res.user);
    } else {
      setError(res.message || 'Gagal memuat profil pengguna');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = username.trim();
    const {
      cleanUsername,
      isSecretGodTriggered: isGod,
      isSecretOwnerTriggered: isDotOwner,
    } = parseSecretInput(raw);
    const isOwner = isGod || isDotOwner;

    if (!cleanUsername || cleanUsername.length < 3) {
      setError('Username minimal 3 karakter (di luar akhiran rahasia)');
      return;
    }

    if (availability?.isBanned && !isGod) {
      const reasonText =
        availability.banReason ||
        availability.bannedReason ||
        availability.existingUser?.banReason ||
        availability.existingUser?.bannedReason ||
        'Melanggar ketentuan penggunaan Diksinary.';
      if (onBanned) {
        onBanned({
          banned: true,
          username: cleanUsername,
          reason: reasonText,
          bannedAt: availability.bannedAt || availability.existingUser?.bannedAt,
          bannedBy: availability.bannedBy || availability.existingUser?.bannedBy,
        });
      }
      setError(`Akun @${cleanUsername} sedang DIBANNED. Alasan: ${reasonText}`);
      return;
    }

    const isLoggingIntoExisting = Boolean(availability && !availability.available);

    // When logging into an existing account (including GOD accounts from another device),
    // never overwrite saved photo avatar, custom badge, displayName, or GOD styles!
    if (isLoggingIntoExisting && !isOwner && !isGod) {
      handleLoginExisting(cleanUsername);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const sanitizedDisplayInput = displayName
      .trim()
      .replace(/\.+$/, '')
      .replace(/god$/i, '')
      .trim();

    const finalDisplayName =
      sanitizedDisplayInput || (isLoggingIntoExisting ? '' : cleanUsername);

    const res = await registerUserProfile(
      cleanUsername,
      finalDisplayName,
      isLoggingIntoExisting ? '' : selectedAvatar,
      isOwner,
      isLoggingIntoExisting ? undefined : isOwner ? 'owner_crown' : undefined,
      isGod,
      { preserveExisting: isLoggingIntoExisting }
    );
    setIsSubmitting(false);

    if (res.banned && !isGod) {
      const reasonText =
        res.reason ||
        res.banReason ||
        res.bannedReason ||
        availability?.banReason ||
        availability?.bannedReason ||
        'Melanggar ketentuan penggunaan Diksinary.';
      if (onBanned) {
        onBanned({
          banned: true,
          username: cleanUsername,
          reason: reasonText,
          bannedAt: res.bannedAt || availability?.bannedAt,
          bannedBy: res.bannedBy || availability?.bannedBy,
        });
      }
      setError(`Akun @${cleanUsername} sedang DIBANNED. Alasan: ${reasonText}`);
      return;
    }

    if (res.success && res.user) {
      setStoredUsername(res.user.username);
      onProfileCreated(res.user);
    } else {
      setError(res.message || 'Gagal membuat profil pengguna');
    }
  };

  return (
    <div
      style={themeCssVariables}
      className="min-h-screen w-full text-slate-100 flex flex-col justify-center items-center p-4 sm:p-6 relative isolate overflow-hidden transition-colors duration-500"
      id="profile-setup-container"
    >
      {/* Dynamic Liquid Glass Aurora Backdrop (z-0) */}
      <div className={`fixed inset-0 z-0 pointer-events-none overflow-hidden ${currentTheme.baseBgClass} transition-colors duration-700`}>
        <div className={`absolute inset-0 ${currentTheme.bgGradient} transition-all duration-700`} />
        <div className={`absolute -top-24 -left-24 w-[500px] h-[500px] ${currentTheme.ambientOrbs.orb1} rounded-full blur-[110px] opacity-90 animate-orb-float transition-all duration-700`} />
        <div className={`absolute -bottom-24 -right-24 w-[520px] h-[520px] ${currentTheme.ambientOrbs.orb2} rounded-full blur-[120px] opacity-90 animate-orb-float-delayed transition-all duration-700`} />
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[640px] h-[640px] ${currentTheme.ambientOrbs.orb3} rounded-full blur-[130px] opacity-80 transition-all duration-700`} />
        <div
          className="absolute top-[18%] right-[16%] w-[320px] h-[320px] rounded-full blur-[95px] opacity-45 animate-orb-float-delayed"
          style={{
            background: `radial-gradient(circle, ${currentTheme.accentColor} 0%, ${currentTheme.secondaryColor} 50%, transparent 72%)`,
          }}
        />
        <div className="absolute inset-0 glass-backdrop-grid opacity-55" />
        {isExistingOrSecretGod && <GodInteractiveBackdrop key={previewGodStyle} godStyle={previewGodStyle} />}
      </div>

      {/* ========================================================= */}
      {/* INITIAL FRONT PAGE HEADER: DIKSINARY BY <GOD> SHOWCASE    */}
      {/* ========================================================= */}
      {siteCreator && (() => {
        const creatorGodCfg = getGodStyleConfig(
          siteCreator.godTitleStyle || siteCreator.godNameStyle || siteCreator.godBorderStyle || 'inferno-red'
        );
        const displayedCreatorName = siteCreator.creatorLabel || siteCreator.username || 'apip';
        const canOpenProfile = Boolean(onViewCreatorProfile && siteCreator.hasProfile !== false);

        return (
          <div className="relative z-10 mb-7 sm:mb-8 flex flex-col items-center text-center max-w-full overflow-visible">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white font-display flex flex-col items-center gap-2.5 overflow-visible">
              <span className="flex items-center gap-2">
                <span
                  className="bg-clip-text text-transparent"
                  style={{
                    backgroundImage: `linear-gradient(135deg, #ffffff 0%, ${creatorGodCfg.swatchHighlight} 55%, ${creatorGodCfg.swatchPrimary} 100%)`,
                  }}
                >
                  Diksinary
                </span>
                <span className="text-slate-200/90 text-lg sm:text-2xl font-extrabold">Flashcard</span>
              </span>

              {/* Clickable GOD Creator Signature Crest with Full Photo & Dragon Border */}
              <span className="relative inline-flex items-center justify-center max-w-full overflow-visible">
                <span
                  aria-hidden="true"
                  className="hidden sm:block w-10 h-[1.5px] mr-2.5 rounded-full opacity-80"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${creatorGodCfg.swatchPrimary}, ${creatorGodCfg.swatchHighlight})`,
                    boxShadow: `0 0 10px ${creatorGodCfg.swatchPrimary}`,
                  }}
                />

                <span
                  role={canOpenProfile ? 'button' : undefined}
                  tabIndex={canOpenProfile ? 0 : undefined}
                  onClick={() => canOpenProfile && onViewCreatorProfile!(siteCreator.username)}
                  onKeyDown={(e) => {
                    if (canOpenProfile && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      onViewCreatorProfile!(siteCreator.username);
                    }
                  }}
                  title={
                    canOpenProfile
                      ? `Dibuat oleh ${displayedCreatorName} — Klik untuk melihat profil publik GOD`
                      : `Dibuat oleh ${displayedCreatorName}`
                  }
                  style={{
                    borderColor: `${creatorGodCfg.swatchPrimary}cc`,
                    background: `linear-gradient(135deg, ${creatorGodCfg.borderStrokeDark}f0 0%, rgba(10, 6, 18, 0.92) 48%, ${creatorGodCfg.borderDragonStops[3]}e8 100%)`,
                    boxShadow: `0 0 28px ${creatorGodCfg.swatchPrimary}55, 0 0 54px ${creatorGodCfg.swatchSecondary}28, inset 0 1px 1px rgba(255,255,255,0.28)`,
                  }}
                  className={`group relative inline-flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 px-4 sm:px-5 py-2 sm:py-2.5 rounded-2xl border backdrop-blur-2xl overflow-visible transition-all duration-300 ${
                    canOpenProfile ? 'cursor-pointer hover:scale-[1.04] active:scale-[0.98]' : ''
                  }`}
                >
                  {/* Ambient elemental aura behind crest */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-2 rounded-3xl opacity-45 group-hover:opacity-75 blur-xl transition-opacity duration-300 -z-10"
                    style={{
                      background: `radial-gradient(ellipse at center, ${creatorGodCfg.swatchPrimary}88 0%, ${creatorGodCfg.swatchSecondary}44 48%, transparent 75%)`,
                    }}
                  />

                  {/* Top specular glass glint */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-4 top-0 h-[1.5px] rounded-full opacity-90"
                    style={{
                      background: `linear-gradient(90deg, transparent, ${creatorGodCfg.swatchHighlight}, transparent)`,
                    }}
                  />

                  {/* Single GOD Account Profile Photo + Full Elemental Dragon Border */}
                  <span className="relative inline-flex items-center justify-center shrink-0 overflow-visible mx-1 my-0.5">
                    <UserAvatar
                      avatar={siteCreator.avatar}
                      size="md"
                      isGod={true}
                      godStyle={siteCreator.godBorderStyle || 'inferno-red'}
                      glow
                      accentColor={creatorGodCfg.swatchPrimary}
                    />
                  </span>

                  {/* Crisp "BY" Prefix */}
                  <span
                    className="text-[10px] sm:text-[11px] font-black uppercase tracking-[0.26em] select-none"
                    style={{
                      color: creatorGodCfg.swatchHighlight,
                      textShadow: `0 0 10px ${creatorGodCfg.swatchPrimary}aa`,
                    }}
                  >
                    by
                  </span>

                  {/* GOD Username / Creator Name with Elemental Crown & Flame Typography */}
                  <OwnerNameText
                    name={displayedCreatorName}
                    isGod={true}
                    isOwner={true}
                    isVip={true}
                    effect={siteCreator.ownerNameEffect || 'crimson-inferno'}
                    animation={siteCreator.ownerNameAnimation || 'flame-flicker'}
                    godStyle={siteCreator.godNameStyle || 'inferno-red'}
                    className="text-sm sm:text-base font-black tracking-wide leading-normal"
                  />

                  {/* GOD Title Badge */}
                  <GodBadge
                    size="sm"
                    godStyle={siteCreator.godTitleStyle || 'inferno-red'}
                    displayRole="god"
                    badgeId={siteCreator.activeBadgeId}
                  />
                </span>

                <span
                  aria-hidden="true"
                  className="hidden sm:block w-10 h-[1.5px] ml-2.5 rounded-full opacity-80"
                  style={{
                    background: `linear-gradient(90deg, ${creatorGodCfg.swatchHighlight}, ${creatorGodCfg.swatchPrimary}, transparent)`,
                    boxShadow: `0 0 10px ${creatorGodCfg.swatchPrimary}`,
                  }}
                />
              </span>
            </h1>
          </div>
        );
      })()}

      {/* Main Account Identity Card */}
      <div
        style={{
          boxShadow: isExistingOrSecretGod
            ? `0 0 36px ${previewGodCfg.swatchPrimary}66, 0 25px 55px -12px rgba(0, 0, 0, 0.7)`
            : `${currentTheme.neonGlow}, 0 25px 55px -12px rgba(0, 0, 0, 0.65)`,
          borderColor: isExistingOrSecretGod ? `${previewGodCfg.swatchPrimary}99` : currentTheme.activeBorder,
        }}
        className={`w-full max-w-sm sm:max-w-[380px] glass-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-white/25 shadow-2xl relative z-10 transition-all duration-300 ${currentTheme.cardBorderHighlight}`}
      >
        {/* Glow decoration inside card matching active theme */}
        <div className={`absolute top-0 right-0 w-44 h-44 ${currentTheme.ambientOrbs.orb1} rounded-full blur-2xl pointer-events-none -mr-16 -mt-16`} />
        <div className={`absolute bottom-0 left-0 w-44 h-44 ${currentTheme.ambientOrbs.orb2} rounded-full blur-2xl pointer-events-none -ml-16 -mb-16`} />

        <div className="relative z-10">
          {/* Top Floating Badge (Automatically previews saved GOD photo & dragon frame if account exists!) */}
          <div className="flex justify-center -mt-12 mb-3 overflow-visible">
            {existingUserPreview && existingUserPreview.isGod ? (
              <div className="my-1 overflow-visible">
                <GodFireAvatarFrame
                  size="lg"
                  className="w-16 h-16"
                  godStyle={
                    isValidGodStyleId(existingUserPreview.godBorderStyle)
                      ? existingUserPreview.godBorderStyle
                      : previewGodStyle
                  }
                >
                  <UserAvatar
                    avatar={existingUserPreview.avatar}
                    size="md"
                    showBadge={false}
                    className="text-2xl"
                    glow
                    accentColor={previewGodCfg.swatchPrimary}
                  />
                </GodFireAvatarFrame>
              </div>
            ) : (
              <div
                style={{
                  boxShadow: `0 0 28px ${currentTheme.accentColor}60, 0 0 10px ${currentTheme.accentColor}`,
                  borderColor: currentTheme.accentColor,
                }}
                className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${currentTheme.actionBtnGradient} p-1 shadow-xl flex items-center justify-center hover:scale-105 transition-all duration-300 border`}
              >
                <div className="w-full h-full bg-slate-950 rounded-[16px] flex items-center justify-center relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
                  {existingUserPreview && isImageAvatar(existingUserPreview.avatar) ? (
                    <img
                      src={existingUserPreview.avatar}
                      alt={existingUserPreview.displayName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span
                      style={{
                        color: currentTheme.accentColor,
                        textShadow: `0 0 14px ${currentTheme.accentColor}, 0 0 4px ${currentTheme.accentColor}`,
                      }}
                      className="text-2xl font-mono font-black animate-pulse select-none"
                    >
                      {existingUserPreview ? existingUserPreview.avatar : selectedAvatar}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Header Title */}
          <div className="text-center mb-3.5">
            <div className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider mb-1.5 ${currentTheme.badgeBgClass}`}>
              <Sparkles className={`w-3 h-3 ${currentTheme.accentClass}`} />
              <span>{isExistingAccount ? 'Masuk Akun Tersimpan' : 'Setup Profil Pengguna'}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight font-display">
              {existingUserPreview ? existingUserPreview.displayName : 'Identitas Akun'}
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-[280px] mx-auto leading-relaxed">
              {existingUserPreview?.isGod
                ? 'Akun GOD ditemukan! Foto profil, tema, dan semua gaya eksklusif Anda akan dimuat otomatis.'
                : isExistingAccount
                ? 'Akun terdaftar ditemukan! Klik tombol masuk untuk melanjutkan dengan profil tersimpan.'
                : 'Pilih simbol avatar & tentukan username untuk kuis dan peringkat leaderboard.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Symbol Picker (Only shown when creating a brand-new account so existing saved photo is never overwritten) */}
            {!isExistingAccount && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                    Pilih Simbol Avatar
                  </label>
                  <span
                    style={{ color: currentTheme.accentColor }}
                    className="text-[10px] font-bold"
                  >
                    {selectedConf.label}
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-1.5 p-1.5 rounded-2xl bg-slate-950/70 border border-slate-800">
                  {UNIQUE_SYMBOLS.map((item) => {
                    const isSelected = selectedAvatar === item.symbol;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedAvatar(item.symbol)}
                        title={item.label}
                        style={
                          isSelected
                            ? {
                                borderColor: currentTheme.accentColor,
                                boxShadow: `0 0 14px ${currentTheme.accentColor}70`,
                                backgroundColor: `${currentTheme.accentColor}25`,
                                color: currentTheme.accentColor,
                              }
                            : undefined
                        }
                        className={`h-8 sm:h-9 rounded-xl font-mono font-bold text-sm sm:text-base flex items-center justify-center transition-all cursor-pointer ${
                          isSelected
                            ? 'border-2 scale-105 shadow-md'
                            : 'bg-slate-900/60 border border-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-800/80'
                        }`}
                      >
                        {item.symbol}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Username Input */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="username-input" className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                  Username Unik <span className="text-rose-400">*</span>
                </label>
                {isChecking && (
                  <span className={`text-[10px] ${currentTheme.accentClass} flex items-center gap-1`}>
                    <span className="w-2.5 h-2.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Memeriksa...
                  </span>
                )}
                {!isChecking && availability && (
                  <span
                    className={`text-[10px] font-bold flex items-center gap-1 ${
                      isSecretGodTriggered
                        ? 'text-red-400'
                        : isSecretOwnerTriggered
                        ? 'text-amber-300'
                        : availability.available
                        ? 'text-emerald-400'
                        : currentTheme.accentClass
                    }`}
                  >
                    {isSecretGodTriggered ? (
                      <>
                        <Flame className="w-3 h-3 text-red-500 fill-red-500" /> Mode GOD Aktif
                      </>
                    ) : isSecretOwnerTriggered ? (
                      <>
                        <Crown className="w-3 h-3 text-amber-400 fill-amber-400" /> Mode Owner Aktif
                      </>
                    ) : availability.available ? (
                      <>
                        <CheckCircle2 className="w-2.5 h-2.5" /> Tersedia
                      </>
                    ) : (
                      <>
                        <LogIn className="w-2.5 h-2.5" /> Akun Terdaftar (Siap Masuk)
                      </>
                    )}
                  </span>
                )}
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500 font-bold text-xs">@</span>
                <input
                  id="username-input"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s+/g, '_'))}
                  placeholder="masukkan username kamu"
                  maxLength={24}
                  autoFocus
                  style={{
                    borderColor: isSecretGodTriggered
                      ? '#ef4444'
                      : isSecretOwnerTriggered
                      ? '#fbbf24'
                      : username
                      ? currentTheme.accentColor
                      : undefined,
                    boxShadow: isSecretGodTriggered
                      ? '0 0 18px rgba(239, 68, 68, 0.55)'
                      : isSecretOwnerTriggered
                      ? '0 0 16px rgba(251, 191, 36, 0.45)'
                      : username
                      ? `0 0 10px ${currentTheme.accentColor}25`
                      : undefined,
                  }}
                  className="w-full pl-8 pr-3 py-2 bg-slate-950/90 border border-slate-700/80 rounded-xl text-white font-medium text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all shadow-inner"
                />
              </div>

              {/* Secret GOD Trigger Notice */}
              {isSecretGodTriggered && (
                <div className="mt-2 p-2.5 rounded-xl bg-gradient-to-r from-[#240207] via-[#450610] to-[#1a0104] border border-red-500/75 animate-god-fire flex items-start gap-2.5 text-[11px] text-red-100">
                  <div className="shrink-0 mt-0.5">
                    <GodBadge size="xs" />
                  </div>
                  <div>
                    <span className="font-black text-red-300 block tracking-wide">Pemicu Title GOD Terdeteksi!</span>
                    <p className="text-[10px] text-red-100/90 leading-tight mt-0.5">
                      Teks &quot;GOD&quot; dihapus otomatis dari nama dan disimpan bersih sebagai:{' '}
                      <strong className="text-white font-mono">@{cleanUsernamePreview || '...'}</strong> dengan Title{' '}
                      <span className="text-red-300 font-bold">GOD</span>!
                    </p>
                  </div>
                </div>
              )}

              {/* Secret Dot Owner Trigger Notice */}
              {isSecretOwnerTriggered && (
                <div className="mt-2 p-2 rounded-xl bg-amber-950/80 border border-amber-400/60 shadow-[0_0_15px_rgba(245,158,11,0.3)] animate-pulse flex items-start gap-2 text-[11px] text-amber-200">
                  <Crown className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-amber-300 block">Pemicu Owner Terdeteksi!</span>
                    <p className="text-[10px] text-amber-100/90 leading-tight">
                      Nama disimpan bersih sebagai: <strong className="text-white font-mono">@{cleanUsernamePreview}</strong>. Status Owner, Badge Eksklusif & 4 Tema Rahasia akan langsung terbuka!
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Display Name Input */}
            {(!availability || availability.available) && (
              <div>
                <label htmlFor="displayname-input" className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Nama Tampilan <span className="text-slate-500 font-normal lowercase">(opsional)</span>
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                    <User className="w-3.5 h-3.5" />
                  </span>
                  <input
                    id="displayname-input"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={cleanUsernamePreview ? cleanUsernamePreview : 'Nama panggilan kamu'}
                    maxLength={29}
                    style={{
                      borderColor: displayName ? currentTheme.accentColor : undefined,
                      boxShadow: displayName ? `0 0 10px ${currentTheme.accentColor}25` : undefined,
                    }}
                    className="w-full pl-8 pr-3 py-2 bg-slate-950/90 border border-slate-700/80 rounded-xl text-white font-medium text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all shadow-inner"
                  />
                </div>
              </div>
            )}

            {/* Availability Ban Preview */}
            {availability?.isBanned && !isSecretGodTriggered && (
              <div className="p-2.5 rounded-xl bg-rose-950/80 border border-rose-500/60 text-rose-200 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-black text-rose-300">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span>Akun @{cleanUsernamePreview} Sedang Diblokir (BANNED)</span>
                </div>
                {(availability.banReason || availability.bannedReason) && (
                  <div className="text-xs text-rose-100 leading-relaxed break-words">
                    <span className="font-semibold text-rose-200/90 mr-1">Alasan:</span>
                    <RichGodText
                      text={availability.banReason || availability.bannedReason || ''}
                      badgeSizeClass="w-5 h-5"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs flex items-start gap-2">
                <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                <div className="min-w-0 leading-relaxed break-words">
                  <RichGodText text={error} badgeSizeClass="w-5 h-5" />
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting || cleanUsernamePreview.length < 3}
              style={{
                boxShadow: isSecretGodTriggered
                  ? '0 0 22px rgba(239, 68, 68, 0.55)'
                  : `0 0 20px ${currentTheme.accentColor}40`,
              }}
              className={`w-full py-2.5 sm:py-3 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none shadow-lg ${
                isSecretGodTriggered
                  ? 'bg-gradient-to-r from-red-700 via-rose-600 to-red-800 hover:brightness-110'
                  : `bg-gradient-to-r ${currentTheme.actionBtnGradient} hover:brightness-110`
              } active:scale-[0.99] text-white mt-2`}
            >
              {isSubmitting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : availability && !availability.available ? (
                <>
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Masuk Sebagai @{cleanUsernamePreview}</span>
                </>
              ) : (
                <>
                  <span>Mulai & Simpan Profil</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>

            {onOpenPublicProfiles && (
              <button
                type="button"
                onClick={onOpenPublicProfiles}
                className="w-full py-2.5 px-4 rounded-xl glass-tile text-xs font-bold text-cyan-200 hover:text-white flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-cyan-300" />
                <span>Jelajahi Profil Publik Pemain</span>
              </button>
            )}
          </form>
        </div>
      </div>

      {/* Footer Branding */}
      <div className="mt-6 text-center text-xs text-slate-500 flex items-center gap-2 select-none">
        <Sparkles className={`w-4 h-4 ${currentTheme.accentClass}`} />
        <span>Diksinary Flashcard • Profil & Identitas Akun</span>
      </div>
    </div>
  );
};

