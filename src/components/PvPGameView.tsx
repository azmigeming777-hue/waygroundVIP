import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  FlashcardQuestion,
  OptionKey,
  PvPRoom,
  PvPRoomPlayer,
  PvPSpectatorInfo,
  UserProfile,
  ThemeId,
  TrollEffectType,
  SoundboardType,
} from '../types';
import { ThemePreset, getThemePreset } from '../utils/themes';
import {
  PvPWebSocketManager,
  sendGodTroll,
  sendGodSoundboard,
  sendGodBlessSmite,
  fetchCustomBadgesList,
} from '../utils/api';
import { UserAvatar } from './UserAvatar';
import { OwnerBadge, VipBadge, GodBadge, ModBadge, CustomTitleBadge } from './OwnerBadge';
import { OwnerNameText } from './OwnerNameText';
import { CustomBadgeEmojiPicker } from './CustomBadgeEmojiPicker';
import { soundManager } from '../utils/audio';
import { isArabicText } from '../utils/excelParser';
import { getActiveOptionKeys } from '../utils/quizUtils';
import { MathText } from './MathText';
import confetti from 'canvas-confetti';
import {
  Trophy,
  Swords,
  Clock,
  CheckCircle2,
  XCircle,
  Users,
  Award,
  Crown,
  Sparkles,
  ArrowRight,
  RotateCcw,
  Zap,
  Eye,
  TimerOff,
  HelpCircle,
  Check,
  X,
  Dices,
  Infinity as InfinityIcon,
  ZoomIn,
  BookOpen,
  SlidersHorizontal,
} from 'lucide-react';

interface PvPGameViewProps {
  room: PvPRoom;
  currentUser: UserProfile;
  wsManager: PvPWebSocketManager;
  onExitGame: () => void;
  onPlayAgain: () => void;
  theme?: ThemePreset;
  themeId?: ThemeId;
  isSpectator?: boolean;
  runawayButtonActive?: boolean;
}

const OPTION_STYLES: Record<OptionKey, {
  border: string;
  badgeBg: string;
  badgeText: string;
  hover: string;
  glow: string;
}> = {
  A: {
    border: 'border-violet-500/40 hover:border-violet-400',
    badgeBg: 'bg-gradient-to-br from-violet-600 to-indigo-700',
    badgeText: 'text-white',
    hover: 'hover:bg-violet-950/40 hover:shadow-[0_0_20px_rgba(139,92,246,0.25)]',
    glow: 'group-hover:border-violet-400',
  },
  B: {
    border: 'border-sky-500/40 hover:border-sky-400',
    badgeBg: 'bg-gradient-to-br from-sky-600 to-blue-700',
    badgeText: 'text-white',
    hover: 'hover:bg-sky-950/40 hover:shadow-[0_0_20px_rgba(14,165,233,0.25)]',
    glow: 'group-hover:border-sky-400',
  },
  C: {
    border: 'border-amber-500/40 hover:border-amber-400',
    badgeBg: 'bg-gradient-to-br from-amber-600 to-orange-700',
    badgeText: 'text-white',
    hover: 'hover:bg-amber-950/40 hover:shadow-[0_0_20px_rgba(245,158,11,0.25)]',
    glow: 'group-hover:border-amber-400',
  },
  D: {
    border: 'border-emerald-500/40 hover:border-emerald-400',
    badgeBg: 'bg-gradient-to-br from-emerald-600 to-teal-700',
    badgeText: 'text-white',
    hover: 'hover:bg-emerald-950/40 hover:shadow-[0_0_20px_rgba(16,185,129,0.25)]',
    glow: 'group-hover:border-emerald-400',
  },
  E: {
    border: 'border-rose-500/40 hover:border-rose-400',
    badgeBg: 'bg-gradient-to-br from-rose-600 to-pink-700',
    badgeText: 'text-white',
    hover: 'hover:bg-rose-950/40 hover:shadow-[0_0_20px_rgba(244,63,94,0.25)]',
    glow: 'group-hover:border-rose-400',
  },
};

interface UserAnswerSummary {
  isCorrect: boolean;
  isTimedOut: boolean;
  selectedOption: OptionKey | null;
  correctOption: OptionKey;
  scoreGained: number;
}

function getPvPAdaptiveQuestionFont(text: string, isArabic: boolean, hasImage: boolean): string {
  const len = (text || '').length;
  if (isArabic) {
    if (len > 220) return 'font-arabic text-base sm:text-xl lg:text-2xl leading-relaxed';
    if (len > 110) return 'font-arabic text-lg sm:text-2xl lg:text-[26px] leading-relaxed';
    return 'font-arabic text-xl sm:text-3xl lg:text-[32px] leading-relaxed';
  }
  if (hasImage) {
    if (len > 360) return 'font-display text-xs sm:text-sm lg:text-base leading-snug';
    if (len > 200) return 'font-display text-sm sm:text-base lg:text-lg leading-snug';
    if (len > 100) return 'font-display text-base sm:text-lg lg:text-xl leading-snug';
    return 'font-display text-lg sm:text-xl lg:text-2xl leading-snug';
  }
  if (len > 450) return 'font-display text-xs sm:text-sm lg:text-base leading-snug';
  if (len > 260) return 'font-display text-sm sm:text-base lg:text-lg leading-snug';
  if (len > 130) return 'font-display text-base sm:text-xl lg:text-2xl leading-snug';
  return 'font-display text-xl sm:text-2xl lg:text-[28px] leading-snug';
}

function getPvPAdaptiveOptionFont(text: string, isArabic: boolean, hasImg: boolean): string {
  const len = (text || '').length;
  if (isArabic) {
    return len > 70
      ? 'font-arabic text-sm sm:text-base lg:text-lg leading-relaxed'
      : 'font-arabic text-base sm:text-lg lg:text-xl leading-relaxed';
  }
  if (hasImg) return 'text-xs sm:text-sm lg:text-base leading-snug';
  if (len > 140) return 'text-xs sm:text-sm leading-snug';
  if (len > 75) return 'text-xs sm:text-sm lg:text-base leading-snug';
  return 'text-sm sm:text-base lg:text-lg leading-snug';
}

interface PvPQuestionBodyProps {
  questionText: string;
  imageUrl?: string;
  currentQuestionIndex: number;
  onZoomImage: (img: { src: string; caption?: string }) => void;
}

const PvPQuestionBody: React.FC<PvPQuestionBodyProps> = React.memo(
  ({ questionText, imageUrl, currentQuestionIndex, onZoomImage }) => {
    const safeQuestion = typeof questionText === 'string' ? questionText : String(questionText ?? '');
    const hasQuestionImage = Boolean(imageUrl);
    const isLongQuestion = safeQuestion.length > 180;

    return (
      <div
        className={`my-auto w-full px-1 sm:px-3 lg:px-5 py-1 sm:py-2 ${
          hasQuestionImage
            ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-center'
            : 'flex flex-col items-center justify-center'
        }`}
      >
        <div
          className={`${
            hasQuestionImage
              ? 'lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-left'
              : `w-full flex flex-col ${isLongQuestion ? 'items-start text-left' : 'items-center text-center'}`
          }`}
        >
          <span className="text-[10px] sm:text-xs tracking-widest text-indigo-300/80 uppercase font-semibold mb-1.5 flex items-center gap-1.5 font-display">
            <HelpCircle className="w-3.5 h-3.5 text-indigo-400" />
            Pertanyaan Kuis
          </span>
          <h2
            dir="auto"
            className={`w-full font-extrabold text-white tracking-tight drop-shadow-md break-words whitespace-pre-line ${getPvPAdaptiveQuestionFont(
              safeQuestion,
              isArabicText(safeQuestion),
              hasQuestionImage
            )}`}
          >
            <MathText text={safeQuestion} />
          </h2>
        </div>

        {hasQuestionImage && imageUrl && (
          <div className="lg:col-span-5 flex items-center justify-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onZoomImage({
                  src: imageUrl,
                  caption: `Visual Soal ${currentQuestionIndex + 1}`,
                });
              }}
              className="quiz-option-btn group relative w-full max-w-[460px] rounded-2xl overflow-hidden border border-white/25 bg-slate-950/65 p-2 shadow-xl hover:border-cyan-400/60 transition-all cursor-zoom-in"
              title="Klik untuk memperbesar gambar visual soal"
            >
              <img
                src={imageUrl}
                alt={`Visual Soal ${currentQuestionIndex + 1}`}
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full max-h-[190px] sm:max-h-[225px] object-contain rounded-xl mx-auto"
              />
              <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/80 border border-white/20 text-[10px] font-bold text-slate-200 opacity-85 group-hover:opacity-100 transition-opacity">
                <ZoomIn className="w-3 h-3 text-cyan-300" />
                Perbesar
              </span>
            </button>
          </div>
        )}
      </div>
    );
  }
);
PvPQuestionBody.displayName = 'PvPQuestionBody';

interface PvPOptionsGridProps {
  options: FlashcardQuestion['options'];
  optionImages?: FlashcardQuestion['optionImages'];
  activeKeys: OptionKey[];
  onSelectOption: (opt: OptionKey) => void;
  onZoomImage: (img: { src: string; caption?: string }) => void;
  runawayButtonActive?: boolean;
}

