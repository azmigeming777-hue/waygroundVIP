import React, { useState, useEffect } from 'react';
import { UserProfile, TryoutHistoryItem, PvPHistoryItem, ThemeId } from '../types';
import { ThemePreset, getThemePreset } from '../utils/themes';
import {
  fetchUserProfile,
  recordProfileView,
  toggleProfileLike,
  getShareableProfileUrl,
  godBanUser,
  godDeleteUser,
  godSetUserRole,
} from '../utils/api';
import {
  OwnerBadge,
  VipBadge,
  GodBadge,
} from './OwnerBadge';
import { OwnerNameText, OWNER_THEME_CONFIGS, OWNER_EFFECT_CONFIGS } from './OwnerNameText';
import { UserAvatar, GodFireAvatarFrame, GodDragonCardFrame } from './UserAvatar';
import { getGodStyleConfig } from '../utils/godStyles';
import { OwnerStatsEditorModal } from './OwnerStatsEditorModal';
import {
  X,
  Eye,
  Heart,
  Share2,
  Check,
  Trophy,
  Swords,
  BookOpen,
  Calendar,
  Sparkles,
  Crown,
  Lock,
  ChevronRight,
  Link2,
  Award,
  Flame,
  SlidersHorizontal,
  Ban,
  UserCheck,
  Trash2,
  Star,
  UserMinus,
} from 'lucide-react';

interface PublicProfileViewModalProps {
  username: string | null;
  currentUser?: UserProfile | null;
  onClose: () => void;
  onSelectUsername?: (username: string) => void;
  onUserUpdated?: (updatedUser: UserProfile) => void;
  onUserDeleted?: (deletedUsername: string) => void;
  theme?: ThemePreset;
  themeId?: ThemeId;
}

