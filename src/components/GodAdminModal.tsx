import React, { useState, useEffect, useMemo, useRef } from 'react';
import { UserProfile, ThemeId, ModeratorPermissions } from '../types';
import { ThemePreset, getThemePreset } from '../utils/themes';
import {
  fetchGodUsers,
  godBanUser,
  godDeleteUser,
  godSetUserRole,
  godSetModerator,
} from '../utils/api';
import {
  OwnerBadge,
  VipBadge,
  GodBadge,
  ModBadge,
} from './OwnerBadge';
import { OwnerNameText } from './OwnerNameText';
import { UserAvatar } from './UserAvatar';
import { OwnerStatsEditorModal } from './OwnerStatsEditorModal';
import { CustomBadgeEmojiPicker } from './CustomBadgeEmojiPicker';
import { RichGodText } from './RichGodText';
import {
  X,
  Search,
  ShieldAlert,
  Ban,
  CheckCircle2,
  Trash2,
  RefreshCw,
  SlidersHorizontal,
  AlertTriangle,
  UserCheck,
  Crown,
  Star,
  Flame,
  Eye,
  UserMinus,
  ShieldCheck,
} from 'lucide-react';

interface GodAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  onUserUpdated?: (updatedUser: UserProfile) => void;
  onOpenPublicProfile?: (username: string) => void;
  theme?: ThemePreset;
  themeId?: ThemeId;
}

type FilterTab = 'all' | 'active' | 'privileged' | 'moderators' | 'banned';

const DEFAULT_NEW_MOD_PERMS: ModeratorPermissions = {
  canBan: false,
  canBroadcast: true,
  canSpectate: true,
  canIntervene: false,
  canTroll: false,
  canBlessSmite: false,
  canGhostMode: false,
};

const MOD_PERM_ITEMS: Array<{
  key: keyof ModeratorPermissions;
  label: string;
  desc: string;
  iconSrc: string;
}> = [
  {
    key: 'canSpectate',
    label: 'Live Spectate & Reaksi',
    desc: 'Tonton room PvP aktif, lihat jawaban live, & kirim reaksi badge',
    iconSrc: '/icons/spectate_eye.svg',
  },
  {
    key: 'canBroadcast',
    label: 'Global / Room Broadcast',
    desc: 'Kirim pengumuman layar penuh dengan efek teks & suara kedatangan',
    iconSrc: '/icons/royal_trumpet.svg',
  },
  {
    key: 'canBan',
    label: 'Ban & Unban Pemain',
    desc: 'Blokir login & paksa logout akun pelanggar (tidak bisa ban GOD)',
    iconSrc: '/icons/mod_shield.svg',
  },
  {
    key: 'canIntervene',
    label: 'Intervensi Arena PvP',
    desc: 'Aktifkan Time Freeze (bekukan waktu) & Bonus Round 2x/3x Poin',
    iconSrc: '/icons/time_freeze.svg',
  },
  {
    key: 'canTroll',
    label: 'Chaos / Troll & Soundboard',
    desc: 'Kirim Flip Screen, Runaway Button, Badge Storm, Glitch & Soundboard',
    iconSrc: '/icons/chaos_glitch.svg',
  },
  {
    key: 'canBlessSmite',
    label: 'Blessing & Divine Smite',
    desc: 'Beri buff 2x XP/Poin sementara atau kirim teguran kilat Smite',
    iconSrc: '/icons/lightning-god.svg',
  },
  {
    key: 'canGhostMode',
    label: 'Ghost Mode (Stealth)',
    desc: 'Sembunyikan status online dari daftar publik & lobi',
    iconSrc: '/icons/ghost_cloak.svg',
  },
];

