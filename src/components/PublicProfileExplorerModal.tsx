import React, { useState, useEffect } from 'react';
import { LeaderboardEntry, UserProfile, ThemeId } from '../types';
import { ThemePreset, getThemePreset } from '../utils/themes';
import {
  fetchPublicProfiles,
  toggleProfileLike,
  getShareableProfileUrl,
} from '../utils/api';
import { OwnerBadge, VipBadge, GodBadge, CustomTitleBadge } from './OwnerBadge';
import { OwnerNameText, OWNER_THEME_CONFIGS } from './OwnerNameText';
import { UserAvatar, GodFireAvatarFrame } from './UserAvatar';
import { getGodStyleConfig } from '../utils/godStyles';
import {
  X,
  Search,
  Users,
  Eye,
  Heart,
  Share2,
  Check,
  Trophy,
  Swords,
  BookOpen,
  RefreshCw,
  Sparkles,
  ExternalLink,
} from 'lucide-react';

interface PublicProfileExplorerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: UserProfile | null;
  onViewProfile: (username: string) => void;
  theme?: ThemePreset;
  themeId?: ThemeId;
}

type SortMode = 'score' | 'views' | 'likes' | 'pvp';

export const PublicProfileExplorerModal: React.FC<PublicProfileExplorerModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onViewProfile,
  theme,
  themeId = 'cyber-purple',
}) => {
  const [profiles, setProfiles] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('score');
  const [copiedUser, setCopiedUser] = useState<string | null>(null);
  const [likingUser, setLikingUser] = useState<string | null>(null);

  const currentTheme = theme || getThemePreset(themeId);

  const loadProfiles = () => {
    setIsLoading(true);
    fetchPublicProfiles()
      .then((res) => {
        if (res.success && Array.isArray(res.profiles)) {
          setProfiles(res.profiles);
        }
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    if (!isOpen) return;
    loadProfiles();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopyShareLink = async (e: React.MouseEvent, username: string) => {
    e.stopPropagation();
    const url = getShareableProfileUrl(username);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const el = document.createElement('input');
        el.value = url;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopiedUser(username);
      setTimeout(() => setCopiedUser((prev) => (prev === username ? null : prev)), 2000);
    } catch {
      setCopiedUser(username);
      setTimeout(() => setCopiedUser((prev) => (prev === username ? null : prev)), 2000);
    }
  };

  const handleQuickLike = async (e: React.MouseEvent, targetUsername: string) => {
    e.stopPropagation();
    if (!currentUser || likingUser) return;
    setLikingUser(targetUsername);
    try {
      const res = await toggleProfileLike(targetUsername, currentUser.username);
      if (res.success) {
        setProfiles((prev) =>
          prev.map((item) =>
            item.username.toLowerCase() === targetUsername.toLowerCase()
              ? {
                  ...item,
                  profileLikes: res.profileLikes ?? item.profileLikes,
                  likedBy: res.likedBy ?? item.likedBy,
                }
              : item
          )
        );
      }
    } finally {
      setLikingUser(null);
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = profiles
    .filter((p) => {
      if (!normalizedQuery) return true;
      return (
        p.username.toLowerCase().includes(normalizedQuery) ||
        p.displayName.toLowerCase().includes(normalizedQuery) ||
        (p.bio || '').toLowerCase().includes(normalizedQuery)
      );
    })
    .sort((a, b) => {
      if (sortMode === 'views') {
        return (b.profileViews || 0) - (a.profileViews || 0) || b.totalScore - a.totalScore;
      }
      if (sortMode === 'likes') {
        return (b.profileLikes || 0) - (a.profileLikes || 0) || b.totalScore - a.totalScore;
      }
      if (sortMode === 'pvp') {
        return b.pvpWins - a.pvpWins || b.totalScore - a.totalScore;
      }
      return b.totalScore - a.totalScore;
    });

  const viewerKey = currentUser?.username?.toLowerCase() || '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-xl animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl glass-modal rounded-3xl overflow-hidden flex flex-col max-h-[90vh] relative animate-fade-in-up"
      >
        {/* Ambient Orbs */}
        <div
          className={`absolute -top-24 -right-24 w-80 h-80 rounded-full blur-3xl pointer-events-none opacity-60 animate-orb-float ${currentTheme.ambientOrbs.orb1}`}
        />
        <div
          className={`absolute -bottom-24 -left-24 w-80 h-80 rounded-full blur-3xl pointer-events-none opacity-50 animate-orb-float-delayed ${currentTheme.ambientOrbs.orb2}`}
        />

        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-white/10 bg-white/[0.03] flex flex-wrap items-center justify-between gap-3 relative z-10 shrink-0">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl border flex items-center justify-center shadow-lg ${currentTheme.badgeBgClass} ${currentTheme.accentClass}`}
            >
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
                <span>Komunitas & Profil Publik</span>
                <span className="text-[11px] px-2.5 py-0.5 rounded-lg bg-white/10 border border-white/15 text-cyan-200 font-bold">
                  {profiles.length} Pemain
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Jelajahi profil keren pemain lain, beri suka, dan bagikan tautan profilmu ke siapa saja
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {currentUser && (
              <button
                type="button"
                onClick={(e) => handleCopyShareLink(e, currentUser.username)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
                  copiedUser === currentUser.username
                    ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                    : `bg-gradient-to-r ${currentTheme.actionBtnGradient} border-white/20 text-white hover:brightness-110 shadow-md`
                }`}
              >
                {copiedUser === currentUser.username ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Link Profilmu Disalin!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Bagikan Profil Saya</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={loadProfiles}
              disabled={isLoading}
              className="p-2 rounded-xl glass-tile text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Muat Ulang Direktori"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-cyan-300' : ''}`} />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl glass-tile text-slate-300 hover:text-white transition-colors cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Search & Sort Controls */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-white/10 bg-black/20 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 relative z-10 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'score' as SortMode, label: 'Top Poin', icon: Trophy },
              { id: 'views' as SortMode, label: 'Paling Dilihat', icon: Eye },
              { id: 'likes' as SortMode, label: 'Terfavorit', icon: Heart },
              { id: 'pvp' as SortMode, label: 'Juara PvP', icon: Swords },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = sortMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSortMode(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer border ${
                    active
                      ? `bg-gradient-to-r ${currentTheme.actionBtnGradient} border-white/25 text-white shadow-md`
                      : 'glass-tile text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, @username, atau bio..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-black/35 border border-white/15 text-white text-xs placeholder-slate-400 focus:outline-none focus:border-cyan-400/60"
            />
          </div>
        </div>

        {/* Profiles Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 relative z-10">
          {isLoading ? (
            <div className="py-16 text-center text-slate-300 flex flex-col items-center gap-3">
              <div
                className={`w-8 h-8 border-2 border-current ${currentTheme.accentClass} border-t-transparent rounded-full animate-spin`}
              />
              <p className="text-xs font-semibold">Memuat profil publik komunitas...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <Sparkles className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-sm font-bold text-slate-200">
                Belum ada profil publik yang cocok
              </p>
              <p className="text-xs text-slate-400">
                Coba kata kunci pencarian lain atau pastikan profilmu diatur ke Publik.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map((player) => {
                const cardStyle =
                  (player.ownerThemeId && OWNER_THEME_CONFIGS[player.ownerThemeId]) ||
                  (player.isGod
                    ? OWNER_THEME_CONFIGS['inferno-lava']
                    : player.isOwner
                    ? OWNER_THEME_CONFIGS['royal-gold']
                    : OWNER_THEME_CONFIGS['aurora-glass']);

                const isSelf =
                  currentUser &&
                  currentUser.username.toLowerCase() === player.username.toLowerCase();
                const isLiked = Boolean(viewerKey && (player.likedBy || []).includes(viewerKey));

                return (
                  <div
                    key={player.username}
                    onClick={() => onViewProfile(player.username)}
                    className={`group rounded-2xl p-4 border backdrop-blur-xl transition-all duration-300 cursor-pointer relative overflow-hidden hover:-translate-y-0.5 ${cardStyle.cardBgClass} ${cardStyle.borderClass} hover:brightness-110`}
                  >
                    {/* Top Specular Edge */}
                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent pointer-events-none" />

                    <div className="flex items-start gap-3.5 relative z-10">
                      {/* Avatar */}
                      {player.isGod ? (
                        <GodFireAvatarFrame size="lg" className="w-14 h-14" godStyle={player.godBorderStyle}>
                          <UserAvatar
                            avatar={player.avatar}
                            size="md"
                            showBadge={false}
                            className="text-xl"
                            glow
                            accentColor={getGodStyleConfig(player.godBorderStyle).swatchSecondary}
                          />
                        </GodFireAvatarFrame>
                      ) : (
                        <div
                          className={`w-14 h-14 rounded-2xl p-0.5 shrink-0 bg-gradient-to-br ${
                            player.isOwner
                              ? 'from-amber-300 via-yellow-500 to-amber-700 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                              : player.isVip
                              ? 'from-purple-400 via-fuchsia-500 to-indigo-600'
                              : 'from-cyan-400 via-indigo-500 to-purple-600'
                          }`}
                        >
                          <div className="w-full h-full bg-slate-950/90 rounded-[14px] flex items-center justify-center overflow-hidden">
                            <UserAvatar
                              avatar={player.avatar}
                              size="md"
                              showBadge={false}
                              className="text-xl"
                            />
                          </div>
                        </div>
                      )}

                      {/* Identity */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <OwnerNameText
                            name={player.displayName}
                            isGod={player.isGod}
                            isOwner={player.isOwner}
                            isVip={player.isVip}
                            effect={player.ownerNameEffect}
                            animation={player.ownerNameAnimation}
                            godStyle={player.godNameStyle}
                            className="text-sm sm:text-base font-black truncate max-w-[180px]"
                          />
                          {player.isGod ? (
                            <GodBadge size="xs" godStyle={player.godTitleStyle} displayRole={player.godDisplayRole} badgeId={player.activeBadgeId} />
                          ) : player.isOwner ? (
                            <OwnerBadge
                              isOwner={true}
                              badgeId={player.activeBadgeId}
                              size="xs"
                              showLabel
                            />
                          ) : player.isVip ? (
                            <VipBadge size="xs" showLabel />
                          ) : null}
                          {player.customTitle && (
                            <CustomTitleBadge
                              title={player.customTitle}
                              color={player.customTitleColor}
                              size="xs"
                            />
                          )}
                          {isSelf && (
                            <span className="px-1.5 py-0.5 rounded-md bg-white/15 text-[9px] font-black text-white uppercase">
                              Anda
                            </span>
                          )}
                        </div>

                        <p className="text-[11px] font-mono text-cyan-300 mt-0.5">
                          @{player.username}
                        </p>

                        <p className="text-xs text-slate-300/90 mt-1.5 line-clamp-2 min-h-[2rem]">
                          {player.bio && player.bio.trim().length > 0
                            ? player.bio
                            : 'Aktif berlatih kuis & duel PvP di Wayground Flashcard.'}
                        </p>
                      </div>
                    </div>

                    {/* Mini Metrics Strip */}
                    <div className="grid grid-cols-3 gap-2 mt-3.5 pt-3 border-t border-white/10 text-center relative z-10">
                      <div className="rounded-xl bg-black/25 px-2 py-1.5 border border-white/5">
                        <span className="text-[10px] text-slate-400 block">Poin</span>
                        <span className="text-xs font-black text-amber-300">
                          {player.totalScore.toLocaleString('id-ID')}
                        </span>
                      </div>
                      <div className="rounded-xl bg-black/25 px-2 py-1.5 border border-white/5">
                        <span className="text-[10px] text-slate-400 block">PvP Win</span>
                        <span className="text-xs font-black text-fuchsia-300 flex items-center justify-center gap-1">
                          <Swords className="w-3 h-3" /> {player.pvpWins}
                        </span>
                      </div>
                      <div className="rounded-xl bg-black/25 px-2 py-1.5 border border-white/5">
                        <span className="text-[10px] text-slate-400 block">Akurasi</span>
                        <span className="text-xs font-black text-cyan-300 flex items-center justify-center gap-1">
                          <BookOpen className="w-3 h-3" /> {player.tryoutAvgAccuracy}%
                        </span>
                      </div>
                    </div>

                    {/* Social Footer */}
                    <div className="flex items-center justify-between gap-2 mt-3 relative z-10">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-300 bg-black/25 px-2 py-1 rounded-lg border border-white/10">
                          <Eye className="w-3 h-3 text-cyan-300" />
                          {(player.profileViews || 0).toLocaleString('id-ID')}
                        </span>

                        <button
                          type="button"
                          onClick={(e) => handleQuickLike(e, player.username)}
                          disabled={!currentUser || likingUser === player.username}
                          className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg border font-bold transition-all cursor-pointer ${
                            isLiked
                              ? 'bg-rose-500/25 border-rose-400/60 text-rose-200'
                              : 'bg-black/25 border-white/10 text-slate-300 hover:border-rose-400/40 hover:text-rose-200'
                          }`}
                        >
                          <Heart
                            className={`w-3 h-3 ${isLiked ? 'fill-rose-400 text-rose-300' : 'text-rose-300'}`}
                          />
                          {(player.profileLikes || 0).toLocaleString('id-ID')}
                        </button>

                        <button
                          type="button"
                          onClick={(e) => handleCopyShareLink(e, player.username)}
                          className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg bg-black/25 hover:bg-white/15 border border-white/10 text-slate-300 hover:text-white transition-all cursor-pointer"
                          title="Salin link profil"
                        >
                          {copiedUser === player.username ? (
                            <Check className="w-3 h-3 text-emerald-300" />
                          ) : (
                            <Share2 className="w-3 h-3 text-indigo-300" />
                          )}
                        </button>
                      </div>

                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-white/90 group-hover:text-cyan-200 transition-colors">
                        <span>Lihat Profil</span>
                        <ExternalLink className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
