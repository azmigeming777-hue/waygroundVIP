import React, { useState, useRef, useEffect } from 'react';
import {
  Crown,
  Sparkles,
  Palette,
  X,
  Check,
  FolderOpen,
  Image as ImageIcon,
  RotateCcw,
  CheckCircle2,
  Wand2,
  Smile,
  Activity,
  ShieldCheck,
  Lock,
  Star,
  Zap,
  KeyRound,
  Eye,
  EyeOff,
  AlertCircle,
  Flame,
  Camera,
  Trash2,
} from 'lucide-react';
import { UserProfile, OwnerNameEffect, OwnerNameAnimation, CustomBadgeItem, GodStyleId, GodDisplayRole } from '../types';
import {
  OwnerNameText,
  OWNER_EFFECT_CONFIGS,
  OWNER_ANIMATION_CONFIGS,
  getDeterministicEffectForUsername,
} from './OwnerNameText';
import { OwnerBadge, VipBadge, GodBadge } from './OwnerBadge';
import { UserAvatar, GodFireAvatarFrame, isImageAvatar } from './UserAvatar';
import { GodInteractiveBackdrop } from './GodInteractiveBackdrop';
import { prepareAvatarDataUrl } from '../utils/avatarUpload';
import { OWNER_BADGES, getOwnerBadge } from '../utils/badges';
import { GOD_STYLE_IDS, GOD_STYLE_CONFIGS, getGodStyleConfig } from '../utils/godStyles';
import {
  updateOwnerStyle,
  fetchCustomBadges,
  activateVipStatus,
  fetchVipPassword,
  updateVipPassword,
  updateGodAvatar,
  fetchWebSecurityConfig,
  updateWebSecurityConfig,
} from '../utils/api';

interface OwnerCustomizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  onProfileUpdated: (updatedUser: UserProfile) => void;
  onSecurityUpdated?: (status: { isProtected: boolean; hint: string }) => void;
}

