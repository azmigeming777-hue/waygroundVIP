import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types';
import { ownerEditUserStats, godSetUserRole } from '../utils/api';
import {
  X,
  Save,
  Crown,
  Flame,
  Heart,
  Eye,
  Trophy,
  Swords,
  BookOpen,
  Target,
  CheckCircle2,
  AlertCircle,
  User,
  Star,
  UserMinus,
} from 'lucide-react';

interface OwnerStatsEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  actorUsername: string;
  isActorGod?: boolean;
  targetUser: {
    username: string;
    displayName: string;
    bio?: string;
    totalScore: number;
    profileLikes?: number;
    profileViews?: number;
    pvpMatches: number;
    pvpWins: number;
    tryoutMatches: number;
    tryoutAvgAccuracy: number;
    isGod?: boolean;
    isOwner?: boolean;
    isVip?: boolean;
  };
  onSaved: (updatedUser: UserProfile) => void;
}

export const OwnerStatsEditorModal: React.FC<OwnerStatsEditorModalProps> = ({
  isOpen,
  onClose,
  actorUsername,
  isActorGod,
  targetUser,
  onSaved,
}) => {
  const [displayName, setDisplayName] = useState(targetUser.displayName || '');
  const [bio, setBio] = useState(targetUser.bio || '');
  const [totalScore, setTotalScore] = useState(String(targetUser.totalScore ?? 0));
  const [profileLikes, setProfileLikes] = useState(String(targetUser.profileLikes ?? 0));
  const [profileViews, setProfileViews] = useState(String(targetUser.profileViews ?? 0));
  const [pvpMatches, setPvpMatches] = useState(String(targetUser.pvpMatches ?? 0));
  const [pvpWins, setPvpWins] = useState(String(targetUser.pvpWins ?? 0));
  const [tryoutMatches, setTryoutMatches] = useState(String(targetUser.tryoutMatches ?? 0));
  const [tryoutAvgAccuracy, setTryoutAvgAccuracy] = useState(String(targetUser.tryoutAvgAccuracy ?? 0));
  const initialRole: 'owner' | 'vip' | 'regular' = targetUser.isOwner
    ? 'owner'
    : targetUser.isVip
    ? 'vip'
    : 'regular';
  const [roleTitle, setRoleTitle] = useState<'owner' | 'vip' | 'regular'>(initialRole);

  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDisplayName(targetUser.displayName || '');
    setBio(targetUser.bio || '');
    setTotalScore(String(targetUser.totalScore ?? 0));
    setProfileLikes(String(targetUser.profileLikes ?? 0));
    setProfileViews(String(targetUser.profileViews ?? 0));
    setPvpMatches(String(targetUser.pvpMatches ?? 0));
    setPvpWins(String(targetUser.pvpWins ?? 0));
    setTryoutMatches(String(targetUser.tryoutMatches ?? 0));
    setTryoutAvgAccuracy(String(targetUser.tryoutAvgAccuracy ?? 0));
    setRoleTitle(targetUser.isOwner ? 'owner' : targetUser.isVip ? 'vip' : 'regular');
    setFeedback(null);
  }, [isOpen, targetUser]);

  if (!isOpen) return null;

  const parseNum = (v: string, fallback = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(0, n) : fallback;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);

    const res = await ownerEditUserStats(actorUsername, targetUser.username, {
      displayName: displayName.trim() || targetUser.displayName,
      bio,
      totalScore: Math.round(parseNum(totalScore, targetUser.totalScore)),
      profileLikes: Math.round(parseNum(profileLikes, targetUser.profileLikes || 0)),
      profileViews: Math.round(parseNum(profileViews, targetUser.profileViews || 0)),
      pvpMatches: Math.round(parseNum(pvpMatches, targetUser.pvpMatches)),
      pvpWins: Math.round(parseNum(pvpWins, targetUser.pvpWins)),
      tryoutMatches: Math.round(parseNum(tryoutMatches, targetUser.tryoutMatches)),
      tryoutAvgAccuracy: Math.min(100, Math.round(parseNum(tryoutAvgAccuracy, targetUser.tryoutAvgAccuracy) * 10) / 10),
    });

    let finalUser = res.user;
    if (res.success && isActorGod && !targetUser.isGod && roleTitle !== initialRole) {
      const roleRes = await godSetUserRole(actorUsername, targetUser.username, roleTitle);
      if (roleRes.success && roleRes.user) {
        finalUser = roleRes.user;
      }
    }

    setIsSaving(false);
    if (res.success && finalUser) {
      setFeedback({ type: 'success', text: 'Semua statistik & title profil berhasil diperbarui!' });
      onSaved(finalUser);
      setTimeout(() => {
        onClose();
      }, 650);
    } else {
      setFeedback({ type: 'error', text: res.message || 'Gagal menyimpan perubahan profil.' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-lg rounded-3xl glass-modal border ${
          isActorGod ? 'border-red-500/60' : 'border-amber-400/60'
        } shadow-2xl overflow-hidden max-h-[92vh] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                isActorGod
                  ? 'bg-red-950/80 border-red-500/50 text-red-300'
                  : 'bg-amber-950/80 border-amber-400/50 text-amber-300'
              }`}
            >
              {isActorGod ? <Flame className="w-5 h-5" /> : <Crown className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black text-white truncate">
                Edit Profil & Statistik ({isActorGod ? 'GOD' : 'Owner'})
              </h3>
              <p className="text-[11px] text-slate-400 font-mono truncate">
                Target: @{targetUser.username}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          {/* Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-cyan-300" /> Nama Tampilan
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={30}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/90 border border-slate-700 focus:border-amber-400 text-white text-xs font-bold outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-amber-400" /> Total Skor / Leaderboard
              </label>
              <input
                type="number"
                min={0}
                value={totalScore}
                onChange={(e) => setTotalScore(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/90 border border-amber-500/40 focus:border-amber-400 text-amber-200 text-xs font-mono font-black outline-none"
              />
            </div>
          </div>

          {/* Bio */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-300">Bio Profil</label>
            <input
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={140}
              placeholder="Bio singkat profil..."
              className="w-full px-3 py-2 rounded-xl bg-slate-950/90 border border-slate-700 focus:border-amber-400 text-white text-xs outline-none"
            />
          </div>

          {/* Social Metrics: Likes & Views */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-rose-300 flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-rose-400" /> Jumlah Like
              </label>
              <input
                type="number"
                min={0}
                value={profileLikes}
                onChange={(e) => setProfileLikes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/90 border border-rose-500/35 focus:border-rose-400 text-white text-xs font-mono font-bold outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-cyan-300 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-cyan-400" /> Jumlah Lihat (Views)
              </label>
              <input
                type="number"
                min={0}
                value={profileViews}
                onChange={(e) => setProfileViews(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/90 border border-cyan-500/35 focus:border-cyan-400 text-white text-xs font-mono font-bold outline-none"
              />
            </div>
          </div>

          {/* PvP Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-purple-300 flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5 text-purple-400" /> Jumlah Main PvP
              </label>
              <input
                type="number"
                min={0}
                value={pvpMatches}
                onChange={(e) => setPvpMatches(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/90 border border-purple-500/35 focus:border-purple-400 text-white text-xs font-mono font-bold outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-emerald-300 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-emerald-400" /> Jumlah Menang PvP
              </label>
              <input
                type="number"
                min={0}
                value={pvpWins}
                onChange={(e) => setPvpWins(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/90 border border-emerald-500/35 focus:border-emerald-400 text-white text-xs font-mono font-bold outline-none"
              />
            </div>
          </div>

          {/* Tryout Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-sky-300 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-sky-400" /> Jumlah Main Tryout
              </label>
              <input
                type="number"
                min={0}
                value={tryoutMatches}
                onChange={(e) => setTryoutMatches(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/90 border border-sky-500/35 focus:border-sky-400 text-white text-xs font-mono font-bold outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-indigo-300 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-indigo-400" /> Akurasi Tryout (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step="0.1"
                value={tryoutAvgAccuracy}
                onChange={(e) => setTryoutAvgAccuracy(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950/90 border border-indigo-500/35 focus:border-indigo-400 text-white text-xs font-mono font-bold outline-none"
              />
            </div>
          </div>

          {/* Title Role Akun (Khusus GOD) */}
          {isActorGod && !targetUser.isGod && (
            <div className="p-3 rounded-2xl bg-slate-950/75 border border-amber-500/35 space-y-2">
              <label className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-amber-400" /> Title Role &amp; Akses Fitur (GOD)
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setRoleTitle('owner')}
                  className={`px-2.5 py-2 rounded-xl border text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                    roleTitle === 'owner'
                      ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5 text-amber-300" /> OWNER
                </button>
                <button
                  type="button"
                  onClick={() => setRoleTitle('vip')}
                  className={`px-2.5 py-2 rounded-xl border text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                    roleTitle === 'vip'
                      ? 'bg-purple-500/25 border-purple-400 text-purple-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Star className="w-3.5 h-3.5 text-purple-300" /> VIP
                </button>
                <button
                  type="button"
                  onClick={() => setRoleTitle('regular')}
                  className={`px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                    roleTitle === 'regular'
                      ? 'bg-rose-950/80 border-rose-400 text-rose-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <UserMinus className="w-3.5 h-3.5 text-rose-300" /> Hapus Title
                </button>
              </div>
            </div>
          )}

          {feedback && (
            <div
              className={`p-2.5 rounded-xl text-xs font-bold flex items-center gap-2 border ${
                feedback.type === 'success'
                  ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-200'
                  : 'bg-rose-950/70 border-rose-500/50 text-rose-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className={`px-4 py-2 rounded-xl text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-lg transition-all active:scale-95 disabled:opacity-60 ${
                isActorGod
                  ? 'bg-gradient-to-r from-red-600 to-rose-600 hover:brightness-110'
                  : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110'
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
