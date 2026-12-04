import React, { useEffect, useState } from 'react';
import { X, Volume2, Sparkles, ShieldAlert } from 'lucide-react';
import {
  GodBroadcastEvent,
  TrollActionEvent,
  DivineGiftEvent,
  LiveBadgeReactionEvent,
  CustomBadgeFileItem,
  OwnerNameEffect,
  OwnerNameAnimation,
  GodStyleId,
} from '../types';
import { RichGodText } from './RichGodText';
import { OwnerNameText, OWNER_EFFECT_CONFIGS, OWNER_ANIMATION_CONFIGS } from './OwnerNameText';
import { GodBadge, ModBadge, CustomTitleBadge } from './OwnerBadge';
import { UserAvatar } from './UserAvatar';
import { fetchCustomBadgesList } from '../utils/api';
import { soundManager } from '../utils/audio';

interface GodEffectsLayerProps {
  activeBroadcast: GodBroadcastEvent | null;
  onDismissBroadcast: () => void;
  activeTroll: TrollActionEvent | null;
  onExpireTroll: () => void;
  activeGift: DivineGiftEvent | null;
  onDismissGift: () => void;
  liveReactions: LiveBadgeReactionEvent[];
  activeBlessingMultiplier?: number;
  activeBlessingExpiresAt?: number;
}