export const OwnerCustomizationModal: React.FC<OwnerCustomizationModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onProfileUpdated,
  onSecurityUpdated,
}) => {
  if (!isOpen) return null;

  const isGod = Boolean(currentUser.isGod);
  const isOwner = Boolean(currentUser.isOwner || isGod);
  const isVip = Boolean(currentUser.isVip || isOwner);

  const ownerExclusiveEffects: OwnerNameEffect[] = ['sovereign-gold', 'celestial-aegis', 'imperial-amethyst', 'royal-emerald'];
  const sanitizeNonGodEffect = (eff?: OwnerNameEffect): OwnerNameEffect => {
    if (eff) {
      if (!isGod && eff === 'crimson-inferno') {
        return isOwner ? 'sovereign-gold' : isVip ? 'cyberpunk-rgb' : getDeterministicEffectForUsername(currentUser.username);
      }
      if (!isOwner && ownerExclusiveEffects.includes(eff)) {
        return isVip ? 'cyberpunk-rgb' : getDeterministicEffectForUsername(currentUser.username);
      }
      return eff;
    }
    return isGod ? 'crimson-inferno' : isOwner ? 'sovereign-gold' : isVip ? 'cyberpunk-rgb' : getDeterministicEffectForUsername(currentUser.username);
  };

  const [activeTab, setActiveTab] = useState<'name_effects' | 'badges'>('name_effects');
  const [displayName, setDisplayName] = useState(currentUser.displayName || currentUser.username);
  const [selectedEffect, setSelectedEffect] = useState<OwnerNameEffect>(
    sanitizeNonGodEffect(currentUser.ownerNameEffect)
  );
  const [selectedAnimation, setSelectedAnimation] = useState<OwnerNameAnimation>(
    currentUser.ownerNameAnimation || (isGod ? 'flame-flicker' : isOwner ? 'sovereign-float' : 'none')
  );
  const [selectedBadgeId, setSelectedBadgeId] = useState<string>(
    currentUser.activeBadgeId || (isOwner ? 'owner_crown' : '')
  );
  const [godBorderStyle, setGodBorderStyle] = useState<GodStyleId>(
    currentUser.godBorderStyle || 'inferno-red'
  );
  const [godTitleStyle, setGodTitleStyle] = useState<GodStyleId>(
    currentUser.godTitleStyle || 'inferno-red'
  );
  const [godNameStyle, setGodNameStyle] = useState<GodStyleId>(
    currentUser.godNameStyle || 'inferno-red'
  );
  const [godDisplayRole, setGodDisplayRole] = useState<GodDisplayRole>(
    currentUser.godDisplayRole || 'god'
  );

  const [customBadgesList, setCustomBadgesList] = useState<CustomBadgeItem[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // VIP Activation State (for regular users)
  const [vipCodeInput, setVipCodeInput] = useState('');
  const [showVipInputPass, setShowVipInputPass] = useState(false);
  const [isActivatingVip, setIsActivatingVip] = useState(false);
  const [vipSuccessMessage, setVipSuccessMessage] = useState<string | null>(null);

  // Owner VIP Password Management State
  const [currentVipPassword, setCurrentVipPassword] = useState('VIP123');
  const [newVipPasswordInput, setNewVipPasswordInput] = useState('VIP123');
  const [isUpdatingVipPass, setIsUpdatingVipPass] = useState(false);
  const [vipPassFeedback, setVipPassFeedback] = useState<string | null>(null);

  // GOD Profile Photo Upload State
  const [isUploadingGodAvatar, setIsUploadingGodAvatar] = useState(false);
  const [godAvatarFeedback, setGodAvatarFeedback] = useState<string | null>(null);
  const godAvatarInputRef = useRef<HTMLInputElement>(null);

  // GOD Live Web Password Control State
  const [webPasswordInput, setWebPasswordInput] = useState('');
  const [webIsProtected, setWebIsProtected] = useState(true);
  const [webHintInput, setWebHintInput] = useState('');
  const [showWebPass, setShowWebPass] = useState(false);
  const [isUpdatingWebPass, setIsUpdatingWebPass] = useState(false);
  const [webPassFeedback, setWebPassFeedback] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDisplayName(currentUser.displayName || currentUser.username);
    setSelectedEffect(sanitizeNonGodEffect(currentUser.ownerNameEffect));
    setSelectedAnimation(currentUser.ownerNameAnimation || (isGod ? 'flame-flicker' : isOwner ? 'sovereign-float' : 'none'));
    setSelectedBadgeId(currentUser.activeBadgeId || (isOwner ? 'owner_crown' : ''));
    setGodBorderStyle(currentUser.godBorderStyle || 'inferno-red');
    setGodTitleStyle(currentUser.godTitleStyle || 'inferno-red');
    setGodNameStyle(currentUser.godNameStyle || 'inferno-red');
    setGodDisplayRole(currentUser.godDisplayRole || 'god');
    if (isOwner) {
      loadFolderBadges();
      fetchVipPassword(currentUser.username).then((res) => {
        if (res.success && res.vipPassword) {
          setCurrentVipPassword(res.vipPassword);
          setNewVipPasswordInput(res.vipPassword);
        }
      });
    }
    if (isGod && isOpen) {
      fetchWebSecurityConfig(currentUser.username).then((res) => {
        if (res.success) {
          if (typeof res.password === 'string') setWebPasswordInput(res.password);
          if (typeof res.isProtected === 'boolean') setWebIsProtected(res.isProtected);
          if (typeof res.hint === 'string') setWebHintInput(res.hint);
        }
      });
    }
  }, [currentUser, isOpen, isOwner, isVip, isGod]);

  const loadFolderBadges = async () => {
    try {
      const res = await fetchCustomBadges();
      if (res.success && res.badges) {
        setCustomBadgesList(res.badges);
      }
    } catch {
      // ignore
    }
  };

  const handleActivateVip = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const code = vipCodeInput.trim();
    if (!code) {
      setErrorMessage('Password VIP wajib diisi untuk mengaktifkan VIP!');
      return;
    }
    setIsActivatingVip(true);
    setErrorMessage(null);
    try {
      const res = await activateVipStatus(currentUser.username, code);
      if (res.success && res.user) {
        setVipSuccessMessage(res.message || 'Selamat! Akun Anda kini berstatus VIP Wayground!');
        onProfileUpdated(res.user);
        setVipCodeInput('');
        setTimeout(() => {
          setVipSuccessMessage(null);
        }, 4000);
      } else {
        setErrorMessage(res.message || 'Password VIP tidak valid. Periksa kembali password Anda.');
      }
    } catch {
      setErrorMessage('Terjadi gangguan saat memverifikasi password VIP');
    } finally {
      setIsActivatingVip(false);
    }
  };

  const handleUpdateVipPassword = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanPass = newVipPasswordInput.trim();
    if (!cleanPass || cleanPass.length < 3) {
      setErrorMessage('Password VIP minimal 3 karakter');
      return;
    }
    setIsUpdatingVipPass(true);
    setVipPassFeedback(null);
    try {
      const res = await updateVipPassword(currentUser.username, cleanPass);
      if (res.success && res.vipPassword) {
        setCurrentVipPassword(res.vipPassword);
        setVipPassFeedback(res.message || 'Password VIP berhasil diperbarui!');
        setTimeout(() => setVipPassFeedback(null), 3500);
      } else {
        setErrorMessage(res.message || 'Gagal mengubah password VIP');
      }
    } catch {
      setErrorMessage('Terjadi gangguan saat menyimpan password VIP baru');
    } finally {
      setIsUpdatingVipPass(false);
    }
  };

  const handleGodAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isGod) return;
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMessage(null);
    setGodAvatarFeedback(null);
    setIsUploadingGodAvatar(true);
    try {
      const base64Data = await prepareAvatarDataUrl(file);
      const res = await updateGodAvatar(currentUser.username, base64Data, {
        isGod: true,
        displayName: currentUser.displayName,
      });
      if (res.success && res.user) {
        onProfileUpdated(res.user);
        setGodAvatarFeedback('Foto profil GOD berhasil diperbarui!');
        setTimeout(() => setGodAvatarFeedback(null), 3500);
      } else {
        setErrorMessage(res.message || 'Gagal mengunggah foto profil GOD');
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Terjadi gangguan saat mengunggah foto profil'
      );
    } finally {
      setIsUploadingGodAvatar(false);
    }
  };

  const handleResetGodAvatar = async () => {
    if (!isGod) return;
    setErrorMessage(null);
    setGodAvatarFeedback(null);
    setIsUploadingGodAvatar(true);
    try {
      const res = await updateGodAvatar(currentUser.username, '✦', {
        isGod: true,
        displayName: currentUser.displayName,
      });
      if (res.success && res.user) {
        onProfileUpdated(res.user);
        setGodAvatarFeedback('Foto profil dikembalikan ke simbol bawaan.');
        setTimeout(() => setGodAvatarFeedback(null), 3000);
      } else {
        setErrorMessage(res.message || 'Gagal mereset foto profil');
      }
    } catch {
      setErrorMessage('Terjadi gangguan saat mereset foto profil');
    } finally {
      setIsUploadingGodAvatar(false);
    }
  };

  const handleUpdateWebPassword = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isGod) return;

    const cleanPass = webPasswordInput.trim();
    if (webIsProtected && cleanPass.length < 3) {
      setErrorMessage('Password web minimal 3 karakter saat proteksi aktif');
      return;
    }

    setErrorMessage(null);
    setWebPassFeedback(null);
    setIsUpdatingWebPass(true);
    try {
      const res = await updateWebSecurityConfig({
        username: currentUser.username,
        password: cleanPass || webPasswordInput,
        isProtected: webIsProtected,
        hint: webHintInput.trim(),
      });
      if (res.success) {
        setWebPassFeedback(res.message || 'Password web berhasil diperbarui!');
        onSecurityUpdated?.({
          isProtected: typeof res.isProtected === 'boolean' ? res.isProtected : webIsProtected,
          hint: typeof res.hint === 'string' ? res.hint : webHintInput.trim(),
        });
        setTimeout(() => setWebPassFeedback(null), 3500);
      } else {
        setErrorMessage(res.message || 'Gagal memperbarui password web');
      }
    } catch {
      setErrorMessage('Terjadi gangguan saat menyimpan password web');
    } finally {
      setIsUpdatingWebPass(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage('Harap pilih file gambar (PNG, JPG, WebP, SVG)');
      return;
    }

    if (file.size > 2.5 * 1024 * 1024) {
      setErrorMessage('Ukuran file maksimal 2.5MB');
      return;
    }

    setErrorMessage(null);
    const reader = new FileReader();
    reader.onload = () => {
      const base64Data = reader.result as string;
      setSelectedBadgeId(base64Data);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!displayName.trim()) {
      setErrorMessage('Nama profil tidak boleh kosong');
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);

    const res = await updateOwnerStyle(currentUser.username, {
      displayName: displayName.trim().slice(0, 30),
      ownerNameEffect: selectedEffect,
      ownerNameAnimation: selectedAnimation,
      activeBadgeId: isOwner ? selectedBadgeId : undefined,
      ...(isGod
        ? {
            godBorderStyle,
            godTitleStyle,
            godNameStyle,
            godDisplayRole,
          }
        : {}),
    });

    setIsSaving(false);

    if (res.success && res.user) {
      setSaveSuccess(true);
      onProfileUpdated(res.user);
      setTimeout(() => {
        setSaveSuccess(false);
        onClose();
      }, 1200);
    } else {
      setErrorMessage(res.message || 'Gagal menyimpan pengaturan ke server');
    }
  };

  const handleApplyAllGodStyle = (styleId: GodStyleId) => {
    const cfg = getGodStyleConfig(styleId);
    setGodBorderStyle(styleId);
    setGodTitleStyle(styleId);
    setGodNameStyle(styleId);
    setSelectedEffect(cfg.linkedNameEffect);
  };

  const handleResetToDefault = () => {
    if (isGod) {
      setSelectedEffect('crimson-inferno');
      setSelectedAnimation('flame-flicker');
      setSelectedBadgeId('owner_crown');
      setGodBorderStyle('inferno-red');
      setGodTitleStyle('inferno-red');
      setGodNameStyle('inferno-red');
      setGodDisplayRole('god');
    } else if (isOwner) {
      setSelectedEffect('sovereign-gold');
      setSelectedAnimation('sovereign-float');
      setSelectedBadgeId('owner_crown');
    } else if (isVip) {
      setSelectedEffect('cyberpunk-rgb');
      setSelectedAnimation('none');
    } else {
      setSelectedEffect(getDeterministicEffectForUsername(currentUser.username));
      setSelectedAnimation('none');
    }
    setDisplayName(currentUser.username);
  };

  // List of distinct color presets — 'crimson-inferno' is GOD-only; Sovereign presets are Owner/GOD-only!
  const availableEffects: OwnerNameEffect[] = [
    ...(isGod ? (['crimson-inferno', 'seraphic-white', 'titanium-ash', 'obsidian-black'] as OwnerNameEffect[]) : []),
    ...(isOwner ? (['sovereign-gold', 'celestial-aegis', 'imperial-amethyst', 'royal-emerald'] as OwnerNameEffect[]) : []),
    ...(!isGod ? (['seraphic-white', 'titanium-ash', 'obsidian-black'] as OwnerNameEffect[]) : []),
    'prism-glass',
    'aurora-borealis',
    'sakura-blossom',
    'cyber-lime',
    'solar-eclipse',
    'nebula-dream',
    'frost-platinum',
    'cyberpunk-rgb',
    'emerald-matrix',
    'sunset-flare',
    'ocean-abyss',
    'ruby-rose',
    'purple-galaxy',
    'neon-mint',
    'fire-lava',
    'ice-blue',
    'gold-glow',
    'electric-violet',
    'holographic',
    'default',
  ];

  const ownerExclusiveAnims: OwnerNameAnimation[] = ['sovereign-float', 'royal-aurora', 'starlight-drift'];
  const availableAnimations = Object.values(OWNER_ANIMATION_CONFIGS).filter(
    (anim) => isOwner || !ownerExclusiveAnims.includes(anim.id)
  );

  const activeGodCfg = isGod ? getGodStyleConfig(godNameStyle) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-lg animate-fade-in overflow-y-auto">
      {/* Unified scrollable frosted-glass modal */}
      <div
        className={`w-full max-w-[360px] sm:max-w-[410px] glass-modal rounded-2xl sm:rounded-3xl p-4 sm:p-5 border shadow-2xl relative transition-all duration-300 my-auto max-h-[92vh] overflow-y-auto custom-scrollbar ${
          isGod
            ? 'border-white/25'
            : isOwner
            ? 'border-amber-400/50 shadow-amber-950/40'
            : isVip
            ? 'border-purple-400/50 shadow-purple-950/40'
            : 'border-white/20 shadow-slate-950/50'
        }`}
        style={
          activeGodCfg
            ? {
                borderColor: `${activeGodCfg.swatchSecondary}88`,
                boxShadow: `0 20px 60px rgba(0,0,0,0.75), 0 0 28px ${activeGodCfg.swatchPrimary}28`,
              }
            : undefined
        }
      >
        {/* Glow ambient decoration inside card */}
        <div
          className={`absolute top-0 right-0 w-32 h-32 rounded-full blur-2xl pointer-events-none -mr-12 -mt-12 ${
            isGod ? '' : isOwner ? 'bg-amber-500/15' : 'bg-purple-500/20'
          }`}
          style={activeGodCfg ? { backgroundColor: `${activeGodCfg.swatchPrimary}2e` } : undefined}
        />
        <div
          className={`absolute bottom-0 left-0 w-32 h-32 rounded-full blur-2xl pointer-events-none -ml-12 -mb-12 ${
            isGod ? '' : isOwner ? 'bg-purple-500/15' : 'bg-cyan-500/15'
          }`}
          style={activeGodCfg ? { backgroundColor: `${activeGodCfg.swatchSecondary}24` } : undefined}
        />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-2.5 right-2.5 z-20 w-6 h-6 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center text-[10px] cursor-pointer transition-colors border border-white/10"
          title="Tutup"
        >
          ✕
        </button>

        {/* Top Icon Badge */}
        <div className="flex justify-center mb-2 mt-0.5 relative z-10">
          <div
            className={`w-12 h-12 rounded-2xl p-1 shadow-lg flex items-center justify-center border ${
              isGod
                ? 'border-white/35'
                : isOwner
                ? 'bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-600 border-amber-300/70 shadow-[0_0_20px_rgba(245,158,11,0.5)]'
                : isVip
                ? 'bg-gradient-to-br from-purple-500 via-indigo-600 to-amber-400 border-purple-400/50 shadow-[0_0_20px_rgba(168,85,247,0.4)]'
                : 'bg-gradient-to-br from-slate-700 via-slate-800 to-purple-900 border-purple-400/30'
            }`}
            style={
              activeGodCfg
                ? {
                    background: activeGodCfg.previewGradient,
                    borderColor: `${activeGodCfg.swatchHighlight}99`,
                    boxShadow: `0 0 20px ${activeGodCfg.swatchSecondary}66`,
                  }
                : undefined
            }
          >
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center relative">
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent pointer-events-none rounded-[14px]" />
              {isGod && activeGodCfg ? (
                <Flame
                  className="w-6 h-6 stroke-[2.2] animate-pulse relative z-10"
                  style={{
                    color: activeGodCfg.swatchHighlight,
                    fill: `${activeGodCfg.swatchSecondary}44`,
                    filter: `drop-shadow(0 0 8px ${activeGodCfg.swatchSecondary})`,
                  }}
                />
              ) : isOwner ? (
                <Crown className="w-6 h-6 text-amber-300 fill-amber-400/25 drop-shadow-[0_0_8px_rgba(245,158,11,0.8)] stroke-[2.2] animate-pulse relative z-10" />
              ) : isVip ? (
                <Star className="w-6 h-6 text-amber-300 fill-amber-300/40 drop-shadow-[0_0_8px_rgba(245,158,11,0.8)] stroke-[2.2] animate-pulse relative z-10" />
              ) : (
                <Sparkles className="w-6 h-6 text-purple-400 drop-shadow-[0_0_8px_rgba(168,85,247,0.7)] relative z-10" />
              )}
            </div>
          </div>
        </div>

        {/* Header Title */}
        <div className="text-center space-y-0.5 mb-3 relative z-10">
          <div
            style={
              activeGodCfg
                ? {
                    backgroundColor: `${activeGodCfg.swatchPrimary}22`,
                    borderColor: `${activeGodCfg.swatchSecondary}80`,
                    color: activeGodCfg.swatchHighlight,
                  }
                : undefined
            }
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[9px] font-bold uppercase tracking-wider mb-0.5 ${
              isGod
                ? ''
                : isOwner
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : isVip
                ? 'bg-purple-500/15 border-purple-500/40 text-purple-300'
                : 'bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            {isGod && activeGodCfg ? (
              <>
                <Flame
                  className="w-2.5 h-2.5"
                  style={{ color: activeGodCfg.swatchHighlight, fill: `${activeGodCfg.swatchSecondary}88` }}
                />
                <span>Fitur Khusus GOD</span>
              </>
            ) : isOwner ? (
              <>
                <Crown className="w-2.5 h-2.5 text-amber-400" />
                <span>Fitur Khusus Owner</span>
              </>
            ) : isVip ? (
              <>
                <Star className="w-2.5 h-2.5 text-amber-300 fill-amber-300" />
                <span>Member VIP Aktif</span>
              </>
            ) : (
              <>
                <Sparkles className="w-2.5 h-2.5 text-slate-400" />
                <span>Kustomisasi Nama Profil</span>
              </>
            )}
          </div>
          <h2 className="text-lg sm:text-xl font-black text-white tracking-tight font-display">
            {isGod ? 'Pengaturan Gaya GOD' : isOwner ? 'Pengaturan Gaya Owner' : isVip ? 'Warna Nama VIP' : 'Kustomisasi Nama Profil'}
          </h2>
          <p className="text-[10px] text-slate-300 leading-relaxed px-1">
            {isGod
              ? 'Kustomisasi nama tampilan, efek api crimson, & keistimewaan tier tertinggi GOD'
              : isOwner
              ? 'Kustomisasi nama tampilan, warna emas, & lencana khusus akun Owner'
              : isVip
              ? 'Kustomisasi nama tampilan & warna neon VIP aktif di seluruh web'
              : 'Ganti nama tampilan profil Anda secara gratis. Fitur Warna Teks Neon & Animasi khusus untuk Member VIP!'}
          </p>
        </div>

        {/* Live Preview Box */}
        <div
          style={
            isGod
              ? {
                  borderColor: `${getGodStyleConfig(godNameStyle).swatchPrimary}88`,
                  boxShadow: `inset 0 0 24px ${getGodStyleConfig(godNameStyle).swatchPrimary}22`,
                }
              : undefined
          }
          className={`mb-3 p-3 rounded-2xl border shadow-inner relative z-10 space-y-1.5 overflow-hidden ${
            isGod
              ? 'bg-slate-950/90'
              : isOwner
              ? 'bg-gradient-to-r from-amber-950/40 via-slate-950/90 to-purple-950/30 border-amber-500/30'
              : isVip
              ? 'bg-gradient-to-r from-purple-950/40 via-slate-950/90 to-indigo-950/30 border-purple-500/30'
              : 'bg-slate-950/90 border-slate-800'
          }`}
        >
          {isGod && (
            <GodInteractiveBackdrop
              key={godNameStyle}
              godStyle={godNameStyle}
              compact
              className="rounded-2xl opacity-90"
            />
          )}
          <div className="flex items-center justify-between text-[10px] text-slate-400 relative z-10">
            <span
              className={`flex items-center gap-1 font-bold uppercase tracking-wider ${
                isGod
                  ? getGodStyleConfig(godNameStyle).accentTextClass
                  : isOwner
                  ? 'text-amber-400'
                  : isVip
                  ? 'text-purple-300'
                  : 'text-slate-300'
              }`}
            >
              <Sparkles className="w-3 h-3" /> {isGod ? 'Pratinjau GOD & Efek Tema Aktif' : 'Pratinjau Nama'}
            </span>
            <button
              type="button"
              onClick={handleResetToDefault}
              className="text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
              title="Reset ke pengaturan awal"
            >
              <RotateCcw className="w-2.5 h-2.5" /> Reset
            </button>
          </div>

          <div className="p-2.5 rounded-xl glass-tile flex items-center justify-between gap-2.5 overflow-visible relative z-10">
            <div className="flex items-center gap-2.5 min-w-0 overflow-visible">
              <UserAvatar avatar={currentUser.avatar} size="sm" isGod={isGod} godStyle={godBorderStyle} />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <OwnerNameText
                    name={displayName || currentUser.username}
                    isGod={isGod}
                    isOwner={isOwner}
                    isVip={isVip}
                    effect={selectedEffect}
                    animation={selectedAnimation}
                    godStyle={godNameStyle}
                    className="text-sm sm:text-base font-black"
                  />
                  {isGod ? (
                    <GodBadge size="sm" godStyle={godTitleStyle} displayRole={godDisplayRole} badgeId={selectedBadgeId} />
                  ) : isOwner ? (
                    <OwnerBadge
                      isOwner={true}
                      badgeId={selectedBadgeId}
                      size="sm"
                      showLabel
                    />
                  ) : isVip ? (
                    <VipBadge size="xs" showLabel />
                  ) : (
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-bold">
                      Standar
                    </span>
                  )}
                </div>
                <p className="text-[10px] font-mono text-slate-400 truncate">@{currentUser.username}</p>
              </div>
            </div>

            <div className="shrink-0">
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[9px] font-bold flex items-center gap-1">
                <Activity className="w-2 h-2" /> Live
              </span>
            </div>
          </div>
        </div>

        {/* Tab Selection (For Owner: Colors vs Custom Badges; For GOD: Colors vs VIP Admin) */}
        {isOwner && (
          <div className="flex bg-slate-950/80 p-1 rounded-xl mb-3 border border-slate-800 relative z-10">
            <button
              type="button"
              onClick={() => setActiveTab('name_effects')}
              style={
                activeTab === 'name_effects' && activeGodCfg
                  ? {
                      backgroundColor: `${activeGodCfg.swatchSecondary}28`,
                      borderColor: `${activeGodCfg.swatchSecondary}77`,
                      color: activeGodCfg.swatchHighlight,
                    }
                  : undefined
              }
              className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'name_effects'
                  ? isGod
                    ? 'border shadow-sm'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-400/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Palette
                className={`w-3.5 h-3.5 ${isGod ? '' : 'text-amber-400'}`}
                style={activeGodCfg ? { color: activeGodCfg.swatchHighlight } : undefined}
              />
              <span>Warna & Efek</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('badges')}
              style={
                activeTab === 'badges' && activeGodCfg
                  ? {
                      backgroundColor: `${activeGodCfg.swatchSecondary}28`,
                      borderColor: `${activeGodCfg.swatchSecondary}77`,
                      color: activeGodCfg.swatchHighlight,
                    }
                  : undefined
              }
              className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'badges'
                  ? isGod
                    ? 'border shadow-sm'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-400/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {isGod ? (
                <>
                  <KeyRound
                    className="w-3.5 h-3.5"
                    style={activeGodCfg ? { color: activeGodCfg.swatchHighlight } : undefined}
                  />
                  <span>VIP & Sandi Web</span>
                </>
              ) : (
                <>
                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                  <span>Badge & Foto</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* VIP Success Notification */}
        {vipSuccessMessage && (
          <div className="mb-3 p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-semibold flex items-center gap-2 relative z-10">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{vipSuccessMessage}</span>
          </div>
        )}

        {/* Error Notification */}
        {errorMessage && (
          <div className="mb-3 p-2.5 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-300 text-xs font-semibold flex items-center gap-2 relative z-10">
            <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Settings Body - Continuous Scrolling with Entire Modal */}
        <div className="space-y-3.5 relative z-10">
          {/* Foto Profil Khusus GOD (Hanya muncul & bisa digunakan oleh akun GOD) */}
          {isGod && activeGodCfg && (activeTab === 'name_effects') && (
            <div
              className="p-3 rounded-2xl bg-slate-950/90 border space-y-2"
              style={{
                borderColor: `${activeGodCfg.swatchSecondary}66`,
                boxShadow: `inset 0 0 20px ${activeGodCfg.swatchPrimary}1f`,
              }}
            >
              <div className="flex items-center justify-between">
                <label
                  className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5"
                  style={{ color: activeGodCfg.swatchHighlight }}
                >
                  <Camera className="w-3.5 h-3.5" style={{ color: activeGodCfg.swatchSecondary }} />
                  <span>Foto Profil Khusus GOD</span>
                </label>
                <span
                  className="text-[9px] px-2 py-0.5 rounded border font-bold"
                  style={{
                    backgroundColor: `${activeGodCfg.swatchSecondary}22`,
                    borderColor: `${activeGodCfg.swatchSecondary}66`,
                    color: activeGodCfg.swatchHighlight,
                  }}
                >
                  GOD ONLY
                </span>
              </div>

              {godAvatarFeedback && (
                <div className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{godAvatarFeedback}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <GodFireAvatarFrame size="md" godStyle={godBorderStyle} className="w-11 h-11">
                    <UserAvatar avatar={currentUser.avatar} size="md" showBadge={false} />
                  </GodFireAvatarFrame>
                  <p className="text-[10px] text-slate-300 leading-snug">
                    Pasang foto kustom PNG/JPG/WebP/GIF/SVG sebagai avatar profil GOD di seluruh web (otomatis dikompresi, maks 15MB).
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    ref={godAvatarInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleGodAvatarUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => godAvatarInputRef.current?.click()}
                    disabled={isUploadingGodAvatar}
                    className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:brightness-110 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all disabled:opacity-50"
                  >
                    <Camera className="w-3 h-3" />
                    <span>{isUploadingGodAvatar ? 'Mengunggah...' : isImageAvatar(currentUser.avatar) ? 'Ganti Foto' : 'Upload Foto'}</span>
                  </button>

                  {isImageAvatar(currentUser.avatar) && (
                    <button
                      type="button"
                      onClick={handleResetGodAvatar}
                      disabled={isUploadingGodAvatar}
                      title="Kembalikan ke simbol bawaan"
                      className="p-1.5 rounded-xl bg-slate-800 hover:bg-rose-950 border border-slate-700 hover:border-rose-500/50 text-slate-300 hover:text-rose-200 cursor-pointer transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Koleksi Tema, Warna & Efek Unik GOD (Border Naga + Title GOD + Nama GOD + Tema Halaman Otomatis Selaras) */}
          {isGod && activeTab === 'name_effects' && (
            <div className="p-3 rounded-2xl bg-slate-950/85 border border-white/15 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-[11px] font-black uppercase tracking-wider text-white">
                    Koleksi Warna & Efek GOD
                  </span>
                </div>
                <span className="text-[9px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/35 font-bold">
                  Auto-Sync Web
                </span>
              </div>

              <p className="text-[10px] text-slate-300 leading-relaxed">
                Setiap warna memiliki <strong className="text-white">efek visual unik</strong> (Merah = Api, Biru = Hujan & Petir, Cyan = Salju, Pink = Sakura, Ungu = Meteor, Hijau = Kunang-kunang, Emas = Bintang). Tema halaman otomatis selaras!
              </p>

              {/* GOD Switchable Title Role (GOD / OWNER / VIP) */}
              <div className="p-2.5 rounded-xl bg-black/35 border border-white/10 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                    <Crown className="w-3 h-3 text-amber-400" />
                    Ganti Tampilan Title (Khusus GOD)
                  </span>
                  <span className="text-[9px] text-emerald-300 font-semibold">Hak GOD tetap aktif</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'god', label: 'Title GOD', desc: 'Tanduk Naga', activeCls: 'bg-red-950/80 border-red-400 text-red-200 shadow-[0_0_12px_rgba(239,68,68,0.35)]' },
                      { id: 'owner', label: 'Title OWNER', desc: 'Mahkota Emas', activeCls: 'bg-amber-950/80 border-amber-400 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.35)]' },
                      { id: 'vip', label: 'Title VIP', desc: 'Bintang VIP', activeCls: 'bg-purple-950/80 border-purple-400 text-purple-200 shadow-[0_0_12px_rgba(168,85,247,0.35)]' },
                    ] as const
                  ).map((roleOpt) => {
                    const active = godDisplayRole === roleOpt.id;
                    return (
                      <button
                        key={roleOpt.id}
                        type="button"
                        onClick={() => setGodDisplayRole(roleOpt.id)}
                        className={`p-2 rounded-xl border text-center cursor-pointer transition-all ${
                          active
                            ? roleOpt.activeCls
                            : 'bg-slate-900/75 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="text-[11px] font-black">{roleOpt.label}</div>
                        <div className="text-[9px] opacity-80">{roleOpt.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 1-Click Preset Sync Grid */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  1-Klik Sinkron Semua (Border + Title + Nama + Halaman)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {GOD_STYLE_IDS.map((styleId) => {
                    const cfg = GOD_STYLE_CONFIGS[styleId];
                    const isAllActive =
                      godBorderStyle === styleId &&
                      godTitleStyle === styleId &&
                      godNameStyle === styleId;
                    return (
                      <button
                        key={styleId}
                        type="button"
                        onClick={() => handleApplyAllGodStyle(styleId)}
                        className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                          isAllActive
                            ? 'bg-white/12 border-white/60 shadow-md scale-[1.01]'
                            : 'bg-slate-900/70 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded-lg shrink-0 border border-white/30 shadow-inner"
                          style={{
                            background: cfg.previewGradient,
                            boxShadow: `0 0 10px ${cfg.swatchPrimary}99`,
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-black text-white truncate flex items-center gap-1">
                            <span>{cfg.shortLabel}</span>
                            {isAllActive && <Check className="w-3 h-3 text-emerald-400 shrink-0" />}
                          </div>
                          <div className="text-[9px] text-slate-400 truncate">{cfg.effectLabel}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mix & Match Individual Selectors */}
              <div className="space-y-2 pt-2 border-t border-white/10">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Atau Mix & Match Warna Terpisah
                </div>

                {/* Border Naga */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold text-slate-200">Border Naga & Aura Glow</span>
                    <span className={`font-semibold ${getGodStyleConfig(godBorderStyle).accentTextClass}`}>
                      {getGodStyleConfig(godBorderStyle).effectLabel}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {GOD_STYLE_IDS.map((styleId) => {
                      const cfg = GOD_STYLE_CONFIGS[styleId];
                      const active = godBorderStyle === styleId;
                      return (
                        <button
                          key={`border-${styleId}`}
                          type="button"
                          onClick={() => setGodBorderStyle(styleId)}
                          title={`${cfg.shortLabel} — ${cfg.effectLabel}`}
                          className={`px-2 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                            active
                              ? 'bg-white/15 border-white text-white shadow-sm'
                              : 'bg-slate-900/75 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/35"
                            style={{ backgroundColor: cfg.swatchPrimary, boxShadow: `0 0 6px ${cfg.swatchSecondary}` }}
                          />
                          <span>{cfg.shortLabel.split(' ')[0]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Title GOD */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold text-slate-200">Title Badge GOD</span>
                    <span className={`font-semibold ${getGodStyleConfig(godTitleStyle).accentTextClass}`}>
                      {getGodStyleConfig(godTitleStyle).shortLabel}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {GOD_STYLE_IDS.map((styleId) => {
                      const cfg = GOD_STYLE_CONFIGS[styleId];
                      const active = godTitleStyle === styleId;
                      return (
                        <button
                          key={`title-${styleId}`}
                          type="button"
                          onClick={() => setGodTitleStyle(styleId)}
                          title={`${cfg.shortLabel} — ${cfg.effectLabel}`}
                          className={`px-2 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                            active
                              ? 'bg-white/15 border-white text-white shadow-sm'
                              : 'bg-slate-900/75 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/35"
                            style={{ backgroundColor: cfg.swatchPrimary, boxShadow: `0 0 6px ${cfg.swatchSecondary}` }}
                          />
                          <span>{cfg.shortLabel.split(' ')[0]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Nama GOD */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold text-slate-200">Nama GOD & Tema Halaman</span>
                    <span className={`font-semibold ${getGodStyleConfig(godNameStyle).accentTextClass}`}>
                      {getGodStyleConfig(godNameStyle).name}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {GOD_STYLE_IDS.map((styleId) => {
                      const cfg = GOD_STYLE_CONFIGS[styleId];
                      const active = godNameStyle === styleId;
                      return (
                        <button
                          key={`name-${styleId}`}
                          type="button"
                          onClick={() => {
                            setGodNameStyle(styleId);
                            setSelectedEffect(cfg.linkedNameEffect);
                          }}
                          title={`${cfg.shortLabel} — ${cfg.effectLabel}`}
                          className={`px-2 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                            active
                              ? 'bg-white/15 border-white text-white shadow-sm'
                              : 'bg-slate-900/75 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/35"
                            style={{ backgroundColor: cfg.swatchPrimary, boxShadow: `0 0 6px ${cfg.swatchSecondary}` }}
                          />
                          <span>{cfg.shortLabel.split(' ')[0]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Field: Display Name (Available for ALL users: Akun Biasa, VIP, & Owner) */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-300">
              <label className="flex items-center gap-1 text-[11px]">
                <Smile className={`w-3.5 h-3.5 ${isOwner ? 'text-amber-400' : isVip ? 'text-purple-400' : 'text-slate-400'}`} />
                <span>Nama Tampilan (Custom Name)</span>
              </label>
              <span className="text-[10px] text-slate-400 font-mono">
                {displayName.length}/30
              </span>
            </div>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value.slice(0, 30))}
              placeholder="Ketik nama tampilan Anda"
              maxLength={30}
              className={`w-full px-3 py-2 rounded-xl bg-slate-950/80 border text-white font-bold text-xs outline-none transition-all placeholder:text-slate-600 ${
                isOwner
                  ? 'border-slate-700/80 focus:border-amber-400 focus:ring-1 focus:ring-amber-400/20'
                  : isVip
                  ? 'border-slate-700/80 focus:border-purple-400 focus:ring-1 focus:ring-purple-400/20'
                  : 'border-slate-700/80 focus:border-slate-500 focus:ring-1 focus:ring-slate-500/20'
              }`}
            />
          </div>

          {activeTab === 'name_effects' || !isOwner ? (
            /* TAB 1: WARNA & EFEK NAMA */
            <>
              {isVip || isOwner ? (
                /* JIKA VIP ATAU OWNER: Bebas Pilih Seluruh 13 Warna & Efek Animasi */
                <>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1">
                        <Palette className={`w-3 h-3 ${isOwner ? 'text-amber-400' : 'text-purple-400'}`} />
                        Pilihan Warna Nama VIP ({availableEffects.length})
                      </label>
                      <span className="text-[9px] text-purple-300 font-bold flex items-center gap-1">
                        <Star className="w-2.5 h-2.5 text-amber-300 fill-amber-300" />
                        VIP UNLOCKED
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {availableEffects.map((effId) => {
                        const cfg = OWNER_EFFECT_CONFIGS[effId];
                        const isSelected = selectedEffect === effId;

                        return (
                          <button
                            key={effId}
                            type="button"
                            onClick={() => {
                              setSelectedEffect(effId);
                              if (isGod) {
                                const linkedGodStyle = GOD_STYLE_IDS.find(
                                  (sid) => GOD_STYLE_CONFIGS[sid].linkedNameEffect === effId
                                );
                                if (linkedGodStyle) {
                                  setGodNameStyle(linkedGodStyle);
                                }
                              }
                            }}
                            className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                              isSelected
                                ? isGod
                                  ? 'bg-white/10 border-white/60 shadow-sm ring-1 ring-white/35'
                                  : isOwner
                                  ? 'bg-amber-950/30 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.2)] ring-1 ring-amber-400/60'
                                  : 'bg-purple-950/30 border-purple-400 shadow-[0_0_12px_rgba(168,85,247,0.2)] ring-1 ring-purple-400/60'
                                : 'bg-slate-950/80 border-slate-800 hover:border-slate-700 hover:bg-slate-950'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className={`text-xs font-black ${effId === 'crimson-inferno' ? 'font-god-infernal tracking-wide' : ownerExclusiveEffects.includes(effId) ? 'font-owner-sovereign tracking-wide' : ''} ${cfg.gradientClass}`}>
                                  {cfg.name}
                                </span>
                                {isSelected && (
                                  <span
                                    className={`text-[8px] px-1 py-0.2 rounded font-mono font-bold ${cfg.badgePillClass}`}
                                  >
                                    Terpilih
                                  </span>
                                )}
                              </div>
                              <p className="text-[9px] text-slate-400 truncate mt-0.5">
                                {cfg.description}
                              </p>
                            </div>

                            <div className="shrink-0 flex items-center gap-1.5">
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-white/20 shadow-sm"
                                style={{ backgroundColor: cfg.sampleTextColor }}
                              />
                              {isSelected && (
                                <div
                                  className={`w-4 h-4 rounded-full flex items-center justify-center text-slate-950 ${
                                    isOwner ? 'bg-amber-400' : 'bg-purple-400'
                                  }`}
                                >
                                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Opsi Efek Animasi Nama Variatif */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1">
                        <Wand2 className={`w-3 h-3 ${isOwner ? 'text-amber-400' : 'text-purple-400'}`} />
                        Koleksi Efek Animasi Visual ({availableAnimations.length})
                      </label>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {OWNER_ANIMATION_CONFIGS[selectedAnimation]?.name || 'Tanpa Animasi'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-56 overflow-y-auto pr-0.5 custom-scrollbar">
                      {availableAnimations.map((anim) => {
                        const isSelected = selectedAnimation === anim.id;
                        return (
                          <button
                            key={anim.id}
                            type="button"
                            onClick={() => setSelectedAnimation(anim.id)}
                            className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[58px] ${
                              isSelected
                                ? isOwner
                                  ? 'bg-amber-950/50 border-amber-400 shadow-sm ring-1 ring-amber-400/60'
                                  : 'bg-purple-950/50 border-purple-400 shadow-sm ring-1 ring-purple-400/60'
                                : 'bg-slate-950/80 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`text-[11px] font-bold flex items-center gap-1 truncate ${
                                  isSelected
                                    ? isOwner
                                      ? 'text-amber-300'
                                      : 'text-purple-300'
                                    : 'text-slate-200'
                                }`}
                              >
                                <span className="text-xs">{anim.iconSymbol}</span>
                                <span className="truncate">{anim.name}</span>
                              </span>
                              {isSelected && (
                                <Check
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    isOwner ? 'text-amber-400' : 'text-purple-400'
                                  }`}
                                />
                              )}
                            </div>
                            <span className="text-[9px] text-slate-400 block mt-0.5 truncate leading-tight">
                              {anim.description}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* VIP Active Badge for Users who have unlocked VIP */}
                  {isVip && !isOwner && (
                    <div className="p-3 rounded-2xl bg-gradient-to-r from-purple-950/50 via-slate-900 to-indigo-950/50 border border-purple-400/40 space-y-1.5 mt-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Star className="w-4 h-4 text-amber-300 fill-amber-300" />
                          <span className="text-xs font-bold text-white">Status: Member VIP Wayground Aktif</span>
                        </div>
                        <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 font-bold">
                          TERVERIFIKASI
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-300">
                        Akun Anda telah berstatus VIP. Seluruh {availableEffects.length} gaya warna nama, {availableAnimations.length} efek animasi teks, 6 Tema Eksklusif Sovereign & Royal Glass, serta lencana VIP aktif!
                      </p>
                    </div>
                  )}
                </>
              ) : (
                /* JIKA NON-VIP: Tampilkan Kunci VIP & Form Password VIP */
                <div className="space-y-3 pt-1">
                  {/* VIP Locked Banner & Password Box */}
                  <div className="p-3 sm:p-4 rounded-2xl bg-gradient-to-r from-purple-950/70 via-indigo-950/70 to-slate-950/80 backdrop-blur-xl border border-purple-400/45 shadow-lg space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0">
                          <Lock className="w-4 h-4 text-amber-300" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-white flex items-center gap-1.5 truncate">
                            <span>Warna & Animasi Khusus VIP</span>
                            <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300 shrink-0 inline-block" />
                          </span>
                          <span className="text-[10px] text-purple-200/80 block truncate">
                            Buka {availableEffects.length} Warna Neon Glass & 6 Tema Sovereign
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] px-2.5 py-1 rounded-full bg-purple-900/60 text-amber-300 border border-purple-400/50 font-bold tracking-wide flex items-center gap-1 shrink-0 shadow-sm">
                        <Star className="w-3 h-3 text-amber-300 fill-amber-300 shrink-0" />
                        <span>VIP ONLY</span>
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      Fitur gradasi warna nama berkilau dan efek animasi teks hanya dapat digunakan oleh <strong>Member VIP</strong>. Masukkan password VIP Anda untuk mengaktifkan seluruh warna nama dan tema eksklusif:
                    </p>

                    <form onSubmit={handleActivateVip} className="space-y-2">
                      <div className="relative">
                        <input
                          type={showVipInputPass ? 'text' : 'password'}
                          value={vipCodeInput}
                          onChange={(e) => setVipCodeInput(e.target.value)}
                          placeholder="Ketik password VIP di sini..."
                          className="w-full px-3 py-2 pr-20 rounded-xl bg-slate-900 border border-purple-500/40 text-white text-xs placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-400"
                        />
                        <button
                          type="button"
                          onClick={() => setShowVipInputPass(!showVipInputPass)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-purple-300 hover:text-white px-2 py-0.5 rounded cursor-pointer"
                        >
                          {showVipInputPass ? 'Tutup' : 'Lihat'}
                        </button>
                      </div>

                      <button
                        type="submit"
                        disabled={isActivatingVip}
                        className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-all disabled:opacity-50 shadow-md"
                      >
                        {isActivatingVip ? (
                          'Memverifikasi...'
                        ) : (
                          <>
                            <KeyRound className="w-3.5 h-3.5 text-amber-300" />
                            <span>Aktifkan VIP & Buka Warna Nama</span>
                          </>
                        )}
                      </button>
                    </form>
                  </div>

                  {/* Preview of Locked VIP Colors */}
                  <div className="space-y-1.5 opacity-60">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        <Lock className="w-3 h-3 text-slate-500" />
                        Pratinjau Koleksi Warna VIP ({availableEffects.length})
                      </label>
                      <span className="text-[9px] text-purple-400 font-medium">Terkunci VIP</span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {availableEffects.slice(0, 6).map((effId) => {
                        const cfg = OWNER_EFFECT_CONFIGS[effId];
                        return (
                          <div
                            key={effId}
                            className="p-2 rounded-xl bg-slate-950/40 border border-slate-800 flex items-center justify-between gap-1.5"
                          >
                            <span className={`text-[10px] font-bold ${cfg.gradientClass} truncate`}>
                              {cfg.name}
                            </span>
                            <Lock className="w-2.5 h-2.5 text-purple-400/80 shrink-0" />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* TAB 2: LENCANA & FOTO OWNER (Untuk Owner; GOD fokus ke Pengaturan VIP) */
            <>
              {!isGod && (
              <>
              {/* Preset Badges Grid */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                  <Crown className="w-3 h-3 text-amber-400" />
                  Koleksi Lencana Resmi ({OWNER_BADGES.length})
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {OWNER_BADGES.map((b) => {
                    const isSelected = selectedBadgeId === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setSelectedBadgeId(b.id)}
                        className={`p-2 rounded-xl border transition-all cursor-pointer flex items-center gap-2 text-left ${
                          isSelected
                            ? 'bg-amber-950/40 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.25)] ring-1 ring-amber-400'
                            : 'bg-slate-950/80 border-slate-800 hover:border-slate-700 hover:bg-slate-950'
                        }`}
                      >
                        <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                          <img
                            src={b.iconPath}
                            alt={b.name}
                            className="w-5 h-5 object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h5 className="text-[11px] font-bold text-white truncate">{b.name}</h5>
                          <span className="text-[9px] text-amber-300/80 font-mono block">
                            {b.title}
                          </span>
                        </div>
                        {isSelected && (
                          <div className="shrink-0 w-4 h-4 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Upload Foto Badge Sendiri */}
              <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1">
                  <ImageIcon className="w-3 h-3 text-purple-400" />
                  Upload Foto Badge Baru
                </label>
                <div className="p-3 rounded-xl border border-dashed border-purple-500/40 bg-purple-950/20 text-center space-y-2">
                  <p className="text-[10px] text-slate-300">
                    Pilih logo, foto avatar, atau stiker transparan (PNG/SVG, maks 2.5MB)
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-purple-600/30 hover:bg-purple-600/50 border border-purple-400/50 text-purple-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    Pilih File Gambar
                  </button>
                </div>
              </div>

              {/* Folder Custom Badges */}
              {customBadgesList.length > 0 && (
                <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1">
                    <FolderOpen className="w-3 h-3 text-cyan-400" />
                    Badge dari Folder public ({customBadgesList.length})
                  </label>
                  <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
                    {customBadgesList.map((cb) => {
                      const isSelected = selectedBadgeId === cb.url;
                      return (
                        <button
                          key={cb.id}
                          type="button"
                          onClick={() => setSelectedBadgeId(cb.url)}
                          className={`p-2 rounded-xl border transition-all cursor-pointer flex items-center gap-2 ${
                            isSelected
                              ? 'bg-amber-950/40 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.25)] ring-1 ring-amber-400'
                              : 'bg-slate-950/80 border-slate-800 hover:border-slate-700 hover:bg-slate-950'
                          }`}
                        >
                          <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                            <img
                              src={cb.url}
                              alt={cb.name}
                              className="w-5 h-5 object-contain"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h5 className="text-[11px] font-bold text-white truncate">{cb.name}</h5>
                            <span className="text-[9px] text-slate-400 font-mono block">
                              {cb.sizeFormatted}
                            </span>
                          </div>
                          {isSelected && (
                            <div className="shrink-0 w-4 h-4 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              </>
              )}

              {/* Kelola Password VIP untuk Pengguna (Eksklusif Owner & GOD) */}
              <div className="pt-3 border-t border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                    Kelola Password VIP Pengguna
                  </label>
                  <span className="text-[9px] px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/40 font-bold">
                    OWNER ONLY
                  </span>
                </div>
                <p className="text-[10px] text-slate-300">
                  Ubah password yang digunakan pengguna lain untuk mengaktifkan status VIP & membuka Tema Owner.
                </p>

                {vipPassFeedback && (
                  <div className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{vipPassFeedback}</span>
                  </div>
                )}

                <form onSubmit={handleUpdateVipPassword} className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={newVipPasswordInput}
                      onChange={(e) => setNewVipPasswordInput(e.target.value)}
                      placeholder="Masukkan password VIP baru..."
                      className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-amber-500/40 text-white text-xs font-mono placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isUpdatingVipPass}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shrink-0 cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    {isUpdatingVipPass ? 'Menyimpan...' : 'Simpan Password'}
                  </button>
                </form>
              </div>

              {/* Kelola Password Web Langsung (Eksklusif GOD) */}
              {isGod && (
                <div className="pt-3 border-t border-red-900/50 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-red-300 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-red-400" />
                      Ganti Password Web (Khusus GOD)
                    </label>
                    <span className="text-[9px] px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/40 font-bold">
                      GOD ONLY
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-300">
                    Ubah kata sandi masuk web, aktif/nonaktifkan kunci proteksi, serta atur petunjuk kapan saja secara langsung.
                  </p>

                  {webPassFeedback && (
                    <div className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{webPassFeedback}</span>
                    </div>
                  )}

                  <form onSubmit={handleUpdateWebPassword} className="space-y-2 p-2.5 rounded-xl bg-slate-950/80 border border-red-500/30">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-200">Proteksi Kunci Web</span>
                      <button
                        type="button"
                        onClick={() => setWebIsProtected((prev) => !prev)}
                        className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold border cursor-pointer transition-colors ${
                          webIsProtected
                            ? 'bg-red-500/20 border-red-400/50 text-red-300'
                            : 'bg-slate-800 border-slate-700 text-slate-400'
                        }`}
                      >
                        {webIsProtected ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </div>

                    <div className="relative">
                      <input
                        type={showWebPass ? 'text' : 'password'}
                        value={webPasswordInput}
                        onChange={(e) => setWebPasswordInput(e.target.value)}
                        placeholder="Password akses web baru..."
                        className="w-full px-3 py-1.5 pr-9 rounded-xl bg-slate-900 border border-red-500/40 text-white text-xs font-mono placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-red-400"
                      />
                      <button
                        type="button"
                        onClick={() => setShowWebPass((prev) => !prev)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                        title={showWebPass ? 'Sembunyikan' : 'Tampilkan'}
                      >
                        {showWebPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    <input
                      type="text"
                      value={webHintInput}
                      onChange={(e) => setWebHintInput(e.target.value)}
                      placeholder="Petunjuk password (opsional)..."
                      className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-red-400"
                    />

                    <button
                      type="submit"
                      disabled={isUpdatingWebPass}
                      className="w-full py-1.5 px-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:brightness-110 text-white font-bold text-xs cursor-pointer disabled:opacity-50 transition-all"
                    >
                      {isUpdatingWebPass ? 'Menyimpan...' : 'Simpan Password Web'}
                    </button>
                  </form>
                </div>
              )}
            </>
          )}

          {/* Submit Action Buttons (Available for ALL users) */}
          <div className="pt-3 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer transition-colors"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className={`px-4 py-2 rounded-xl text-xs font-black shadow-lg flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95 disabled:opacity-50 ${
                  isGod
                    ? 'bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:brightness-110 text-white shadow-[0_0_18px_rgba(239,68,68,0.5)]'
                    : isOwner
                    ? 'bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 hover:brightness-110 text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.35)]'
                    : isVip
                    ? 'bg-gradient-to-r from-purple-500 via-indigo-600 to-cyan-500 hover:brightness-110 text-white shadow-[0_0_15px_rgba(168,85,247,0.35)]'
                    : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:brightness-110 text-white shadow-[0_0_15px_rgba(99,102,241,0.35)]'
                }`}
              >
                {isSaving ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : saveSuccess ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Tersimpan!</span>
                  </>
                ) : (
                  <>
                    {isGod ? (
                      <Flame className="w-3.5 h-3.5 fill-current opacity-85" />
                    ) : isOwner ? (
                      <Crown className="w-3.5 h-3.5 fill-current opacity-70" />
                    ) : isVip ? (
                      <Star className="w-3.5 h-3.5 fill-current text-amber-300" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>{isGod ? 'Simpan Gaya GOD' : isOwner ? 'Simpan Gaya Owner' : isVip ? 'Simpan Warna VIP' : 'Simpan Nama Profil'}</span>
                  </>
                )}
              </button>
            </div>

            <div className="text-center text-[10px] text-slate-400 flex items-center justify-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Tersimpan untuk @{currentUser.username} & aktif di seluruh web</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