export const GodAdminModal: React.FC<GodAdminModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onUserUpdated,
  onOpenPublicProfile,
  theme,
  themeId = 'cyber-purple',
}) => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Action sub-panels per user
  const [roleTarget, setRoleTarget] = useState<UserProfile | null>(null);
  const [isSavingRole, setIsSavingRole] = useState(false);

  const [modTarget, setModTarget] = useState<UserProfile | null>(null);
  const [modEnabled, setModEnabled] = useState(false);
  const [modPerms, setModPerms] = useState<ModeratorPermissions>(DEFAULT_NEW_MOD_PERMS);
  const [isSavingMod, setIsSavingMod] = useState(false);

  const [banTarget, setBanTarget] = useState<UserProfile | null>(null);
  const [banReasonInput, setBanReasonInput] = useState('');
  const [isProcessingBan, setIsProcessingBan] = useState(false);
  const banReasonRef = useRef<HTMLTextAreaElement | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<UserProfile | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [statsTarget, setStatsTarget] = useState<UserProfile | null>(null);

  const currentTheme = theme || getThemePreset(themeId);
  const isActorGod = Boolean(currentUser.isGod);
  const isActorMod = Boolean(currentUser.isModerator);
  const canActorBan = Boolean(isActorGod || currentUser.moderatorPermissions?.canBan);

  const loadUsers = async () => {
    setIsLoading(true);
    const res = await fetchGodUsers(currentUser.username);
    setIsLoading(false);
    if (res.success) {
      setUsers(res.users);
    } else {
      setNotice({ type: 'error', text: res.message || 'Gagal memuat daftar pengguna.' });
    }
  };

  useEffect(() => {
    if (!isOpen || (!isActorGod && !isActorMod)) return;
    setNotice(null);
    setRoleTarget(null);
    setModTarget(null);
    setBanTarget(null);
    setDeleteTarget(null);
    loadUsers();
  }, [isOpen, currentUser.username, isActorGod, isActorMod]);

  const showTempNotice = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const counts = useMemo(() => {
    const banned = users.filter((u) => u.isBanned).length;
    const privileged = users.filter((u) => Boolean(u.isGod || u.isOwner || u.isVip)).length;
    const moderators = users.filter((u) => Boolean(u.isModerator && !u.isGod)).length;
    return {
      all: users.length,
      active: users.length - banned,
      privileged,
      moderators,
      banned,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (filterTab === 'active' && u.isBanned) return false;
      if (filterTab === 'banned' && !u.isBanned) return false;
      if (filterTab === 'privileged' && !(u.isGod || u.isOwner || u.isVip)) return false;
      if (filterTab === 'moderators' && !(u.isModerator && !u.isGod)) return false;
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery, filterTab]);

  if (!isOpen || (!isActorGod && !isActorMod)) return null;

  const insertTokenIntoBanReason = (token: string) => {
    const el = banReasonRef.current;
    if (!el) {
      setBanReasonInput((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${token} `);
      return;
    }
    const start = el.selectionStart ?? banReasonInput.length;
    const end = el.selectionEnd ?? banReasonInput.length;
    const next = `${banReasonInput.slice(0, start)}${token} ${banReasonInput.slice(end)}`;
    setBanReasonInput(next);
    requestAnimationFrame(() => {
      el.focus({ preventScroll: true });
      const pos = start + token.length + 1;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleOpenModDrawer = (target: UserProfile) => {
    setRoleTarget(null);
    setBanTarget(null);
    setDeleteTarget(null);
    setModTarget(target);
    setModEnabled(Boolean(target.isModerator));
    setModPerms(
      target.isModerator && target.moderatorPermissions
        ? { ...DEFAULT_NEW_MOD_PERMS, ...target.moderatorPermissions }
        : { ...DEFAULT_NEW_MOD_PERMS }
    );
  };

  const handleSaveModerator = async (nextIsMod: boolean, nextPerms: ModeratorPermissions) => {
    if (!modTarget) return;
    setIsSavingMod(true);
    const res = await godSetModerator(
      currentUser.username,
      modTarget.username,
      nextIsMod,
      nextPerms
    );
    setIsSavingMod(false);
    if (res.success && res.user) {
      setUsers((prev) =>
        prev.map((u) =>
          u.username.toLowerCase() === res.user!.username.toLowerCase()
            ? { ...u, ...res.user! }
            : u
        )
      );
      if (onUserUpdated) onUserUpdated(res.user);
      showTempNotice('success', res.message || 'Izin Moderator berhasil disimpan.');
      setModTarget(null);
    } else {
      showTempNotice('error', res.message || 'Gagal menyimpan izin Moderator.');
    }
  };

  const handleSetRole = async (target: UserProfile, role: 'owner' | 'vip' | 'regular') => {
    setIsSavingRole(true);
    const res = await godSetUserRole(currentUser.username, target.username, role);
    setIsSavingRole(false);
    if (res.success && res.user) {
      setUsers((prev) =>
        prev.map((u) =>
          u.username.toLowerCase() === res.user!.username.toLowerCase()
            ? { ...u, ...res.user! }
            : u
        )
      );
      if (onUserUpdated) onUserUpdated(res.user);
      showTempNotice('success', res.message || 'Title pengguna berhasil diperbarui!');
      setRoleTarget(null);
    } else {
      showTempNotice('error', res.message || 'Gagal memperbarui title pengguna.');
    }
  };

  const handleConfirmBanToggle = async (target: UserProfile, shouldBan: boolean, reason?: string) => {
    setIsProcessingBan(true);
    const res = await godBanUser(currentUser.username, target.username, shouldBan, reason);
    setIsProcessingBan(false);
    if (res.success && res.user) {
      setUsers((prev) =>
        prev.map((u) =>
          u.username.toLowerCase() === res.user!.username.toLowerCase()
            ? {
                ...u,
                isBanned: res.user!.isBanned,
                banReason: res.user!.banReason || res.user!.bannedReason,
                bannedReason: res.user!.bannedReason || res.user!.banReason,
                bannedAt: res.user!.bannedAt,
                bannedBy: res.user!.bannedBy,
              }
            : u
        )
      );
      showTempNotice('success', res.message || 'Status ban diperbarui.');
      setBanTarget(null);
      setBanReasonInput('');
    } else {
      showTempNotice('error', res.message || 'Gagal mengubah status ban.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    const targetName = deleteTarget.username;
    const res = await godDeleteUser(currentUser.username, targetName);
    setIsDeleting(false);
    if (res.success) {
      setUsers((prev) => prev.filter((u) => u.username.toLowerCase() !== targetName.toLowerCase()));
      showTempNotice('success', res.message || `Akun @${targetName} berhasil dihapus.`);
      setDeleteTarget(null);
    } else {
      showTempNotice('error', res.message || 'Gagal menghapus akun.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-[#0B0D12] border border-white/12 rounded-2xl overflow-hidden flex flex-col max-h-[90vh] relative shadow-[0_24px_80px_rgba(0,0,0,0.85)] animate-fade-in-up"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#0E1017] border-b border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                isActorGod
                  ? 'bg-[#E5B85B]/12 border-[#E5B85B]/30 text-[#E5B85B]'
                  : 'bg-sky-400/12 border-sky-400/30 text-sky-400'
              }`}
            >
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-white flex items-center gap-2 truncate">
                <span>Manajemen Akun &amp; Moderasi</span>
                <span className="text-xs font-medium text-zinc-400">
                  · {isActorGod ? 'GOD' : 'Moderator'}
                </span>
              </h3>
              <p className="text-xs text-zinc-500 truncate mt-0.5">
                {isActorGod
                  ? 'Kelola Moderator & 7 izin akses, Role, Ban dengan Custom Badge Emoji, dan hapus akun'
                  : 'Kelola moderasi akun sesuai izin Moderator Anda'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={loadUsers}
              disabled={isLoading}
              className="w-9 h-9 rounded-lg border border-white/10 hover:border-white/20 text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              title="Muat Ulang Daftar Akun"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-[#E5B85B]' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-lg border border-white/10 hover:border-white/20 text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Tutup panel moderasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Notice Banner */}
        {notice && (
          <div
            className={`px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 border-b ${
              notice.type === 'success'
                ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
                : 'bg-rose-950/90 border-rose-500/40 text-rose-200'
            }`}
          >
            {notice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="px-4 sm:px-5 py-3 border-b border-white/10 bg-black/25 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'all' as FilterTab, label: `Semua (${counts.all})` },
              { id: 'active' as FilterTab, label: `Aktif (${counts.active})` },
              { id: 'moderators' as FilterTab, label: `Moderator (${counts.moderators})` },
              { id: 'privileged' as FilterTab, label: `Owner & VIP (${counts.privileged})` },
              { id: 'banned' as FilterTab, label: `Ter-Ban (${counts.banned})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                  filterTab === tab.id
                    ? tab.id === 'banned'
                      ? 'bg-rose-600/85 border-rose-400/70 text-white'
                      : tab.id === 'moderators'
                      ? 'bg-cyan-600/85 border-cyan-300/70 text-white'
                      : `bg-gradient-to-r ${currentTheme.actionBtnGradient} border-white/25 text-white`
                    : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari username atau nama..."
              className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-red-400/70 text-white text-xs placeholder-slate-500 outline-none"
            />
          </div>
        </div>

        {/* Inline Action Drawers (Moderator Permissions / Title Role / Ban / Delete) */}
        {modTarget && isActorGod && (
          <div className="mx-4 sm:mx-5 mt-3 p-4 rounded-2xl bg-slate-950/95 border border-cyan-400/60 shadow-xl space-y-3 shrink-0 max-h-[55vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src="/icons/mod_shield.svg"
                  alt=""
                  className="w-5 h-5 object-contain shrink-0"
                />
                <span className="text-xs sm:text-sm font-black text-white truncate">
                  Jabatan Moderator &amp; Toggle Izin Akses — @{modTarget.username}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModTarget(null)}
                className="p-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-black text-cyan-200 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-cyan-400" />
                  <span>Status Jabatan Moderator</span>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Saat diangkat baru, izin default yang aktif adalah <b>Spectate</b> dan <b>Broadcast</b>. Akun GOD selalu kebal dari efek Troll/Ban Moderator.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !modEnabled;
                  setModEnabled(next);
                  if (next && !modTarget.isModerator) {
                    setModPerms({ ...DEFAULT_NEW_MOD_PERMS });
                  }
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-all cursor-pointer shrink-0 ${
                  modEnabled
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.4)]'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-cyan-400/50'
                }`}
              >
                {modEnabled ? 'Moderator Aktif' : 'Jadikan Moderator'}
              </button>
            </div>

            {modEnabled && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-cyan-300">
                    Toggle 7 Izin Akses Moderator
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setModPerms({
                          canBan: true,
                          canBroadcast: true,
                          canSpectate: true,
                          canIntervene: true,
                          canTroll: true,
                          canBlessSmite: true,
                          canGhostMode: true,
                        })
                      }
                      className="px-2 py-0.5 rounded-lg bg-cyan-950/80 border border-cyan-500/40 text-[10px] font-bold text-cyan-200 hover:bg-cyan-900 cursor-pointer"
                    >
                      Aktifkan Semua
                    </button>
                    <button
                      type="button"
                      onClick={() => setModPerms({ ...DEFAULT_NEW_MOD_PERMS })}
                      className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-[10px] font-bold text-slate-300 hover:text-white cursor-pointer"
                    >
                      Reset Default (Spectate + Broadcast)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {MOD_PERM_ITEMS.map((item) => {
                    const active = Boolean(modPerms[item.key]);
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          setModPerms((prev) => ({
                            ...prev,
                            [item.key]: !prev[item.key],
                          }))
                        }
                        className={`p-2.5 rounded-xl border text-left transition-all flex items-start justify-between gap-2.5 cursor-pointer ${
                          active
                            ? 'bg-cyan-950/65 border-cyan-400/75 text-white shadow-[0_0_12px_rgba(34,211,238,0.18)]'
                            : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <img
                            src={item.iconSrc}
                            alt=""
                            className="w-5 h-5 object-contain shrink-0 mt-0.5"
                            loading="lazy"
                            decoding="async"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-black text-white truncate">
                              {item.label}
                            </div>
                            <div className="text-[10px] text-slate-300/85 leading-snug">
                              {item.desc}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase shrink-0 ${
                            active
                              ? 'bg-cyan-400 text-slate-950'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {active ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              {modTarget.isModerator ? (
                <button
                  type="button"
                  disabled={isSavingMod}
                  onClick={() => handleSaveModerator(false, DEFAULT_NEW_MOD_PERMS)}
                  className="px-3 py-1.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-500/50 text-rose-200 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  Cabut Jabatan Moderator
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModTarget(null)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 text-slate-300 text-xs font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isSavingMod}
                  onClick={() => handleSaveModerator(modEnabled, modPerms)}
                  className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-50"
                >
                  {isSavingMod ? 'Menyimpan...' : 'Simpan Pengaturan Moderator'}
                </button>
              </div>
            </div>
          </div>
        )}

        {roleTarget && isActorGod && (
          <div className="mx-4 sm:mx-5 mt-3 p-4 rounded-2xl bg-slate-950/95 border border-amber-400/55 shadow-xl space-y-3 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Crown className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="text-xs sm:text-sm font-black text-white truncate">
                  Atur Title &amp; Fitur untuk @{roleTarget.username}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setRoleTarget(null)}
                className="p-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="text-xs text-slate-300">
              Pilih title untuk langsung membuka fitur <b className="text-amber-300">OWNER</b> atau{' '}
              <b className="text-purple-300">VIP</b> di akun ini, atau hapus title untuk mengembalikannya menjadi user biasa.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                disabled={isSavingRole}
                onClick={() => handleSetRole(roleTarget, 'owner')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-50 ${
                  roleTarget.isOwner
                    ? 'bg-amber-950/80 border-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.25)]'
                    : 'bg-slate-900/90 border-amber-500/40 hover:bg-amber-950/50'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5" /> Title OWNER
                  </span>
                  {roleTarget.isOwner && (
                    <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-400 text-slate-950">
                      Aktif
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  User langsung mendapat lencana &amp; bisa mencoba seluruh fitur Owner.
                </p>
              </button>

              <button
                type="button"
                disabled={isSavingRole}
                onClick={() => handleSetRole(roleTarget, 'vip')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-50 ${
                  !roleTarget.isOwner && roleTarget.isVip
                    ? 'bg-purple-950/80 border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.25)]'
                    : 'bg-slate-900/90 border-purple-500/40 hover:bg-purple-950/50'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="text-xs font-black text-purple-300 flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5" /> Title VIP
                  </span>
                  {!roleTarget.isOwner && roleTarget.isVip && (
                    <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-purple-400 text-slate-950">
                      Aktif
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  User langsung mendapat lencana VIP &amp; bisa mencoba fitur warna/tema VIP.
                </p>
              </button>

              <button
                type="button"
                disabled={isSavingRole || (!roleTarget.isOwner && !roleTarget.isVip)}
                onClick={() => handleSetRole(roleTarget, 'regular')}
                className="p-3 rounded-xl border bg-rose-950/50 hover:bg-rose-950/85 border-rose-500/45 text-left transition-all cursor-pointer disabled:opacity-40"
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-xs font-black text-rose-300 flex items-center gap-1.5">
                    <UserMinus className="w-3.5 h-3.5" /> Hapus Title
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  Cabut title Owner / VIP agar akun kembali menjadi user biasa.
                </p>
              </button>
            </div>
          </div>
        )}

        {banTarget && canActorBan && (
          <div className="mx-4 sm:mx-5 mt-3 p-4 rounded-2xl bg-rose-950/90 border border-rose-500/60 shadow-xl space-y-3 shrink-0 max-h-[58vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-200 text-xs sm:text-sm font-black">
                <Ban className="w-4 h-4 text-rose-400" />
                <span>Ban Akun @{banTarget.username}</span>
              </div>
              <button
                type="button"
                onClick={() => setBanTarget(null)}
                className="p-1 rounded-lg bg-black/30 text-rose-200 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-rose-200/85">
              Akun yang di-ban akan langsung dipaksa keluar (real-time force logout) dan melihat layar blokir penuh beserta alasan &amp; Custom Badge Emoji di bawah ini.
            </p>
            <textarea
              ref={banReasonRef}
              value={banReasonInput}
              onChange={(e) => setBanReasonInput(e.target.value)}
              rows={2}
              maxLength={500}
              placeholder="Tulis alasan ban... Klik Custom Badge Emoji di bawah untuk menyisipkan [badge:nama_file.png]"
              className="w-full px-3 py-2 rounded-xl bg-slate-950/90 border border-rose-500/50 text-white text-xs placeholder-slate-400 outline-none focus:border-rose-400 resize-none"
            />

            <CustomBadgeEmojiPicker
              mode="insert-token"
              compact
              previewText={banReasonInput}
              label="Sisipkan Custom Badge Emoji ke Alasan Ban (1-Klik dari public/custom-badges/)"
              onSelectBadgeToken={(token) => insertTokenIntoBanReason(token)}
            />

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setBanTarget(null)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 text-slate-300 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isProcessingBan}
                onClick={() => handleConfirmBanToggle(banTarget, true, banReasonInput)}
                className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>{isProcessingBan ? 'Memproses...' : 'Konfirmasi Ban Sekarang'}</span>
              </button>
            </div>
          </div>
        )}

        {deleteTarget && isActorGod && (
          <div className="mx-4 sm:mx-5 mt-3 p-4 rounded-2xl bg-red-950/95 border border-red-500/75 shadow-xl space-y-3 shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-red-200 text-xs sm:text-sm font-black">
                <AlertTriangle className="w-4 h-4 text-red-400" />
                <span>Hapus Permanen Akun @{deleteTarget.username}?</span>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="p-1 rounded-lg bg-black/30 text-red-200 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-red-200/90">
              Tindakan ini permanen. Akun <b className="text-white">@{deleteTarget.username}</b>, seluruh skor, serta riwayat Tryout &amp; PvP miliknya akan dihapus dari database.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 text-slate-300 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-4 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeleting ? 'Menghapus...' : 'Ya, Hapus Permanen'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Users List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5">
          {isLoading ? (
            <div className="py-14 text-center text-slate-400 flex flex-col items-center gap-2">
              <div className="w-7 h-7 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs">Memuat seluruh akun pengguna...</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              Tidak ada akun yang cocok dengan filter saat ini.
            </div>
          ) : (
            filteredUsers.map((u) => {
              const isSelf = u.username.toLowerCase() === currentUser.username.toLowerCase();
              const isProtectedGod = Boolean(u.isGod);
              const reasonText = u.banReason || u.bannedReason;

              return (
                <div
                  key={u.username}
                  className={`p-3.5 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                    u.isBanned
                      ? 'bg-rose-950/35 border-rose-500/50'
                      : u.isGod
                      ? 'bg-gradient-to-r from-[#240207] via-slate-950 to-[#2c030a] border-red-500/60'
                      : u.isModerator
                      ? 'bg-cyan-950/25 border-cyan-500/45'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {/* User Identity */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="shrink-0 overflow-visible">
                      <UserAvatar
                        avatar={u.avatar}
                        size="sm"
                        isGod={Boolean(u.isGod)}
                        godStyle={u.godBorderStyle}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <OwnerNameText
                          name={u.displayName}
                          isGod={u.isGod}
                          isOwner={u.isOwner}
                          isVip={u.isVip}
                          effect={u.ownerNameEffect}
                          animation={u.ownerNameAnimation}
                          godStyle={u.godNameStyle}
                          className="text-sm font-black truncate max-w-[160px]"
                        />
                        {u.isGod ? (
                          <GodBadge
                            size="xs"
                            godStyle={u.godTitleStyle}
                            displayRole={u.godDisplayRole}
                            badgeId={u.activeBadgeId}
                          />
                        ) : u.isOwner ? (
                          <OwnerBadge isOwner badgeId={u.activeBadgeId} size="xs" showLabel />
                        ) : u.isVip ? (
                          <VipBadge size="xs" showLabel />
                        ) : null}

                        {u.isModerator && !u.isGod && <ModBadge size="xs" showLabel />}

                        {u.isBanned && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-rose-600/90 text-white text-[9px] font-black uppercase tracking-wider">
                            <Ban className="w-2.5 h-2.5" /> BANNED
                          </span>
                        )}

                        {isSelf && (
                          <span className="px-1.5 py-0.5 rounded bg-white/15 text-[9px] font-bold text-white uppercase">
                            Anda
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-slate-400 flex-wrap mt-0.5">
                        <span className="font-mono text-cyan-300">@{u.username}</span>
                        <span>•</span>
                        <span className="font-bold text-amber-300">
                          {u.totalScore.toLocaleString('id-ID')} skor
                        </span>
                        <span>•</span>
                        <span>{u.pvpWins} PvP Win</span>
                      </div>

                      {u.isBanned && reasonText && (
                        <div className="text-[11px] text-rose-200 mt-1.5 px-2.5 py-1 rounded-lg bg-rose-950/70 border border-rose-500/35 inline-block">
                          <span className="text-rose-400 font-bold mr-1">Alasan ban:</span>
                          <RichGodText text={reasonText} badgeSizeClass="w-4 h-4" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* GOD & MOD Action Buttons */}
                  <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                    {onOpenPublicProfile && (
                      <button
                        type="button"
                        onClick={() => onOpenPublicProfile(u.username)}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        title="Lihat Profil"
                      >
                        <Eye className="w-3.5 h-3.5 text-cyan-300" />
                      </button>
                    )}

                    {isActorGod && (
                      <button
                        type="button"
                        onClick={() => setStatsTarget(u)}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        title="Edit Statistik & Skor"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5 text-amber-300" />
                        <span className="hidden sm:inline">Stat</span>
                      </button>
                    )}

                    {!isProtectedGod && !isSelf ? (
                      <>
                        {isActorGod && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenModDrawer(u)}
                              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                                u.isModerator
                                  ? 'bg-cyan-950/85 hover:bg-cyan-900 border-cyan-400/70 text-cyan-200'
                                  : 'bg-slate-900/90 hover:bg-cyan-950/60 border-cyan-500/40 text-cyan-300'
                              }`}
                              title="Atur Jabatan Moderator & 7 Izin Akses"
                            >
                              <img
                                src="/icons/mod_shield.svg"
                                alt=""
                                className="w-3.5 h-3.5 object-contain"
                              />
                              <span>{u.isModerator ? 'Izin Mod' : 'Jadikan Mod'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setModTarget(null);
                                setBanTarget(null);
                                setDeleteTarget(null);
                                setRoleTarget(u);
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-amber-950/75 hover:bg-amber-900/80 border border-amber-400/55 text-amber-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                              title="Beri atau Hapus Title Owner / VIP"
                            >
                              <Crown className="w-3.5 h-3.5 text-amber-300" />
                              <span>{u.isOwner || u.isVip ? 'Title' : 'Beri Title'}</span>
                            </button>
                          </>
                        )}

                        {canActorBan && (
                          <>
                            {u.isBanned ? (
                              <button
                                type="button"
                                disabled={isProcessingBan}
                                onClick={() => handleConfirmBanToggle(u, false)}
                                className="px-2.5 py-1.5 rounded-xl bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-400/60 text-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-50"
                                title="Cabut Ban Akun Ini"
                              >
                                <UserCheck className="w-3.5 h-3.5 text-emerald-300" />
                                <span>Unban</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setRoleTarget(null);
                                  setModTarget(null);
                                  setDeleteTarget(null);
                                  setBanTarget(u);
                                  setBanReasonInput('');
                                }}
                                className="px-2.5 py-1.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-500/60 text-rose-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                                title="Ban Akun Ini"
                              >
                                <Ban className="w-3.5 h-3.5 text-rose-400" />
                                <span>Ban</span>
                              </button>
                            )}
                          </>
                        )}

                        {isActorGod && (
                          <button
                            type="button"
                            onClick={() => {
                              setRoleTarget(null);
                              setModTarget(null);
                              setBanTarget(null);
                              setDeleteTarget(u);
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-red-950/85 hover:bg-red-800 border border-red-500/65 text-red-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                            title="Hapus Akun Permanen"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-red-400" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <span className="px-2 py-1 rounded-lg bg-red-950/40 border border-red-500/30 text-[10px] font-bold text-red-300 inline-flex items-center gap-1">
                        <Flame className="w-3 h-3" /> Terlindungi
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {statsTarget && isActorGod && (
        <OwnerStatsEditorModal
          isOpen={Boolean(statsTarget)}
          onClose={() => setStatsTarget(null)}
          actorUsername={currentUser.username}
          isActorGod={true}
          targetUser={statsTarget}
          onSaved={(updated) => {
            setUsers((prev) =>
              prev.map((item) =>
                item.username.toLowerCase() === updated.username.toLowerCase()
                  ? { ...item, ...updated }
                  : item
              )
            );
            if (onUserUpdated) onUserUpdated(updated);
          }}
        />
      )}
    </div>
  );
};
