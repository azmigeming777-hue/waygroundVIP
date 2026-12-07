import React from 'react';
import { ShieldAlert, LogOut, Clock, UserX, Lock } from 'lucide-react';
import { BanInfo } from '../types';
import { RichGodText } from './RichGodText';

interface BannedScreenProps {
  banInfo: BanInfo;
  onSwitchAccount: () => void;
}

/**
 * Full-screen unclosable Ban Lock Screen displayed whenever a banned user attempts to log in,
 * refresh session, or gets banned in real time while online.
 */
export const BannedScreen: React.FC<BannedScreenProps> = ({ banInfo, onSwitchAccount }) => {
  const reasonText =
    banInfo.reason ||
    banInfo.banReason ||
    banInfo.bannedReason ||
    'Melanggar ketentuan dan aturan arena Wayground.';

  const formattedDate = banInfo.bannedAt
    ? new Date(banInfo.bannedAt).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Baru saja';

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/95 backdrop-blur-xl p-4 overflow-y-auto select-none">
      {/* Subtle Crimson Radial Glow */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_center,rgba(220,38,38,0.18)_0%,transparent_70%)]" />

      <div className="relative w-full max-w-lg rounded-3xl border-2 border-red-500/60 bg-slate-900/95 p-6 sm:p-8 shadow-[0_0_60px_rgba(220,38,38,0.35)] text-center space-y-6">
        {/* Top Security Icon */}
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-red-500/15 border border-red-500/40 shadow-inner">
          <ShieldAlert className="h-11 w-11 text-red-400 animate-pulse" />
        </div>

        {/* Title & Subtitle */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-red-500/20 border border-red-500/40 text-red-300 text-xs font-extrabold uppercase tracking-widest">
            <Lock className="w-3.5 h-3.5" />
            <span>AKSES AKUN DIBLOKIR PERMANEN</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Akun Anda Telah Dibanned
          </h1>
          {banInfo.username && (
            <p className="text-sm text-slate-300">
              Username:{' '}
              <span className="font-mono font-bold text-red-300">@{banInfo.username}</span>
            </p>
          )}
        </div>

        {/* Ban Reason Card with Custom Badge Emoji rendering */}
        <div className="rounded-2xl border border-red-500/35 bg-slate-950/90 p-5 text-left space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800 pb-2">
            <span className="font-bold uppercase tracking-wider text-red-400 flex items-center gap-1.5">
              <UserX className="w-3.5 h-3.5" />
              Alasan Penalti / Ban
            </span>
            {banInfo.bannedBy && (
              <span className="font-semibold text-amber-300">
                Eksekutor: {banInfo.bannedBy}
              </span>
            )}
          </div>

          <div className="text-base sm:text-lg font-bold text-slate-100 leading-relaxed break-words py-1">
            <RichGodText
              text={reasonText}
              badgeSizeClass="w-7 h-7 inline-block align-middle mx-1 object-contain"
            />
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 pt-2 border-t border-slate-800/80">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            <span>Waktu Eksekusi: {formattedDate}</span>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
          Akun yang sedang dalam status <span className="text-red-300 font-semibold">BANNED</span>{' '}
          tidak dapat masuk ke dalam sesi kuis, membuat room PvP, atau mengakses leaderboard hingga
          status ban dicabut oleh <span className="text-amber-300 font-bold">GOD</span>.
        </p>

        {/* Action Button: Switch Account / Logout */}
        <div className="pt-2">
          <button
            type="button"
            onClick={onSwitchAccount}
            className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl font-bold text-sm sm:text-base text-white bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 shadow-lg shadow-red-600/25 transition-all active:scale-[0.99]"
          >
            <LogOut className="w-5 h-5" />
            <span>Ganti Akun / Logout</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default BannedScreen;
