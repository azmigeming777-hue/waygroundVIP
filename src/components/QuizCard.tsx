import React, { useEffect, useRef, useState } from 'react';
import { CardPhase, FlashcardQuestion, OptionKey, ThemeId, UserAnswerResult } from '../types';
import { getThemePreset } from '../utils/themes';
import { isArabicText } from '../utils/excelParser';
import { getActiveOptionKeys } from '../utils/quizUtils';
import { MathText } from './MathText';
import {
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  Sparkles,
  Eye,
  Zap,
  HelpCircle,
  Check,
  X,
  TimerOff,
  Dices,
  Infinity as InfinityIcon,
  ZoomIn,
  BookOpen,
} from 'lucide-react';

interface QuizCardProps {
  question: FlashcardQuestion;
  currentIndex: number;
  totalQuestions: number;
  isFlipped: boolean;
  cardPhase: CardPhase;
  readTimerRemaining: number;
  readTimerTotal: number;
  questionTimerRemaining: number;
  questionTimerTotal: number;
  answerTimerRemaining: number;
  answerTimerTotal: number;
  currentResult: UserAnswerResult | null;
  onSelectOption: (option: OptionKey) => void;
  onRevealOptions: () => void;
  onSkipAnswerTimer: () => void;
  correctCount: number;
  wrongCount: number;
  themeId?: ThemeId;
  noTimer?: boolean;
  isShuffled?: boolean;
  runawayButtonActive?: boolean;
}

const OPTION_STYLES: Record<
  OptionKey,
  {
    border: string;
    badgeBg: string;
    badgeText: string;
    hover: string;
    glow: string;
  }