export const GodEffectsLayer: React.FC<GodEffectsLayerProps> = ({
  activeBroadcast,
  onDismissBroadcast,
  activeTroll,
  onExpireTroll,
  activeGift,
  onDismissGift,
  liveReactions,
  activeBlessingMultiplier = 1,
  activeBlessingExpiresAt,
}) => {
  const [broadcastRemainingMs, setBroadcastRemainingMs] = useState<number>(0);
  const [smiteFlash, setSmiteFlash] = useState(false);
  const [stormBadges, setStormBadges] = useState<
    { id: string; url: string; left: number; delay: number; duration: number; size: number }[]
  >([]);
  const [blessingRemainingText, setBlessingRemainingText] = useState<string | null>(null);

  // Countdown timer & arrival sound for God Broadcast / Smite / Blessing
  useEffect(() => {
    if (!activeBroadcast) {
      setBroadcastRemainingMs(0);
      setSmiteFlash(false);
      return;
    }

    const totalMs = (activeBroadcast.durationSeconds || 10) * 1000;
    setBroadcastRemainingMs(totalMs);

    if (activeBroadcast.sound && activeBroadcast.sound !== 'silent') {
      soundManager.playBroadcastSound(activeBroadcast.sound);
    }

    if (activeBroadcast.kind === 'smite') {
      setSmiteFlash(true);
      const t = setTimeout(() => setSmiteFlash(false), 1100);
      return () => clearTimeout(t);
    }
  }, [activeBroadcast?.id]);

  useEffect(() => {
    if (!activeBroadcast) return;
    const totalMs = (activeBroadcast.durationSeconds || 10) * 1000;
    const startTime = Date.now();
    setBroadcastRemainingMs(totalMs);

    const closeTimer = window.setTimeout(() => {
      onDismissBroadcast();
    }, totalMs);

    const interval = window.setInterval(() => {
      const rem = Math.max(0, totalMs - (Date.now() - startTime));
      setBroadcastRemainingMs(rem);
    }, 1000);

    return () => {
      window.clearTimeout(closeTimer);
      window.clearInterval(interval);
    };
  }, [activeBroadcast?.id, onDismissBroadcast]);

  // Handle Chaos / Troll Effects (Flip Screen, Badge Storm, Fake Glitch, Runaway Button)
  useEffect(() => {
    if (!activeTroll) {
      document.documentElement.classList.remove('god-troll-flip-screen');
      setStormBadges([]);
      return;
    }

    const durationMs = (activeTroll.durationSeconds || 6) * 1000;

    if (activeTroll.effectType === 'flip-screen') {
      document.documentElement.classList.add('god-troll-flip-screen');
    } else {
      document.documentElement.classList.remove('god-troll-flip-screen');
    }

    if (activeTroll.effectType === 'badge-storm') {
      fetchCustomBadgesList().then((list: CustomBadgeFileItem[]) => {
        const pool =
          list.length > 0
            ? list.map((b) => b.url)
            : ['/icons/owner_crown.svg', '/icons/lightning-god.svg', '/icons/chaos_glitch.svg'];
        const particles = Array.from({ length: 12 }).map((_, idx) => ({
          id: `${activeTroll.id}-p-${idx}`,
          url: pool[idx % pool.length],
          left: Math.round((idx / 12) * 90) + 4,
          delay: (idx % 5) * 0.24,
          duration: 2.3 + (idx % 3) * 0.45,
          size: 32 + (idx % 2) * 8,
        }));
        setStormBadges(particles);
      });
    } else {
      setStormBadges([]);
    }

    const timer = setTimeout(() => {
      document.documentElement.classList.remove('god-troll-flip-screen');
      setStormBadges([]);
      onExpireTroll();
    }, durationMs);

    return () => {
      clearTimeout(timer);
      document.documentElement.classList.remove('god-troll-flip-screen');
    };
  }, [activeTroll?.id, onExpireTroll]);

  // Play victory fanfare when Divine Gift arrives
  useEffect(() => {
    if (activeGift) {
      soundManager.playVictoryFanfare();
    }
  }, [activeGift?.id]);

  // Active Blessing HUD countdown pill
  useEffect(() => {
    if (
      !activeBlessingMultiplier ||
      activeBlessingMultiplier <= 1 ||
      !activeBlessingExpiresAt ||
      activeBlessingExpiresAt <= Date.now()
    ) {
      setBlessingRemainingText(null);
      return;
    }

    const updateTimer = () => {
      const diff = activeBlessingExpiresAt - Date.now();
      if (diff <= 0) {
        setBlessingRemainingText(null);
        return;
      }
      const mins = Math.floor(diff / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setBlessingRemainingText(`${mins}:${secs.toString().padStart(2, '0')}`);
    };
    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [activeBlessingMultiplier, activeBlessingExpiresAt]);

  const broadcastTotalMs = activeBroadcast ? (activeBroadcast.durationSeconds || 10) * 1000 : 1;
  const broadcastProgressPct = Math.max(
    0,
    Math.min(100, (broadcastRemainingMs / broadcastTotalMs) * 100)
  );

  const effectCfg =
    activeBroadcast?.textEffect &&
    OWNER_EFFECT_CONFIGS[activeBroadcast.textEffect as OwnerNameEffect]
      ? OWNER_EFFECT_CONFIGS[activeBroadcast.textEffect as OwnerNameEffect]
      : OWNER_EFFECT_CONFIGS['crimson-inferno'];

  const animCfg =
    activeBroadcast?.textAnimation &&
    OWNER_ANIMATION_CONFIGS[activeBroadcast.textAnimation as OwnerNameAnimation]
      ? OWNER_ANIMATION_CONFIGS[activeBroadcast.textAnimation as OwnerNameAnimation]
      : OWNER_ANIMATION_CONFIGS['shimmer'];

  return (
    <>
      {/* 1. ACTIVE DIVINE BLESSING FLOATING PILL INDICATOR */}
      {blessingRemainingText && (
        <div className="pointer-events-none fixed top-3 left-1/2 -translate-x-1/2 z-[9000] flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-amber-950/95 via-yellow-900/90 to-amber-950/95 border border-amber-400/80 shadow-[0_0_25px_rgba(251,191,36,0.45)]">
          <img
            src="/icons/divine_gift.svg"
            alt="Blessing"
            className="w-4 h-4 object-contain animate-pulse"
            loading="lazy"
            decoding="async"
          />
          <span className="text-[11px] font-black uppercase tracking-wider text-amber-200">
            Divine Blessing {activeBlessingMultiplier}x Poin Aktif ({blessingRemainingText})
          </span>
        </div>
      )}

      {/* 2. SMITE LIGHTNING FLASH OVERLAY */}
      {smiteFlash && (
        <div className="pointer-events-none fixed inset-0 z-[9998] bg-red-500/35 animate-pulse" />
      )}

      {/* 3. BADGE STORM OVERLAY (Rains images from public/custom-badges/) */}
      {activeTroll?.effectType === 'badge-storm' && stormBadges.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-[9990] overflow-hidden">
          {stormBadges.map((item) => (
            <img
              key={item.id}
              src={item.url}
              alt="Badge Storm"
              style={{
                left: `${item.left}%`,
                width: `${item.size}px`,
                height: `${item.size}px`,
                animationDelay: `${item.delay}s`,
                animationDuration: `${item.duration}s`,
              }}
              className="absolute -top-16 object-contain god-badge-storm-drop"
              loading="lazy"
              decoding="async"
            />
          ))}
        </div>
      )}

      {/* 4. FAKE GLITCH OVERLAY (3s RGB-split "SYSTEM OVERRIDE BY GOD") */}
      {activeTroll?.effectType === 'fake-glitch' && (
        <div className="pointer-events-none fixed inset-0 z-[9995] flex flex-col items-center justify-center bg-slate-950/85 backdrop-blur-sm god-fake-glitch-screen select-none">
          <div className="flex flex-col items-center gap-3 p-6 rounded-2xl border-2 border-cyan-400/80 bg-slate-950/95 shadow-[0_0_50px_rgba(236,72,153,0.6)] text-center">
            <img
              src="/icons/chaos_glitch.svg"
              alt="Glitch"
              className="w-16 h-16 object-contain animate-bounce"
              loading="lazy"
              decoding="async"
            />
            <div className="text-xs font-mono font-bold uppercase tracking-[0.25em] text-fuchsia-400">
              CRITICAL KERNEL INTERRUPT // 0xG0D
            </div>
            <div className="text-2xl sm:text-4xl font-black tracking-wider text-cyan-300 drop-shadow-[2px_0_0_#ef4444]">
              SYSTEM OVERRIDE BY {activeTroll.senderIsGod ? 'GOD' : 'MODERATOR'}
            </div>
            <div className="text-xs font-mono text-slate-300">
              Operator: @{activeTroll.senderUsername}
            </div>
          </div>
        </div>
      )}

      {/* 5. ACTIVE TROLL STATUS BANNER (Flip Screen / Runaway Button) */}
      {activeTroll &&
        (activeTroll.effectType === 'flip-screen' ||
          activeTroll.effectType === 'runaway-button') && (
          <div className="pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-[9991] flex items-center gap-2 px-4 py-2 rounded-xl bg-fuchsia-950/95 border border-fuchsia-400/70 shadow-lg text-xs font-bold text-fuchsia-200">
            <img
              src="/icons/chaos_glitch.svg"
              alt="Chaos"
              className="w-4 h-4 object-contain"
              loading="lazy"
              decoding="async"
            />
            <span>
              {activeTroll.effectType === 'flip-screen'
                ? `Layar Dibalik 180° oleh @${activeTroll.senderUsername}!`
                : `Tombol Jawaban Licin diaktifkan oleh @${activeTroll.senderUsername}!`}
            </span>
          </div>
        )}

      {/* 6. FLOATING LIVE CUSTOM BADGE REACTIONS (Max 15 concurrent GPU-accelerated elements) */}
      {liveReactions.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-[9985] overflow-hidden">
          {liveReactions.slice(-15).map((r, idx) => {
            const horizontalOffset = 14 + ((idx * 19 + r.createdAt) % 72);
            return (
              <div
                key={r.id}
                style={{ left: `${horizontalOffset}%` }}
                className="absolute bottom-14 flex flex-col items-center gap-1 god-floating-reaction-pop"
              >
                <div className="p-2 rounded-2xl bg-slate-950/85 border border-amber-400/60 shadow-[0_0_24px_rgba(251,191,36,0.45)]">
                  <img
                    src={r.badgeUrl}
                    alt={r.badgeFilename}
                    className="w-12 h-12 sm:w-14 sm:h-14 object-contain"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/90 border border-slate-700/90 shadow-md">
                  <UserAvatar
                    avatar={r.senderAvatar}
                    size="xs"
                    isGod={r.senderIsGod}
                  />
                  <OwnerNameText
                    name={r.senderDisplayName}
                    isGod={r.senderIsGod}
                    isOwner={r.senderIsGod || r.senderIsModerator}
                    isVip={true}
                    effect={(r.senderNameEffect as OwnerNameEffect) || 'gold-glow'}
                    className="text-[11px]"
                  />
                  {r.senderIsGod ? (
                    <GodBadge size="xs" />
                  ) : r.senderIsModerator ? (
                    <ModBadge size="xs" />
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 7. GOD BROADCAST / SMITE / BLESSING SLIDE-DOWN CENTER MODAL */}
      {activeBroadcast && (
        <div
          className={`fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md ${
            activeBroadcast.kind === 'smite' ? 'god-smite-shake' : ''
          }`}
        >
          <div
            className={`relative w-full max-w-xl rounded-3xl border-2 p-6 sm:p-7 shadow-2xl god-broadcast-slide-down overflow-hidden ${
              activeBroadcast.kind === 'smite'
                ? 'bg-gradient-to-b from-red-950/95 via-slate-950/95 to-red-950/95 border-red-500/80 shadow-[0_0_70px_rgba(239,68,68,0.5)]'
                : activeBroadcast.kind === 'blessing'
                ? 'bg-gradient-to-b from-amber-950/95 via-slate-950/95 to-amber-950/95 border-amber-400/85 shadow-[0_0_70px_rgba(251,191,36,0.45)]'
                : 'bg-gradient-to-b from-slate-900/95 via-slate-950/98 to-slate-900/95 border-amber-400/75 shadow-[0_0_65px_rgba(245,158,11,0.4)]'
            }`}
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={onDismissBroadcast}
              aria-label="Tutup Pengumuman"
              className="absolute top-4 right-4 z-20 p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header: Icon + Role Title */}
            <div className="flex flex-col items-center text-center gap-3">
              <div
                className={`flex items-center justify-center w-16 h-16 rounded-2xl border ${
                  activeBroadcast.kind === 'smite'
                    ? 'bg-red-500/20 border-red-400/60'
                    : activeBroadcast.kind === 'blessing'
                    ? 'bg-amber-500/20 border-amber-400/60'
                    : 'bg-amber-500/15 border-amber-400/50'
                }`}
              >
                <img
                  src={
                    activeBroadcast.kind === 'smite'
                      ? '/icons/lightning-god.svg'
                      : activeBroadcast.kind === 'blessing'
                      ? '/icons/divine_gift.svg'
                      : '/icons/royal_trumpet.svg'
                  }
                  alt="Broadcast Icon"
                  className="w-10 h-10 object-contain"
                  loading="lazy"
                  decoding="async"
                />
              </div>

              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-slate-950/80 border border-amber-400/40 text-[11px] font-black uppercase tracking-widest text-amber-300">
                  <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>{activeBroadcast.title || 'PENGUMUMAN RESMI ARENA'}</span>
                </div>

                {/* Sender Profile Bar */}
                <div className="flex items-center justify-center gap-2 pt-1">
                  <UserAvatar
                    avatar={activeBroadcast.senderAvatar}
                    size="sm"
                    isGod={activeBroadcast.senderIsGod}
                    godStyle={activeBroadcast.godNameStyle as GodStyleId}
                  />
                  <OwnerNameText
                    name={activeBroadcast.senderDisplayName}
                    isGod={activeBroadcast.senderIsGod}
                    isOwner={activeBroadcast.senderIsGod || activeBroadcast.senderIsModerator}
                    isVip={true}
                    effect={
                      (activeBroadcast.textEffect as OwnerNameEffect) ||
                      (activeBroadcast.senderIsGod ? 'crimson-inferno' : 'gold-glow')
                    }
                    animation={
                      (activeBroadcast.textAnimation as OwnerNameAnimation) || 'shimmer'
                    }
                    godStyle={activeBroadcast.godNameStyle as GodStyleId}
                    className="text-base sm:text-lg"
                  />
                  {activeBroadcast.senderIsGod ? (
                    <GodBadge
                      size="xs"
                      godStyle={activeBroadcast.godNameStyle as GodStyleId}
                    />
                  ) : activeBroadcast.senderIsModerator ? (
                    <ModBadge size="xs" />
                  ) : null}
                </div>
              </div>
            </div>

            {/* Broadcast Message Body with Styled Effect + Custom Badge Emojis */}
            <div className="mt-5 rounded-2xl border border-white/15 bg-slate-950/90 p-5 text-center shadow-inner">
              <div
                className={`text-lg sm:text-xl font-extrabold leading-relaxed break-words ${effectCfg.gradientClass} ${animCfg.animationClass}`}
              >
                <RichGodText
                  text={activeBroadcast.message}
                  badgeSizeClass="w-8 h-8 inline-block align-middle mx-1 object-contain"
                />
              </div>
            </div>

            {/* Footer & Auto-Close Progress Bar */}
            <div className="mt-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="flex items-center gap-1">
                  {activeBroadcast.kind === 'smite' ? (
                    <>
                      <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
                      <span className="text-red-300 font-semibold">
                        Peringatan Langsung
                      </span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>Pesan Siaran Real-Time</span>
                    </>
                  )}
                </span>
                <span>
                  Menutup otomatis dalam {Math.ceil(broadcastRemainingMs / 1000)} dtk
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  key={activeBroadcast.id}
                  className={`h-full w-full god-broadcast-progress-bar ${
                    activeBroadcast.kind === 'smite'
                      ? 'bg-gradient-to-r from-red-500 to-orange-500'
                      : 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500'
                  }`}
                  style={{ animationDuration: `${Math.max(1, activeBroadcast.durationSeconds || 10)}s` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 8. DIVINE GIFT DROP CELEBRATION MODAL */}
      {activeGift && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="relative w-full max-w-md rounded-3xl border-2 border-amber-400/80 bg-gradient-to-b from-amber-950/95 via-slate-950/98 to-slate-900/95 p-6 sm:p-7 shadow-[0_0_70px_rgba(251,191,36,0.45)] text-center space-y-5 god-broadcast-slide-down">
            <button
              type="button"
              onClick={onDismissGift}
              className="absolute top-4 right-4 p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mx-auto flex items-center justify-center w-20 h-20 rounded-2xl bg-amber-500/20 border border-amber-400/60 shadow-inner">
              <img
                src="/icons/divine_gift.svg"
                alt="Divine Gift"
                className="w-12 h-12 object-contain animate-bounce"
                loading="lazy"
                decoding="async"
              />
            </div>

            <div className="space-y-1">
              <div className="text-xs font-black uppercase tracking-widest text-amber-300">
                ANUGERAH DEWA ARENA (DIVINE GIFT DROP)
              </div>
              <h3 className="text-2xl font-black text-white">
                Hadiah Eksklusif Diterima!
              </h3>
              <p className="text-xs text-slate-300">
                Dikirim oleh{' '}
                <span className="font-bold text-amber-300">
                  @{activeGift.senderUsername}
                </span>
              </p>
            </div>

            <div className="rounded-2xl border border-amber-400/40 bg-slate-950/90 p-5 flex flex-col items-center gap-3">
              {activeGift.giftType === 'badge' && activeGift.badgeUrl ? (
                <>
                  <img
                    src={activeGift.badgeUrl}
                    alt="Gifted Badge"
                    className="w-20 h-20 object-contain drop-shadow-[0_0_16px_rgba(251,191,36,0.6)]"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Custom Badge Baru Telah Dipasang ke Profil Anda!
                  </div>
                </>
              ) : (
                <>
                  <CustomTitleBadge
                    title={activeGift.customTitle || 'LEGEND'}
                    color={activeGift.customTitleColor || 'gold'}
                    size="md"
                  />
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Custom Title Baru Telah Dipasang ke Profil Anda!
                  </div>
                </>
              )}

              {activeGift.message && (
                <div className="text-sm text-slate-200 pt-2 border-t border-slate-800 w-full">
                  <RichGodText text={activeGift.message} />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onDismissGift}
              className="w-full py-3 rounded-xl font-bold text-sm text-slate-950 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:from-amber-300 hover:to-yellow-200 shadow-lg shadow-amber-500/25 transition-all"
            >
              Klaim & Tutup
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default GodEffectsLayer;