const PvPOptionsGrid: React.FC<PvPOptionsGridProps> = React.memo(
  ({ options, optionImages, activeKeys, onSelectOption, onZoomImage, runawayButtonActive }) => {
    const [dodges, setDodges] = useState<Record<string, { x: number; y: number; count: number }>>({});
    const totalDodgesRef = useRef(0);

    useEffect(() => {
      setDodges({});
      totalDodgesRef.current = 0;
    }, [options, runawayButtonActive]);

    const triggerDodge = (key: OptionKey): boolean => {
      if (!runawayButtonActive) return false;
      const cur = dodges[key]?.count || 0;
      if (cur >= 2 || totalDodgesRef.current >= 3) return false;
      totalDodgesRef.current += 1;
      const dirX = Math.random() > 0.5 ? 1 : -1;
      const dirY = Math.random() > 0.5 ? 1 : -1;
      const nextX = dirX * (45 + Math.round(Math.random() * 65));
      const nextY = dirY * (18 + Math.round(Math.random() * 28));
      setDodges((prev) => ({
        ...prev,
        [key]: { x: nextX, y: nextY, count: cur + 1 },
      }));
      return true;
    };

    const safeOpts = options || { A: '', B: '', C: '', D: '' };
    const optionsList: Array<{ key: OptionKey; text: string; image?: string }> = activeKeys.map((key) => ({
      key,
      text: String(safeOpts[key] ?? ''),
      image: optionImages?.[key],
    }));
    const hasAnyOptionImages = optionsList.some((opt) => Boolean(opt.image));
    const isFiveOptions = optionsList.length >= 5;

    return (
      <div
        className={`grid gap-2.5 sm:gap-3.5 pt-1 animate-fade-in-up ${
          hasAnyOptionImages
            ? isFiveOptions
              ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
              : 'grid-cols-2 lg:grid-cols-4'
            : 'grid-cols-1 md:grid-cols-2'
        }`}
      >
        {optionsList.map((opt, idx) => {
          const style = OPTION_STYLES[opt.key];
          const isArabicOpt = isArabicText(opt.text);
          const hasOptImg = Boolean(opt.image);
          const centerFifthText = !hasAnyOptionImages && isFiveOptions && opt.key === 'E';
          const spanFifthImgMobile = hasAnyOptionImages && isFiveOptions && opt.key === 'E';
          const dodge = dodges[opt.key];

          return (
            <button
              key={opt.key}
              type="button"
              id={`pvp-option-${opt.key.toLowerCase()}`}
              onMouseEnter={() => {
                triggerDodge(opt.key);
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (triggerDodge(opt.key)) return;
                onSelectOption(opt.key);
              }}
              style={
                dodge
                  ? {
                      transform: `translate3d(${dodge.x}px, ${dodge.y}px, 0)`,
                      transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
                      zIndex: 20,
                    }
                  : undefined
              }
              className={`quiz-option-btn group relative flex ${
                hasAnyOptionImages
                  ? 'flex-col items-stretch p-2.5 sm:p-3 gap-2'
                  : 'items-center p-3 sm:p-3.5 lg:p-4 min-h-[54px] sm:min-h-[64px]'
              } ${
                centerFifthText ? 'md:col-span-2 md:max-w-[calc(50%-0.45rem)] md:mx-auto md:w-full' : ''
              } ${
                spanFifthImgMobile ? 'col-span-2 sm:col-span-1' : ''
              } rounded-2xl glass-tile ${style.border} ${style.hover} text-left transition-colors duration-150 active:scale-[0.985] cursor-pointer shadow-md`}
            >
              {hasAnyOptionImages ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`shrink-0 w-7 h-7 sm:w-8 sm:h-8 rounded-xl ${style.badgeBg} ${style.badgeText} flex items-center justify-center font-black text-sm sm:text-base shadow-md`}
                    >
                      {opt.key}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="hidden md:inline-block px-1.5 py-0.5 rounded-md text-[10px] font-mono font-semibold text-slate-400 bg-slate-800/90 border border-slate-700/80">
                        {idx + 1}
                      </span>
                      {hasOptImg && (
                        <span
                          role="button"
                          tabIndex={-1}
                          onClick={(e) => {
                            e.stopPropagation();
                            onZoomImage({ src: opt.image!, caption: `Visual Pilihan ${opt.key}` });
                          }}
                          className="p-1 rounded-lg bg-slate-900/80 border border-white/15 text-slate-300 hover:text-cyan-300 hover:border-cyan-400/50 transition-colors"
                          title={`Perbesar gambar opsi ${opt.key}`}
                        >
                          <ZoomIn className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                  </div>

                  {hasOptImg && (
                    <div className="w-full rounded-xl overflow-hidden bg-slate-950/65 border border-white/15 p-1 flex items-center justify-center flex-1">
                      <img
                        src={opt.image}
                        alt={`Pilihan ${opt.key}`}
                        loading="eager"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className={`w-full ${opt.text ? 'h-24 sm:h-28' : 'h-28 sm:h-32'} object-contain rounded-lg`}
                      />
                    </div>
                  )}

                  {opt.text && (
                    <p
                      dir="auto"
                      className={`font-bold text-slate-100 group-hover:text-white harakat-text break-words text-center ${getPvPAdaptiveOptionFont(
                        opt.text,
                        isArabicOpt,
                        true
                      )}`}
                    >
                      <MathText text={opt.text} />
                    </p>
                  )}
                </>
              ) : (
                <>
                  <div
                    className={`shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-xl ${style.badgeBg} ${style.badgeText} flex items-center justify-center font-black text-base sm:text-lg shadow-md group-hover:scale-105 transition-transform duration-150 mr-3`}
                  >
                    {opt.key}
                  </div>

                  <div className="flex-1 min-w-0 overflow-visible" dir="auto">
                    <p
                      className={`font-bold text-slate-100 group-hover:text-white harakat-text break-words ${getPvPAdaptiveOptionFont(
                        opt.text,
                        isArabicOpt,
                        false
                      )}`}
                    >
                      <MathText text={opt.text} />
                    </p>
                  </div>

                  <span className="hidden md:inline-block ml-2.5 px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold text-slate-400 bg-slate-800/90 border border-slate-700/80 group-hover:border-slate-500 shadow-sm shrink-0">
                    {idx + 1}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
    );
  }
);
PvPOptionsGrid.displayName = 'PvPOptionsGrid';

export const PvPGameView: React.FC<PvPGameViewProps> = ({
  room,
  currentUser,
  wsManager,
  onExitGame,
  onPlayAgain,
  theme,
  themeId = 'cyber-purple',
  isSpectator = false,
  runawayButtonActive = false,
}) => {
  const currentTheme = theme || getThemePreset(themeId);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  // 3D Flip Card state: identical to Mode Individu (QuizCard)
  const [isFlipped, setIsFlipped] = useState(false);
  type CardPhase = 'reading' | 'answering' | 'revealed' | 'transitioning';

  // Timers (dapat disetel 0 atau 1 detik, atau mode Tanpa Waktu)
  const readTimerTotal = typeof room.readQuestionTimer === 'number' ? Math.max(0, room.readQuestionTimer) : 2;
  const questionTimerTotal = typeof room.questionTimer === 'number' ? Math.max(0, room.questionTimer) : 5;
  const answerTimerTotal = typeof room.answerTimer === 'number' ? Math.max(0, room.answerTimer) : 3;
  const isNoTimer = Boolean(room.noTimer || questionTimerTotal === 0);

  const [cardPhase, setCardPhase] = useState<CardPhase>(isNoTimer || readTimerTotal === 0 ? 'answering' : 'reading');
  const [zoomedImage, setZoomedImage] = useState<{ src: string; caption?: string } | null>(null);

  const [readTimerRemaining, setReadTimerRemaining] = useState(isNoTimer ? 0 : readTimerTotal);
  const [questionTimerRemaining, setQuestionTimerRemaining] = useState(isNoTimer ? 0 : questionTimerTotal);
  const [answerTimerRemaining, setAnswerTimerRemaining] = useState(isNoTimer ? 0 : answerTimerTotal);

  // Scores
  const [playerScore, setPlayerScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [hasFinishedGame, setHasFinishedGame] = useState(false);

  // Spectator & Arena Intervention States
  const isActorGod = Boolean(currentUser.isGod);
  const isActorMod = Boolean(currentUser.isModerator);
  const perms = currentUser.moderatorPermissions;
  const canSpectate = Boolean(isActorGod || (isActorMod && perms?.canSpectate));
  const canIntervene = Boolean(isActorGod || (isActorMod && perms?.canIntervene));
  const canTroll = Boolean(isActorGod || (isActorMod && perms?.canTroll));
  const canBlessSmite = Boolean(isActorGod || (isActorMod && perms?.canBlessSmite));

  const [isPostFinishSpectating, setIsPostFinishSpectating] = useState(false);
  const [isSilentSpectate, setIsSilentSpectate] = useState<boolean>(Boolean(currentUser.isGhostMode));
  const [telemetryPlayers, setTelemetryPlayers] = useState<PvPRoomPlayer[]>(room.players || []);
  const [watchedUsername, setWatchedUsername] = useState<string>(() => {
    const other = (room.players || []).find(
      (p) => p.username.toLowerCase() !== currentUser.username.toLowerCase()
    );
    return other?.username || room.players?.[0]?.username || '';
  });
  const [visibleSpectators, setVisibleSpectators] = useState<PvPSpectatorInfo[]>([]);
  const [isTimeFrozen, setIsTimeFrozen] = useState<boolean>(Boolean(room.isTimeFrozen));
  const [frozenBy, setFrozenBy] = useState<string | undefined>(room.frozenBy);
  const [bonusMultiplier, setBonusMultiplier] = useState<1 | 2 | 3>(
    room.bonusMultiplier === 2 || room.bonusMultiplier === 3 ? room.bonusMultiplier : 1
  );
  const [reactionTargetAll, setReactionTargetAll] = useState<boolean>(false);
  const [spectateNotice, setSpectateNotice] = useState<string | null>(null);

  // Live Player Mirror Viewport states (shows GOD/Mod exactly what the watched player sees on their screen)
  const [mirrorTroll, setMirrorTroll] = useState<{ type: TrollEffectType; id: string } | null>(null);
  const [mirrorStormBadges, setMirrorStormBadges] = useState<
    { id: string; url: string; left: number; delay: number; duration: number }[]
  >([]);
  const [mirrorReactions, setMirrorReactions] = useState<
    { id: string; badgeUrl: string; senderName: string; left: number }[]
  >([]);
  const [mirrorDivine, setMirrorDivine] = useState<{
    mode: 'blessing' | 'smite';
    id: string;
    label: string;
  } | null>(null);
  const [mirrorSoundPulse, setMirrorSoundPulse] = useState<{ label: string; id: string } | null>(null);

  const mirrorTrollTimerRef = useRef<number | null>(null);
  const mirrorDivineTimerRef = useRef<number | null>(null);
  const mirrorSoundTimerRef = useRef<number | null>(null);
  const spectateNoticeTimerRef = useRef<number | null>(null);
  const watchedUsernameRef = useRef(watchedUsername);
  const reactionTargetAllRef = useRef(reactionTargetAll);
  watchedUsernameRef.current = watchedUsername;
  reactionTargetAllRef.current = reactionTargetAll;

  const showQuickSpectateNotice = useCallback((msg: string) => {
    setSpectateNotice(msg);
    if (spectateNoticeTimerRef.current) window.clearTimeout(spectateNoticeTimerRef.current);
    spectateNoticeTimerRef.current = window.setTimeout(() => {
      setSpectateNotice((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const pushMirrorReaction = useCallback((badgeUrl: string, senderName: string, idOverride?: string) => {
    const id = idOverride || `mr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const left = 14 + Math.floor(Math.random() * 68);
    setMirrorReactions((prev) => {
      if (prev.some((r) => r.id === id)) return prev;
      return [...prev.slice(-7), { id, badgeUrl, senderName, left }];
    });
    window.setTimeout(() => {
      setMirrorReactions((prev) => prev.filter((r) => r.id !== id));
    }, 2650);
  }, []);

  useEffect(() => {
    return () => {
      if (mirrorTrollTimerRef.current) window.clearTimeout(mirrorTrollTimerRef.current);
      if (mirrorDivineTimerRef.current) window.clearTimeout(mirrorDivineTimerRef.current);
      if (mirrorSoundTimerRef.current) window.clearTimeout(mirrorSoundTimerRef.current);
      if (spectateNoticeTimerRef.current) window.clearTimeout(spectateNoticeTimerRef.current);
    };
  }, []);

  // Current answer result
  const [currentResult, setCurrentResult] = useState<UserAnswerSummary | null>(null);

  // Cache to prevent answer leaking during 3D flip-back
  const lastAnsweredQuestionRef = useRef<FlashcardQuestion | null>(null);
  const lastAnsweredResultRef = useRef<UserAnswerSummary | null>(null);

  // Transition locks
  const isAdvancingRef = useRef<boolean>(false);
  const advanceTimeoutRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const questionStartTimeRef = useRef<number>(Date.now());
  const gameStartTimeRef = useRef<number>(Date.now());

  // Live Scoreboard
  const [liveScores, setLiveScores] = useState<
    {
      username: string;
      avatar: string;
      score: number;
      currentQuestionIndex: number;
      hasFinished: boolean;
      isGod?: boolean;
      isOwner?: boolean;
      isVip?: boolean;
      activeBadgeId?: string;
      godBorderStyle?: any;
      godTitleStyle?: any;
      godNameStyle?: any;
      godDisplayRole?: any;
      customTitle?: string;
      customTitleColor?: any;
    }[]
  >([]);

  // Final Results Leaderboard
  const [finalResults, setFinalResults] = useState<PvPRoomPlayer[] | null>(null);

  // GOD-Exclusive Live PvP Score Editor State
  const [showGodPvPScoreEditor, setShowGodPvPScoreEditor] = useState(false);
  const [godScoreTarget, setGodScoreTarget] = useState(currentUser.username);
  const [godScoreValue, setGodScoreValue] = useState('0');

  const totalQuestions = room.questions.length;
  const currentQuestion: FlashcardQuestion | undefined = room.questions[currentQuestionIndex];
  const activeKeys: OptionKey[] = currentQuestion ? getActiveOptionKeys(currentQuestion) : ['A', 'B', 'C', 'D'];
  const hasOptionE = activeKeys.includes('E');

  // What is displayed on back side
  const displayedBackQuestion = isFlipped ? currentQuestion : lastAnsweredQuestionRef.current;
  const displayedBackResult = isFlipped ? currentResult : lastAnsweredResultRef.current;

  // Listen to WebSocket messages
  useEffect(() => {
    const unsub = wsManager.onMessage((data) => {
      if (data.type === 'LIVE_SCOREBOARD') {
        const nextScores = data.scores || [];
        setLiveScores(nextScores);
        if (typeof data.isTimeFrozen === 'boolean') setIsTimeFrozen(data.isTimeFrozen);
        if (data.frozenBy !== undefined) setFrozenBy(data.frozenBy);
        if (data.bonusMultiplier === 1 || data.bonusMultiplier === 2 || data.bonusMultiplier === 3) {
          setBonusMultiplier(data.bonusMultiplier);
        }
        const myEntry = nextScores.find(
          (s: any) => String(s.username || '').toLowerCase() === currentUser.username.toLowerCase()
        );
        if (myEntry && typeof myEntry.score === 'number') {
          setPlayerScore(myEntry.score);
        }
      } else if (data.type === 'ARENA_INTERVENTION') {
        if (typeof data.isTimeFrozen === 'boolean') setIsTimeFrozen(data.isTimeFrozen);
        setFrozenBy(data.frozenBy);
        if (data.bonusMultiplier === 1 || data.bonusMultiplier === 2 || data.bonusMultiplier === 3) {
          setBonusMultiplier(data.bonusMultiplier);
        }
      } else if (data.type === 'SPECTATORS_UPDATED') {
        const list = Array.isArray(data.visibleSpectators)
          ? data.visibleSpectators
          : Array.isArray(data.spectators)
          ? data.spectators.filter((s: PvPSpectatorInfo) => !s.silent)
          : [];
        setVisibleSpectators(list);
      } else if (data.type === 'SPECTATE_TELEMETRY' || data.type === 'SPECTATE_SYNC') {
        const nextPlayers: PvPRoomPlayer[] = data.players || data.room?.players || [];
        if (nextPlayers.length > 0) {
          setTelemetryPlayers(nextPlayers);
          setWatchedUsername((prev) => {
            if (prev && nextPlayers.some((p) => p.username.toLowerCase() === prev.toLowerCase())) {
              return prev;
            }
            const nonSelf = nextPlayers.find(
              (p) => p.username.toLowerCase() !== currentUser.username.toLowerCase()
            );
            return nonSelf?.username || nextPlayers[0].username;
          });
        }
        if (typeof data.isTimeFrozen === 'boolean') setIsTimeFrozen(data.isTimeFrozen);
        if (data.frozenBy !== undefined) setFrozenBy(data.frozenBy);
        if (data.bonusMultiplier === 1 || data.bonusMultiplier === 2 || data.bonusMultiplier === 3) {
          setBonusMultiplier(data.bonusMultiplier);
        }
        if (Array.isArray(data.spectators)) {
          setVisibleSpectators(data.spectators.filter((s: PvPSpectatorInfo) => !s.silent));
        }
      } else if (data.type === 'LIVE_BADGE_REACTION' && data.reaction) {
        const r = data.reaction;
        if (r.badgeUrl) {
          pushMirrorReaction(
            r.badgeUrl,
            r.senderDisplayName || r.senderUsername || 'GOD',
            r.id
          );
        }
      } else if (data.type === 'GAME_FINISHED') {
        const nextFinal = data.finalLeaderboard || [];
        setFinalResults(nextFinal);
        const myFinal = nextFinal.find(
          (s: any) => String(s.username || '').toLowerCase() === currentUser.username.toLowerCase()
        );
        if (myFinal && typeof myFinal.score === 'number') {
          setPlayerScore(myFinal.score);
        }
        try {
          confetti({
            particleCount: 90,
            spread: 100,
            origin: { y: 0.6 },
          });
        } catch {
          // ignore
        }
      }
    });

    return () => unsub();
  }, [wsManager, currentUser.username]);

  // Emit live player progress telemetry for spectators
  useEffect(() => {
    if (isSpectator || hasFinishedGame || finalResults) return;
    const status = cardPhase === 'revealed' || isFlipped ? 'answered' : 'thinking';
    const timeRem =
      cardPhase === 'reading'
        ? Math.ceil(readTimerRemaining)
        : cardPhase === 'answering'
        ? Math.ceil(questionTimerRemaining)
        : Math.ceil(answerTimerRemaining);

    wsManager.send({
      type: 'PLAYER_PROGRESS_UPDATE',
      roomCode: room.code,
      username: currentUser.username,
      currentQuestionIndex,
      playerStatus: status,
      questionTimeRemaining: timeRem,
    });
  }, [
    isSpectator,
    hasFinishedGame,
    finalResults,
    cardPhase,
    isFlipped,
    currentQuestionIndex,
    Math.ceil(questionTimerRemaining),
    room.code,
    currentUser.username,
    wsManager,
  ]);

  // Register spectator session when entering post-finish spectate or direct spectator mode
  useEffect(() => {
    if ((isSpectator || isPostFinishSpectating) && canSpectate) {
      wsManager.send({
        type: 'SPECTATE_ROOM',
        roomCode: room.code,
        username: currentUser.username,
        watchingUsername: watchedUsername,
        silent: isSilentSpectate,
      });
    }
  }, [isSpectator, isPostFinishSpectating, canSpectate, room.code, currentUser.username]);

  const handleToggleSilentSpectate = () => {
    const next = !isSilentSpectate;
    setIsSilentSpectate(next);
    wsManager.send({
      type: 'UPDATE_SPECTATE_STATE',
      roomCode: room.code,
      username: currentUser.username,
      watchingUsername: watchedUsername,
      silent: next,
    });
    showQuickSpectateNotice(
      next
        ? 'Silent Spectate ON (Indikator penonton disembunyikan)'
        : 'Silent Spectate OFF (Pemain melihat Anda menonton)'
    );
  };

  const handleSelectWatchedPlayer = (uname: string) => {
    setWatchedUsername(uname);
    wsManager.send({
      type: 'UPDATE_SPECTATE_STATE',
      roomCode: room.code,
      username: currentUser.username,
      watchingUsername: uname,
      silent: isSilentSpectate,
    });
  };

  const handleSendLiveBadgeReaction = useCallback(
    (badgeFilename: string) => {
      const targetAll = reactionTargetAllRef.current;
      const targetUser = watchedUsernameRef.current;
      // Instant local preview inside the watched player's viewport
      pushMirrorReaction(
        `/custom-badges/${badgeFilename}`,
        currentUser.displayName || currentUser.username
      );
      wsManager.send({
        type: 'SEND_BADGE_REACTION',
        roomCode: room.code,
        username: currentUser.username,
        badgeFilename,
        targetUsername: targetAll || !targetUser ? undefined : targetUser,
      });
      showQuickSpectateNotice(
        `Reaksi dikirim ke ${targetAll ? `Room ${room.code}` : `@${targetUser}`}`
      );
    },
    [wsManager, room.code, currentUser.username, currentUser.displayName, pushMirrorReaction, showQuickSpectateNotice]
  );

  // Stable memoized handler so CustomBadgeEmojiPicker does NOT re-render every 1s telemetry tick
  const handlePickReactionBadge = useCallback(
    (_token: string, badge: { filename: string }) => {
      handleSendLiveBadgeReaction(badge.filename);
    },
    [handleSendLiveBadgeReaction]
  );

  const handleArenaTimeFreezeToggle = () => {
    if (!canIntervene) return;
    const nextFreeze = !isTimeFrozen;
    setIsTimeFrozen(nextFreeze);
    wsManager.send({
      type: 'ARENA_INTERVENE',
      roomCode: room.code,
      username: currentUser.username,
      action: nextFreeze ? 'freeze' : 'unfreeze',
    });
    showQuickSpectateNotice(nextFreeze ? 'Time Freeze aktif di layar pemain' : 'Time Freeze dicabut');
  };

  const handleArenaBonusMultiplier = (mult: 1 | 2 | 3) => {
    if (!canIntervene) return;
    setBonusMultiplier(mult);
    wsManager.send({
      type: 'ARENA_INTERVENE',
      roomCode: room.code,
      username: currentUser.username,
      action: mult === 2 ? 'bonus2x' : mult === 3 ? 'bonus3x' : 'bonus1x',
    });
    showQuickSpectateNotice(mult > 1 ? `Bonus Round ${mult}x Poin aktif` : 'Poin kembali normal (1x)');
  };

  const triggerLocalMirrorTroll = useCallback((effectType: TrollEffectType) => {
    const id = `mt-${Date.now()}`;
    const durationMs = effectType === 'fake-glitch' ? 3200 : 6000;
    setMirrorTroll({ type: effectType, id });

    if (effectType === 'badge-storm') {
      fetchCustomBadgesList(false).then((list) => {
        const pool =
          list.length > 0
            ? list.map((b) => b.url)
            : ['/icons/divine_gift.svg', '/icons/chaos_glitch.svg'];
        setMirrorStormBadges(
          Array.from({ length: 10 }).map((_, idx) => ({
            id: `${id}-b-${idx}`,
            url: pool[idx % pool.length],
            left: 6 + Math.round((idx / 10) * 86),
            delay: (idx % 5) * 0.22,
            duration: 2.1 + (idx % 3) * 0.35,
          }))
        );
      });
    } else {
      setMirrorStormBadges([]);
    }

    if (mirrorTrollTimerRef.current) window.clearTimeout(mirrorTrollTimerRef.current);
    mirrorTrollTimerRef.current = window.setTimeout(() => {
      setMirrorTroll(null);
      setMirrorStormBadges([]);
    }, durationMs);
  }, []);

  const handleQuickTargetTroll = async (effectType: TrollEffectType) => {
    if (!canTroll) return;
    // Immediately preview the exact effect on the watched player's live mirror screen
    triggerLocalMirrorTroll(effectType);

    const targetScope = reactionTargetAll || !watchedUsername ? 'room' : 'user';
    const res = await sendGodTroll({
      actorUsername: currentUser.username,
      effectType,
      targetScope,
      targetRoomCode: room.code,
      targetUsername: watchedUsername,
      durationSeconds: effectType === 'fake-glitch' ? 3 : 6,
    });
    if (res.success) {
      showQuickSpectateNotice(
        `Efek ${effectType} aktif di layar ${targetScope === 'room' ? `Room ${room.code}` : `@${watchedUsername}`}`
      );
    } else {
      showQuickSpectateNotice(res.message || 'Gagal mengirim efek Chaos');
    }
  };

  const handleQuickTargetSoundboard = async (sound: SoundboardType) => {
    if (!canTroll) return;
    // Play audio immediately so GOD/Mod hears what the player hears + show pulse on player screen
    soundManager.playSoundboard(sound);
    const labelMap: Record<SoundboardType, string> = {
      'royal-trumpet': 'Royal Trumpet',
      'dramatic-boom': 'Dramatic Boom',
      thunder: 'Petir Dewa',
      'sad-trombone': 'Sad Trombone',
      'victory-fanfare': 'Victory Fanfare',
      applause: 'Tepuk Tangan',
    };
    setMirrorSoundPulse({ label: labelMap[sound] || sound, id: `ms-${Date.now()}` });
    if (mirrorSoundTimerRef.current) window.clearTimeout(mirrorSoundTimerRef.current);
    mirrorSoundTimerRef.current = window.setTimeout(() => setMirrorSoundPulse(null), 2400);

    const targetScope = reactionTargetAll || !watchedUsername ? 'room' : 'user';
    const res = await sendGodSoundboard({
      actorUsername: currentUser.username,
      sound,
      targetScope,
      targetRoomCode: room.code,
      targetUsername: watchedUsername,
    });
    if (res.success) {
      showQuickSpectateNotice(`SFX ${labelMap[sound] || sound} diputar ke layar pemain`);
    } else {
      showQuickSpectateNotice(res.message || 'Gagal memutar Soundboard');
    }
  };

  const handleQuickTargetBlessSmite = async (mode: 'blessing' | 'smite') => {
    if (!canBlessSmite) return;
    // Play sound + show exact player-screen impact immediately
    soundManager.playBroadcastSound(mode === 'smite' ? 'thunder' : 'royal-trumpet');
    setMirrorDivine({
      mode,
      id: `md-${Date.now()}`,
      label: mode === 'smite' ? 'Divine Smite Menghantam Layar!' : 'Divine Blessing 2x Poin Aktif!',
    });
    if (mirrorDivineTimerRef.current) window.clearTimeout(mirrorDivineTimerRef.current);
    mirrorDivineTimerRef.current = window.setTimeout(() => setMirrorDivine(null), mode === 'smite' ? 2800 : 4500);

    const targetScope = reactionTargetAll || !watchedUsername ? 'room' : 'user';
    const res = await sendGodBlessSmite({
      actorUsername: currentUser.username,
      mode,
      targetScope,
      targetRoomCode: room.code,
      targetUsername: watchedUsername,
      durationMinutes: 15,
      message:
        mode === 'blessing'
          ? 'GOD / Moderator memberikan Blessing 2x Poin & XP di Arena PvP!'
          : 'Peringatan kilat Divine Smite dari Spectator Arena!',
      sound: mode === 'smite' ? 'thunder' : 'royal-trumpet',
    });
    if (res.success) {
      showQuickSpectateNotice(
        mode === 'blessing' ? 'Blessing 2x Poin aktif di layar pemain' : 'Divine Smite dikirim ke pemain'
      );
    } else {
      showQuickSpectateNotice(res.message || 'Gagal menjalankan aksi Divine');
    }
  };

  const handleApplyGodPvPScore = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser.isGod) return;
    const parsed = Math.max(0, Math.round(Number(godScoreValue) || 0));
    wsManager.send({
      type: 'GOD_SET_PVP_SCORE',
      roomCode: room.code,
      actorUsername: currentUser.username,
      targetUsername: godScoreTarget,
      newScore: parsed,
    });
    if (godScoreTarget.toLowerCase() === currentUser.username.toLowerCase()) {
      setPlayerScore(parsed);
    }
    setShowGodPvPScoreEditor(false);
  };

  // Reveal options early (skip reading delay)
  const handleRevealOptionsEarly = useCallback(() => {
    if (cardPhase !== 'reading' || isFlipped || isSpectator) return;
    setCardPhase('answering');
    setReadTimerRemaining(0);
    questionStartTimeRef.current = Date.now();
    soundManager.playReveal();
  }, [cardPhase, isFlipped, isSpectator]);

  // Advance to Next Question with 3D Flip synchronized animation
  const advanceToNext = useCallback(() => {
    if (isAdvancingRef.current || isSpectator) return;
    isAdvancingRef.current = true;

    // Step 1: Immediately flip card back to front side and pause
    setIsFlipped(false);
    setCardPhase('transitioning');
    soundManager.playFlip();

    if (advanceTimeoutRef.current) {
      clearTimeout(advanceTimeoutRef.current);
    }

    // Step 2: At 320ms, card is edge-on (90 degrees). Swap index and reset timers
    advanceTimeoutRef.current = window.setTimeout(() => {
      setZoomedImage(null);
      if (currentQuestionIndex + 1 < totalQuestions) {
        setCurrentQuestionIndex((prev) => prev + 1);
        const nextPhase: CardPhase = isNoTimer || readTimerTotal === 0 ? 'answering' : 'reading';
        setCardPhase(nextPhase);
        setCurrentResult(null);
        setReadTimerRemaining(isNoTimer ? 0 : readTimerTotal);
        setQuestionTimerRemaining(isNoTimer ? 0 : questionTimerTotal);
        setAnswerTimerRemaining(isNoTimer ? 0 : answerTimerTotal);
        questionStartTimeRef.current = Date.now();
      } else {
        // All questions completed!
        setHasFinishedGame(true);
        const totalTimeSpent = Math.max(1, Math.round((Date.now() - gameStartTimeRef.current) / 1000));
        wsManager.send({
          type: 'PLAYER_FINISHED',
          roomCode: room.code,
          username: currentUser.username,
          score: playerScore,
          correctCount,
          timeSpent: totalTimeSpent,
        });
      }

      // Unlock for future transitions after 700ms 3D rotation finishes
      window.setTimeout(() => {
        isAdvancingRef.current = false;
      }, 380);
    }, 320);
  }, [
    currentQuestionIndex,
    totalQuestions,
    isNoTimer,
    readTimerTotal,
    questionTimerTotal,
    answerTimerTotal,
    room.code,
    currentUser.username,
    playerScore,
    correctCount,
    wsManager,
    isSpectator,
  ]);

  // Handle player answer selection -> LANGSUNG FLIP 3D ke Sisi Belakang
  const handleAnswerSelect = useCallback(
    (opt: OptionKey | null, isTimedOut: boolean = false) => {
      if (isSpectator || cardPhase !== 'answering' || isFlipped || hasFinishedGame || !currentQuestion) return;

      const isCorrect = opt !== null && opt === currentQuestion.correctAnswer;
      const timeSpent = Math.max(0.1, (Date.now() - questionStartTimeRef.current) / 1000);
      const timeLeftRatio = questionTimerTotal > 0
        ? Math.max(0.1, (questionTimerTotal - timeSpent) / questionTimerTotal)
        : 1.0;

      // Score bonus based on speed + Arena Bonus Round Multiplier
      const baseGained = isCorrect ? Math.round(500 + 500 * timeLeftRatio) : 0;
      const scoreGained = baseGained * (bonusMultiplier > 1 ? bonusMultiplier : 1);
      const newScore = playerScore + scoreGained;

      setPlayerScore(newScore);
      if (isCorrect) {
        setCorrectCount((prev) => prev + 1);
      } else {
        setWrongCount((prev) => prev + 1);
      }

      const result: UserAnswerSummary = {
        isCorrect,
        isTimedOut,
        selectedOption: opt,
        correctOption: currentQuestion.correctAnswer,
        scoreGained,
      };

      setCurrentResult(result);
      lastAnsweredQuestionRef.current = currentQuestion;
      lastAnsweredResultRef.current = result;

      // Broadcast answer to WebSocket server (with selectedOption for Spectator HUD)
      wsManager.send({
        type: 'SUBMIT_ANSWER',
        roomCode: room.code,
        username: currentUser.username,
        questionIndex: currentQuestionIndex,
        isCorrect,
        scoreGained: baseGained,
        selectedOption: opt,
      });

      // LANGSUNG FLIP 3D KE SISI BELAKANG!
      setCardPhase('revealed');
      setIsFlipped(true);
      setAnswerTimerRemaining(answerTimerTotal);

      // Audio effects
      soundManager.playFlip();
      if (isCorrect) {
        setTimeout(() => soundManager.playCorrect(), 120);
      } else if (isTimedOut) {
        setTimeout(() => soundManager.playTimeout(), 120);
      } else {
        setTimeout(() => soundManager.playWrong(), 120);
      }
    },
    [
      isSpectator,
      cardPhase,
      isFlipped,
      hasFinishedGame,
      currentQuestion,
      questionTimerTotal,
      bonusMultiplier,
      playerScore,
      room.code,
      currentUser.username,
      currentQuestionIndex,
      answerTimerTotal,
      wsManager,
    ]
  );

  // Automated 3-Phase Loop Engine (100ms precision tick; paused when isNoTimer, isTimeFrozen, or isSpectator)
  useEffect(() => {
    if (isSpectator || hasFinishedGame || finalResults || !currentQuestion || isNoTimer || isTimeFrozen) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    const intervalMs = 100;

    timerRef.current = window.setInterval(() => {
      if (cardPhase === 'reading') {
        if (readTimerTotal === 0) {
          setCardPhase('answering');
          questionStartTimeRef.current = Date.now();
          return;
        }
        setReadTimerRemaining((prev) => {
          const nextVal = prev - intervalMs / 1000;
          if (nextVal <= 0) {
            setCardPhase('answering');
            questionStartTimeRef.current = Date.now();
            soundManager.playReveal();
            return 0;
          }
          return nextVal;
        });
      } else if (cardPhase === 'answering') {
        if (questionTimerTotal === 0) {
          return;
        }
        setQuestionTimerRemaining((prev) => {
          const nextVal = prev - intervalMs / 1000;
          if (nextVal <= 0) {
            handleAnswerSelect(null, true);
            return 0;
          }
          if (nextVal <= 2 && Math.floor(nextVal * 10) % 10 === 0) {
            soundManager.playTick();
          }
          return nextVal;
        });
      } else if (cardPhase === 'revealed' && isFlipped) {
        if (answerTimerTotal === 0) {
          if (!isAdvancingRef.current) {
            advanceToNext();
          }
          return;
        }
        setAnswerTimerRemaining((prev) => {
          const nextVal = prev - intervalMs / 1000;
          if (nextVal <= 0) {
            advanceToNext();
            return 0;
          }
          return nextVal;
        });
      }
    }, intervalMs);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [
    isSpectator,
    hasFinishedGame,
    finalResults,
    currentQuestion,
    isNoTimer,
    isTimeFrozen,
    cardPhase,
    isFlipped,
    readTimerTotal,
    questionTimerTotal,
    answerTimerTotal,
    handleAnswerSelect,
    advanceToNext,
  ]);

  // Keyboard Shortcuts (Escape to close zoom, Space/Enter to reveal or advance, 1-4 / A-D to pick option)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (zoomedImage) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setZoomedImage(null);
        }
        return;
      }

      if (cardPhase === 'reading' || cardPhase === 'transitioning') {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          if (cardPhase === 'reading') handleRevealOptionsEarly();
        }
      } else if (cardPhase === 'answering') {
        const key = e.key.toUpperCase();
        if (key === 'A' || key === '1') handleAnswerSelect('A');
        else if (key === 'B' || key === '2') handleAnswerSelect('B');
        else if (key === 'C' || key === '3') handleAnswerSelect('C');
        else if (key === 'D' || key === '4') handleAnswerSelect('D');
        else if (hasOptionE && (key === 'E' || key === '5')) handleAnswerSelect('E');
      } else if (cardPhase === 'revealed' || isFlipped) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
          e.preventDefault();
          advanceToNext();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cardPhase, isFlipped, zoomedImage, hasOptionE, handleRevealOptionsEarly, handleAnswerSelect, advanceToNext]);

  // Clean up advance timer
  useEffect(() => {
    return () => {
      if (advanceTimeoutRef.current) clearTimeout(advanceTimeoutRef.current);
    };
  }, []);

  // Urgency indicator for answering
  const timerUrgent = !isNoTimer && questionTimerTotal > 0 && cardPhase === 'answering' && questionTimerRemaining <= 2;
  const readProgressPct = readTimerTotal > 0 ? Math.max(0, Math.min(100, (readTimerRemaining / readTimerTotal) * 100)) : 0;
  const questionProgressPct = questionTimerTotal > 0
    ? Math.max(0, Math.min(100, (questionTimerRemaining / questionTimerTotal) * 100))
    : 100;
  const answerProgressPct = answerTimerTotal > 0
    ? Math.max(0, Math.min(100, (answerTimerRemaining / answerTimerTotal) * 100))
    : 0;

  // =========================================================
  // VIEW: FINAL RESULTS PODIUM
  // =========================================================
  if (finalResults) {
    const myRank =
      finalResults.find(
        (p) => p.username.toLowerCase() === currentUser.username.toLowerCase()
      )?.rank || 1;

    return (
      <div className="w-full max-w-3xl mx-auto p-4 sm:p-6 space-y-6 animate-fade-in">
        {/* Header Podium Banner */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-950/80 border border-amber-500/40 text-amber-300 text-xs font-bold uppercase tracking-wider">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>Hasil Akhir Pertandingan PvP</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight font-display">
            Papan Peringkat Room {room.code}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300">
            {myRank === 1
              ? '✦ Selamat! Anda menjadi Juara 1 di room ini!'
              : `Pertandingan selesai! Anda meraih Peringkat ${myRank}.`}
          </p>
        </div>

        {/* Podium Top 3 */}
        {finalResults.length > 1 && (
          <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end pt-4 pb-2">
            {/* 2nd Place */}
            {finalResults[1] && (
              <div className={`p-3 sm:p-4 rounded-2xl text-center flex flex-col items-center ${
                finalResults[1].isGod
                  ? 'bg-gradient-to-b from-[#2a0308] to-slate-950 border-2 border-red-500/75 shadow-[0_0_22px_rgba(239,68,68,0.3)]'
                  : finalResults[1].isOwner
                  ? 'bg-gradient-to-b from-amber-950/50 to-slate-950 border-2 border-amber-400/60 shadow-[0_0_20px_rgba(251,191,36,0.2)]'
                  : 'bg-slate-950/80 border border-slate-700'
              }`}>
                <span className="w-6 h-6 rounded-full bg-slate-600 text-white text-xs font-black flex items-center justify-center mb-1">
                  2
                </span>
                <div className="my-1 overflow-visible">
                  <UserAvatar avatar={finalResults[1].avatar} size="md" isGod={Boolean(finalResults[1].isGod)} godStyle={finalResults[1].godBorderStyle} />
                </div>
                <div className="flex items-center justify-center gap-1 max-w-full flex-wrap">
                  <OwnerNameText
                    name={finalResults[1].username}
                    isGod={finalResults[1].isGod}
                    isOwner={finalResults[1].isOwner}
                    isVip={finalResults[1].isVip}
                    effect={finalResults[1].ownerNameEffect}
                    animation={finalResults[1].ownerNameAnimation}
                    godStyle={finalResults[1].godNameStyle}
                    className="text-xs font-bold truncate max-w-full"
                  />
                  {finalResults[1].isGod ? (
                    <GodBadge size="xs" godStyle={finalResults[1].godTitleStyle} displayRole={finalResults[1].godDisplayRole} badgeId={finalResults[1].activeBadgeId} />
                  ) : finalResults[1].isOwner ? (
                    <OwnerBadge isOwner={true} badgeId={finalResults[1].activeBadgeId} size="xs" showLabel />
                  ) : finalResults[1].isVip ? (
                    <VipBadge size="xs" showLabel />
                  ) : null}
                  {finalResults[1].customTitle && (
                    <CustomTitleBadge
                      title={finalResults[1].customTitle}
                      color={finalResults[1].customTitleColor}
                      size="xs"
                    />
                  )}
                </div>
                <span className="text-xs font-black text-cyan-400 mt-1">
                  {finalResults[1].score} pt
                </span>
              </div>
            )}

            {/* 1st Place */}
            {finalResults[0] && (
              <div className={`p-4 sm:p-5 rounded-2xl text-center flex flex-col items-center -mt-4 ${
                finalResults[0].isGod
                  ? 'bg-gradient-to-b from-[#3b040c] via-slate-900 to-[#240207] border-2 border-red-500 shadow-[0_0_32px_rgba(239,68,68,0.5)] ring-2 ring-red-500/40'
                  : finalResults[0].isOwner
                  ? 'bg-gradient-to-b from-amber-950/70 via-slate-900 to-amber-950/40 border-2 border-amber-400 shadow-[0_0_30px_rgba(251,191,36,0.4)] ring-2 ring-amber-400/40'
                  : 'bg-amber-950/50 border-2 border-amber-400 shadow-[0_0_25px_rgba(245,158,11,0.25)]'
              }`}>
                <Crown className={`w-6 h-6 ${finalResults[0].isGod ? 'text-red-400' : 'text-amber-400'} animate-bounce mb-1`} />
                <span className="w-7 h-7 rounded-full bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center mb-1 shadow">
                  1
                </span>
                <div className="my-1 overflow-visible">
                  <UserAvatar avatar={finalResults[0].avatar} size="lg" isGod={Boolean(finalResults[0].isGod)} godStyle={finalResults[0].godBorderStyle} />
                </div>
                <div className="flex items-center justify-center gap-1 max-w-full flex-wrap">
                  <OwnerNameText
                    name={finalResults[0].username}
                    isGod={finalResults[0].isGod}
                    isOwner={finalResults[0].isOwner}
                    isVip={finalResults[0].isVip}
                    effect={finalResults[0].ownerNameEffect}
                    animation={finalResults[0].ownerNameAnimation}
                    godStyle={finalResults[0].godNameStyle}
                    className="text-sm font-black truncate max-w-full"
                  />
                  {finalResults[0].isGod ? (
                    <GodBadge size="xs" godStyle={finalResults[0].godTitleStyle} displayRole={finalResults[0].godDisplayRole} badgeId={finalResults[0].activeBadgeId} />
                  ) : finalResults[0].isOwner ? (
                    <OwnerBadge isOwner={true} badgeId={finalResults[0].activeBadgeId} size="xs" showLabel />
                  ) : finalResults[0].isVip ? (
                    <VipBadge size="xs" showLabel />
                  ) : null}
                  {finalResults[0].customTitle && (
                    <CustomTitleBadge
                      title={finalResults[0].customTitle}
                      color={finalResults[0].customTitleColor}
                      size="xs"
                    />
                  )}
                </div>
                <span className="text-sm font-black text-amber-400 mt-1">
                  {finalResults[0].score} pt
                </span>
              </div>
            )}

            {/* 3rd Place */}
            {finalResults[2] && (
              <div className={`p-3 sm:p-4 rounded-2xl text-center flex flex-col items-center ${
                finalResults[2].isGod
                  ? 'bg-gradient-to-b from-[#2a0308] to-slate-950 border-2 border-red-500/75 shadow-[0_0_22px_rgba(239,68,68,0.3)]'
                  : finalResults[2].isOwner
                  ? 'bg-gradient-to-b from-amber-950/50 to-slate-950 border-2 border-amber-400/60 shadow-[0_0_20px_rgba(251,191,36,0.2)]'
                  : 'bg-slate-950/80 border border-amber-900/60'
              }`}>
                <span className="w-6 h-6 rounded-full bg-amber-800 text-amber-100 text-xs font-black flex items-center justify-center mb-1">
                  3
                </span>
                <div className="my-1 overflow-visible">
                  <UserAvatar avatar={finalResults[2].avatar} size="md" isGod={Boolean(finalResults[2].isGod)} godStyle={finalResults[2].godBorderStyle} />
                </div>
                <div className="flex items-center justify-center gap-1 max-w-full flex-wrap">
                  <OwnerNameText
                    name={finalResults[2].username}
                    isGod={finalResults[2].isGod}
                    isOwner={finalResults[2].isOwner}
                    isVip={finalResults[2].isVip}
                    effect={finalResults[2].ownerNameEffect}
                    animation={finalResults[2].ownerNameAnimation}
                    godStyle={finalResults[2].godNameStyle}
                    className="text-xs font-bold truncate max-w-full"
                  />
                  {finalResults[2].isGod ? (
                    <GodBadge size="xs" godStyle={finalResults[2].godTitleStyle} displayRole={finalResults[2].godDisplayRole} badgeId={finalResults[2].activeBadgeId} />
                  ) : finalResults[2].isOwner ? (
                    <OwnerBadge isOwner={true} badgeId={finalResults[2].activeBadgeId} size="xs" showLabel />
                  ) : finalResults[2].isVip ? (
                    <VipBadge size="xs" showLabel />
                  ) : null}
                  {finalResults[2].customTitle && (
                    <CustomTitleBadge
                      title={finalResults[2].customTitle}
                      color={finalResults[2].customTitleColor}
                      size="xs"
                    />
                  )}
                </div>
                <span className="text-xs font-black text-cyan-400 mt-1">
                  {finalResults[2].score} pt
                </span>
              </div>
            )}
          </div>
        )}

        {/* Detailed Leaderboard Table */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="p-3 bg-slate-950/60 border-b border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between gap-2">
            <span>Peringkat & Pemain</span>
            <div className="flex items-center gap-2">
              {currentUser.isGod && (
                <button
                  type="button"
                  onClick={() => {
                    const target = finalResults[0]?.username || currentUser.username;
                    setGodScoreTarget(target);
                    setGodScoreValue(String(finalResults.find((p) => p.username === target)?.score ?? playerScore));
                    setShowGodPvPScoreEditor((v) => !v);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-red-950/80 hover:bg-red-900 border border-red-500/50 text-red-200 text-[10px] font-bold normal-case inline-flex items-center gap-1 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>Edit Skor PvP (GOD)</span>
                </button>
              )}
              <span>Skor Akhir</span>
            </div>
          </div>
          {showGodPvPScoreEditor && currentUser.isGod && (
            <form
              onSubmit={handleApplyGodPvPScore}
              className="p-3 bg-red-950/35 border-b border-red-500/30 flex flex-wrap items-center gap-2 text-xs"
            >
              <select
                value={godScoreTarget}
                onChange={(e) => {
                  const u = e.target.value;
                  setGodScoreTarget(u);
                  const found = finalResults.find((p) => p.username === u);
                  setGodScoreValue(String(found?.score ?? 0));
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono text-xs"
              >
                {finalResults.map((p) => (
                  <option key={p.username} value={p.username}>
                    @{p.username} ({p.score} pt)
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                value={godScoreValue}
                onChange={(e) => setGodScoreValue(e.target.value)}
                className="w-28 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-amber-400/60 text-amber-200 font-mono font-bold text-xs outline-none"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
              >
                Terapkan
              </button>
              <button
                type="button"
                onClick={() => setShowGodPvPScoreEditor(false)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs cursor-pointer"
              >
                Tutup
              </button>
            </form>
          )}
          <div className="divide-y divide-slate-800/80">
            {finalResults.map((player) => {
              const isMe = player.username.toLowerCase() === currentUser.username.toLowerCase();
              return (
                <div
                  key={player.username}
                  className={`p-3.5 flex items-center justify-between transition-colors ${
                    player.isGod
                      ? 'bg-gradient-to-r from-[#240207] via-slate-950 to-[#33040a] border-l-4 border-l-red-500'
                      : player.isOwner
                      ? 'bg-gradient-to-r from-amber-950/40 via-slate-950 to-amber-950/20 border-l-4 border-l-amber-400'
                      : isMe
                      ? 'bg-purple-950/40 border-l-4 border-l-purple-500'
                      : 'hover:bg-slate-850'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black ${
                        player.rank === 1
                          ? 'bg-amber-400 text-slate-950'
                          : player.rank === 2
                          ? 'bg-slate-300 text-slate-950'
                          : player.rank === 3
                          ? 'bg-amber-700 text-white'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {player.rank}
                    </span>
                    <div className="overflow-visible">
                      <UserAvatar avatar={player.avatar} size="sm" isGod={Boolean(player.isGod)} godStyle={player.godBorderStyle} />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <OwnerNameText
                          name={player.username}
                          isGod={player.isGod}
                          isOwner={player.isOwner}
                          isVip={player.isVip}
                          effect={player.ownerNameEffect}
                          animation={player.ownerNameAnimation}
                          godStyle={player.godNameStyle}
                          className="text-sm font-bold"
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
                        {isMe && (
                          <span className="px-1.5 py-0.2 rounded bg-purple-600 text-[9px] font-bold text-white uppercase">
                            Anda
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-400">
                        {player.correctCount || 0}/{totalQuestions} Soal Benar
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-lg font-black text-amber-400">{player.score}</span>
                    <span className="text-xs text-slate-400 block">poin</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={onPlayAgain}
            className={`w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-gradient-to-r ${currentTheme.actionBtnGradient} ${currentTheme.accentGlowClass} hover:brightness-110 active:scale-95 text-white font-black text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg`}
          >
            <RotateCcw className="w-4 h-4" /> Main Lagi di Lobby
          </button>
          <button
            onClick={onExitGame}
            className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-sm cursor-pointer active:scale-95 transition-all"
          >
            Kembali ke Tryout
          </button>
        </div>
      </div>
    );
  }

  // =========================================================
  // VIEW: GOD / MODERATOR LIVE SPECTATE HUD (LOBBY OR POST-FINISH)
  // =========================================================
  if (isSpectator || isPostFinishSpectating) {
    const playersList: PvPRoomPlayer[] =
      telemetryPlayers.length > 0 ? telemetryPlayers : room.players || [];
    const watchedPlayer =
      playersList.find((p) => p.username.toLowerCase() === watchedUsername.toLowerCase()) ||
      playersList[0];
    const watchedIdx = Math.max(
      0,
      Math.min(
        totalQuestions - 1,
        typeof watchedPlayer?.currentQuestionIndex === 'number'
          ? watchedPlayer.currentQuestionIndex
          : 0
      )
    );
    const watchedQuestion: FlashcardQuestion | undefined = room.questions[watchedIdx];
    const watchedActiveKeys: OptionKey[] = watchedQuestion
      ? getActiveOptionKeys(watchedQuestion)
      : ['A', 'B', 'C', 'D'];

    return (
      <div className="w-full max-w-6xl mx-auto p-3 sm:p-5 space-y-4 animate-fade-in text-zinc-100">
        {/* Top Spectate Command Header */}
        <div className="p-4 rounded-2xl bg-[#0B0D12]/96 border border-white/12 shadow-[0_18px_48px_rgba(0,0,0,0.6)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0">
              <img
                src="/icons/spectate_eye.svg"
                alt=""
                className="w-6 h-6 object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1.5 font-semibold text-sky-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live Spectator
                </span>
                <span>·</span>
                <span className="font-mono font-medium text-[#E5B85B]">Room {room.code}</span>
                {isPostFinishSpectating && (
                  <>
                    <span>·</span>
                    <span className="text-emerald-300">Selesai ({playerScore} pt)</span>
                  </>
                )}
              </div>
              <h3 className="text-sm sm:text-base font-semibold text-white truncate mt-0.5">
                {room.name} · {room.quizTitle}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={handleToggleSilentSpectate}
              className={`h-10 px-3.5 rounded-xl border text-xs font-medium inline-flex items-center gap-2 cursor-pointer transition-colors ${
                isSilentSpectate
                  ? 'bg-violet-500/15 border-violet-400/45 text-violet-200'
                  : 'bg-[#141720] border-white/10 text-zinc-300 hover:text-white hover:border-white/20'
              }`}
              title="Sembunyikan indikator spectator di layar pemain"
            >
              <img src="/icons/ghost_cloak.svg" alt="" className="w-4 h-4 object-contain" />
              <span>Silent: {isSilentSpectate ? 'Aktif' : 'Nonaktif'}</span>
            </button>

            {isPostFinishSpectating ? (
              <button
                type="button"
                onClick={() => setIsPostFinishSpectating(false)}
                className="h-10 px-3.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-zinc-100 text-xs font-medium cursor-pointer transition-colors"
              >
                Kembali ke Kartu Tunggu
              </button>
            ) : (
              <button
                type="button"
                onClick={onExitGame}
                className="h-10 px-3.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-200 text-xs font-medium cursor-pointer transition-colors"
              >
                Keluar Spectate
              </button>
            )}
          </div>
        </div>

        {spectateNotice && (
          <div className="px-4 py-2.5 rounded-xl bg-[#13161F] border border-white/12 text-zinc-200 text-xs font-medium text-center">
            {spectateNotice}
          </div>
        )}

        {/* Player Selector Bar */}
        <div className="p-4 rounded-2xl bg-[#0B0D12]/95 border border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-zinc-200">
              Pemain di Arena ({playersList.length})
            </span>
            <span className="text-xs text-zinc-500">
              Pilih pemain untuk memantau soal &amp; jawaban secara langsung
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {playersList.map((p) => {
              const isSelected =
                watchedPlayer && p.username.toLowerCase() === watchedPlayer.username.toLowerCase();
              const pStatus = p.hasFinished
                ? 'Selesai'
                : p.playerStatus === 'answered'
                ? 'Menjawab'
                : 'Berpikir';

              return (
                <button
                  key={p.username}
                  type="button"
                  onClick={() => handleSelectWatchedPlayer(p.username)}
                  className={`p-3 rounded-xl border text-left transition-colors flex items-center justify-between gap-2.5 cursor-pointer ${
                    isSelected
                      ? 'bg-[#161B26] border-sky-400/60'
                      : 'bg-[#11141C] border-white/[0.07] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <UserAvatar
                      avatar={p.avatar}
                      size="sm"
                      isGod={Boolean(p.isGod)}
                      godStyle={p.godBorderStyle}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <OwnerNameText
                          name={`@${p.username}`}
                          isGod={p.isGod}
                          isOwner={p.isOwner}
                          isVip={p.isVip}
                          effect={p.ownerNameEffect}
                          animation={p.ownerNameAnimation}
                          godStyle={p.godNameStyle}
                          className="text-xs font-semibold truncate text-white"
                        />
                        {p.isGod ? (
                          <GodBadge
                            size="xs"
                            godStyle={p.godTitleStyle}
                            displayRole={p.godDisplayRole}
                            badgeId={p.activeBadgeId}
                          />
                        ) : p.isModerator ? (
                          <ModBadge size="xs" showLabel={false} />
                        ) : null}
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-0.5 truncate">
                        <span
                          className={
                            p.hasFinished
                              ? 'text-emerald-400'
                              : p.playerStatus === 'answered'
                              ? 'text-[#E5B85B]'
                              : 'text-sky-400'
                          }
                        >
                          {pStatus}
                        </span>
                        <span> · Soal {Math.min(totalQuestions, (p.currentQuestionIndex || 0) + 1)}/{totalQuestions}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-sm font-semibold text-white font-mono tabular-nums">
                      {p.score}
                    </div>
                    <div className="text-[11px] text-zinc-500 font-mono">
                      {p.streak || 0}x
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Spectate Grid: Left = Live Player Screen Mirror, Right = Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Watched Player Live Mirror Screen (Shows EXACTLY what the player sees when you click any action!) */}
          <div
            style={{ contain: 'layout style paint' }}
            className={`lg:col-span-7 relative rounded-2xl bg-[#0B0D12] border overflow-hidden transition-colors ${
              isTimeFrozen
                ? 'border-sky-400/70'
                : mirrorDivine?.mode === 'smite'
                ? 'border-rose-500/80 god-smite-shake'
                : mirrorDivine?.mode === 'blessing'
                ? 'border-[#E5B85B]/70'
                : 'border-white/10'
            }`}
          >
            {/* Mirror Screen Frame Top Bar */}
            <div className="px-4 py-2.5 bg-[#0E1118] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-zinc-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="font-semibold text-white">
                  Layar Pemain · @{watchedPlayer?.username || '...'}
                </span>
                {watchedPlayer && (
                  <>
                    <span className="text-zinc-600">·</span>
                    <span className="text-zinc-400">
                      Soal {watchedIdx + 1}/{totalQuestions}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-3 text-xs font-mono">
                {bonusMultiplier > 1 && (
                  <span className="text-[#E5B85B] font-semibold">Bonus {bonusMultiplier}x</span>
                )}
                {isTimeFrozen ? (
                  <span className="text-sky-400 font-semibold inline-flex items-center gap-1">
                    <img src="/icons/time_freeze.svg" alt="" className="w-3.5 h-3.5" />
                    Frozen
                  </span>
                ) : (
                  typeof watchedPlayer?.questionTimeRemaining === 'number' &&
                  !isNoTimer && (
                    <span className="text-zinc-300 inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-zinc-400" />
                      {watchedPlayer.questionTimeRemaining}s
                    </span>
                  )
                )}
                {watchedQuestion && (
                  <span className="text-emerald-400 font-semibold">
                    Kunci: {watchedQuestion.correctAnswer}
                  </span>
                )}
              </div>
            </div>

            {/* Active Player-Side Effect Overlays (Inside Player Viewport) */}
            {/* 1. Floating Custom Badge Reactions on Player Screen */}
            {mirrorReactions.length > 0 && (
              <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
                {mirrorReactions.map((r) => (
                  <div
                    key={r.id}
                    style={{ left: `${r.left}%` }}
                    className="absolute bottom-6 flex flex-col items-center gap-1 spectate-reaction-float"
                  >
                    <div className="p-2 rounded-xl bg-[#0B0D12]/90 border border-white/15 shadow-lg">
                      <img
                        src={r.badgeUrl}
                        alt="Reaction"
                        className="w-10 h-10 object-contain"
                        decoding="async"
                      />
                    </div>
                    <span className="text-[10px] font-medium text-zinc-200 bg-[#0B0D12]/90 px-2 py-0.5 rounded-md border border-white/10 whitespace-nowrap">
                      {r.senderName}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* 2. Badge Storm Rain Inside Player Screen */}
            {mirrorTroll?.type === 'badge-storm' && mirrorStormBadges.length > 0 && (
              <div className="pointer-events-none absolute inset-0 z-25 overflow-hidden">
                {mirrorStormBadges.map((b) => (
                  <img
                    key={b.id}
                    src={b.url}
                    alt=""
                    style={{
                      left: `${b.left}%`,
                      animationDelay: `${b.delay}s`,
                      animationDuration: `${b.duration}s`,
                    }}
                    className="absolute top-0 w-8 h-8 object-contain spectate-badge-drop-local"
                    decoding="async"
                  />
                ))}
              </div>
            )}

            {/* 3. Fake Glitch Overlay Inside Player Screen */}
            {mirrorTroll?.type === 'fake-glitch' && (
              <div className="pointer-events-none absolute inset-0 z-30 bg-[#07090E]/90 flex flex-col items-center justify-center p-4 text-center god-fake-glitch-screen">
                <img src="/icons/chaos_glitch.svg" alt="" className="w-12 h-12 mb-2" />
                <div className="text-[11px] font-mono tracking-[0.22em] text-rose-400">
                  KERNEL INTERRUPT // 0xG0D
                </div>
                <div className="text-lg sm:text-xl font-bold text-sky-300 mt-1">
                  SYSTEM OVERRIDE BY {isActorGod ? 'GOD' : 'MOD'}
                </div>
              </div>
            )}

            {/* 4. Smite Flash Impact Inside Player Screen */}
            {mirrorDivine?.mode === 'smite' && (
              <div className="pointer-events-none absolute inset-0 z-20 bg-rose-500/15 border-2 border-rose-500/60" />
            )}

            {/* Active Player-Screen Status Strip (Flip / Runaway / Freeze / Blessing / Smite / Soundboard) */}
            {(mirrorTroll || isTimeFrozen || mirrorDivine || mirrorSoundPulse || (!isSilentSpectate && watchedPlayer)) && (
              <div className="px-4 py-2 bg-[#121621] border-b border-white/[0.06] flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                {!isSilentSpectate && (
                  <span className="text-sky-400 inline-flex items-center gap-1.5">
                    <img src="/icons/spectate_eye.svg" alt="" className="w-3.5 h-3.5" />
                    Ditonton oleh @{currentUser.username}
                  </span>
                )}
                {isTimeFrozen && (
                  <span className="text-sky-300 font-medium">· Timer dibekukan</span>
                )}
                {mirrorTroll && (
                  <span className="text-rose-300 font-medium">
                    · Efek aktif:{' '}
                    {mirrorTroll.type === 'flip-screen'
                      ? 'Layar Terbalik 180°'
                      : mirrorTroll.type === 'runaway-button'
                      ? 'Tombol Jawaban Menghindar'
                      : mirrorTroll.type === 'badge-storm'
                      ? 'Hujan Custom Badge'
                      : 'System Glitch'}
                  </span>
                )}
                {mirrorDivine && (
                  <span className={mirrorDivine.mode === 'smite' ? 'text-rose-300 font-medium' : 'text-[#E5B85B] font-medium'}>
                    · {mirrorDivine.label}
                  </span>
                )}
                {mirrorSoundPulse && (
                  <span className="text-emerald-300 font-medium inline-flex items-center gap-1">
                    · SFX: {mirrorSoundPulse.label}
                  </span>
                )}
              </div>
            )}

            {/* Simulated Player Quiz Screen Body (Rotates 180deg smoothly on Flip Screen!) */}
            <div
              className={`p-4 sm:p-5 space-y-4 transition-transform duration-500 ease-out ${
                mirrorTroll?.type === 'flip-screen' ? 'rotate-180' : 'rotate-0'
              }`}
            >
              {watchedPlayer && watchedQuestion ? (
                <>
                  {/* Question Text & Image */}
                  <div className="space-y-3">
                    <div
                      dir="auto"
                      className="p-4 rounded-xl bg-[#12151E] border border-white/[0.07] text-white font-medium text-sm sm:text-base leading-relaxed"
                    >
                      <MathText text={watchedQuestion.question} />
                    </div>
                    {watchedQuestion.imageUrl && (
                      <img
                        src={watchedQuestion.imageUrl}
                        alt="Visual Soal"
                        className="max-h-44 rounded-xl border border-white/10 mx-auto object-contain bg-[#12151E] p-1.5"
                      />
                    )}
                  </div>

                  {/* Options A-E with Live Selection & Runaway Dodge Preview */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {watchedActiveKeys.map((key, optIdx) => {
                      const optText = watchedQuestion.options?.[key] || '';
                      const optImg = watchedQuestion.optionImages?.[key];
                      const isCorrectKey = watchedQuestion.correctAnswer === key;
                      const isPickedByPlayer =
                        watchedPlayer.playerStatus === 'answered' &&
                        watchedPlayer.lastSelectedOption === key;

                      return (
                        <div
                          key={key}
                          style={
                            mirrorTroll?.type === 'runaway-button'
                              ? { animationDelay: `${optIdx * 0.14}s` }
                              : undefined
                          }
                          className={`p-3 rounded-xl border flex items-start gap-2.5 transition-colors ${
                            mirrorTroll?.type === 'runaway-button' ? 'spectate-runaway-dodge' : ''
                          } ${
                            isPickedByPlayer && isCorrectKey
                              ? 'bg-emerald-500/12 border-emerald-400/60'
                              : isPickedByPlayer && !isCorrectKey
                              ? 'bg-rose-500/12 border-rose-400/60'
                              : isCorrectKey
                              ? 'bg-emerald-500/[0.06] border-emerald-500/35'
                              : 'bg-[#12151E] border-white/[0.07]'
                          }`}
                        >
                          <span
                            className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-semibold shrink-0 ${
                              isCorrectKey
                                ? 'bg-emerald-400 text-[#0B0D12]'
                                : isPickedByPlayer
                                ? 'bg-rose-500 text-white'
                                : 'bg-white/[0.08] text-zinc-300'
                            }`}
                          >
                            {key}
                          </span>
                          <div className="flex-1 min-w-0 space-y-1">
                            {optImg && (
                              <img
                                src={optImg}
                                alt={`Opsi ${key}`}
                                className="max-h-20 rounded-lg object-contain bg-[#0B0D12] p-1 border border-white/10"
                              />
                            )}
                            {optText && (
                              <p className="text-xs font-medium text-zinc-100 break-words leading-snug" dir="auto">
                                <MathText text={optText} />
                              </p>
                            )}
                            {(isCorrectKey || isPickedByPlayer) && (
                              <div className="text-[11px] flex items-center gap-2 pt-0.5">
                                {isCorrectKey && <span className="text-emerald-400 font-medium">Kunci Benar</span>}
                                {isPickedByPlayer && (
                                  <span className={isCorrectKey ? 'text-emerald-200' : 'text-rose-300'}>
                                    · Dipilih @{watchedPlayer.username}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="py-12 text-center text-xs text-zinc-500">
                  Pilih pemain di atas untuk melihat layar permainan secara langsung.
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Live Custom Badge Reactions + Arena Intervention + Direct Target Actions */}
          <div className="lg:col-span-5 space-y-3">
            {/* Target Switcher */}
            <div className="p-3 rounded-2xl bg-[#0B0D12] border border-white/10 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-300">Sasaran Efek</span>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#141720] border border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => setReactionTargetAll(false)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    !reactionTargetAll
                      ? 'bg-white/[0.12] text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  @{watchedPlayer?.username || 'Pemain'}
                </button>
                <button
                  type="button"
                  onClick={() => setReactionTargetAll(true)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    reactionTargetAll
                      ? 'bg-white/[0.12] text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Semua di Room
                </button>
              </div>
            </div>

            {/* 1-Click Live Custom Badge Reaction Bar (Memoized for 60 FPS) */}
            <div className="p-3.5 rounded-2xl bg-[#0B0D12] border border-white/10">
              <CustomBadgeEmojiPicker
                mode="direct-reaction"
                compact
                label="Kirim Live Reaction Badge (1-Klik)"
                onSelectBadgeToken={handlePickReactionBadge}
              />
            </div>

            {/* Arena Intervention (Time Freeze & Bonus Round 2x/3x) */}
            {canIntervene && (
              <div className="p-3.5 rounded-2xl bg-[#0B0D12]/96 border border-white/10 space-y-2.5">
                <div className="text-xs font-medium text-zinc-200 flex items-center gap-2">
                  <img src="/icons/time_freeze.svg" alt="" className="w-4 h-4 object-contain" />
                  <span>Intervensi Arena</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleArenaTimeFreezeToggle}
                    className={`h-10 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      isTimeFrozen
                        ? 'bg-sky-400 text-[#0B0D12] border-sky-300 font-semibold'
                        : 'bg-[#141720] hover:bg-white/[0.08] border-white/10 text-zinc-200'
                    }`}
                  >
                    <img src="/icons/time_freeze.svg" alt="" className="w-4 h-4 object-contain" />
                    <span>{isTimeFrozen ? 'Cairkan Waktu' : 'Time Freeze'}</span>
                  </button>

                  <div className="flex items-center gap-1 bg-[#141720] p-1 rounded-xl border border-white/[0.08]">
                    {([1, 2, 3] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => handleArenaBonusMultiplier(m)}
                        className={`flex-1 h-8 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                          bonusMultiplier === m
                            ? 'bg-[#E5B85B] text-[#0B0D12] font-semibold'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {m}x
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Direct Target Chaos / Soundboard / Bless & Smite */}
            {(canTroll || canBlessSmite) && (
              <div className="p-3.5 rounded-2xl bg-[#0B0D12]/96 border border-white/10 space-y-3">
                <div className="text-xs font-medium text-zinc-200 flex items-center gap-2">
                  <img src="/icons/chaos_glitch.svg" alt="" className="w-4 h-4 object-contain" />
                  <span>
                    Aksi Langsung · {reactionTargetAll ? `Room ${room.code}` : `@${watchedPlayer?.username || ''}`}
                  </span>
                </div>

                {canTroll && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: 'flip-screen' as TrollEffectType, label: 'Flip Screen 180°' },
                      { id: 'runaway-button' as TrollEffectType, label: 'Runaway Button' },
                      { id: 'badge-storm' as TrollEffectType, label: 'Badge Storm' },
                      { id: 'fake-glitch' as TrollEffectType, label: 'System Glitch' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleQuickTargetTroll(t.id)}
                        className="h-9 px-2.5 rounded-lg bg-[#141720] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <img src="/icons/chaos_glitch.svg" alt="" className="w-3.5 h-3.5 object-contain shrink-0" />
                        <span className="truncate">{t.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                {canTroll && (
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { id: 'royal-trumpet' as SoundboardType, label: 'Trumpet' },
                      { id: 'dramatic-boom' as SoundboardType, label: 'Boom' },
                      { id: 'thunder' as SoundboardType, label: 'Petir' },
                      { id: 'sad-trombone' as SoundboardType, label: 'Trombone' },
                    ].map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleQuickTargetSoundboard(s.id)}
                        className="h-8 px-2 rounded-lg bg-[#141720] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-300 text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer transition-colors"
                      >
                        <img src="/icons/sound_wave.svg" alt="" className="w-3 h-3 object-contain shrink-0" />
                        <span className="truncate">{s.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                {canBlessSmite && (
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => handleQuickTargetBlessSmite('blessing')}
                      className="h-9 px-3 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <img src="/icons/divine_gift.svg" alt="" className="w-4 h-4 object-contain" />
                      <span>Blessing 2x</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickTargetBlessSmite('smite')}
                      className="h-9 px-3 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-200 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <img src="/icons/chaos_glitch.svg" alt="" className="w-4 h-4 object-contain" />
                      <span>Divine Smite</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // VIEW: WAITING FOR OTHER PLAYERS TO FINISH (WITH POST-FINISH SPECTATE FOR GOD/MOD)
  // =========================================================
  if (hasFinishedGame) {
    return (
      <div
        className={`w-full max-w-lg mx-auto p-6 sm:p-8 text-center space-y-5 animate-fade-in bg-slate-900 border ${currentTheme.cardBorderHighlight} rounded-3xl shadow-2xl relative overflow-hidden`}
      >
        <div
          className={`absolute top-0 right-0 w-36 h-36 ${currentTheme.ambientOrbs.orb1} rounded-full blur-2xl pointer-events-none -mr-12 -mt-12`}
        />
        <div
          className={`w-16 h-16 rounded-2xl border flex items-center justify-center mx-auto ${currentTheme.badgeBgClass} ${currentTheme.accentClass}`}
        >
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div>
          <h3 className="text-xl sm:text-2xl font-black text-white">Kamu Sudah Selesai!</h3>
          <p className="text-xs text-slate-400 mt-1">
            Menunggu semua pemain lain menyelesaikan soal kuis...
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800">
          <span className="text-xs uppercase font-bold text-slate-400 block">Skor Sementara Kamu</span>
          <span className="text-3xl sm:text-4xl font-black text-amber-400">{playerScore}</span>
          <span className="text-xs text-slate-400 block mt-1">
            Akurasi: {correctCount}/{totalQuestions} Soal Benar ({wrongCount} Salah)
          </span>
        </div>

        {/* Post-Finish Live Spectate Button for GOD & Moderator */}
        {canSpectate && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-cyan-950/80 via-slate-950 to-blue-950/80 border border-cyan-400/60 space-y-2.5 shadow-[0_0_24px_rgba(34,211,238,0.25)]">
            <p className="text-xs text-cyan-200 font-bold">
              Fitur Eksklusif {isActorGod ? 'GOD' : 'Moderator'}: Tonton sisa pemain secara langsung sambil menunggu hasil akhir!
            </p>
            <button
              type="button"
              onClick={() => setIsPostFinishSpectating(true)}
              className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg"
            >
              <img src="/icons/spectate_eye.svg" alt="" className="w-5 h-5 object-contain" />
              <span>Tonton Teman (Live Spectate)</span>
            </button>
          </div>
        )}

        <div className={`flex items-center justify-center gap-2 text-xs font-bold ${currentTheme.accentClass}`}>
          <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
          <span>Sinkronisasi papan skor akhir dari server...</span>
        </div>
      </div>
    );
  }

  // =========================================================
  // ACTIVE PVP GAMEPLAY: WIDE FLIP 3D FLASHCARD WITH VISUALS
  // =========================================================
  const backCorrectKey = displayedBackQuestion?.correctAnswer;
  const backCorrectImage =
    displayedBackQuestion && backCorrectKey ? displayedBackQuestion.optionImages?.[backCorrectKey] : undefined;
  const backCorrectText =
    displayedBackQuestion && backCorrectKey && displayedBackQuestion.options
      ? displayedBackQuestion.options[backCorrectKey] || ''
      : '';

  return (
    <div className="quiz-perf-mode w-full max-w-[1480px] mx-auto px-1 sm:px-2 py-1 space-y-2.5 animate-fade-in">
      {/* Live Spectator Presence & Arena Intervention Banners */}
      {(visibleSpectators.length > 0 || isTimeFrozen || bonusMultiplier > 1) && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-slate-950/90 border border-cyan-500/40 shadow-lg">
          {visibleSpectators.length > 0 && (
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-cyan-950/80 border border-cyan-400/50 text-cyan-200 text-xs font-black">
              <img src="/icons/spectate_eye.svg" alt="" className="w-4 h-4 object-contain animate-pulse" />
              <span>
                {visibleSpectators.some((s) => s.isGod) ? 'GOD' : 'Moderator'} sedang menonton pertandingan ini (
                {visibleSpectators.map((s) => `@${s.username}`).join(', ')})
              </span>
            </div>
          )}

          {isTimeFrozen && (
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-sky-500/25 border border-sky-300/70 text-sky-100 text-xs font-black animate-pulse shadow-[0_0_16px_rgba(56,189,248,0.35)]">
              <img src="/icons/time_freeze.svg" alt="" className="w-4 h-4 object-contain" />
              <span>TIME FREEZE AKTIF — Waktu dibekukan oleh @{frozenBy || 'GOD'}!</span>
            </div>
          )}

          {bonusMultiplier > 1 && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/25 border border-amber-300/70 text-amber-200 text-xs font-black shadow-[0_0_16px_rgba(251,191,36,0.35)]">
              <img src="/icons/divine_gift.svg" alt="" className="w-4 h-4 object-contain" />
              <span>BONUS ROUND {bonusMultiplier}x POIN AKTIF!</span>
            </div>
          )}
        </div>
      )}

      {/* Top Live PvP Scoreboard Bar */}
      <div className="px-3 py-2 rounded-2xl glass-panel flex items-center justify-between gap-2 shadow-lg">
        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[11px] font-bold uppercase flex items-center gap-1.5 shadow-sm">
            <Swords className="w-3.5 h-3.5 text-amber-400" />
            <span>PvP Live</span>
          </span>
          <span className="text-xs font-bold text-slate-200">
            Room: <strong className="text-purple-300 font-mono">{room.code}</strong>
          </span>
          {isNoTimer && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-emerald-200 text-[10px] font-bold">
              <InfinityIcon className="w-3 h-3 text-emerald-300" />
              Tanpa Waktu
            </span>
          )}
        </div>

        {/* Live Standings Avatars */}
        {liveScores.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto max-w-[50%] sm:max-w-[65%]">
            {liveScores.map((s) => {
              const isMe = s.username.toLowerCase() === currentUser.username.toLowerCase();
              return (
                <div
                  key={s.username}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs whitespace-nowrap transition-all ${
                    s.isGod
                      ? 'bg-gradient-to-r from-[#240207] to-slate-900 border border-red-500/75 text-red-200 font-bold shadow-[0_0_14px_rgba(239,68,68,0.3)]'
                      : s.isOwner
                      ? 'bg-gradient-to-r from-amber-950/70 to-slate-900 border border-amber-400/60 text-amber-300 font-bold shadow-[0_0_12px_rgba(251,191,36,0.2)]'
                      : isMe
                      ? 'bg-purple-900/70 border border-purple-400/60 text-white font-bold shadow-sm'
                      : 'bg-slate-900/70 text-slate-300 border border-slate-800'
                  }`}
                  title={`@${s.username}: ${s.score} pt`}
                >
                  <div className="relative overflow-visible">
                    <UserAvatar avatar={s.avatar} size="xs" isGod={Boolean(s.isGod)} godStyle={s.godBorderStyle} />
                  </div>
                  <span className="text-[11px] font-semibold truncate max-w-[55px] sm:max-w-[80px]">
                    @{s.username}
                  </span>
                  {s.isGod ? (
                    <GodBadge size="xs" godStyle={s.godTitleStyle} displayRole={s.godDisplayRole} badgeId={s.activeBadgeId} />
                  ) : s.isOwner ? (
                    <OwnerBadge isOwner={true} badgeId={s.activeBadgeId} size="xs" showLabel />
                  ) : s.isVip ? (
                    <VipBadge size="xs" showLabel={false} />
                  ) : null}
                  {s.customTitle && (
                    <CustomTitleBadge
                      title={s.customTitle}
                      color={s.customTitleColor}
                      size="xs"
                    />
                  )}
                  <span className="text-[10px] text-amber-400 font-black font-mono">{s.score}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Player's Current Score & GOD Live Score Editor Trigger */}
        <div className="flex items-center gap-2 pl-2 shrink-0">
          {currentUser.isGod && (
            <button
              type="button"
              onClick={() => {
                setGodScoreTarget(currentUser.username);
                setGodScoreValue(String(playerScore));
                setShowGodPvPScoreEditor((v) => !v);
              }}
              className="px-2 py-1 rounded-xl bg-red-950/80 hover:bg-red-900 border border-red-500/55 text-red-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
              title="Edit Skor PvP Live (Khusus GOD)"
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span className="hidden sm:inline">Edit Skor</span>
            </button>
          )}
          <div className="text-right">
            <span className="text-lg font-black text-amber-400 font-mono drop-shadow">{playerScore}</span>
            <span className="text-[10px] text-slate-400 block -mt-1 font-semibold">poin</span>
          </div>
        </div>
      </div>

      {/* Inline GOD Live PvP Score Editor Bar */}
      {showGodPvPScoreEditor && currentUser.isGod && (
        <form
          onSubmit={handleApplyGodPvPScore}
          className="px-3 py-2 rounded-2xl bg-slate-950/90 border border-red-500/55 flex flex-wrap items-center justify-between gap-2 text-xs shadow-lg"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-red-300 font-black text-[11px] uppercase tracking-wider">Edit Skor PvP Live (GOD):</span>
            <select
              value={godScoreTarget}
              onChange={(e) => {
                const u = e.target.value;
                setGodScoreTarget(u);
                const found =
                  liveScores.find((p) => p.username.toLowerCase() === u.toLowerCase()) ||
                  room.players.find((p) => p.username.toLowerCase() === u.toLowerCase());
                setGodScoreValue(String(found?.score ?? (u === currentUser.username ? playerScore : 0)));
              }}
              className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-xs"
            >
              {(liveScores.length > 0 ? liveScores : room.players).map((p) => (
                <option key={p.username} value={p.username}>
                  @{p.username} ({p.score} pt)
                </option>
              ))}
            </select>
            <input
              type="number"
              min={0}
              value={godScoreValue}
              onChange={(e) => setGodScoreValue(e.target.value)}
              className="w-24 px-2 py-1 rounded-lg bg-slate-900 border border-amber-400/60 text-amber-200 font-mono font-bold text-xs outline-none"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="submit"
              className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
            >
              Terapkan
            </button>
            <button
              type="button"
              onClick={() => setShowGodPvPScoreEditor(false)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </form>
      )}

      {/* 3D Flipping Card Container — Wide CSS Grid Stacking (No Clipping / No Scrolling) */}
      <div className="w-full perspective-2000 select-none" id="pvp-card-container">
        <div
          className={`relative w-full grid grid-cols-1 rounded-2xl sm:rounded-3xl transform-style-3d transition-transform duration-700 ease-out ${
            isFlipped ? 'rotate-y-180' : ''
          }`}
          onClick={() => {
            if (!isNoTimer && cardPhase === 'reading') {
              handleRevealOptionsEarly();
            }
          }}
        >
          {/* ========================================================= */}
          {/* SISI DEPAN (SOAL) — WIDE FULL-WIDTH LAYOUT                */}
          {/* ========================================================= */}
          <div
            className={`col-start-1 row-start-1 relative w-full min-h-[430px] sm:min-h-[480px] lg:min-h-[510px] backface-hidden rounded-2xl sm:rounded-3xl glass-card ${currentTheme.accentGlowClass} p-3.5 sm:p-5 lg:p-6 flex flex-col justify-between gap-3 sm:gap-4 overflow-hidden shadow-2xl`}
            id="pvp-card-front"
          >
            {/* Top Progress Bar */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-slate-800/80 overflow-hidden">
              {isNoTimer ? (
                <div className="h-full w-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-teal-300 opacity-75" />
              ) : cardPhase === 'reading' || cardPhase === 'transitioning' ? (
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 shadow-[0_0_12px_#38bdf8] transition-all duration-100 ease-linear"
                  style={{ width: `${readProgressPct}%` }}
                />
              ) : (
                <div
                  className={`h-full transition-all duration-100 ease-linear ${
                    timerUrgent
                      ? 'bg-rose-500 shadow-[0_0_12px_#f43f5e]'
                      : `bg-gradient-to-r ${currentTheme.gradientText} shadow-[0_0_10px_#818cf8]`
                  }`}
                  style={{ width: `${questionProgressPct}%` }}
                />
              )}
            </div>

            {/* Card Header: Metadata & Live Timer Indicator */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold tracking-wide uppercase ${currentTheme.badgeBgClass} flex items-center gap-1.5 shadow-sm`}
                >
                  <Sparkles className={`w-3.5 h-3.5 ${currentTheme.accentClass} animate-pulse`} />
                  Soal {currentQuestionIndex + 1} / {totalQuestions}
                </span>
                <span
                  className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-900/80 border border-purple-500/40 text-purple-300 shadow-sm"
                  title="Adu cepat serentak di room PvP"
                >
                  <Swords className="w-3.5 h-3.5 text-amber-400" />
                  <span>Duel PvP</span>
                </span>
              </div>

              {/* Live Timer Badge or Untimed Infinity Pill */}
              {isNoTimer ? (
                <div
                  className="flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] sm:text-xs font-extrabold bg-emerald-950/65 border-emerald-400/50 text-emerald-200 shadow-[0_0_14px_rgba(16,185,129,0.28)]"
                  title="Mode PvP Tanpa Waktu"
                >
                  <InfinityIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-300" />
                  <span>Mode Tanpa Waktu</span>
                </div>
              ) : cardPhase === 'reading' || cardPhase === 'transitioning' ? (
                <div
                  className="flex items-center gap-2 px-3 py-1 rounded-full border text-xs sm:text-sm font-bold bg-cyan-950/60 border-cyan-400/40 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.3)] animate-pulse"
                  title="Waktu membaca soal sebelum opsi muncul"
                >
                  <Eye className="w-4 h-4 text-cyan-400 animate-pulse" />
                  <span>Baca Soal: {readTimerRemaining.toFixed(1)}s</span>
                </div>
              ) : (
                <div
                  className={`flex items-center gap-2 px-3 py-1 rounded-full border text-xs sm:text-sm font-bold transition-all duration-300 ${
                    timerUrgent
                      ? 'bg-rose-500/25 border-rose-500/50 text-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.4)] animate-bounce'
                      : 'bg-slate-800/80 border-slate-700/80 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                  }`}
                  title="Waktu memilih opsi jawaban"
                >
                  <Clock className={`w-4 h-4 ${timerUrgent ? 'text-rose-400 animate-spin' : 'text-amber-400'}`} />
                  <span>Waktu Soal: {questionTimerRemaining.toFixed(1)}s</span>
                </div>
              )}

              {/* Score pills */}
              <div className="hidden sm:flex items-center gap-2 text-xs font-semibold font-mono">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/70 border border-emerald-500/30 text-emerald-300 shadow-sm">
                  <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[2.5]" />
                  <span>{correctCount}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-950/70 border border-rose-500/30 text-rose-300 shadow-sm">
                  <X className="w-3.5 h-3.5 text-rose-400 stroke-[2.5]" />
                  <span>{wrongCount}</span>
                </span>
              </div>
            </div>

            {/* Question Body — Memoized so 100ms timer ticks never re-render KaTeX DOM */}
            {currentQuestion && (
              <PvPQuestionBody
                questionText={currentQuestion.question}
                imageUrl={currentQuestion.imageUrl}
                currentQuestionIndex={currentQuestionIndex}
                onZoomImage={setZoomedImage}
              />
            )}

            {/* Bottom Area: Reading prompt vs Memoized Wide Options Grid */}
            {cardPhase === 'answering' || isNoTimer ? (
              currentQuestion && (
                <PvPOptionsGrid
                  options={currentQuestion.options}
                  optionImages={currentQuestion.optionImages}
                  activeKeys={activeKeys}
                  onSelectOption={handleAnswerSelect}
                  onZoomImage={setZoomedImage}
                  runawayButtonActive={runawayButtonActive}
                />
              )
            ) : (
              <div className="p-3.5 sm:p-5 rounded-2xl glass-tile !border-cyan-400/40 text-center flex flex-col items-center justify-center gap-2.5 animate-fade-in-up">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-cyan-300">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-500"></span>
                  </span>
                  <span>Pahami pertanyaan di atas. Opsi jawaban akan muncul dalam:</span>
                  <span className="px-2 py-0.5 rounded-md bg-cyan-950 border border-cyan-400/40 font-mono font-bold text-cyan-200">
                    {readTimerRemaining.toFixed(1)}s
                  </span>
                </div>

                <button
                  type="button"
                  id="pvp-btn-reveal-options"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRevealOptionsEarly();
                  }}
                  className="quiz-option-btn inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-white font-bold text-xs sm:text-sm hover:from-cyan-400 hover:to-indigo-500 active:scale-95 shadow-[0_0_18px_rgba(6,182,212,0.4)] transition-all cursor-pointer"
                >
                  <Zap className="w-4 h-4 text-yellow-300" />
                  <span>Tampilkan Opsi Sekarang</span>
                  <span className="hidden sm:inline text-[11px] opacity-80 font-normal">
                    (Tekan Spasi atau Klik Kartu)
                  </span>
                </button>
              </div>
            )}

            {/* Keyboard tip footer */}
            <div className="pt-1 flex items-center justify-between text-[10px] sm:text-[11px] text-slate-400/80">
              {isNoTimer ? (
                <>
                  <span className="hidden sm:inline">
                    Tekan tombol {hasOptionE ? '[1 - 5] atau [A - E]' : '[1 - 4] atau [A - D]'} di keyboard
                  </span>
                  <span className="ml-auto text-emerald-300/90 font-semibold">∞ PvP Tanpa Batas Waktu</span>
                </>
              ) : cardPhase === 'reading' ? (
                <>
                  <span className="hidden sm:inline">Persiapkan diri membaca pertanyaan kuis</span>
                  <span className="ml-auto">Tekan [Spasi] atau klik kartu untuk lewati jeda baca</span>
                </>
              ) : (
                <>
                  <span className="hidden sm:inline">
                    Tekan tombol {hasOptionE ? '[1 - 5] atau [A - E]' : '[1 - 4] atau [A - D]'} di keyboard
                  </span>
                  <span className="ml-auto">Pilih cepat untuk mendapatkan bonus poin kecepatan!</span>
                </>
              )}
            </div>
          </div>

          {/* ========================================================= */}
          {/* SISI BELAKANG (JAWABAN) — WIDE EMERALD LIQUID GLASS       */}
          {/* ========================================================= */}
          <div
            className={`col-start-1 row-start-1 relative w-full min-h-[430px] sm:min-h-[480px] lg:min-h-[510px] backface-hidden rotate-y-180 rounded-2xl sm:rounded-3xl glass-emerald-card shadow-neon-emerald p-4 sm:p-6 lg:p-7 flex flex-col justify-between gap-3 overflow-hidden transition-all duration-300 ${
              isFlipped ? 'opacity-100 pointer-events-auto visible' : 'opacity-0 pointer-events-none invisible'
            }`}
            id="pvp-card-back"
            aria-hidden={!isFlipped}
          >
            {/* Top Auto-advance Progress Bar */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-emerald-950/80 overflow-hidden">
              {isNoTimer ? (
                <div className="h-full w-full bg-emerald-300/75" />
              ) : (
                <div
                  className="h-full bg-emerald-300 shadow-[0_0_12px_#6ee7b7] transition-all duration-100 ease-linear"
                  style={{ width: `${answerProgressPct}%` }}
                />
              )}
            </div>

            {/* Header Status Indicator */}
            <div className="flex items-center justify-between gap-3 pt-1">
              {displayedBackResult?.isCorrect ? (
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/30 border border-emerald-300/40 text-emerald-100 shadow-md">
                  <CheckCircle2 className="w-5 h-5 text-emerald-200 stroke-[2.5]" />
                  <span className="text-sm sm:text-base font-extrabold tracking-wide uppercase font-display">
                    Jawaban Benar! (+{displayedBackResult.scoreGained} Poin)
                  </span>
                </div>
              ) : displayedBackResult?.isTimedOut ? (
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/30 border border-amber-300/40 text-amber-100 shadow-md">
                  <TimerOff className="w-5 h-5 text-amber-200 stroke-[2.5]" />
                  <span className="text-sm sm:text-base font-extrabold tracking-wide uppercase font-display">
                    Waktu Habis! (+0 Poin)
                  </span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-rose-500/30 border border-rose-300/40 text-rose-100 shadow-md">
                  <XCircle className="w-5 h-5 text-rose-200 stroke-[2.5]" />
                  <span className="text-sm sm:text-base font-extrabold tracking-wide uppercase font-display">
                    Jawaban Salah! (+0 Poin)
                  </span>
                </div>
              )}

              {/* Answer countdown or Manual Mode badge */}
              {isNoTimer ? (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-950/70 border border-emerald-400/35 text-emerald-200 text-xs font-bold">
                  <InfinityIcon className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Lanjut Manual</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-950/70 border border-emerald-400/30 text-emerald-200 text-xs sm:text-sm font-semibold font-mono">
                  <Clock className="w-3.5 h-3.5 text-emerald-300" />
                  <span>
                    {answerTimerTotal === 0 ? 'Next: Instan' : `Next: ${answerTimerRemaining.toFixed(1)}s`}
                  </span>
                </div>
              )}
            </div>

            {/* Center Body: Giant Key Letter, Text, Optional Visual & Explanation */}
            {displayedBackQuestion && (
              <div className="my-auto py-2 flex flex-col items-center justify-center text-center gap-3">
                <span className="text-xs sm:text-sm uppercase tracking-widest text-emerald-200 font-bold font-display">
                  Kunci Jawaban Yang Benar
                </span>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 w-full max-w-4xl">
                  <div className="shrink-0 w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-emerald-950/80 border-2 border-emerald-300/60 shadow-[0_0_30px_rgba(16,185,129,0.75)] flex items-center justify-center">
                    <span className="text-5xl sm:text-6xl font-black text-emerald-300 tracking-tight drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)] font-display">
                      {displayedBackQuestion.correctAnswer}
                    </span>
                  </div>

                  <div className="flex flex-col items-center sm:items-start gap-2.5 max-w-2xl">
                    {backCorrectImage && (
                      <img
                        src={backCorrectImage}
                        alt={`Kunci Jawaban ${displayedBackQuestion.correctAnswer}`}
                        referrerPolicy="no-referrer"
                        onClick={(e) => {
                          e.stopPropagation();
                          setZoomedImage({
                            src: backCorrectImage,
                            caption: `Kunci Jawaban ${displayedBackQuestion.correctAnswer}`,
                          });
                        }}
                        className="max-h-36 sm:max-h-40 object-contain rounded-xl border border-emerald-300/45 bg-emerald-950/70 p-1.5 cursor-zoom-in shadow-lg"
                      />
                    )}
                    {backCorrectText && (
                      <div
                        className="px-4 py-2.5 rounded-2xl bg-emerald-950/60 border border-emerald-400/30 backdrop-blur-md"
                        dir="auto"
                      >
                        <p
                          className={`font-bold text-white harakat-text ${
                            isArabicText(backCorrectText)
                              ? 'font-arabic text-lg sm:text-2xl leading-relaxed'
                              : 'text-base sm:text-xl leading-snug'
                          }`}
                        >
                          <MathText text={backCorrectText} />
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {displayedBackQuestion.explanation && (
                  <div className="max-w-3xl w-full px-4 py-2.5 rounded-2xl bg-slate-950/45 border border-emerald-300/25 text-left flex items-start gap-2.5">
                    <BookOpen className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                    <p className="text-xs sm:text-sm text-emerald-50/95 leading-relaxed">
                      <strong className="text-emerald-300">Pembahasan:</strong>{' '}
                      <MathText text={displayedBackQuestion.explanation} />
                    </p>
                  </div>
                )}

                {!displayedBackResult?.isCorrect && (
                  <div className="text-xs sm:text-sm text-emerald-100/90 font-medium flex flex-col items-center gap-1.5">
                    {displayedBackResult?.isTimedOut ? (
                      <span className="text-amber-200 font-semibold">
                        Kamu tidak sempat memilih jawaban sebelum waktu habis.
                      </span>
                    ) : (
                      <>
                        <span>
                          Pilihan kamu:{' '}
                          <span className="font-bold text-rose-200 line-through">
                            ({displayedBackResult?.selectedOption}){' '}
                            {displayedBackResult?.selectedOption ? (
                              <MathText text={displayedBackQuestion.options[displayedBackResult.selectedOption] || ''} />
                            ) : (
                              ''
                            )}
                          </span>
                        </span>
                        {displayedBackResult?.selectedOption &&
                          displayedBackQuestion.optionImages?.[displayedBackResult.selectedOption] && (
                            <img
                              src={displayedBackQuestion.optionImages[displayedBackResult.selectedOption]}
                              alt={`Pilihan Kamu ${displayedBackResult.selectedOption}`}
                              referrerPolicy="no-referrer"
                              className="max-h-16 object-contain rounded-lg border border-rose-400/40 bg-slate-950/70 p-1 opacity-85"
                            />
                          )}
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Footer: Next Question Button */}
            <div className="pt-1 flex items-center justify-between gap-4">
              <div className="text-xs text-emerald-100/80 hidden sm:block">
                {isNoTimer ? (
                  <span>
                    Tekan{' '}
                    <kbd className="px-1.5 py-0.5 rounded bg-emerald-900/80 border border-emerald-500/50 font-mono">
                      Spasi
                    </kbd>{' '}
                    atau klik tombol di kanan untuk lanjut
                  </span>
                ) : answerTimerTotal === 0 ? (
                  <span>Transisi instan ke soal berikutnya...</span>
                ) : (
                  <span>
                    Otomatis berpindah dalam{' '}
                    <span className="font-mono font-bold text-emerald-200">
                      {answerTimerRemaining.toFixed(1)}s
                    </span>{' '}
                    (atau tekan{' '}
                    <kbd className="px-1.5 py-0.5 rounded bg-emerald-900/80 border border-emerald-500/50 font-mono">
                      Spasi
                    </kbd>
                    )
                  </span>
                )}
              </div>

              <button
                type="button"
                id="pvp-btn-skip-answer"
                onClick={(e) => {
                  e.stopPropagation();
                  advanceToNext();
                }}
                className="quiz-option-btn ml-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-emerald-950 font-extrabold text-sm sm:text-base shadow-lg hover:bg-emerald-50 active:scale-95 transition-all cursor-pointer"
              >
                <span>
                  {currentQuestionIndex + 1 >= totalQuestions ? 'Lihat Papan Skor PvP' : 'Soal Berikutnya'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Visual Lightbox Modal */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-[100] bg-slate-950/88 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in-up"
          onClick={() => setZoomedImage(null)}
        >
          <div
            className="relative max-w-5xl w-full glass-modal rounded-3xl p-4 sm:p-6 flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between gap-3">
              <span className="text-xs sm:text-sm font-bold text-cyan-200">
                {zoomedImage.caption || 'Pratinjau Visual'}
              </span>
              <button
                type="button"
                onClick={() => setZoomedImage(null)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={zoomedImage.src}
              alt={zoomedImage.caption || 'Visual'}
              referrerPolicy="no-referrer"
              className="max-h-[78vh] w-auto max-w-full object-contain rounded-2xl bg-slate-950/70 p-2 border border-white/15"
            />
          </div>
        </div>
      )}
    </div>
  );
};