> = {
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

function getAdaptiveQuestionFontClass(text: string, isArabic: boolean, hasImage: boolean): string {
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

function getAdaptiveOptionFontClass(text: string, isArabic: boolean, hasImg: boolean): string {
  const len = (text || '').length;
  if (isArabic) {
    return len > 70
      ? 'font-arabic text-sm sm:text-base lg:text-lg leading-relaxed'
      : 'font-arabic text-base sm:text-lg lg:text-xl leading-relaxed';
  }
  if (hasImg) {
    return 'text-xs sm:text-sm lg:text-base leading-snug';
  }
  if (len > 140) return 'text-xs sm:text-sm leading-snug';
  if (len > 75) return 'text-xs sm:text-sm lg:text-base leading-snug';
  return 'text-sm sm:text-base lg:text-lg leading-snug';
}

interface QuizQuestionBodyProps {
  questionText: string;
  imageUrl?: string;
  currentIndex: number;
  onZoomImage: (img: { src: string; caption?: string }) => void;
}

const QuizQuestionBody: React.FC<QuizQuestionBodyProps> = React.memo(
  ({ questionText, imageUrl, currentIndex, onZoomImage }) => {
    const safeQuestion = typeof questionText === 'string' ? questionText : String(questionText ?? '');
    const isArabicQuestion = isArabicText(safeQuestion);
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
        {/* Question Text Block */}
        <div
          className={`${
            hasQuestionImage
              ? 'lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-left'
              : `w-full flex flex-col ${isLongQuestion ? 'items-start text-left' : 'items-center text-center'}`
          }`}
        >
          <span className="text-[10px] sm:text-xs tracking-widest text-indigo-300/80 uppercase font-semibold mb-1.5 flex items-center gap-1.5 font-display">
            <HelpCircle className="w-3.5 h-3.5 text-indigo-400" />
            Pertanyaan
          </span>
          <h2
            dir="auto"
            className={`w-full font-extrabold text-white tracking-tight drop-shadow-md break-words whitespace-pre-line ${getAdaptiveQuestionFontClass(
              safeQuestion,
              isArabicQuestion,
              hasQuestionImage
            )}`}
          >
            <MathText text={safeQuestion} />
          </h2>
        </div>

        {/* Optional Question Visual Image Frame */}
        {hasQuestionImage && imageUrl && (
          <div className="lg:col-span-5 flex items-center justify-center">
            <button
              type="button"
              onClick={() => onZoomImage({ src: imageUrl, caption: `Visual Soal ${currentIndex + 1}` })}
              className="group relative w-full max-w-[460px] rounded-2xl overflow-hidden border border-white/25 bg-slate-950/65 p-2 shadow-xl hover:border-cyan-400/60 transition-all cursor-zoom-in quiz-option-btn"
              title="Klik untuk memperbesar gambar visual soal"
            >
              <img
                src={imageUrl}
                alt={`Visual Soal ${currentIndex + 1}`}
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
QuizQuestionBody.displayName = 'QuizQuestionBody';

interface QuizOptionsGridProps {
  options: FlashcardQuestion['options'];
  optionImages?: FlashcardQuestion['optionImages'];
  activeKeys: OptionKey[];
  onSelectOption: (option: OptionKey) => void;
  onZoomImage: (img: { src: string; caption?: string }) => void;
  runawayButtonActive?: boolean;
}

const QuizOptionsGrid: React.FC<QuizOptionsGridProps> = React.memo(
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
              id={`quiz-option-${opt.key.toLowerCase()}`}
              onMouseEnter={() => {
                triggerDodge(opt.key);
              }}
              onClick={() => {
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
              } rounded-2xl glass-tile ${style.border} ${style.hover} text-left transition-colors duration-150 active:scale-[0.985] cursor-pointer`}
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
                      className={`font-bold text-slate-100 group-hover:text-white harakat-text break-words text-center ${getAdaptiveOptionFontClass(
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
                  {/* Option Badge (A, B, C, D, E) */}
                  <div
                    className={`shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-xl ${style.badgeBg} ${style.badgeText} flex items-center justify-center font-black text-base sm:text-lg shadow-md group-hover:scale-105 transition-transform duration-150 mr-3`}
                  >
                    {opt.key}
                  </div>

                  {/* Option Text */}
                  <div className="flex-1 min-w-0 overflow-visible" dir="auto">
                    <p
                      className={`font-bold text-slate-100 group-hover:text-white harakat-text break-words ${getAdaptiveOptionFontClass(
                        opt.text,
                        isArabicOpt,
                        false
                      )}`}
                    >
                      <MathText text={opt.text} />
                    </p>
                  </div>

                  {/* Keyboard hint badge */}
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
QuizOptionsGrid.displayName = 'QuizOptionsGrid';

export const QuizCard: React.FC<QuizCardProps> = ({
  question,
  currentIndex,
  totalQuestions,
  isFlipped,
  cardPhase,
  readTimerRemaining,
  readTimerTotal,
  questionTimerRemaining,
  questionTimerTotal,
  answerTimerRemaining,
  answerTimerTotal,
  currentResult,
  onSelectOption,
  onRevealOptions,
  onSkipAnswerTimer,
  correctCount,
  wrongCount,
  themeId,
  noTimer = false,
  isShuffled = true,
  runawayButtonActive = false,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const currentTheme = getThemePreset(themeId);
  const [zoomedImage, setZoomedImage] = useState<{ src: string; caption?: string } | null>(null);

  const activeKeys: OptionKey[] = question ? getActiveOptionKeys(question) : ['A', 'B', 'C', 'D'];
  const hasOptionE = activeKeys.includes('E');

  // Cache the last answered question & result to strictly prevent the upcoming question's answer
  // from leaking on the back face during rotation/flip-back or reading delays
  const lastAnsweredQuestionRef = useRef<FlashcardQuestion | null>(null);
  const lastAnsweredResultRef = useRef<UserAnswerResult | null>(null);

  useEffect(() => {
    if (isFlipped && cardPhase === 'revealed') {
      lastAnsweredQuestionRef.current = question;
      lastAnsweredResultRef.current = currentResult;
    } else if (!isFlipped && currentIndex === 0 && !currentResult) {
      lastAnsweredQuestionRef.current = null;
      lastAnsweredResultRef.current = null;
    }
  }, [isFlipped, cardPhase, question, currentResult, currentIndex]);

  // Close zoom lightbox when changing question
  useEffect(() => {
    setZoomedImage(null);
  }, [currentIndex, isFlipped]);

  const displayedBackQuestion = isFlipped ? question : lastAnsweredQuestionRef.current;
  const displayedBackResult = isFlipped ? currentResult : lastAnsweredResultRef.current;

  // Keyboard shortcut listener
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
          if (cardPhase === 'reading') onRevealOptions();
        }
      } else if (cardPhase === 'answering') {
        const key = e.key.toUpperCase();
        if (key === 'A' || key === '1') onSelectOption('A');
        else if (key === 'B' || key === '2') onSelectOption('B');
        else if (key === 'C' || key === '3') onSelectOption('C');
        else if (key === 'D' || key === '4') onSelectOption('D');
        else if (hasOptionE && (key === 'E' || key === '5')) onSelectOption('E');
      } else if (cardPhase === 'revealed' || isFlipped) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
          e.preventDefault();
          onSkipAnswerTimer();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cardPhase, isFlipped, zoomedImage, hasOptionE, onRevealOptions, onSelectOption, onSkipAnswerTimer]);

  const readProgressPct = readTimerTotal > 0 ? Math.max(0, Math.min(100, (readTimerRemaining / readTimerTotal) * 100)) : 0;
  const questionProgressPct = questionTimerTotal > 0 ? Math.max(0, Math.min(100, (questionTimerRemaining / questionTimerTotal) * 100)) : 0;
  const answerProgressPct = answerTimerTotal > 0 ? Math.max(0, Math.min(100, (answerTimerRemaining / answerTimerTotal) * 100)) : 0;

  const timerUrgent = !noTimer && cardPhase === 'answering' && questionTimerRemaining <= 2;

  if (!question) return null;

  const backCorrectKey = displayedBackQuestion?.correctAnswer;
  const backCorrectImage =
    displayedBackQuestion && backCorrectKey ? displayedBackQuestion.optionImages?.[backCorrectKey] : undefined;
  const backCorrectText =
    displayedBackQuestion && backCorrectKey && displayedBackQuestion.options
      ? displayedBackQuestion.options[backCorrectKey] || ''
      : '';

  return (
    <div className="w-full max-w-[1480px] perspective-2000 mx-auto select-none" id="quiz-card-container">
      {/* 3D Flipping Card Container — CSS Grid stacking ensures natural height with zero clipping */}
      <div
        ref={cardRef}
        className={`relative w-full grid grid-cols-1 rounded-2xl sm:rounded-3xl transform-style-3d transition-transform duration-700 ease-out ${
          isFlipped ? 'rotate-y-180' : ''
        }`}
      >
        {/* ========================================================= */}
        {/* SISI DEPAN (SOAL) — WIDE FULL-SCREEN NON-SCROLLING LAYOUT */}
        {/* ========================================================= */}
        <div
          className={`col-start-1 row-start-1 relative w-full min-h-[430px] sm:min-h-[490px] lg:min-h-[520px] backface-hidden rounded-2xl sm:rounded-3xl glass-card ${currentTheme.accentGlowClass} p-3.5 sm:p-5 lg:p-6 flex flex-col justify-between gap-3 sm:gap-4 overflow-hidden`}
          id="quiz-card-front"
        >
          {/* Top Progress Bar (Hidden or glowing steady emerald bar when noTimer) */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-slate-800/80 overflow-hidden">
            {noTimer ? (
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

          {/* Card Header: Metadata & Dynamic Timer Indicator */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span
                className={`px-2.5 sm:px-3.5 py-1 rounded-full text-[11px] sm:text-xs font-bold tracking-wide uppercase ${currentTheme.badgeBgClass} flex items-center gap-1.5 shadow-sm`}
              >
                <Sparkles className={`w-3.5 h-3.5 ${currentTheme.accentClass} animate-pulse`} />
                Soal {currentIndex + 1} / {totalQuestions}
              </span>
              {isShuffled && (
                <span
                  className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-900/80 border border-purple-500/40 text-purple-300 shadow-sm"
                  title="Soal dan pilihan jawaban (A, B, C, D, E) diacak dinamis"
                >
                  <Dices className="w-3.5 h-3.5 text-purple-400" />
                  <span>Mode Acak</span>
                </span>
              )}
            </div>

            {/* Live Timer Badge or Untimed Infinity Indicator */}
            {noTimer ? (
              <div
                className="flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] sm:text-xs font-extrabold bg-emerald-950/65 border-emerald-400/50 text-emerald-200 shadow-[0_0_14px_rgba(16,185,129,0.28)]"
                title="Mode Tanpa Waktu aktif — jawab santai tanpa batas waktu"
              >
                <InfinityIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-300" />
                <span>Mode Tanpa Waktu</span>
              </div>
            ) : cardPhase === 'reading' || cardPhase === 'transitioning' ? (
              <div
                className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1 rounded-full border text-[11px] sm:text-sm font-bold bg-cyan-950/60 border-cyan-400/40 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.3)] animate-pulse"
                title="Waktu membaca soal sebelum opsi muncul"
              >
                <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400 animate-pulse" />
                <span>Baca Soal: {readTimerRemaining.toFixed(1)}s</span>
              </div>
            ) : (
              <div
                className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1 rounded-full border text-[11px] sm:text-sm font-bold transition-all duration-300 ${
                  timerUrgent
                    ? 'bg-rose-500/25 border-rose-500/50 text-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.4)] animate-bounce'
                    : 'bg-slate-800/80 border-slate-700/80 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                }`}
                title="Waktu memilih opsi jawaban"
              >
                <Clock className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${timerUrgent ? 'text-rose-400 animate-spin' : 'text-amber-400'}`} />
                <span>Waktu Jawab: {questionTimerRemaining.toFixed(1)}s</span>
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
          <QuizQuestionBody
            questionText={question.question}
            imageUrl={question.imageUrl}
            currentIndex={currentIndex}
            onZoomImage={setZoomedImage}
          />

          {/* Bottom Area: Phase 1 (Reading prompt) vs Phase 2 (Memoized Wide Options Grid) */}
          {cardPhase === 'answering' || noTimer ? (
            <QuizOptionsGrid
              options={question.options}
              optionImages={question.optionImages}
              activeKeys={activeKeys}
              onSelectOption={onSelectOption}
              onZoomImage={setZoomedImage}
              runawayButtonActive={runawayButtonActive}
            />
          ) : (
            /* FASE MEMBACA SOAL / TRANSISI: Opsi belum muncul */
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
                id="btn-reveal-options-now"
                onClick={onRevealOptions}
                className="quiz-option-btn inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-white font-bold text-xs sm:text-sm hover:from-cyan-400 hover:to-indigo-500 active:scale-95 shadow-[0_0_18px_rgba(6,182,212,0.4)] transition-all cursor-pointer"
              >
                <Zap className="w-4 h-4 text-yellow-300" />
                <span>Tampilkan Opsi Sekarang</span>
                <span className="hidden sm:inline text-[11px] opacity-80 font-normal">(Tekan Spasi)</span>
              </button>
            </div>
          )}

          {/* Keyboard tip footer */}
          <div className="pt-1 flex items-center justify-between text-[10px] sm:text-[11px] text-slate-400/80">
            {noTimer ? (
              <>
                <span className="hidden sm:inline">
                  Tekan tombol {hasOptionE ? '[1 - 5] atau [A - E]' : '[1 - 4] atau [A - D]'} di keyboard untuk memilih jawaban
                </span>
                <span className="ml-auto text-emerald-300/90 font-semibold">∞ Santai — Tanpa Batas Waktu</span>
              </>
            ) : cardPhase === 'reading' ? (
              <>
                <span className="hidden sm:inline">Persiapkan diri membaca soal dengan seksama</span>
                <span className="ml-auto">Tekan [Spasi] untuk lewati jeda baca</span>
              </>
            ) : (
              <>
                <span className="hidden sm:inline">
                  Tekan tombol {hasOptionE ? '[1 - 5] atau [A - E]' : '[1 - 4] atau [A - D]'} di keyboard
                </span>
                <span className="ml-auto">Pilih cepat sebelum waktu habis!</span>
              </>
            )}
          </div>
        </div>

        {/* ========================================================= */}
        {/* SISI BELAKANG (JAWABAN) — WIDE EMERALD LIQUID GLASS       */}
        {/* ========================================================= */}
        <div
          className={`col-start-1 row-start-1 relative w-full min-h-[430px] sm:min-h-[490px] lg:min-h-[520px] backface-hidden rotate-y-180 rounded-2xl sm:rounded-3xl glass-emerald-card shadow-neon-emerald p-4 sm:p-6 lg:p-7 flex flex-col justify-between gap-3 overflow-hidden transition-all duration-300 ${
            isFlipped ? 'opacity-100 pointer-events-auto visible' : 'opacity-0 pointer-events-none invisible'
          }`}
          id="quiz-card-back"
          aria-hidden={!isFlipped}
        >
          {/* Top Auto-advance Progress Bar */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-emerald-950/80 overflow-hidden">
            {noTimer ? (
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
                  Jawaban Benar!
                </span>
              </div>
            ) : displayedBackResult?.isTimedOut ? (
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/30 border border-amber-300/40 text-amber-100 shadow-md">
                <TimerOff className="w-5 h-5 text-amber-200 stroke-[2.5]" />
                <span className="text-sm sm:text-base font-extrabold tracking-wide uppercase font-display">
                  Waktu Habis!
                </span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-rose-500/30 border border-rose-300/40 text-rose-100 shadow-md">
                <XCircle className="w-5 h-5 text-rose-200 stroke-[2.5]" />
                <span className="text-sm sm:text-base font-extrabold tracking-wide uppercase font-display">
                  Jawaban Salah!
                </span>
              </div>
            )}

            {/* Answer countdown or Manual Mode badge */}
            {noTimer ? (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-950/70 border border-emerald-400/35 text-emerald-200 text-xs font-bold">
                <InfinityIcon className="w-3.5 h-3.5 text-emerald-300" />
                <span>Lanjut Manual</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-950/70 border border-emerald-400/30 text-emerald-200 text-xs sm:text-sm font-semibold font-mono">
                <Clock className="w-3.5 h-3.5 text-emerald-300" />
                <span>Next: {answerTimerRemaining.toFixed(1)}s</span>
              </div>
            )}
          </div>

          {/* Center Body: Giant Key Letter, Text, Optional Correct Image & Explanation */}
          {displayedBackQuestion && (
            <div className="my-auto py-2 flex flex-col items-center justify-center text-center gap-3">
              <span className="text-xs sm:text-sm uppercase tracking-widest text-emerald-200 font-bold font-display">
                Kunci Jawaban Yang Benar
              </span>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 w-full max-w-4xl">
                {/* Giant Letter Badge */}
                <div className="shrink-0 w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-emerald-950/80 border-2 border-emerald-300/60 shadow-[0_0_30px_rgba(16,185,129,0.75)] flex items-center justify-center">
                  <span className="text-5xl sm:text-6xl font-black text-emerald-300 tracking-tight drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)] font-display">
                    {displayedBackQuestion.correctAnswer}
                  </span>
                </div>

                {/* Correct Answer Content (Text + Optional Visual) */}
                <div className="flex flex-col items-center sm:items-start gap-2.5 max-w-2xl">
                  {backCorrectImage && (
                    <img
                      src={backCorrectImage}
                      alt={`Kunci Jawaban ${displayedBackQuestion.correctAnswer}`}
                      referrerPolicy="no-referrer"
                      onClick={() =>
                        setZoomedImage({
                          src: backCorrectImage,
                          caption: `Kunci Jawaban ${displayedBackQuestion.correctAnswer}`,
                        })
                      }
                      className="max-h-36 sm:max-h-40 object-contain rounded-xl border border-emerald-300/45 bg-emerald-950/70 p-1.5 cursor-zoom-in shadow-lg"
                    />
                  )}
                  {backCorrectText && (
                    <div
                      className="px-4 py-2.5 rounded-2xl bg-emerald-950/60 border border-emerald-400/30 backdrop-blur-md overflow-visible"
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

              {/* Optional Explanation from Excel */}
              {displayedBackQuestion.explanation && (
                <div className="max-w-3xl w-full px-4 py-2.5 rounded-2xl bg-slate-950/45 border border-emerald-300/25 text-left flex items-start gap-2.5">
                  <BookOpen className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                  <p className="text-xs sm:text-sm text-emerald-50/95 leading-relaxed">
                    <strong className="text-emerald-300">Pembahasan:</strong>{' '}
                    <MathText text={displayedBackQuestion.explanation} />
                  </p>
                </div>
              )}

              {/* If user picked wrong, show what they answered */}
              {!displayedBackResult?.isCorrect && (
                <div className="text-xs sm:text-sm text-emerald-100/90 font-medium flex flex-col items-center gap-1.5">
                  {displayedBackResult?.isTimedOut ? (
                    <span className="text-amber-200">Kamu tidak sempat memilih jawaban.</span>
                  ) : (
                    <>
                      <span>
                        Jawaban kamu:{' '}
                        <span className="font-bold text-rose-200 line-through">
                          {displayedBackResult?.selectedOption}
                          {displayedBackResult?.selectedText ? (
                            <>
                              {': '}
                              <MathText text={displayedBackResult.selectedText} />
                            </>
                          ) : (
                            ''
                          )}
                        </span>
                      </span>
                      {(displayedBackResult?.selectedImage ||
                        (displayedBackResult?.selectedOption &&
                          displayedBackQuestion.optionImages?.[displayedBackResult.selectedOption])) && (
                        <img
                          src={
                            displayedBackResult?.selectedImage ||
                            displayedBackQuestion.optionImages?.[displayedBackResult.selectedOption!]
                          }
                          alt={`Jawaban Kamu ${displayedBackResult?.selectedOption}`}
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

          {/* Footer: Skip / Next Question Button */}
          <div className="pt-1 flex items-center justify-between gap-4">
            <div className="text-xs text-emerald-100/80 hidden sm:block">
              Tekan <kbd className="px-1.5 py-0.5 rounded bg-emerald-900/80 border border-emerald-500/50 font-mono">Spasi</kbd> atau{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-emerald-900/80 border border-emerald-500/50 font-mono">Enter</kbd> untuk lanjut
            </div>

            <button
              type="button"
              id="btn-skip-answer"
              onClick={onSkipAnswerTimer}
              className="quiz-option-btn ml-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-emerald-950 font-extrabold text-sm sm:text-base shadow-lg hover:bg-emerald-50 active:scale-95 transition-all cursor-pointer"
            >
              <span>{currentIndex + 1 >= totalQuestions ? 'Lihat Hasil Kuis' : 'Soal Berikutnya'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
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