export const PublicProfileViewModal: React.FC<PublicProfileViewModalProps> = ({
  username,
  currentUser,
  onClose,
  onSelectUsername,
  onUserUpdated,
  onUserDeleted,
  theme,
  themeId = 'cyber-purple',
}) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [tryoutHistory, setTryoutHistory] = useState<TryoutHistoryItem[]>([]);
  const [pvpHistory, setPvPHistory] = useState<PvPHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'summary' | 'tryout' | 'pvp'>('summary');
  const [isLiking, setIsLiking] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showGodStatsEditor, setShowGodStatsEditor] = useState(false);
  const [godPanelMode, setGodPanelMode] = useState<'none' | 'title' | 'ban' | 'delete'>('none');
  const [godBanReason, setGodBanReason] = useState('');
  const [isGodActionLoading, setIsGodActionLoading] = useState(false);
  const [godActionMsg, setGodActionMsg] = useState<string | null>(null);

  const currentTheme = theme || getThemePreset(themeId);

  useEffect(() => {
    if (!username) return;
    let cancelled = false;

    setIsLoading(true);
    setErrorMsg(null);
    setActiveTab('summary');

    fetchUserProfile(username)
      .then((res) => {
        if (cancelled) return;
        if (res.success && res.user) {
          setProfile(res.user);
          setTryoutHistory(res.tryoutHistory || []);
          setPvPHistory(res.pvpHistory || []);

          // Increment view count when someone views this public profile
          recordProfileView(res.user.username, currentUser?.username).then((viewRes) => {
            if (!cancelled && viewRes.success && typeof viewRes.profileViews === 'number') {
              setProfile((prev) =>
                prev ? { ...prev, profileViews: viewRes.profileViews } : prev
              );
            }
          });
        } else {
          setProfile(null);
          setErrorMsg(res.message || 'Profil pengguna tidak ditemukan.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [username, currentUser?.username]);

  if (!username) return null;

  const isOwnProfile =
    Boolean(currentUser && profile) &&
    currentUser!.username.toLowerCase() === profile!.username.toLowerCase();

  const canViewFullDetails =
    !profile ||
    profile.isProfilePublic !== false ||
    isOwnProfile ||
    Boolean(currentUser?.isGod || currentUser?.isOwner);

  const viewerKey = currentUser?.username?.toLowerCase() || '';
  const hasLiked = Boolean(
    profile && viewerKey && (profile.likedBy || []).includes(viewerKey)
  );

  const handleLike = async () => {
    if (!profile || !currentUser || isLiking) return;
    setIsLiking(true);
    try {
      const res = await toggleProfileLike(profile.username, currentUser.username);
      if (res.success) {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                profileLikes: res.profileLikes ?? prev.profileLikes,
                likedBy: res.likedBy ?? prev.likedBy,
              }
            : prev
        );
      }
    } finally {
      setIsLiking(false);
    }
  };

  const handleCopyShareLink = async () => {
    if (!profile) return;
    const shareUrl = getShareableProfileUrl(profile.username);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const tempInput = document.createElement('input');
        tempInput.value = shareUrl;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
    }
  };

  const cardTheme =
    (profile?.ownerThemeId && OWNER_THEME_CONFIGS[profile.ownerThemeId]) ||
    (profile?.isGod
      ? OWNER_THEME_CONFIGS['inferno-lava']
      : profile?.isOwner
      ? OWNER_THEME_CONFIGS['royal-gold']
      : OWNER_THEME_CONFIGS['aurora-glass']);

  const effectMeta =
    profile?.ownerNameEffect && OWNER_EFFECT_CONFIGS[profile.ownerNameEffect]
      ? OWNER_EFFECT_CONFIGS[profile.ownerNameEffect]
      : null;

  const pvpWinrate =
    profile && profile.pvpMatches > 0
      ? Math.round((profile.pvpWins / profile.pvpMatches) * 100)
      : 0;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-xl animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl glass-modal rounded-3xl overflow-hidden flex flex-col max-h-[90vh] relative animate-fade-in-up"
      >
        {/* Ambient Glass Refraction Orbs */}
        <div
          className={`absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl pointer-events-none opacity-60 animate-orb-float ${currentTheme.ambientOrbs.orb1}`}
        />
        <div
          className={`absolute -bottom-24 -left-24 w-72 h-72 rounded-full blur-3xl pointer-events-none opacity-55 animate-orb-float-delayed ${currentTheme.ambientOrbs.orb2}`}
        />

        {/* Top Bar */}
        <div className="px-5 py-3.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between relative z-10 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl glass-tile flex items-center justify-center text-cyan-300">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white tracking-tight">
                Profil Publik Pemain
              </h3>
              <p className="text-[11px] text-slate-400">
                @{username.replace(/^@/, '')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {profile && (
              <button
                type="button"
                onClick={handleCopyShareLink}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                  copiedLink
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                    : 'glass-tile text-slate-200 hover:text-white'
                }`}
                title="Salin link profil publik untuk dibagikan"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Link Disalin!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5 text-cyan-300" />
                    <span className="hidden sm:inline">Bagikan Profil</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl glass-tile text-slate-300 hover:text-white transition-colors cursor-pointer"
              aria-label="Tutup profil publik"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 relative z-10">
          {isLoading ? (
            <div className="py-16 text-center text-slate-300 flex flex-col items-center gap-3">
              <div
                className={`w-9 h-9 border-3 border-current ${currentTheme.accentClass} border-t-transparent rounded-full animate-spin`}
              />
              <p className="text-xs font-semibold">Memuat profil publik...</p>
            </div>
          ) : errorMsg || !profile ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl glass-tile mx-auto flex items-center justify-center text-rose-400">
                <X className="w-7 h-7" />
              </div>
              <p className="text-sm font-bold text-white">
                {errorMsg || 'Profil tidak ditemukan'}
              </p>
              <p className="text-xs text-slate-400">
                Pastikan username benar atau cari pemain di direktori profil publik.
              </p>
            </div>
          ) : (
            <>
              {/* Liquid Glass Hero Profile Card (Exclusive Crimson Dragon Gold Frame for GOD) */}
              {(() => {
                const heroInner = (
                  <div
                    className={`rounded-[20px] p-5 sm:p-6 relative overflow-visible transition-all ${
                      profile.isGod
                        ? 'pt-7 pb-6'
                        : `rounded-3xl border backdrop-blur-2xl overflow-hidden ${cardTheme.cardBgClass} ${cardTheme.borderClass} ${cardTheme.glowClass}`
                    }`}
                  >
                    {/* Specular glass reflection streak */}
                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none" />

                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 relative z-10">
                      {/* Avatar with luminous glass ring / exclusive GOD Crimson Dragon Gold Frame */}
                      {profile.isGod ? (
                        <div className="my-3 mx-3 shrink-0 overflow-visible">
                          <GodFireAvatarFrame size="xl" className="w-20 h-20 sm:w-24 sm:h-24" godStyle={profile.godBorderStyle}>
                            <UserAvatar
                              avatar={profile.avatar}
                              size="lg"
                              showBadge={false}
                              className="text-3xl"
                              glow
                              accentColor={getGodStyleConfig(profile.godBorderStyle).swatchSecondary}
                            />
                          </GodFireAvatarFrame>
                        </div>
                      ) : (
                    <div
                      style={{
                        boxShadow: profile.isOwner
                          ? '0 0 32px rgba(251, 191, 36, 0.65)'
                          : `0 0 26px ${currentTheme.accentColor}55`,
                      }}
                      className={`w-20 h-20 sm:w-24 sm:h-24 rounded-2xl p-1 shrink-0 bg-gradient-to-br ${
                        profile.isOwner
                          ? 'from-amber-300 via-yellow-500 to-amber-700'
                          : profile.isVip
                          ? 'from-purple-400 via-fuchsia-500 to-indigo-600'
                          : currentTheme.actionBtnGradient
                      }`}
                    >
                      <div className="w-full h-full bg-slate-950/90 rounded-[14px] flex items-center justify-center overflow-hidden">
                        <UserAvatar
                          avatar={profile.avatar}
                          size="lg"
                          showBadge={false}
                          className="text-3xl"
                          glow
                          matchTheme={!profile.isOwner}
                          accentColor={
                            profile.isOwner
                              ? '#fbbf24'
                              : currentTheme.accentColor
                          }
                        />
                      </div>
                    </div>
                  )}

                  {/* Name, Badges, Bio & Social Counters */}
                  <div className="flex-1 text-center sm:text-left min-w-0 space-y-2">
                    <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                      <OwnerNameText
                        name={profile.displayName}
                        isGod={profile.isGod}
                        isOwner={profile.isOwner}
                        isVip={profile.isVip}
                        effect={profile.ownerNameEffect}
                        animation={profile.ownerNameAnimation}
                        godStyle={profile.godNameStyle}
                        className="text-xl sm:text-2xl font-black"
                      />
                      {profile.isGod ? (
                        <GodBadge size="sm" godStyle={profile.godTitleStyle} displayRole={profile.godDisplayRole} badgeId={profile.activeBadgeId} />
                      ) : profile.isOwner ? (
                        <OwnerBadge
                          badgeId={profile.activeBadgeId || 'owner_crown'}
                          isOwner={true}
                          size="sm"
                          showLabel
                        />
                      ) : profile.isVip ? (
                        <VipBadge size="sm" showLabel />
                      ) : null}
                      {profile.isBanned && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-black uppercase">
                          <Ban className="w-3 h-3" /> BANNED
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap text-xs">
                      <span className="font-mono text-cyan-300 font-semibold">
                        @{profile.username}
                      </span>
                      <span className="text-slate-500">•</span>
                      <span className="text-slate-300 inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        Bergabung{' '}
                        {new Date(profile.createdAt).toLocaleDateString('id-ID', {
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                      {effectMeta && (
                        <>
                          <span className="text-slate-500">•</span>
                          <span className="text-[11px] text-slate-300/90 inline-flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-amber-300" />
                            {effectMeta.name}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Bio / Status */}
                    <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed bg-black/25 backdrop-blur-md border border-white/10 rounded-2xl px-3.5 py-2.5">
                      {profile.bio && profile.bio.trim().length > 0
                        ? profile.bio
                        : profile.isGod
                        ? 'Penguasa tertinggi arena Wayground Flashcard Kuis.'
                        : profile.isOwner
                        ? 'Pemilik & arsitek arena kuis Wayground.'
                        : 'Siap menaklukkan setiap soal tryout dan duel PvP di Wayground!'}
                    </p>

                    {/* Social Action Strip: Views, Likes, Share URL */}
                    <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap pt-1">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/30 border border-white/10 text-xs text-slate-200 font-semibold">
                        <Eye className="w-3.5 h-3.5 text-cyan-300" />
                        <span>{(profile.profileViews || 0).toLocaleString('id-ID')} dilihat</span>
                      </div>

                      <button
                        type="button"
                        onClick={handleLike}
                        disabled={!currentUser || isLiking}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer disabled:opacity-60 ${
                          hasLiked
                            ? 'bg-rose-500/25 border-rose-400/60 text-rose-200 shadow-[0_0_16px_rgba(244,63,94,0.35)]'
                            : 'bg-black/30 border-white/15 text-slate-200 hover:bg-rose-500/15 hover:border-rose-400/40'
                        }`}
                        title={
                          currentUser
                            ? hasLiked
                              ? 'Batalkan apresiasi'
                              : 'Beri apresiasi ke profil ini'
                            : 'Masuk untuk memberi apresiasi'
                        }
                      >
                        <Heart
                          className={`w-3.5 h-3.5 transition-transform ${
                            hasLiked ? 'fill-rose-400 text-rose-300 scale-110' : 'text-rose-300'
                          }`}
                        />
                        <span>{(profile.profileLikes || 0).toLocaleString('id-ID')} Suka</span>
                      </button>

                      {currentUser?.isGod && (
                        <>
                          <button
                            type="button"
                            onClick={() => setShowGodStatsEditor(true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-950/75 hover:bg-red-900/80 border border-red-500/60 text-red-200 text-xs font-bold cursor-pointer transition-all shadow-[0_0_12px_rgba(239,68,68,0.28)]"
                            title="Edit jumlah Like, Views, PvP, Tryout & Skor Leaderboard (Khusus GOD)"
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5 text-red-300" />
                            <span>Edit Stat (GOD)</span>
                          </button>

                          {!profile.isGod && !isOwnProfile && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setGodActionMsg(null);
                                  setGodPanelMode((prev) => (prev === 'title' ? 'none' : 'title'));
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-950/75 hover:bg-amber-900/80 border border-amber-400/60 text-amber-200 text-xs font-bold cursor-pointer transition-all"
                                title="Beri Title Owner/VIP atau Hapus Title user ini (Khusus GOD)"
                              >
                                <Crown className="w-3.5 h-3.5 text-amber-300" />
                                <span>{profile.isOwner || profile.isVip ? 'Ubah / Hapus Title' : 'Beri Title'}</span>
                              </button>
                              {profile.isBanned ? (
                                <button
                                  type="button"
                                  disabled={isGodActionLoading}
                                  onClick={async () => {
                                    setIsGodActionLoading(true);
                                    const res = await godBanUser(currentUser.username, profile.username, false);
                                    setIsGodActionLoading(false);
                                    if (res.success && res.user) {
                                      setProfile(res.user);
                                      setGodActionMsg(res.message || 'Akun berhasil di-unban.');
                                      if (onUserUpdated) onUserUpdated(res.user);
                                    } else {
                                      setGodActionMsg(res.message || 'Gagal unban akun.');
                                    }
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-400/60 text-emerald-200 text-xs font-bold cursor-pointer transition-all disabled:opacity-50"
                                >
                                  <UserCheck className="w-3.5 h-3.5 text-emerald-300" />
                                  <span>Unban</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setGodBanReason('');
                                    setGodActionMsg(null);
                                    setGodPanelMode((prev) => (prev === 'ban' ? 'none' : 'ban'));
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-500/60 text-rose-200 text-xs font-bold cursor-pointer transition-all"
                                >
                                  <Ban className="w-3.5 h-3.5 text-rose-400" />
                                  <span>Ban</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  setGodActionMsg(null);
                                  setGodPanelMode((prev) => (prev === 'delete' ? 'none' : 'delete'));
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-950/90 hover:bg-red-800 border border-red-500/70 text-red-200 text-xs font-bold cursor-pointer transition-all"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-red-400" />
                                <span>Hapus Akun</span>
                              </button>
                            </>
                          )}
                        </>
                      )}

                      <button
                        type="button"
                        onClick={handleCopyShareLink}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/30 hover:bg-white/10 border border-white/15 text-xs font-semibold text-slate-200 transition-all cursor-pointer"
                      >
                        <Link2 className="w-3.5 h-3.5 text-indigo-300" />
                        <span>{copiedLink ? 'Tersalin!' : 'Salin Link'}</span>
                      </button>
                    </div>

                    {/* Inline GOD Moderation / Title Action Panel */}
                    {currentUser?.isGod && godActionMsg && (
                      <div className="mt-2 px-3 py-2 rounded-xl bg-emerald-950/75 border border-emerald-500/45 text-emerald-200 text-xs font-bold">
                        {godActionMsg}
                      </div>
                    )}

                    {currentUser?.isGod && godPanelMode === 'title' && !profile.isGod && !isOwnProfile && (
                      <div className="mt-2 p-3 rounded-2xl bg-slate-950/90 border border-amber-400/55 space-y-2.5 text-left">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-amber-300">
                            Kirim / Hapus Title untuk @{profile.username}
                          </span>
                          <button
                            type="button"
                            onClick={() => setGodPanelMode('none')}
                            className="p-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-[11px] text-slate-300">
                          Jika diberi title <b className="text-amber-300">OWNER</b> atau{' '}
                          <b className="text-purple-300">VIP</b>, user langsung dapat mencoba fitur Owner/VIP di akunnya.
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={isGodActionLoading}
                            onClick={async () => {
                              setIsGodActionLoading(true);
                              const res = await godSetUserRole(currentUser.username, profile.username, 'owner');
                              setIsGodActionLoading(false);
                              if (res.success && res.user) {
                                setProfile(res.user);
                                setGodPanelMode('none');
                                setGodActionMsg(res.message || 'Title OWNER diberikan!');
                                if (onUserUpdated) onUserUpdated(res.user);
                              } else {
                                setGodActionMsg(res.message || 'Gagal memberikan title OWNER.');
                              }
                            }}
                            className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/70 text-amber-200 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <Crown className="w-3.5 h-3.5 text-amber-300" />
                            <span>Beri Title OWNER</span>
                          </button>

                          <button
                            type="button"
                            disabled={isGodActionLoading}
                            onClick={async () => {
                              setIsGodActionLoading(true);
                              const res = await godSetUserRole(currentUser.username, profile.username, 'vip');
                              setIsGodActionLoading(false);
                              if (res.success && res.user) {
                                setProfile(res.user);
                                setGodPanelMode('none');
                                setGodActionMsg(res.message || 'Title VIP diberikan!');
                                if (onUserUpdated) onUserUpdated(res.user);
                              } else {
                                setGodActionMsg(res.message || 'Gagal memberikan title VIP.');
                              }
                            }}
                            className="px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/35 border border-purple-400/70 text-purple-200 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <Star className="w-3.5 h-3.5 text-purple-300" />
                            <span>Beri Title VIP</span>
                          </button>

                          {(profile.isOwner || profile.isVip) && (
                            <button
                              type="button"
                              disabled={isGodActionLoading}
                              onClick={async () => {
                                setIsGodActionLoading(true);
                                const res = await godSetUserRole(currentUser.username, profile.username, 'regular');
                                setIsGodActionLoading(false);
                                if (res.success && res.user) {
                                  setProfile(res.user);
                                  setGodPanelMode('none');
                                  setGodActionMsg(res.message || 'Title berhasil dihapus.');
                                  if (onUserUpdated) onUserUpdated(res.user);
                                } else {
                                  setGodActionMsg(res.message || 'Gagal menghapus title.');
                                }
                              }}
                              className="px-3 py-1.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-500/60 text-rose-200 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                              <UserMinus className="w-3.5 h-3.5 text-rose-300" />
                              <span>Hapus Title</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {currentUser?.isGod && godPanelMode === 'ban' && !profile.isGod && !isOwnProfile && (
                      <div className="mt-2 p-3 rounded-2xl bg-rose-950/90 border border-rose-500/60 space-y-2 text-left">
                        <p className="text-xs font-black text-rose-200">
                          Konfirmasi Ban Akun @{profile.username}
                        </p>
                        <input
                          type="text"
                          value={godBanReason}
                          onChange={(e) => setGodBanReason(e.target.value)}
                          maxLength={120}
                          placeholder="Alasan ban (opsional)..."
                          className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-rose-500/50 text-white text-xs outline-none"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setGodPanelMode('none')}
                            className="px-2.5 py-1 rounded-lg bg-slate-900 text-slate-300 text-[11px] font-bold cursor-pointer"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            disabled={isGodActionLoading}
                            onClick={async () => {
                              setIsGodActionLoading(true);
                              const res = await godBanUser(
                                currentUser.username,
                                profile.username,
                                true,
                                godBanReason
                              );
                              setIsGodActionLoading(false);
                              if (res.success && res.user) {
                                setProfile(res.user);
                                setGodPanelMode('none');
                                setGodActionMsg(res.message || 'Akun berhasil dibanned.');
                                if (onUserUpdated) onUserUpdated(res.user);
                              } else {
                                setGodActionMsg(res.message || 'Gagal mem-ban akun.');
                              }
                            }}
                            className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black cursor-pointer disabled:opacity-50"
                          >
                            {isGodActionLoading ? 'Memproses...' : 'Ban Sekarang'}
                          </button>
                        </div>
                      </div>
                    )}

                    {currentUser?.isGod && godPanelMode === 'delete' && !profile.isGod && !isOwnProfile && (
                      <div className="mt-2 p-3 rounded-2xl bg-red-950/95 border border-red-500/75 space-y-2 text-left">
                        <p className="text-xs font-black text-red-200">
                          Hapus permanen akun @{profile.username} beserta semua riwayatnya?
                        </p>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setGodPanelMode('none')}
                            className="px-2.5 py-1 rounded-lg bg-slate-900 text-slate-300 text-[11px] font-bold cursor-pointer"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            disabled={isGodActionLoading}
                            onClick={async () => {
                              setIsGodActionLoading(true);
                              const deletedName = profile.username;
                              const res = await godDeleteUser(currentUser.username, deletedName);
                              setIsGodActionLoading(false);
                              if (res.success) {
                                setGodPanelMode('none');
                                if (onUserDeleted) {
                                  onUserDeleted(deletedName);
                                } else {
                                  onClose();
                                }
                              } else {
                                setGodActionMsg(res.message || 'Gagal menghapus akun.');
                              }
                            }}
                            className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[11px] font-black cursor-pointer disabled:opacity-50"
                          >
                            {isGodActionLoading ? 'Menghapus...' : 'Ya, Hapus Permanen'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
                );
                return profile.isGod ? (
                  <div className="pt-8 pb-5 px-2 sm:px-4 overflow-visible">
                    <GodDragonCardFrame godStyle={profile.godBorderStyle}>{heroInner}</GodDragonCardFrame>
                  </div>
                ) : (
                  heroInner
                );
              })()}

              {!canViewFullDetails ? (
                <div className="p-8 rounded-2xl glass-tile text-center space-y-2">
                  <Lock className="w-8 h-8 text-slate-400 mx-auto" />
                  <h4 className="text-sm font-black text-white">Statistik Profil Privat</h4>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    Pengguna ini memilih untuk menyembunyikan detail statistik dan riwayat pertandingan dari publik.
                  </p>
                </div>
              ) : (
                <>
                  {/* 4-Card Glass Stats Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                    <div className="p-3.5 rounded-2xl glass-tile text-center space-y-1">
                      <Trophy className="w-4 h-4 text-amber-400 mx-auto" />
                      <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block">
                        Total Poin
                      </span>
                      <span className="text-lg font-black text-amber-300">
                        {profile.totalScore.toLocaleString('id-ID')}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-2xl glass-tile text-center space-y-1">
                      <Swords className="w-4 h-4 text-fuchsia-400 mx-auto" />
                      <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block">
                        PvP Menang
                      </span>
                      <span className="text-lg font-black text-fuchsia-300">
                        {profile.pvpWins}x
                      </span>
                      <span className="text-[10px] text-slate-400 block">
                        WR {pvpWinrate}%
                      </span>
                    </div>

                    <div className="p-3.5 rounded-2xl glass-tile text-center space-y-1">
                      <BookOpen className="w-4 h-4 text-cyan-400 mx-auto" />
                      <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block">
                        Akurasi Tryout
                      </span>
                      <span className="text-lg font-black text-cyan-300">
                        {profile.tryoutAvgAccuracy}%
                      </span>
                      <span className="text-[10px] text-slate-400 block">
                        {profile.tryoutMatches} sesi
                      </span>
                    </div>

                    <div className="p-3.5 rounded-2xl glass-tile text-center space-y-1">
                      <Award className="w-4 h-4 text-emerald-400 mx-auto" />
                      <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block">
                        Total Match
                      </span>
                      <span className="text-lg font-black text-emerald-300">
                        {profile.pvpMatches + profile.tryoutMatches}
                      </span>
                      <span className="text-[10px] text-slate-400 block">
                        Tryout + PvP
                      </span>
                    </div>
                  </div>

                  {/* Tabs */}
                  <div className="flex items-center gap-1.5 border-b border-white/10 pb-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('summary')}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        activeTab === 'summary'
                          ? `bg-gradient-to-r ${currentTheme.actionBtnGradient} text-white shadow-md`
                          : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      Ringkasan
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('tryout')}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        activeTab === 'tryout'
                          ? 'bg-cyan-500/25 border border-cyan-400/50 text-cyan-200'
                          : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      Tryout ({tryoutHistory.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('pvp')}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        activeTab === 'pvp'
                          ? 'bg-amber-500/25 border border-amber-400/50 text-amber-200'
                          : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      PvP ({pvpHistory.length})
                    </button>
                  </div>

                  {/* Tab Views */}
                  {activeTab === 'summary' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-4 rounded-2xl glass-tile space-y-2">
                        <div className="flex items-center gap-2 text-xs font-black text-cyan-300 uppercase">
                          <BookOpen className="w-4 h-4" /> Rekam Jejak Tryout
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          Menyelesaikan <b className="text-white">{profile.tryoutMatches} sesi latihan</b> dengan
                          rata-rata akurasi <b className="text-cyan-300">{profile.tryoutAvgAccuracy}%</b>.
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveTab('tryout')}
                          className="text-xs font-bold text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 cursor-pointer"
                        >
                          Lihat riwayat tryout <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="p-4 rounded-2xl glass-tile space-y-2">
                        <div className="flex items-center gap-2 text-xs font-black text-amber-300 uppercase">
                          <Flame className="w-4 h-4" /> Rekam Jejak Arena PvP
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          Bertanding <b className="text-white">{profile.pvpMatches} kali</b> di arena online dan meraih
                          Juara 1 sebanyak <b className="text-amber-300">{profile.pvpWins} kali</b> ({pvpWinrate}%).
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveTab('pvp')}
                          className="text-xs font-bold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1 cursor-pointer"
                        >
                          Lihat riwayat duel PvP <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {activeTab === 'tryout' && (
                    <div className="space-y-2">
                      {tryoutHistory.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400 glass-tile rounded-2xl">
                          Belum ada riwayat tryout publik.
                        </div>
                      ) : (
                        tryoutHistory.map((item) => (
                          <div
                            key={item.id}
                            className="p-3.5 rounded-2xl glass-tile flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-white truncate">{item.quizTitle}</p>
                              <p className="text-[11px] text-slate-400">
                                {new Date(item.date).toLocaleDateString('id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })}{' '}
                                • {item.correctCount}/{item.totalQuestions} benar ({item.timeSpentSeconds}s)
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="font-black text-cyan-300 block">{item.score} pt</span>
                              <span className="text-[10px] text-emerald-300 font-bold">
                                Akurasi {item.accuracy}%
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {activeTab === 'pvp' && (
                    <div className="space-y-2">
                      {pvpHistory.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400 glass-tile rounded-2xl">
                          Belum ada riwayat pertandingan PvP publik.
                        </div>
                      ) : (
                        pvpHistory.map((item) => (
                          <div
                            key={item.id}
                            className="p-3.5 rounded-2xl glass-tile space-y-2 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`px-2 py-0.5 rounded-lg text-[10px] font-black shrink-0 inline-flex items-center gap-1 ${
                                    item.rank === 1
                                      ? 'bg-amber-500/25 text-amber-200 border border-amber-400/50'
                                      : 'bg-white/10 text-slate-300'
                                  }`}
                                >
                                  {item.rank === 1 && <Crown className="w-3 h-3 text-amber-300" />}
                                  {item.rank === 1 ? 'Juara 1' : `#${item.rank}`} / {item.totalPlayers}
                                </span>
                                <span className="font-bold text-white truncate">
                                  {item.quizTitle}
                                </span>
                              </div>
                              <span className="font-black text-amber-300 shrink-0">
                                {item.score} pt
                              </span>
                            </div>

                            {item.opponents && item.opponents.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                                <span>Lawan:</span>
                                {item.opponents.map((opp) => (
                                  <button
                                    key={opp}
                                    type="button"
                                    onClick={() => onSelectUsername && onSelectUsername(opp)}
                                    className="px-2 py-0.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-cyan-300 font-mono transition-colors cursor-pointer"
                                  >
                                    @{opp}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>

      {showGodStatsEditor && currentUser?.isGod && profile && (
        <OwnerStatsEditorModal
          isOpen={showGodStatsEditor}
          onClose={() => setShowGodStatsEditor(false)}
          actorUsername={currentUser.username}
          isActorGod={Boolean(currentUser.isGod)}
          targetUser={profile}
          onSaved={(updated) => {
            setProfile(updated);
            if (onUserUpdated) onUserUpdated(updated);
          }}
        />
      )}
    </div>
  );
};
