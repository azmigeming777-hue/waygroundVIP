import React, { useState, useEffect } from 'react';
import {
  X,
  Lock,
  Unlock,
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Flame,
  Save,
} from 'lucide-react';
import { isProtectionActive } from '../utils/security';
import { fetchWebSecurityConfig, fetchSecurityStatus, updateWebSecurityConfig } from '../utils/api';
import { ThemeId } from '../types';
import { getThemePreset } from '../utils/themes';

interface SecuritySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLockNow: () => void;
  themeId?: ThemeId;
  isGod?: boolean;
  username?: string;
  onSecurityUpdated?: (status: { isProtected: boolean; hint: string }) => void;
}

export const SecuritySettingsModal: React.FC<SecuritySettingsModalProps> = ({
  isOpen,
  onClose,
  onLockNow,
  themeId = 'cyber-purple',
  isGod = false,
  username = '',
  onSecurityUpdated,
}) => {
  const currentTheme = getThemePreset(themeId);
  const [isProtected, setIsProtected] = useState<boolean>(() => isProtectionActive());
  const [webPassword, setWebPassword] = useState<string>('');
  const [hintInput, setHintInput] = useState<string>('');
  const [showPass, setShowPass] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFeedbackMsg(null);
    setErrorMsg(null);

    if (isGod && username) {
      fetchWebSecurityConfig(username).then((res) => {
        if (res.success) {
          setWebPassword(res.password || '');
          setIsProtected(Boolean(res.isProtected));
          setHintInput(res.hint || '');
        }
      });
    } else {
      fetchSecurityStatus().then((res) => {
        if (res.success) {
          setIsProtected(Boolean(res.isProtected));
          setHintInput(res.hint || '');
        }
      });
    }
  }, [isOpen, isGod, username]);

  if (!isOpen) return null;

  const handleSaveSecurity = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isGod || !username) return;

    const cleanPass = webPassword.trim();
    if (isProtected && !cleanPass) {
      setErrorMsg('Password web tidak boleh kosong saat proteksi aktif.');
      return;
    }

    setIsSaving(true);
    setErrorMsg(null);
    setFeedbackMsg(null);

    const res = await updateWebSecurityConfig({
      username,
      password: cleanPass,
      isProtected,
      hint: hintInput.trim(),
    });

    setIsSaving(false);
    if (res.success) {
      setFeedbackMsg(res.message || 'Password web berhasil diperbarui!');
      if (onSecurityUpdated) {
        onSecurityUpdated({
          isProtected: Boolean(res.isProtected),
          hint: res.hint || '',
        });
      }
      setTimeout(() => setFeedbackMsg(null), 3500);
    } else {
      setErrorMsg(res.message || 'Gagal menyimpan pengaturan sandi web.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div
        className={`glass-card rounded-3xl max-w-lg w-full p-6 sm:p-7 border shadow-2xl relative max-h-[90vh] overflow-y-auto custom-scrollbar ${
          isGod ? 'border-red-500/60 bg-[#120003]/95' : 'border-white/20'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div
              className={`w-9 h-9 rounded-xl border flex items-center justify-center ${
                isGod
                  ? 'bg-red-500/20 border-red-500/50 text-red-400'
                  : 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
              }`}
            >
              {isGod ? <Flame className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white leading-tight flex items-center gap-2">
                <span>{isGod ? 'Kontrol Password Web (GOD)' : 'Proteksi Sandi Web'}</span>
                {isGod && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-600 text-white font-black">
                    GOD ONLY
                  </span>
                )}
              </h3>
              <p className="text-[11px] text-slate-400">
                {isGod
                  ? 'Ubah kata sandi akses web kapan saja secara langsung'
                  : 'Proteksi akses masuk web aktif'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
            title="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-4 space-y-4">
          {/* Status Box */}
          <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 block">
                Status Keamanan Web
              </span>
              <p className="text-xs text-slate-400 mt-0.5">
                {isProtected
                  ? 'Web terkunci. Pengunjung wajib memasukkan kata sandi untuk masuk.'
                  : 'Web terbuka bebas tanpa kata sandi.'}
              </p>
            </div>

            {isGod ? (
              <button
                type="button"
                onClick={() => setIsProtected(!isProtected)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 flex items-center gap-1.5 border cursor-pointer transition-all ${
                  isProtected
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.3)] hover:bg-emerald-500/30'
                    : 'bg-red-950/60 text-red-300 border-red-500/40 hover:bg-red-900/60'
                }`}
              >
                {isProtected ? (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Aktif</span>
                  </>
                ) : (
                  <>
                    <Unlock className="w-3.5 h-3.5" />
                    <span>Nonaktif</span>
                  </>
                )}
              </button>
            ) : (
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 flex items-center gap-1.5 border ${
                  isProtected
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                {isProtected ? (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Aktif</span>
                  </>
                ) : (
                  <>
                    <Unlock className="w-3.5 h-3.5" />
                    <span>Nonaktif</span>
                  </>
                )}
              </span>
            )}
          </div>

          {isGod ? (
            /* GOD-ONLY LIVE WEB PASSWORD EDITOR */
            <form onSubmit={handleSaveSecurity} className="space-y-3.5 p-4 rounded-2xl bg-[#1a0004]/85 border border-red-500/45">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-red-400 flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-red-500" />
                  Ubah Password Web (Khusus GOD)
                </span>
              </div>

              {errorMsg && (
                <div className="p-2.5 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-200 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {feedbackMsg && (
                <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{feedbackMsg}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-300 block">
                  Kata Sandi Akses Web:
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={webPassword}
                    onChange={(e) => setWebPassword(e.target.value)}
                    placeholder="Masukkan password web baru..."
                    className="w-full px-3 py-2.5 pr-10 rounded-xl bg-slate-950 border border-red-500/45 text-white text-sm font-semibold placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-red-500/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 cursor-pointer"
                    title={showPass ? 'Sembunyikan' : 'Lihat Password'}
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-300 block">
                  Petunjuk Sandi / Hint (Opsional):
                </label>
                <input
                  type="text"
                  value={hintInput}
                  onChange={(e) => setHintInput(e.target.value.slice(0, 80))}
                  placeholder="Kosongkan jika tidak ingin ada petunjuk"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs placeholder:text-slate-600 focus:outline-none focus:border-red-400"
                />
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:brightness-110 text-white text-xs font-black shadow-[0_0_18px_rgba(255,20,36,0.45)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 active:scale-[0.99] transition-all"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Menyimpan...' : 'Simpan Password Web'}</span>
              </button>
            </form>
          ) : (
            /* NON-GOD VIEW: Read-only Notice (Does not expose password or allow editing) */
            <div className="p-4 rounded-2xl bg-cyan-950/30 border border-cyan-500/30 space-y-2.5">
              <div className="flex items-center gap-2 text-cyan-300 text-xs font-bold uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                <span>Keamanan Terkunci Khusus GOD</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Kata sandi akses web dikelola secara eksklusif oleh akun tier tertinggi <strong>GOD</strong>. Pengunjung atau akun lainnya tidak dapat melihat maupun mengubah kata sandi web.
              </p>
            </div>
          )}

          {/* Quick Lock Action */}
          <div className="pt-1 flex items-center justify-between gap-2">
            {isProtected ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLockNow();
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 hover:text-amber-300 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>Kunci Web Sekarang</span>
              </button>
            ) : (
              <div />
            )}

            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2 rounded-xl bg-gradient-to-r ${currentTheme.actionBtnGradient} hover:brightness-110 text-white text-xs font-bold shadow-md cursor-pointer`}
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
