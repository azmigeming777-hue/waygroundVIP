import React, { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import {
  BanInfo,
  CardPhase,
  DivineGiftEvent,
  FlashcardQuestion,
  GodBroadcastEvent,
  LiveBadgeReactionEvent,
  OptionKey,
  QuizSettings,
  QuizState,
  SavedQuiz,
  TrollActionEvent,
  UserAnswerResult,
  UserProfile,
} from './types';
import {
  loadStoredSettings,
  saveStoredSettings,
  loadSavedQuizzes,
  loadSavedQuizzesAsync,
  saveQuizHistoryAsync,
  deleteSavedQuizAsync,
  mergeSavedQuizzes,
  syncSavedQuizzesToLocal,
} from './utils/storage';
import { soundManager } from './utils/audio';
import { QuizCard } from './components/QuizCard';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { UploadAndSettings } from './components/UploadAndSettings';
import { ThemeSelectorModal } from './components/ThemeSelectorModal';
import { LockScreen } from './components/LockScreen';
import { SecuritySettingsModal } from './components/SecuritySettingsModal';
import { UserProfileSetup } from './components/UserProfileSetup';
import { BannedScreen } from './components/BannedScreen';
import { GodEffectsLayer } from './components/GodEffectsLayer';
import { UserAvatar } from './components/UserAvatar';
import { OwnerBadge, VipBadge, GodBadge, ModBadge, CustomTitleBadge } from './components/OwnerBadge';
import { OwnerNameText } from './components/OwnerNameText';
import { getOwnerBadge } from './utils/badges';
import { PvPLobby } from './components/PvPLobby';
import {
  getStoredUsername,
  fetchUserProfile,
  recordTryoutHistory,
  clearStoredUsername,
  fetchSecurityStatus,
  fetchSiteCreator,
  SiteCreatorInfo,
  PvPWebSocketManager,
  fetchUserSavedQuizzes,
  saveUserSavedQuiz,
  deleteUserSavedQuiz,
} from './utils/api';
import { SAMPLE_PRESET_QUIZZES } from './utils/excelParser';
import { isUserAuthenticated, logoutUser, isProtectionActive } from './utils/security';
import { getThemePreset } from './utils/themes';
import { getGodPageThemeId, resolvePrimaryGodStyle, getGodStyleConfig } from './utils/godStyles';
import { GodInteractiveBackdrop } from './components/GodInteractiveBackdrop';
import { prepareQuizQuestions } from './utils/quizUtils';
import {
  Volume2,
  VolumeX,
  RotateCcw,
  ArrowLeft,
  Cat,
  HelpCircle,
  Pause,
  Play,
  Palette,
  Lock,
  ShieldCheck,
  Trophy,
  Swords,
  BookOpen,
  User,
  Users,
  Home,
  Sparkles,
  Crown,
  Star,
  Flame,
  SlidersHorizontal,
  ShieldAlert,
} from 'lucide-react';

// Lazy-loaded heavy modals for 60 FPS startup & runtime performance
const UserProfileModal = React.lazy(() =>
  import('./components/UserProfileModal').then((m) => ({ default: m.UserProfileModal }))
);
const GlobalLeaderboardModal = React.lazy(() =>
  import('./components/GlobalLeaderboardModal').then((m) => ({ default: m.GlobalLeaderboardModal }))
);
const PublicProfileExplorerModal = React.lazy(() =>
  import('./components/PublicProfileExplorerModal').then((m) => ({ default: m.PublicProfileExplorerModal }))
);
const PublicProfileViewModal = React.lazy(() =>
  import('./components/PublicProfileViewModal').then((m) => ({ default: m.PublicProfileViewModal }))
);
const OwnerCustomizationModal = React.lazy(() =>
  import('./components/OwnerCustomizationModal').then((m) => ({ default: m.OwnerCustomizationModal }))
);
const GodAdminModal = React.lazy(() =>
  import('./components/GodAdminModal').then((m) => ({ default: m.GodAdminModal }))
);
const GodModQuickDock = React.lazy(() =>
  import('./components/GodModQuickDock').then((m) => ({ default: m.GodModQuickDock }))
);

export default function App() {
  // Web Password Protection State
  const [webProtectionActive, setWebProtectionActive] = useState<boolean>(() => isProtectionActive());
  const [isLocked, setIsLocked] = useState<boolean>(() => !isUserAuthenticated());
  const [showSecurityModal, setShowSecurityModal] = useState<boolean>(false);

  // User Profile State
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [showProfileModal, setShowProfileModal] = useState<boolean>(false);
  const [showLeaderboardModal, setShowLeaderboardModal] = useState<boolean>(false);
  const [showPublicExplorer, setShowPublicExplorer] = useState<boolean>(false);
  const [viewedPublicUsername, setViewedPublicUsername] = useState<string | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const p = params.get('profile');
      return p ? p.replace(/^@/, '').trim().toLowerCase() : null;
    } catch {
      return null;
    }
  });
  const [showOwnerCustomizer, setShowOwnerCustomizer] = useState<boolean>(false);
  const [showGodAdminModal, setShowGodAdminModal] = useState<boolean>(false);
  const [banNotice, setBanNotice] = useState<string | null>(null);
  const [banLockInfo, setBanLockInfo] = useState<BanInfo | null>(null);
  const [siteCreator, setSiteCreator] = useState<SiteCreatorInfo | null>(null);

  // Real-time God / Moderator Global Events & Quick Spectate State
  const [activeBroadcast, setActiveBroadcast] = useState<GodBroadcastEvent | null>(null);
  const [activeTroll, setActiveTroll] = useState<TrollActionEvent | null>(null);
  const [activeDivineGift, setActiveDivineGift] = useState<DivineGiftEvent | null>(null);
  const [floatingReactions, setFloatingReactions] = useState<LiveBadgeReactionEvent[]>([]);
  const [runawayButtonActive, setRunawayButtonActive] = useState<boolean>(false);
  const [spectateRequestRoomCode, setSpectateRequestRoomCode] = useState<string | null>(null);
  const globalWsRef = useRef<PvPWebSocketManager | null>(null);
  const runawayTimerRef = useRef<number | null>(null);

  const handleClosePublicProfile = useCallback(() => {
    setViewedPublicUsername(null);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('profile')) {
        url.searchParams.delete('profile');
        window.history.replaceState({}, '', url.toString());
      }
    } catch {
      // ignore history errors
    }
  }, []);

  // App Mode State: Tryout Solo vs PvP Multiplayer
  const [appMode, setAppMode] = useState<'tryout' | 'pvp'>('tryout');
  const hasRecordedTryoutRef = useRef<boolean>(false);
  // GOD-Exclusive Live Solo Quiz Score Override
  const [soloScoreOverride, setSoloScoreOverride] = useState<number | null>(null);
  const [isEditingSoloScore, setIsEditingSoloScore] = useState<boolean>(false);
  const [soloScoreInput, setSoloScoreInput] = useState<string>('');

  // Global Settings & History
  const [settings, setSettings] = useState<QuizSettings>(() => loadStoredSettings());
  const [savedQuizzes, setSavedQuizzes] = useState<SavedQuiz[]>(() => loadSavedQuizzes());
  const savedQuizzesRef = useRef<SavedQuiz[]>(savedQuizzes);
  const [showThemeModal, setShowThemeModal] = useState<boolean>(false);

  // Quiz Play State
  const [quizState, setQuizState] = useState<QuizState>('setup');
  const [quizTitle, setQuizTitle] = useState<string>('Flashcard Kuis');
  const [quizFileName, setQuizFileName] = useState<string>('');
  const [questions, setQuestions] = useState<FlashcardQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [userResults, setUserResults] = useState<UserAnswerResult[]>([]);
  const [currentResult, setCurrentResult] = useState<UserAnswerResult | null>(null);

  // Card Flip and Multi-Phase Timers
  const [cardPhase, setCardPhase] = useState<CardPhase>('reading');
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [readTimerRemaining, setReadTimerRemaining] = useState<number>(3);
  const [questionTimerRemaining, setQuestionTimerRemaining] = useState<number>(5);
  const [answerTimerRemaining, setAnswerTimerRemaining] = useState<number>(3);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  // Interval reference for high precision timer
  const timerRef = useRef<number | null>(null);
  const advanceTimeoutRef = useRef<number | null>(null);
  const isAdvancingRef = useRef<boolean>(false);
  const questionStartTimeRef = useRef<number>(Date.now());
  const rawQuestionsRef = useRef<FlashcardQuestion[]>([]);
  const lastAutoGodUserRef = useRef<string | null>(null);
  const lastAutoOwnerUserRef = useRef<string | null>(null);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (advanceTimeoutRef.current) {
        clearTimeout(advanceTimeoutRef.current);
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  // Keep ref in sync with savedQuizzes for safe async persistence
  useEffect(() => {
    savedQuizzesRef.current = savedQuizzes;
  }, [savedQuizzes]);

  // Hydrate full-capacity IndexedDB quiz history on mount (handles large embedded-image files)
  useEffect(() => {
    let cancelled = false;
    loadSavedQuizzesAsync()
      .then((idbList) => {
        if (cancelled || idbList.length === 0) return;
        setSavedQuizzes((prev) => {
          const merged = mergeSavedQuizzes(prev, idbList);
          savedQuizzesRef.current = merged;
          return merged;
        });
      })
      .catch(() => {
        // ignore storage hydration errors
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync saved uploaded quizzes with backend per user on login / re-login without ever wiping local items
  // Lightweight single GET merge (no multi-request POST backfill storm on deploy)
  useEffect(() => {
    const username = currentUser?.username;
    if (!username) return;
    let cancelled = false;

    Promise.all([loadSavedQuizzesAsync(), fetchUserSavedQuizzes(username)])
      .then(async ([localIdb, serverRes]) => {
        if (cancelled) return;
        const serverQuizzes = serverRes.success && Array.isArray(serverRes.quizzes) ? serverRes.quizzes : [];
        const merged = mergeSavedQuizzes(savedQuizzesRef.current, localIdb, serverQuizzes);
        savedQuizzesRef.current = merged;
        setSavedQuizzes(merged);

        if (merged.length > 0 && serverQuizzes.length > 0) {
          await syncSavedQuizzesToLocal(merged);
        }
      })
      .catch(() => {
        // ignore network errors, local IndexedDB remains intact
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser?.username]);

  // Sync sound setting
  useEffect(() => {
    soundManager.setEnabled(settings.soundEnabled);
    saveStoredSettings(settings);
  }, [settings]);

  // Sync live web protection config from server on mount
  useEffect(() => {
    fetchSecurityStatus()
      .then((res) => {
        if (res.success && typeof res.isProtected === 'boolean') {
          setWebProtectionActive(res.isProtected);
          if (!res.isProtected) {
            setIsLocked(false);
          }
        }
      })
      .catch(() => {
        // fallback to default local protection status
      });
  }, []);

  // Fetch logged in user profile when unlocked
  useEffect(() => {
    if (!isLocked) {
      const stored = getStoredUsername();
      if (stored) {
        fetchUserProfile(stored, { sessionCheck: true }).then((res) => {
          if (res.banned) {
            clearStoredUsername();
            setCurrentUser(null);
            setBanLockInfo({
              banned: true,
              username: stored,
              reason: res.reason || 'Melanggar aturan komunitas.',
              bannedAt: res.bannedAt,
              bannedBy: res.bannedBy || 'GOD',
            });
            return;
          }
          if (res.success && res.user) {
            if (res.user.isBanned && !res.user.isGod) {
              clearStoredUsername();
              setCurrentUser(null);
              setBanLockInfo({
                banned: true,
                username: res.user.username,
                reason: res.user.banReason || res.user.bannedReason || 'Melanggar aturan komunitas.',
                bannedAt: res.user.bannedAt,
                bannedBy: res.user.bannedBy || 'GOD',
              });
              return;
            }
            setBanNotice(null);
            setBanLockInfo(null);
            setCurrentUser(res.user);
          } else {
            clearStoredUsername();
            setCurrentUser(null);
          }
        });
      }
    }
  }, [isLocked]);

  // Global Real-Time WebSocket Session (Broadcasts, Force Ban, Troll Effects, Soundboard, Divine Gifts, Live Reactions)
  useEffect(() => {
    if (isLocked || !currentUser?.username) {
      if (globalWsRef.current) {
        globalWsRef.current.disconnect();
        globalWsRef.current = null;
      }
      return;
    }

    const activeUsername = currentUser.username;
    const isActorGod = Boolean(currentUser.isGod);

    const ws = new PvPWebSocketManager();

    ws.onMessage((data) => {
      if (!data || !data.type) return;

      if (data.type === 'FORCE_BANNED') {
        if (isActorGod) return; // GOD is immune
        clearStoredUsername();
        setCurrentUser(null);
        setBanLockInfo({
          banned: true,
          username: data.username || activeUsername,
          reason: data.reason || 'Melanggar aturan komunitas.',
          bannedAt: data.bannedAt || new Date().toISOString(),
          bannedBy: data.bannedBy || 'GOD',
        });
        return;
      }

      if (data.type === 'GOD_BROADCAST' && data.event) {
        // GOD still receives Moderator broadcasts as confirmed by user
        setActiveBroadcast(data.event as GodBroadcastEvent);
        return;
      }

      if (data.type === 'TROLL_EVENT' && data.event) {
        const ev = data.event as TrollActionEvent;
        // GOD is immune to Moderator Troll effects
        if (isActorGod && !ev.senderIsGod) return;
        setActiveTroll(ev);
        if (ev.effectType === 'runaway-button') {
          setRunawayButtonActive(true);
          if (runawayTimerRef.current) window.clearTimeout(runawayTimerRef.current);
          runawayTimerRef.current = window.setTimeout(() => {
            setRunawayButtonActive(false);
          }, Math.max(3, ev.durationSeconds || 12) * 1000);
        }
        return;
      }

      if (data.type === 'SOUNDBOARD_EVENT' && data.event) {
        soundManager.playSoundboard(data.event.sound);
        return;
      }

      if (data.type === 'DIVINE_GIFT_EVENT' && data.event) {
        setActiveDivineGift(data.event as DivineGiftEvent);
        fetchUserProfile(activeUsername).then((r) => {
          if (r.success && r.user) setCurrentUser(r.user);
        });
        return;
      }

      if (data.type === 'LIVE_BADGE_REACTION' && (data.reaction || data.event)) {
        const reactEv = (data.reaction || data.event) as LiveBadgeReactionEvent;
        setFloatingReactions((prev) => [...prev.slice(-14), reactEv]);
        window.setTimeout(() => {
          setFloatingReactions((prev) => prev.filter((item) => item.id !== reactEv.id));
        }, 3200);
        return;
      }

      if (data.type === 'USER_PROFILE_UPDATED' && data.user) {
        const updated = data.user as UserProfile;
        if (updated.username?.toLowerCase() === activeUsername.toLowerCase()) {
          if (updated.isBanned && !updated.isGod) {
            clearStoredUsername();
            setCurrentUser(null);
            setBanLockInfo({
              banned: true,
              username: updated.username,
              reason: updated.banReason || updated.bannedReason || 'Melanggar aturan komunitas.',
              bannedAt: updated.bannedAt,
              bannedBy: updated.bannedBy || 'GOD',
            });
            return;
          }
          setCurrentUser(updated);
        }
      }
    });

    ws.onOpen(() => {
      ws.send({
        type: 'REGISTER_SESSION',
        username: activeUsername,
      });
    });

    ws.connect();

    globalWsRef.current = ws;

    return () => {
      ws.disconnect();
      if (globalWsRef.current === ws) {
        globalWsRef.current = null;
      }
    };
  }, [isLocked, currentUser?.username, currentUser?.isGod]);

  // Fetch public GOD site creator showcase (visible to all users) with lightweight 60s polling
  useEffect(() => {
    let cancelled = false;
    let lastFetchAt = 0;

    const syncCreator = (force = false) => {
      if (document.hidden && !force) return;
      const now = Date.now();
      if (!force && now - lastFetchAt < 20000) return;
      lastFetchAt = now;

      fetchSiteCreator()
        .then((res) => {
          if (cancelled || !res.success || !res.creator) return;
          const serverCreator = res.creator;
          if (currentUser?.isGod && currentUser.username.toLowerCase() === serverCreator.username.toLowerCase()) {
            setSiteCreator({
              ...serverCreator,
              displayName: currentUser.displayName || currentUser.username,
              avatar: currentUser.avatar || serverCreator.avatar || '✦',
              activeBadgeId: currentUser.activeBadgeId || serverCreator.activeBadgeId || 'owner_crown',
              ownerNameEffect: currentUser.ownerNameEffect || serverCreator.ownerNameEffect || 'crimson-inferno',
              ownerNameAnimation: currentUser.ownerNameAnimation || serverCreator.ownerNameAnimation || 'flame-flicker',
              godBorderStyle: currentUser.godBorderStyle || serverCreator.godBorderStyle || 'inferno-red',
              godTitleStyle: currentUser.godTitleStyle || serverCreator.godTitleStyle || 'inferno-red',
              godNameStyle: currentUser.godNameStyle || serverCreator.godNameStyle || 'inferno-red',
              godDisplayRole: currentUser.godDisplayRole || serverCreator.godDisplayRole || 'god',
              hasProfile: true,
            });
          } else {
            setSiteCreator(serverCreator);
          }
        })
        .catch(() => {
          // ignore network error
        });
    };

    syncCreator(true);
    const interval = window.setInterval(() => syncCreator(false), 60000);
    const onFocus = () => syncCreator(false);
    window.addEventListener('focus', onFocus);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [
    currentUser?.username,
    currentUser?.isGod,
    currentUser?.displayName,
    currentUser?.avatar,
    currentUser?.activeBadgeId,
    currentUser?.ownerNameEffect,
    currentUser?.ownerNameAnimation,
    currentUser?.godBorderStyle,
    currentUser?.godTitleStyle,
    currentUser?.godNameStyle,
    currentUser?.godDisplayRole,
  ]);

  // Lightweight fallback session sync (WebSocket already pushes real-time bans & role updates)
  useEffect(() => {
    if (isLocked || !currentUser?.username) return;
    let cancelled = false;
    let lastSyncAt = 0;

    const syncUser = () => {
      if (document.hidden) return;
      const now = Date.now();
      if (now - lastSyncAt < 15000) return;
      lastSyncAt = now;

      fetchUserProfile(currentUser.username, { sessionCheck: true }).then((res) => {
        if (cancelled) return;
        if (res.banned) {
          clearStoredUsername();
          setCurrentUser(null);
          setBanLockInfo({
            banned: true,
            username: currentUser.username,
            reason: res.reason || 'Melanggar aturan komunitas.',
            bannedAt: res.bannedAt,
            bannedBy: res.bannedBy || 'GOD',
          });
          return;
        }
        if (res.success && res.user) {
          if (res.user.isBanned && !res.user.isGod) {
            clearStoredUsername();
            setCurrentUser(null);
            setBanLockInfo({
              banned: true,
              username: res.user.username,
              reason: res.user.banReason || res.user.bannedReason || 'Melanggar aturan komunitas.',
              bannedAt: res.user.bannedAt,
              bannedBy: res.user.bannedBy || 'GOD',
            });
            return;
          }
          setCurrentUser((prev) => {
            if (!prev) return res.user!;
            if (
              prev.isGod === res.user!.isGod &&
              prev.isModerator === res.user!.isModerator &&
              JSON.stringify(prev.moderatorPermissions) === JSON.stringify(res.user!.moderatorPermissions) &&
              prev.isOwner === res.user!.isOwner &&
              prev.isVip === res.user!.isVip &&
              prev.activeBadgeId === res.user!.activeBadgeId &&
              prev.customTitle === res.user!.customTitle &&
              prev.customTitleColor === res.user!.customTitleColor &&
              prev.blessingExpiresAt === res.user!.blessingExpiresAt &&
              prev.blessingMultiplier === res.user!.blessingMultiplier &&
              prev.isGhostMode === res.user!.isGhostMode &&
              prev.ownerNameEffect === res.user!.ownerNameEffect &&
              prev.ownerNameAnimation === res.user!.ownerNameAnimation &&
              prev.ownerThemeId === res.user!.ownerThemeId &&
              prev.displayName === res.user!.displayName
            ) {
              return prev;
            }
            return res.user!;
          });
        } else if (res.message && res.message.includes('tidak ditemukan')) {
          clearStoredUsername();
          setCurrentUser(null);
        }
      });
    };

    const interval = window.setInterval(syncUser, 45000);
    window.addEventListener('focus', syncUser);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener('focus', syncUser);
    };
  }, [isLocked, currentUser?.username]);

  // Automatically harmonize full-page theme whenever a GOD user logs in or changes their GOD color style,
  // auto-apply 'obsidian-gold' on Owner login (if not already using an Owner theme),
  // and ensure GOD-only / Owner-only themes cannot remain active for unauthorized users
  useEffect(() => {
    if (currentUser?.isGod) {
      lastAutoOwnerUserRef.current = null;
      const primaryGodStyle = resolvePrimaryGodStyle(currentUser);
      const targetThemeId = getGodPageThemeId(primaryGodStyle);
      const syncKey = `${currentUser.username}:${primaryGodStyle}`;
      if (lastAutoGodUserRef.current !== syncKey) {
        lastAutoGodUserRef.current = syncKey;
        setSettings((prev) =>
          prev.themeId === targetThemeId
            ? prev
            : { ...prev, themeId: targetThemeId }
        );
        return;
      }
    } else {
      lastAutoGodUserRef.current = null;
    }

    if (currentUser?.isOwner && !currentUser?.isGod) {
      if (lastAutoOwnerUserRef.current !== currentUser.username) {
        lastAutoOwnerUserRef.current = currentUser.username;
        const currentPreset = getThemePreset(settings.themeId);
        if (!currentPreset.isOwnerOnly) {
          setSettings((prev) => ({ ...prev, themeId: 'obsidian-gold' }));
          return;
        }
      }
    } else if (!currentUser?.isOwner) {
      lastAutoOwnerUserRef.current = null;
    }

    const preset = getThemePreset(settings.themeId);
    if (preset.isGodOnly && !currentUser?.isGod) {
      setSettings((prev) => ({
        ...prev,
        themeId: 'cyber-purple',
      }));
      return;
    }
    if (preset.isOwnerOnly) {
      const hasPrivilege = Boolean(currentUser?.isGod || currentUser?.isOwner || currentUser?.isVip);
      if (!hasPrivilege) {
        setSettings((prev) => ({
          ...prev,
          themeId: 'cyber-purple',
        }));
      }
    }
  }, [currentUser, settings.themeId]);

  // Record Tryout Results automatically upon finishing
  useEffect(() => {
    if (
      quizState === 'results' &&
      currentUser &&
      !hasRecordedTryoutRef.current &&
      userResults.length > 0
    ) {
      hasRecordedTryoutRef.current = true;
      const correct = userResults.filter((r) => r.isCorrect).length;
      const accuracy = Math.round((correct / userResults.length) * 100);
      const score = soloScoreOverride !== null ? soloScoreOverride : correct * 100;
      const timeSpent = Math.round(userResults.reduce((acc, r) => acc + r.timeSpent, 0));

      recordTryoutHistory({
        username: currentUser.username,
        quizTitle: quizTitle || 'Latihan Tryout',
        score,
        accuracy,
        correctCount: correct,
        totalQuestions: userResults.length,
        timeSpentSeconds: timeSpent,
      }).then(() => {
        fetchUserProfile(currentUser.username).then((res) => {
          if (res.success && res.user) {
            setCurrentUser(res.user);
          }
        });
      });
    }
  }, [quizState, currentUser, userResults, quizTitle, soloScoreOverride]);

  // Handle Starting a Quiz
  const handleStartQuiz = (
    newQuestions: FlashcardQuestion[],
    title: string,
    fileName: string,
    overrideSettings?: Partial<QuizSettings>
  ) => {
    if (advanceTimeoutRef.current) {
      clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = null;
    }
    isAdvancingRef.current = false;
    hasRecordedTryoutRef.current = false;
    setSoloScoreOverride(null);
    setIsEditingSoloScore(false);
    const activeShuffleQuestions =
      overrideSettings?.shuffleQuestions !== undefined
        ? overrideSettings.shuffleQuestions
        : (settings.shuffleQuestions ?? true);

    const activeShuffleOptions =
      overrideSettings?.shuffleOptions !== undefined
        ? overrideSettings.shuffleOptions
        : (settings.shuffleOptions ?? true);

    // Deep-clone raw questions so they remain pristine for any re-shuffling
    const clonedRaw: FlashcardQuestion[] = JSON.parse(JSON.stringify(newQuestions));
    rawQuestionsRef.current = clonedRaw;
    const qList = prepareQuizQuestions(clonedRaw, {
      shuffleQuestions: activeShuffleQuestions,
      shuffleOptions: activeShuffleOptions,
    });

    const activeNoTimer =
      overrideSettings?.noTimer !== undefined
        ? Boolean(overrideSettings.noTimer)
        : Boolean(settings.noTimer);

    const activeReadTimer =
      overrideSettings?.readQuestionTimer !== undefined
        ? overrideSettings.readQuestionTimer
        : settings.readQuestionTimer;
    const activeQuestionTimer =
      overrideSettings?.questionTimer !== undefined
        ? overrideSettings.questionTimer
        : settings.questionTimer;
    const activeAnswerTimer =
      overrideSettings?.answerTimer !== undefined
        ? overrideSettings.answerTimer
        : settings.answerTimer;

    setQuestions(qList);
    setQuizTitle(title);
    setQuizFileName(fileName);
    setCurrentIndex(0);
    setUserResults([]);
    setCurrentResult(null);
    setIsFlipped(false);
    setIsPaused(false);
    if (activeNoTimer) {
      setCardPhase('answering');
      setReadTimerRemaining(0);
      setQuestionTimerRemaining(0);
      setAnswerTimerRemaining(0);
      questionStartTimeRef.current = Date.now();
    } else if (activeReadTimer <= 0) {
      setCardPhase('answering');
      setReadTimerRemaining(0);
      setQuestionTimerRemaining(activeQuestionTimer);
      setAnswerTimerRemaining(activeAnswerTimer);
      questionStartTimeRef.current = Date.now();
    } else {
      setCardPhase('reading');
      setReadTimerRemaining(activeReadTimer);
      setQuestionTimerRemaining(activeQuestionTimer);
      setAnswerTimerRemaining(activeAnswerTimer);
    }
    setQuizState('playing');

    // Save to upload history safely (in-memory merge + IndexedDB + backend sync)
    // Never overwrites existing history with empty array even if localStorage quota is full
    const newSavedQuiz: SavedQuiz = {
      id: `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title || 'Kuis Tanpa Judul',
      fileName: fileName || `${title || 'kuis'}.xlsx`,
      uploadedAt: new Date().toISOString(),
      questionsCount: clonedRaw.length,
      questions: clonedRaw,
    };

    const nextMerged = mergeSavedQuizzes([newSavedQuiz], savedQuizzesRef.current);
    savedQuizzesRef.current = nextMerged;
    setSavedQuizzes(nextMerged);

    void saveQuizHistoryAsync(newSavedQuiz, nextMerged).then((persisted) => {
      const safeMerged = mergeSavedQuizzes(savedQuizzesRef.current, persisted);
      savedQuizzesRef.current = safeMerged;
      setSavedQuizzes(safeMerged);
    });

    if (currentUser?.username) {
      // Only mirror lightweight quizzes (<= 750KB) to server to keep deployed server fast & low-RAM;
      // heavier embedded-image quizzes remain 100% persisted in browser IndexedDB.
      try {
        const approxBytes = JSON.stringify(newSavedQuiz).length;
        if (approxBytes <= 750_000) {
          void saveUserSavedQuiz(currentUser.username, newSavedQuiz);
        }
      } catch {
        // ignore serialization error; IndexedDB already handles persistence
      }
    }
  };

  const handleDeleteSavedQuiz = (id: string) => {
    const updated = savedQuizzesRef.current.filter((q) => q.id !== id);
    savedQuizzesRef.current = updated;
    setSavedQuizzes(updated);
    void deleteSavedQuizAsync(id, updated);
    if (currentUser?.username) {
      void deleteUserSavedQuiz(currentUser.username, id);
    }
  };

  // Flip card to Answer side with given status
  const flipToAnswerSide = useCallback((
    selectedOpt: OptionKey | null,
    isTimedOut: boolean = false
  ) => {
    if (!questions[currentIndex] || isFlipped) return;

    const currentQ = questions[currentIndex];
    const isCorrect = selectedOpt !== null && selectedOpt === currentQ.correctAnswer;
    const timeSpent = Math.max(0.1, (Date.now() - questionStartTimeRef.current) / 1000);
    const selectedImage = selectedOpt ? currentQ.optionImages?.[selectedOpt] : undefined;
    const correctImage = currentQ.optionImages?.[currentQ.correctAnswer];
    const selectedRawText = selectedOpt ? (currentQ.options[selectedOpt] || '') : '';
    const correctRawText = currentQ.options[currentQ.correctAnswer] || '';

    const result: UserAnswerResult = {
      questionId: currentQ.id,
      questionNumber: currentIndex + 1,
      questionText: currentQ.question,
      selectedOption: selectedOpt,
      correctOption: currentQ.correctAnswer,
      selectedText: selectedOpt ? (selectedRawText || (selectedImage ? '(Gambar)' : '')) : '(Tidak Dijawab)',
      correctText: correctRawText || (correctImage ? '(Gambar)' : ''),
      selectedImage,
      correctImage,
      isCorrect,
      isTimedOut,
      timeSpent,
    };

    setCurrentResult(result);
    setUserResults((prev) => [...prev, result]);
    setCardPhase('revealed');
    setIsFlipped(true);
    setAnswerTimerRemaining(settings.answerTimer);

    // Audio effects
    soundManager.playFlip();
    if (isCorrect) {
      setTimeout(() => soundManager.playCorrect(), 120);
    } else if (isTimedOut) {
      setTimeout(() => soundManager.playTimeout(), 120);
    } else {
      setTimeout(() => soundManager.playWrong(), 120);
    }
  }, [questions, currentIndex, isFlipped, settings.answerTimer]);

  // Reveal options early (skip reading delay)
  const handleRevealOptionsEarly = useCallback(() => {
    if (cardPhase !== 'reading' || isPaused) return;
    setCardPhase('answering');
    setReadTimerRemaining(0);
    questionStartTimeRef.current = Date.now();
    soundManager.playReveal();
  }, [cardPhase, isPaused]);

  // Advance to Next Question or Final Results with synchronized flip animation
  const advanceToNext = useCallback(() => {
    if (isAdvancingRef.current) return;
    isAdvancingRef.current = true;

    // Step 1: Immediately flip card back to front side and pause phase timer
    setIsFlipped(false);
    setCardPhase('transitioning');
    soundManager.playFlip();

    if (advanceTimeoutRef.current) {
      clearTimeout(advanceTimeoutRef.current);
    }

    // Step 2: At 320ms, the card is rotated 90 degrees edge-on (neither front nor back is visible).
    // Now swap question index and reset timers so new question loads invisibly behind the rotation
    advanceTimeoutRef.current = window.setTimeout(() => {
      if (currentIndex + 1 < questions.length) {
        setCurrentIndex((prev) => prev + 1);
        setCurrentResult(null);
        if (settings.noTimer) {
          setCardPhase('answering');
          setReadTimerRemaining(0);
          setQuestionTimerRemaining(0);
          setAnswerTimerRemaining(0);
          questionStartTimeRef.current = Date.now();
        } else {
          setCardPhase('reading');
          setReadTimerRemaining(settings.readQuestionTimer);
          setQuestionTimerRemaining(settings.questionTimer);
          setAnswerTimerRemaining(settings.answerTimer);
        }
      } else {
        setQuizState('results');
        setCardPhase('reading');
      }

      // Unlock for future transitions after the 700ms 3D rotation completes
      window.setTimeout(() => {
        isAdvancingRef.current = false;
      }, 380);
    }, 320);
  }, [currentIndex, questions.length, settings.noTimer, settings.readQuestionTimer, settings.questionTimer, settings.answerTimer]);

  // 3-Phase Automated Loop Engine (Reading -> Answering -> Revealed)
  useEffect(() => {
    if (quizState !== 'playing' || isPaused || settings.noTimer) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    const intervalMs = 100; // 100ms precision tick

    timerRef.current = window.setInterval(() => {
      if (cardPhase === 'reading') {
        // FASE 1: Membaca Soal (opsi belum muncul)
        setReadTimerRemaining((prev) => {
          const nextVal = prev - intervalMs / 1000;
          if (nextVal <= 0) {
            // Jeda baca selesai! Opsi jawaban muncul otomatis
            setCardPhase('answering');
            questionStartTimeRef.current = Date.now();
            soundManager.playReveal();
            return 0;
          }
          return nextVal;
        });
      } else if (cardPhase === 'answering') {
        // FASE 2: Menjawab Soal (opsi A, B, C, D aktif)
        setQuestionTimerRemaining((prev) => {
          const nextVal = prev - intervalMs / 1000;
          if (nextVal <= 0) {
            // Waktu menjawab habis!
            flipToAnswerSide(null, true);
            return 0;
          }
          // Soft sound tick saat <= 2 detik
          if (nextVal <= 2 && Math.floor(nextVal * 10) % 10 === 0) {
            soundManager.playTick();
          }
          return nextVal;
        });
      } else if (cardPhase === 'revealed' && isFlipped) {
        // FASE 3: Sisi Belakang Kunci Jawaban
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
  }, [quizState, isPaused, settings.noTimer, cardPhase, isFlipped, flipToAnswerSide, advanceToNext]);

  // User selects an option on Front Side (memoized so timer ticks don't re-render QuizCard options)
  const handleSelectOption = useCallback((opt: OptionKey) => {
    if (cardPhase !== 'answering' || isFlipped || isPaused || isAdvancingRef.current) return;
    flipToAnswerSide(opt, false);
  }, [cardPhase, isFlipped, isPaused, flipToAnswerSide]);

  // Skip answer timer button
  const handleSkipAnswerTimer = useCallback(() => {
    if (!isFlipped || cardPhase === 'transitioning' || isAdvancingRef.current) return;
    advanceToNext();
  }, [isFlipped, cardPhase, advanceToNext]);

  // Restart Quiz
  const handleRestartQuiz = () => {
    if (questions.length === 0) return;
    if (advanceTimeoutRef.current) {
      clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = null;
    }
    isAdvancingRef.current = false;
    hasRecordedTryoutRef.current = false;
    setSoloScoreOverride(null);
    setIsEditingSoloScore(false);

    const baseList = rawQuestionsRef.current.length > 0 ? rawQuestionsRef.current : questions;
    const sourceQuestions: FlashcardQuestion[] = JSON.parse(JSON.stringify(baseList));
    const qList = prepareQuizQuestions(sourceQuestions, {
      shuffleQuestions: settings.shuffleQuestions,
      shuffleOptions: settings.shuffleOptions,
    });

    setQuestions(qList);
    setCurrentIndex(0);
    setUserResults([]);
    setCurrentResult(null);
    setIsFlipped(false);
    setIsPaused(false);
    if (settings.noTimer) {
      setCardPhase('answering');
      setReadTimerRemaining(0);
      setQuestionTimerRemaining(0);
      setAnswerTimerRemaining(0);
      questionStartTimeRef.current = Date.now();
    } else {
      setCardPhase('reading');
      setReadTimerRemaining(settings.readQuestionTimer);
      setQuestionTimerRemaining(settings.questionTimer);
      setAnswerTimerRemaining(settings.answerTimer);
    }
    setQuizState('playing');
  };

  // Change Quiz / Back to Upload
  const handleChangeQuiz = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (advanceTimeoutRef.current) {
      clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = null;
    }
    isAdvancingRef.current = false;
    setQuizState('setup');
    setIsFlipped(false);
    setIsPaused(false);
  };

  // Calculate current running score
  const correctCount = userResults.filter((r) => r.isCorrect).length;
  const wrongCount = userResults.filter((r) => !r.isCorrect).length;

  const handleLockNow = () => {
    logoutUser();
    setIsLocked(true);
  };

  const handleLogout = () => {
    clearStoredUsername();
    lastAutoGodUserRef.current = null;
    lastAutoOwnerUserRef.current = null;
    setCurrentUser(null);
    setShowProfileModal(false);
    setShowLeaderboardModal(false);
    setQuizState('setup');
    setSettings((prev) =>
      getThemePreset(prev.themeId).isGodOnly || getThemePreset(prev.themeId).isOwnerOnly
        ? { ...prev, themeId: 'cyber-purple' }
        : prev
    );
  };

  const handleUnlockSuccess = () => {
    setIsLocked(false);
    const stored = getStoredUsername();
    if (stored) {
      fetchUserProfile(stored, { sessionCheck: true }).then((res) => {
        if (res.banned) {
          clearStoredUsername();
          setCurrentUser(null);
          setBanLockInfo({
            banned: true,
            username: stored,
            reason: res.reason || 'Melanggar aturan komunitas.',
            bannedAt: res.bannedAt,
            bannedBy: res.bannedBy || 'GOD',
          });
          return;
        }
        if (res.success && res.user) {
          if (res.user.isBanned && !res.user.isGod) {
            clearStoredUsername();
            setCurrentUser(null);
            setBanLockInfo({
              banned: true,
              username: res.user.username,
              reason: res.user.banReason || res.user.bannedReason || 'Melanggar aturan komunitas.',
              bannedAt: res.user.bannedAt,
              bannedBy: res.user.bannedBy || 'GOD',
            });
            return;
          }
          setBanNotice(null);
          setBanLockInfo(null);
          setCurrentUser(res.user);
        } else {
          clearStoredUsername();
          setCurrentUser(null);
        }
      });
    }
  };

  // Apply active theme color and typography style here: compute dynamic active theme & CSS variables
  const currentTheme = getThemePreset(settings.themeId);
  const isGodThemeActive = Boolean(currentUser?.isGod && currentTheme.isGodOnly);
  const activeGodStyle = resolvePrimaryGodStyle(currentUser);
  const activeGodCfg = getGodStyleConfig(activeGodStyle);
  const isOwnerRoyalTheme = Boolean(currentUser?.isOwner && !currentUser?.isGod && currentTheme.isOwnerOnly);
  const isQuizPerfMode = appMode === 'tryout' && quizState === 'playing';
  const isHeavyModalOpen = Boolean(
    showGodAdminModal ||
      showOwnerCustomizer ||
      showProfileModal ||
      showLeaderboardModal ||
      showPublicExplorer ||
      viewedPublicUsername
  );

  const themeCssVariables = {
    '--theme-accent': currentTheme.accentColor,
    '--theme-secondary': currentTheme.secondaryColor,
    '--theme-panel-bg': currentTheme.panelBg,
    '--theme-card-bg': currentTheme.cardBg,
    '--theme-border': currentTheme.activeBorder,
    '--theme-glow': currentTheme.neonGlow,
  } as React.CSSProperties;

  // If website is locked by password protection, display the Gatekeeper Lock Screen
  if (isLocked) {
    return (
      <LockScreen
        onUnlockSuccess={handleUnlockSuccess}
        themeId={settings.themeId}
        theme={currentTheme}
      />
    );
  }

  // Unclosable Full-Screen Banned Screen whenever a banned user attempts to log in or gets banned live
  if (banLockInfo) {
    return (
      <div style={themeCssVariables}>
        <BannedScreen
          banInfo={banLockInfo}
          onSwitchAccount={() => {
            clearStoredUsername();
            setCurrentUser(null);
            setBanLockInfo(null);
            setBanNotice(null);
          }}
        />
      </div>
    );
  }

  // If unlocked but user has not set up unique username profile, display UserProfileSetup
  if (!currentUser) {
    return (
      <div style={themeCssVariables}>
        <UserProfileSetup
          onProfileCreated={(profile) => {
            setBanNotice(null);
            setBanLockInfo(null);
            setCurrentUser(profile);
          }}
          onBanned={(info) => {
            clearStoredUsername();
            setCurrentUser(null);
            setBanLockInfo(info);
          }}
          onOpenPublicProfiles={() => setShowPublicExplorer(true)}
          siteCreator={siteCreator}
          onViewCreatorProfile={(uname) => setViewedPublicUsername(uname)}
          banNotice={banNotice}
          themeId={settings.themeId}
          theme={currentTheme}
        />

        <Suspense fallback={null}>
          {showPublicExplorer && (
            <PublicProfileExplorerModal
              isOpen={showPublicExplorer}
              onClose={() => setShowPublicExplorer(false)}
              currentUser={null}
              onViewProfile={(uname) => setViewedPublicUsername(uname)}
              theme={currentTheme}
              themeId={settings.themeId}
            />
          )}

          {viewedPublicUsername && (
            <PublicProfileViewModal
              username={viewedPublicUsername}
              currentUser={null}
              onClose={handleClosePublicProfile}
              onSelectUsername={(uname) => setViewedPublicUsername(uname)}
              theme={currentTheme}
              themeId={settings.themeId}
            />
          )}
        </Suspense>
      </div>
    );
  }

  return (
    <div
      style={themeCssVariables}
      className={`relative isolate min-h-screen w-full text-slate-100 flex flex-col font-sans overflow-x-hidden ${isQuizPerfMode ? 'quiz-perf-mode' : ''} ${settings.liteMode ? 'lite-perf-mode' : ''} ${isGodThemeActive ? 'selection:bg-white/30' : 'selection:bg-purple-600'} selection:text-white transition-colors duration-500`}
    >
      {/* ========================================================= */}
      {/* LIQUID GLASSMORPHISM AURORA BACKDROP LAYER (z-0)          */}
      {/* ========================================================= */}
      <div className={`fixed inset-0 z-0 pointer-events-none overflow-hidden ${currentTheme.baseBgClass} transition-colors duration-700`}>
        {/* Base Wayground rich theme gradient */}
        <div className={`absolute inset-0 ${currentTheme.bgGradient} transition-all duration-700`} />

        {/* Lightweight Pure Radial-Gradient Ambient Glows (Zero heavy CSS blur filter overhead for 60fps smooth web) */}
        <div
          className="mobile-quiz-orb absolute -top-24 -left-24 w-[560px] h-[560px] rounded-full opacity-45 pointer-events-none"
          style={{
            background: `radial-gradient(circle, ${currentTheme.accentColor}88 0%, ${currentTheme.secondaryColor}40 42%, transparent 72%)`,
          }}
        />
        <div
          className="mobile-quiz-orb absolute -bottom-28 -right-24 w-[580px] h-[580px] rounded-full opacity-45 pointer-events-none"
          style={{
            background: `radial-gradient(circle, ${currentTheme.secondaryColor}88 0%, ${currentTheme.accentColor}38 42%, transparent 72%)`,
          }}
        />

        {/* Subtle Liquid Crystal Mesh & Prismatic Light Sheen */}
        <div className="absolute inset-0 glass-backdrop-grid opacity-55" />

        {/* GOD-Exclusive Interactive Animated Snow / Embers / Petals / Cosmic Particles */}
        {currentUser.isGod && (
          <GodInteractiveBackdrop
            key={activeGodStyle}
            godStyle={activeGodStyle}
            isQuizActive={isQuizPerfMode}
            paused={Boolean(settings.liteMode || isHeavyModalOpen)}
          />
        )}

        {/* Custom Background Image Upload if specified */}
        {settings.bgImageUrl && (
          <div
            className="absolute inset-0 bg-cover bg-center transition-all duration-500"
            style={{
              backgroundImage: `url(${settings.bgImageUrl})`,
              filter: `blur(${settings.bgBlur}px)`,
            }}
          />
        )}

        {/* Custom Blur / Dimmer Overlay for Background Image */}
        {settings.bgImageUrl && (
          <div
            className="absolute inset-0 transition-opacity duration-300"
            style={{
              backgroundColor: `rgba(15, 23, 42, ${settings.bgOpacity / 100})`,
            }}
          />
        )}
      </div>

      {/* ========================================================= */}
      {/* TOP NAVIGATION BAR (FLOATING LIQUID GLASS BAR)            */}
      {/* ========================================================= */}
      <div className="w-full sticky top-0 sm:top-2.5 z-40 sm:px-4 pointer-events-none">
      <header
        style={
          isGodThemeActive
            ? {
                borderColor: `${activeGodCfg.swatchPrimary}77`,
                boxShadow: `0 12px 40px ${activeGodCfg.swatchPrimary}45`,
              }
            : undefined
        }
        className={`pointer-events-auto max-w-6xl mx-auto w-full glass-header sm:rounded-3xl overflow-visible transition-all duration-500 ${
          isGodThemeActive
            ? '!bg-[#0b0410]/55'
            : isOwnerRoyalTheme
            ? '!border-amber-300/45 !bg-[#160e02]/45 shadow-[0_12px_40px_rgba(251,191,36,0.22)]'
            : ''
        }`}
      >
        <div className="px-2.5 sm:px-5 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-2">
          {/* Logo & App Name */}
          <div
            onClick={handleChangeQuiz}
            className="flex items-center gap-2 sm:gap-3 cursor-pointer select-none group shrink-0"
          >
            <div
              style={
                currentUser.isGod
                  ? {
                      background: activeGodCfg.previewGradient,
                      boxShadow: `0 0 22px ${activeGodCfg.swatchPrimary}bb`,
                    }
                  : undefined
              }
              className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-br ${
                currentUser.isGod
                  ? ''
                  : currentUser.isOwner
                  ? 'from-amber-300 via-yellow-500 to-amber-700 shadow-[0_0_22px_rgba(251,191,36,0.65)]'
                  : `${currentTheme.actionBtnGradient} ${currentTheme.accentGlowClass}`
              } p-0.5 group-hover:scale-105 transition-transform`}
            >
              <div
                className={`w-full h-full ${
                  currentUser.isGod
                    ? 'bg-[#0c030a]'
                    : currentUser.isOwner
                    ? 'bg-[#140d02]'
                    : 'bg-slate-950'
                } rounded-[10px] sm:rounded-[14px] flex items-center justify-center`}
              >
                {currentUser.isGod ? (
                  <svg
                    viewBox="0 0 32 32"
                    className="w-5 h-5 sm:w-6 sm:h-6 group-hover:scale-110 transition-transform duration-300"
                    style={{ filter: `drop-shadow(0 0 8px ${activeGodCfg.swatchPrimary})` }}
                    aria-label="Devil Cat Logo"
                  >
                    <defs>
                      <linearGradient id="godDevilCatGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor={activeGodCfg.swatchHighlight} />
                        <stop offset="48%" stopColor={activeGodCfg.swatchPrimary} />
                        <stop offset="100%" stopColor={activeGodCfg.borderDragonStops[3]} />
                      </linearGradient>
                    </defs>
                    {/* Bold Fierce Demon Cat Silhouette with Sweeping Horns & Pointed Jaw */}
                    <path
                      d="M3 2 C2.5 7, 4 10, 6 12 L2.5 14.5 L5.5 18.5 L6.8 23.5 L16 30 L25.2 23.5 L26.5 18.5 L29.5 14.5 L26 12 C28 10, 29.5 7, 29 2 C25 5, 22.5 7.5, 21 9.5 L16 7.5 L11 9.5 C9.5 7.5, 7 5, 3 2 Z"
                      fill="url(#godDevilCatGrad)"
                    />
                    <path d="M7.8 13.8 L14.6 16.6 L13.2 19.6 L8 17.6 Z" fill="#100208" />
                    <path d="M24.2 13.8 L17.4 16.6 L18.8 19.6 L24 17.6 Z" fill="#100208" />
                    <path d="M8.8 14.9 L13.8 17 L12.7 18.7 L9 17.1 Z" fill="#ffffff" />
                    <path d="M23.2 14.9 L18.2 17 L19.3 18.7 L23 17.1 Z" fill="#ffffff" />
                    <path d="M10.4 22.2 Q16 20.2 21.6 22.2 L19.6 26 Q16 27.3 12.4 26 Z" fill="#100208" />
                    <path d="M11.3 22.2 L13.3 21.8 L12.2 25.4 Z" fill="#ffffff" />
                    <path d="M20.7 22.2 L18.7 21.8 L19.8 25.4 Z" fill="#ffffff" />
                  </svg>
                ) : currentUser.isOwner ? (
                  <svg
                    viewBox="0 0 32 32"
                    className="w-5 h-5 sm:w-6 sm:h-6 drop-shadow-[0_0_8px_rgba(251,191,36,0.9)] group-hover:scale-110 transition-transform duration-300"
                    aria-label="Sovereign Crowned Cat Logo"
                  >
                    <defs>
                      <linearGradient id="ownerCrownCatGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#fef9c3" />
                        <stop offset="45%" stopColor="#fbbf24" />
                        <stop offset="100%" stopColor="#b45309" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M9.5 8.5 L8 3 L12.8 6 L16 1.5 L19.2 6 L24 3 L22.5 8.5 Z"
                      fill="#fde047"
                    />
                    <path
                      d="M5 7 L10.5 11.2 H21.5 L27 7 L26.2 15.8 L28.5 18.8 L24.5 23.5 L16 29.5 L7.5 23.5 L3.5 18.8 L5.8 15.8 Z"
                      fill="url(#ownerCrownCatGrad)"
                    />
                    <path d="M8.5 15 L14 16.8 L13 19.8 L8.5 18.2 Z" fill="#140d02" />
                    <path d="M23.5 15 L18 16.8 L19 19.8 L23.5 18.2 Z" fill="#140d02" />
                    <path d="M9.4 15.9 L13.2 17.1 L12.4 18.7 L9.5 17.5 Z" fill="#fef9c3" />
                    <path d="M22.6 15.9 L18.8 17.1 L19.6 18.7 L22.5 17.5 Z" fill="#fef9c3" />
                    <path d="M14.3 21.4 H17.7 L16 23.4 Z" fill="#140d02" />
                    <path d="M12.5 25 Q16 26.8 19.5 25" stroke="#140d02" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                  </svg>
                ) : (
                  <Cat className={`w-4 h-4 sm:w-5 sm:h-5 ${currentTheme.accentClass} group-hover:rotate-12 transition-transform duration-300`} />
                )}
              </div>
            </div>
            <div className="hidden md:block">
              <span
                className={`font-black text-lg sm:text-xl tracking-tight flex items-center gap-1.5 font-display ${
                  isGodThemeActive
                    ? `bg-gradient-to-r ${currentTheme.gradientText} bg-clip-text text-transparent`
                    : isOwnerRoyalTheme
                    ? `bg-gradient-to-r ${currentTheme.gradientText} bg-clip-text text-transparent drop-shadow-[0_0_10px_rgba(251,191,36,0.45)]`
                    : 'text-white'
                }`}
                style={
                  isGodThemeActive
                    ? { filter: `drop-shadow(0 0 10px ${activeGodCfg.swatchPrimary}99)` }
                    : undefined
                }
              >
                Diksinary
              </span>
            </div>
          </div>

          {/* Mode Switcher Tabs (Tryout Solo vs PvP Online) */}
          <div
            style={
              isGodThemeActive
                ? {
                    borderColor: `${activeGodCfg.swatchPrimary}66`,
                    backgroundColor: `${activeGodCfg.borderStrokeDark}80`,
                  }
                : undefined
            }
            className={`flex items-center p-0.5 sm:p-1 rounded-2xl border backdrop-blur-xl shadow-inner ${
              isGodThemeActive
                ? ''
                : isOwnerRoyalTheme
                ? 'bg-amber-950/35 border-amber-300/40'
                : 'bg-white/8 border-white/25'
            }`}
          >
            <button
              onClick={() => setAppMode('tryout')}
              style={
                appMode === 'tryout' && isGodThemeActive
                  ? { boxShadow: `0 0 14px ${activeGodCfg.swatchPrimary}88` }
                  : undefined
              }
              className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
                appMode === 'tryout'
                  ? isGodThemeActive
                    ? `bg-gradient-to-r ${currentTheme.actionBtnGradient} ${currentTheme.id === 'god-solar' || currentTheme.id === 'god-frost' ? 'text-slate-950' : 'text-white'}`
                    : isOwnerRoyalTheme
                    ? `bg-gradient-to-r ${currentTheme.actionBtnGradient} ${currentTheme.id === 'obsidian-gold' ? 'text-slate-950' : 'text-white'} shadow-[0_0_14px_rgba(251,191,36,0.45)]`
                    : 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BookOpen className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>Solo</span>
            </button>
            <button
              onClick={() => setAppMode('pvp')}
              style={
                appMode === 'pvp' && isGodThemeActive
                  ? { boxShadow: `0 0 14px ${activeGodCfg.swatchPrimary}88` }
                  : undefined
              }
              className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
                appMode === 'pvp'
                  ? isGodThemeActive
                    ? `bg-gradient-to-r ${currentTheme.actionBtnGradient} ${currentTheme.id === 'god-solar' || currentTheme.id === 'god-frost' ? 'text-slate-950' : 'text-white'}`
                    : isOwnerRoyalTheme
                    ? `bg-gradient-to-r ${currentTheme.actionBtnGradient} ${currentTheme.id === 'obsidian-gold' ? 'text-slate-950' : 'text-white'} shadow-[0_0_14px_rgba(251,191,36,0.45)]`
                    : 'bg-gradient-to-r from-amber-500 to-rose-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Swords className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>PvP</span>
            </button>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Solo Pause/Back (only when playing Tryout) */}
            {appMode === 'tryout' && quizState === 'playing' && (
              <>
                <button
                  onClick={() => setIsPaused(!isPaused)}
                  className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    isPaused
                      ? 'bg-amber-500/20 border-amber-400/40 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.3)] animate-pulse'
                      : 'bg-slate-900/60 border-slate-700 text-slate-300 hover:text-white'
                  }`}
                  title={isPaused ? 'Lanjutkan Kuis' : 'Jeda Kuis'}
                >
                  {isPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
                </button>

                <button
                  onClick={handleChangeQuiz}
                  className="flex items-center gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl bg-slate-900/60 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition-all cursor-pointer"
                  title="Kembali ke Menu Soal"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {/* Solo Back to Lobby button when viewing Results */}
            {appMode === 'tryout' && quizState === 'results' && (
              <button
                id="header-btn-results-lobby"
                onClick={handleChangeQuiz}
                className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 hover:text-white transition-all cursor-pointer shadow-sm"
                title="Kembali ke Lobby / Menu Soal"
              >
                <Home className="w-3.5 h-3.5 text-purple-400" />
                <span className="hidden sm:inline">Lobby</span>
              </button>
            )}

            {/* Public Profiles / Community Directory Button */}
            <button
              onClick={() => setShowPublicExplorer(true)}
              style={
                isGodThemeActive
                  ? { borderColor: `${activeGodCfg.swatchPrimary}80`, color: activeGodCfg.swatchHighlight }
                  : undefined
              }
              className={`liquid-btn flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                isGodThemeActive ? '' : '!border-cyan-300/45 text-cyan-100'
              }`}
              title="Jelajahi Profil Publik Pemain Lain & Bagikan Profilmu"
            >
              <Users className={`w-3.5 h-3.5 ${isGodThemeActive ? activeGodCfg.accentTextClass : 'text-cyan-300'}`} />
              <span className="hidden lg:inline">Profil Publik</span>
            </button>

            {/* Global Leaderboard Button */}
            <button
              onClick={() => setShowLeaderboardModal(true)}
              style={
                isGodThemeActive
                  ? { borderColor: `${activeGodCfg.swatchPrimary}80`, color: activeGodCfg.swatchHighlight }
                  : undefined
              }
              className={`liquid-btn flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                isGodThemeActive ? '' : '!border-amber-300/45 text-amber-200'
              }`}
              title="Papan Peringkat Global & Statistik Publik"
            >
              <Trophy className={`w-3.5 h-3.5 ${isGodThemeActive ? activeGodCfg.accentTextClass : 'text-amber-300'}`} />
              <span className="hidden lg:inline">Leaderboard</span>
            </button>

            {/* Quick GOD / Moderator / Owner / VIP / Regular Custom Name Button */}
            {(currentUser.isGod || (currentUser.isModerator && currentUser.moderatorPermissions?.canBan)) && (
              <button
                onClick={() => setShowGodAdminModal(true)}
                className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl border border-rose-400/75 bg-gradient-to-r from-rose-950/85 via-red-900/70 to-rose-950/85 hover:brightness-125 text-rose-100 text-xs font-bold transition-all cursor-pointer shadow-[0_0_15px_rgba(244,63,94,0.38)] hover:scale-105 active:scale-95"
                title="Panel Moderasi: Ban Akun, Kelola Moderator & Izin"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-rose-300" />
                <span className="hidden xl:inline font-extrabold tracking-wide">
                  Kelola User
                </span>
              </button>
            )}

            {currentUser.isGod ? (
              <button
                onClick={() => setShowOwnerCustomizer(true)}
                style={{
                  borderColor: `${activeGodCfg.swatchPrimary}cc`,
                  background: `linear-gradient(90deg, ${activeGodCfg.borderStrokeDark}d0, ${activeGodCfg.borderDragonStops[2]}aa, ${activeGodCfg.borderStrokeDark}d0)`,
                  boxShadow: `0 0 18px ${activeGodCfg.swatchPrimary}66`,
                }}
                className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl border backdrop-blur-xl hover:brightness-125 text-white text-xs font-bold transition-all cursor-pointer ${activeGodCfg.badgeAnimClass} hover:scale-105 active:scale-95 group`}
                title="Buka Pengaturan Gaya Eksklusif GOD"
              >
                <Flame
                  className="w-3.5 h-3.5 group-hover:rotate-6 transition-transform"
                  style={{
                    color: activeGodCfg.swatchSecondary,
                    filter: `drop-shadow(0 0 6px ${activeGodCfg.swatchPrimary})`,
                  }}
                />
                <span
                  className={`hidden xl:inline font-extrabold tracking-wide text-transparent bg-clip-text bg-gradient-to-r ${currentTheme.gradientText}`}
                >
                  Gaya GOD
                </span>
              </button>
            ) : currentUser.isOwner ? (
              <button
                onClick={() => setShowOwnerCustomizer(true)}
                className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl border border-amber-300/70 bg-gradient-to-r from-amber-950/75 via-amber-900/55 to-yellow-950/75 backdrop-blur-xl hover:brightness-120 text-amber-200 text-xs font-bold transition-all cursor-pointer shadow-[0_0_15px_rgba(245,158,11,0.35)] hover:shadow-[0_0_20px_rgba(251,191,36,0.55)] hover:scale-105 active:scale-95 group"
                title="Buka Pengaturan Nama & Badge Eksklusif Owner"
              >
                <Crown className="w-3.5 h-3.5 text-amber-300 fill-amber-400/30 drop-shadow-[0_0_6px_rgba(251,191,36,0.9)] group-hover:rotate-6 transition-transform" />
                <span className="hidden xl:inline font-extrabold tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-200 to-amber-300">
                  Gaya Owner
                </span>
              </button>
            ) : currentUser.isVip ? (
              <button
                onClick={() => setShowOwnerCustomizer(true)}
                className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl border border-purple-300/65 bg-gradient-to-r from-purple-950/75 via-indigo-950/55 to-purple-900/55 backdrop-blur-xl hover:brightness-120 text-purple-200 text-xs font-bold transition-all cursor-pointer shadow-[0_0_15px_rgba(168,85,247,0.35)] hover:shadow-[0_0_20px_rgba(168,85,247,0.55)] hover:scale-105 active:scale-95 group"
                title="Buka Pengaturan Warna Nama VIP Anda"
              >
                <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300/40 drop-shadow-[0_0_6px_rgba(245,158,11,0.9)] group-hover:rotate-12 transition-transform" />
                <span className="hidden xl:inline font-extrabold tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-purple-200 via-amber-200 to-purple-300">
                  Warna VIP
                </span>
              </button>
            ) : (
              <button
                onClick={() => setShowOwnerCustomizer(true)}
                className="liquid-btn flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl !border-indigo-300/45 text-indigo-100 text-xs font-bold cursor-pointer hover:scale-105 active:scale-95 group"
                title="Kustomisasi Nama & Gaya Profil Anda"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-300 group-hover:rotate-12 transition-transform" />
                <span className="hidden xl:inline font-bold">
                  Kustom Nama
                </span>
              </button>
            )}

            {/* User Profile Pill Button - Perfectly aligned with GodBadge, ModBadge, OwnerBadge and OwnerNameText */}
            <button
              onClick={() => setShowProfileModal(true)}
              style={
                currentUser.isGod
                  ? {
                      borderColor: `${activeGodCfg.swatchPrimary}cc`,
                      background: `linear-gradient(90deg, ${activeGodCfg.borderStrokeDark}c0, ${activeGodCfg.borderDragonStops[3]}99, ${activeGodCfg.borderStrokeDark}c0)`,
                      boxShadow: `0 0 22px ${activeGodCfg.swatchPrimary}66, inset 0 1.5px 1px rgba(255,255,255,0.35)`,
                    }
                  : undefined
              }
              className={`flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl border backdrop-blur-2xl overflow-visible transition-all cursor-pointer hover:brightness-120 ${
                currentUser.isGod
                  ? ''
                  : currentUser.isOwner
                  ? 'bg-gradient-to-r from-amber-950/55 via-slate-900/45 to-amber-950/40 border-amber-300/65 border-t-amber-200/75 shadow-[0_0_18px_rgba(251,191,36,0.28)] hover:border-amber-300'
                  : currentUser.isVip
                  ? 'bg-gradient-to-r from-purple-950/55 via-slate-900/45 to-indigo-950/40 border-purple-300/65 border-t-white/45 shadow-[0_0_18px_rgba(168,85,247,0.24)] hover:border-purple-300'
                  : `liquid-btn ${currentTheme.cardBorderHighlight}`
              }`}
              title="Buka Profil & Statistik Riwayat Anda"
            >
              <div className="relative flex items-center shrink-0 overflow-visible">
                <UserAvatar
                  avatar={currentUser.avatar}
                  size={currentUser.isGod ? 'sm' : 'xs'}
                  isGod={Boolean(currentUser.isGod)}
                  godStyle={currentUser.godBorderStyle}
                  glow={Boolean(currentUser.isGod || currentUser.isOwner)}
                  matchTheme
                  accentColor={
                    currentUser.isGod
                      ? activeGodCfg.swatchPrimary
                      : currentUser.isOwner
                      ? '#fbbf24'
                      : currentTheme.accentColor
                  }
                />
              </div>

              {/* Seamless horizontal alignment of Name & GOD/MOD/Owner/VIP Badge */}
              <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 overflow-visible">
                <OwnerNameText
                  name={currentUser.displayName || `@${currentUser.username}`}
                  isGod={currentUser.isGod}
                  isOwner={currentUser.isOwner}
                  isVip={currentUser.isVip}
                  effect={currentUser.ownerNameEffect}
                  animation={currentUser.ownerNameAnimation}
                  godStyle={currentUser.godNameStyle}
                  className="text-xs font-bold truncate max-w-[85px] sm:max-w-[140px] leading-normal"
                />

                {currentUser.isGod ? (
                  <GodBadge size="xs" godStyle={currentUser.godTitleStyle} displayRole={currentUser.godDisplayRole} badgeId={currentUser.activeBadgeId} />
                ) : currentUser.isOwner ? (
                  <OwnerBadge
                    isOwner={true}
                    badgeId={currentUser.activeBadgeId}
                    size="xs"
                    showLabel
                  />
                ) : currentUser.isVip ? (
                  <VipBadge size="xs" showLabel={false} />
                ) : null}

                {currentUser.isModerator && !currentUser.isGod && (
                  <ModBadge size="xs" showLabel />
                )}

                {currentUser.customTitle && (
                  <CustomTitleBadge
                    title={currentUser.customTitle}
                    color={currentUser.customTitleColor}
                    size="xs"
                    className="hidden sm:inline-flex"
                  />
                )}
              </div>
            </button>

            {/* Theme Selector Button (Distinct from Custom Name) */}
            <button
              onClick={() => setShowThemeModal(true)}
              style={
                isGodThemeActive
                  ? { borderColor: `${activeGodCfg.swatchPrimary}88`, color: activeGodCfg.swatchHighlight }
                  : undefined
              }
              className={`liquid-btn p-1.5 sm:p-2 rounded-xl text-xs font-bold cursor-pointer ${
                isGodThemeActive ? '' : '!border-white/30 text-cyan-200'
              }`}
              title={`Ganti Tema Warna Kuis (Saat ini: ${currentTheme.name})`}
            >
              <Palette className={`w-3.5 h-3.5 ${isGodThemeActive ? activeGodCfg.accentTextClass : 'text-cyan-300'}`} />
            </button>

            {/* Sound Toggle */}
            <button
              onClick={() => setSettings(prev => ({ ...prev, soundEnabled: !prev.soundEnabled }))}
              className={`liquid-btn p-1.5 sm:p-2 rounded-xl cursor-pointer ${
                settings.soundEnabled
                  ? `${currentTheme.badgeBgClass} ${currentTheme.accentGlowClass}`
                  : 'text-slate-400'
              }`}
              title={settings.soundEnabled ? 'Matikan Suara Efek' : 'Nyalakan Suara Efek'}
            >
              {settings.soundEnabled ? (
                <Volume2 className={`w-3.5 h-3.5 ${currentTheme.accentClass}`} />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
            </button>

            {/* Lock Web & Security Buttons (Lock button when protection active; Security settings also always available to GOD) */}
            {(webProtectionActive || Boolean(currentUser?.isGod)) && (
              <>
                {webProtectionActive && (
                  <button
                    id="header-btn-lock-web"
                    onClick={handleLockNow}
                    className="liquid-btn p-2 rounded-xl text-slate-200 hover:text-amber-300 text-xs font-bold cursor-pointer"
                    title="Kunci Akses Web Sekarang"
                  >
                    <Lock className="w-3.5 h-3.5 text-amber-300" />
                  </button>
                )}

                <button
                  id="header-btn-security-settings"
                  onClick={() => setShowSecurityModal(true)}
                  className={`liquid-btn p-2 rounded-xl cursor-pointer ${
                    currentUser?.isGod
                      ? '!border-red-400/55 text-red-200'
                      : '!border-emerald-400/45 text-emerald-200'
                  }`}
                  title={
                    currentUser?.isGod
                      ? 'Kontrol Password & Proteksi Web (Khusus GOD)'
                      : 'Pengaturan Kata Sandi & Proteksi Web'
                  }
                >
                  <ShieldCheck className={`w-4 h-4 ${currentUser?.isGod ? 'text-red-300' : 'text-emerald-300'}`} />
                </button>
              </>
            )}
          </div>
        </div>
      </header>
      </div>

      {/* ========================================================= */}
      {/* MAIN CONTAINER VIEW                                       */}
      {/* ========================================================= */}
      <main
        className={`relative z-10 flex-1 w-full mx-auto flex flex-col justify-center transition-all duration-300 ${
          appMode === 'pvp' || (appMode === 'tryout' && quizState === 'playing')
            ? 'max-w-[97vw] xl:max-w-[1520px] px-2.5 sm:px-5 py-2 sm:py-3'
            : 'max-w-6xl px-4 sm:px-6 py-6 sm:py-10'
        }`}
      >
        {/* MODE A: PVP MULTIPLAYER */}
        {appMode === 'pvp' ? (
          <PvPLobby
            currentUser={currentUser}
            savedQuizzes={savedQuizzes}
            defaultQuestions={SAMPLE_PRESET_QUIZZES[0].questions}
            onBackToSolo={() => setAppMode('tryout')}
            onViewPublicProfile={(uname) => setViewedPublicUsername(uname)}
            theme={currentTheme}
            themeId={settings.themeId}
            initialSpectateRoomCode={spectateRequestRoomCode}
            onClearSpectateRequest={() => setSpectateRequestRoomCode(null)}
            runawayButtonActive={runawayButtonActive}
          />
        ) : (
          /* MODE B: TRYOUT SOLO */
          <>
            {/* VIEW 1: UPLOAD & SETUP */}
            {quizState === 'setup' && (
              <UploadAndSettings
                settings={settings}
                onUpdateSettings={setSettings}
                savedQuizzes={savedQuizzes}
                onStartQuiz={handleStartQuiz}
                onDeleteSavedQuiz={handleDeleteSavedQuiz}
                onOpenSecuritySettings={() => setShowSecurityModal(true)}
                onLockNow={handleLockNow}
                siteCreator={siteCreator}
                onViewCreatorProfile={(uname) => setViewedPublicUsername(uname)}
                isCurrentUserGod={Boolean(currentUser.isGod)}
                currentUsername={currentUser.username}
                onSiteCreatorUpdated={(updated) => setSiteCreator(updated)}
              />
            )}

            {/* VIEW 2: ACTIVE PLAYING FLASHCARD */}
            {quizState === 'playing' && questions[currentIndex] && (
              <div className="space-y-2.5 w-full">
                {/* GOD-Exclusive Live Match Score Control Bar */}
                {currentUser.isGod && (
                  <div className="max-w-5xl mx-auto px-3 py-1.5 rounded-2xl bg-slate-950/75 border border-red-500/45 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <Flame className="w-3.5 h-3.5 text-red-400" />
                      <span className="font-bold text-slate-300">Skor Saat Main (GOD):</span>
                      <span className="font-mono font-black text-amber-300 text-sm">
                        {(soloScoreOverride !== null ? soloScoreOverride : correctCount * 100).toLocaleString('id-ID')} pt
                      </span>
                    </div>
                    {isEditingSoloScore ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const val = Math.max(0, Math.round(Number(soloScoreInput) || 0));
                          setSoloScoreOverride(val);
                          setIsEditingSoloScore(false);
                        }}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          type="number"
                          min={0}
                          value={soloScoreInput}
                          onChange={(e) => setSoloScoreInput(e.target.value)}
                          className="w-24 px-2 py-1 rounded-lg bg-slate-900 border border-amber-400/60 text-white font-mono font-bold text-xs outline-none"
                          autoFocus
                        />
                        <button
                          type="submit"
                          className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] cursor-pointer"
                        >
                          Simpan
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsEditingSoloScore(false)}
                          className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[11px] cursor-pointer"
                        >
                          Batal
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSoloScoreInput(String(soloScoreOverride !== null ? soloScoreOverride : correctCount * 100));
                          setIsEditingSoloScore(true);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-red-950/80 hover:bg-red-900 border border-red-500/50 text-red-200 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        <span>Edit Skor</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Pause Overlay indicator */}
                {isPaused && (
                  <div className="p-2.5 rounded-2xl bg-amber-950/80 border border-amber-500/50 text-amber-200 text-center max-w-md mx-auto flex items-center justify-center gap-2 text-sm font-bold shadow-lg animate-pulse">
                    <Pause className="w-4 h-4" />
                    <span>Kuis Dijeda. Klik tombol play di pojok kanan atas untuk meneruskan.</span>
                  </div>
                )}

                {/* The 3D Flip Card */}
                <QuizCard
                  question={questions[currentIndex]}
                  currentIndex={currentIndex}
                  totalQuestions={questions.length}
                  isFlipped={isFlipped}
                  cardPhase={cardPhase}
                  readTimerRemaining={readTimerRemaining}
                  readTimerTotal={settings.readQuestionTimer}
                  questionTimerRemaining={questionTimerRemaining}
                  questionTimerTotal={settings.questionTimer}
                  answerTimerRemaining={answerTimerRemaining}
                  answerTimerTotal={settings.answerTimer}
                  currentResult={currentResult}
                  onSelectOption={handleSelectOption}
                  onRevealOptions={handleRevealOptionsEarly}
                  onSkipAnswerTimer={handleSkipAnswerTimer}
                  correctCount={correctCount}
                  wrongCount={wrongCount}
                  themeId={settings.themeId}
                  noTimer={Boolean(settings.noTimer)}
                  isShuffled={Boolean(settings.shuffleQuestions || settings.shuffleOptions)}
                  runawayButtonActive={runawayButtonActive}
                />
              </div>
            )}

            {/* VIEW 3: ANALYTICS & RESULTS */}
            {quizState === 'results' && (
              <AnalyticsDashboard
                quizTitle={quizTitle}
                results={userResults}
                customScore={soloScoreOverride}
                onRestartQuiz={handleRestartQuiz}
                onChangeQuiz={handleChangeQuiz}
                onBackToLobby={handleChangeQuiz}
                onGoToPvP={() => {
                  handleChangeQuiz();
                  setAppMode('pvp');
                }}
              />
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full py-4 text-center text-xs text-slate-300/80 border-t border-white/15 bg-white/[0.03] backdrop-blur-xl">
        <p></p>
      </footer>

      {/* Global Real-Time God & Moderator Effects Layer (Broadcasts, Smite, Blessing, Divine Gifts, Troll Chaos, Live Reactions) */}
      <GodEffectsLayer
        activeBroadcast={activeBroadcast}
        onDismissBroadcast={() => setActiveBroadcast(null)}
        activeTroll={activeTroll}
        onExpireTroll={() => setActiveTroll(null)}
        activeGift={activeDivineGift}
        onDismissGift={() => setActiveDivineGift(null)}
        liveReactions={floatingReactions}
        activeBlessingMultiplier={currentUser.blessingMultiplier}
        activeBlessingExpiresAt={currentUser.blessingExpiresAt}
      />

      {/* Lazy-Loaded Modals & Floating God/Moderator Quick-Access Dock */}
      <Suspense fallback={null}>
        {(currentUser.isGod || currentUser.isModerator) && (
          <GodModQuickDock
            currentUser={currentUser}
            onUserUpdated={(updated) => setCurrentUser(updated)}
            onOpenFullAdminModal={() => setShowGodAdminModal(true)}
            onQuickSpectateRoom={(roomCode) => {
              setSpectateRequestRoomCode(roomCode);
              setAppMode('pvp');
            }}
          />
        )}

        {/* User Profile Modal (Stats, Tryout History, PvP History, Public Settings) */}
        {showProfileModal && currentUser && (
          <UserProfileModal
            isOpen={showProfileModal}
            currentUser={currentUser}
            onClose={() => setShowProfileModal(false)}
            onProfileUpdated={(updated) => setCurrentUser(updated)}
            onLogout={handleLogout}
            onOpenPublicPreview={(uname) => setViewedPublicUsername(uname)}
            onOpenCommunity={() => setShowPublicExplorer(true)}
            onOpenGodAdmin={
              currentUser.isGod || (currentUser.isModerator && currentUser.moderatorPermissions?.canBan)
                ? () => {
                    setShowProfileModal(false);
                    setShowGodAdminModal(true);
                  }
                : undefined
            }
            theme={currentTheme}
            themeId={settings.themeId}
          />
        )}

        {/* GOD & Authorized Moderator User Moderation & Permissions Modal */}
        {showGodAdminModal && (currentUser?.isGod || (currentUser?.isModerator && currentUser.moderatorPermissions?.canBan)) && (
          <GodAdminModal
            isOpen={showGodAdminModal}
            onClose={() => setShowGodAdminModal(false)}
            currentUser={currentUser}
            onUserUpdated={(updated) => {
              if (currentUser && updated.username.toLowerCase() === currentUser.username.toLowerCase()) {
                setCurrentUser(updated);
              }
            }}
            onOpenPublicProfile={(uname) => setViewedPublicUsername(uname)}
            theme={currentTheme}
            themeId={settings.themeId}
          />
        )}

        {/* Custom Name, VIP & Owner Customization Modal */}
        {showOwnerCustomizer && currentUser && (
          <OwnerCustomizationModal
            isOpen={showOwnerCustomizer}
            onClose={() => setShowOwnerCustomizer(false)}
            currentUser={currentUser}
            onProfileUpdated={(updated) => setCurrentUser(updated)}
            onSecurityUpdated={({ isProtected }) => setWebProtectionActive(isProtected)}
          />
        )}

        {/* Public Profile Directory / Community Explorer Modal */}
        {showPublicExplorer && (
          <PublicProfileExplorerModal
            isOpen={showPublicExplorer}
            onClose={() => setShowPublicExplorer(false)}
            currentUser={currentUser}
            onViewProfile={(uname) => setViewedPublicUsername(uname)}
            theme={currentTheme}
            themeId={settings.themeId}
          />
        )}

        {/* Dedicated Public Profile Showcase Modal (via Directory, Leaderboard, or ?profile= link) */}
        {viewedPublicUsername && (
          <PublicProfileViewModal
            username={viewedPublicUsername}
            currentUser={currentUser}
            onClose={handleClosePublicProfile}
            onSelectUsername={(uname) => setViewedPublicUsername(uname)}
            onUserUpdated={(updated) => {
              if (currentUser && updated.username.toLowerCase() === currentUser.username.toLowerCase()) {
                setCurrentUser(updated);
              }
            }}
            onUserDeleted={() => {
              handleClosePublicProfile();
            }}
            theme={currentTheme}
            themeId={settings.themeId}
          />
        )}

        {/* Global Leaderboard & Public Stats Modal */}
        {showLeaderboardModal && (
          <GlobalLeaderboardModal
            isOpen={showLeaderboardModal}
            onClose={() => setShowLeaderboardModal(false)}
            currentUsername={currentUser.username}
            isCurrentUserGod={Boolean(currentUser.isGod)}
            onUserUpdated={(updated) => {
              if (currentUser && updated.username.toLowerCase() === currentUser.username.toLowerCase()) {
                setCurrentUser(updated);
              }
            }}
            onOpenPublicProfile={(uname) => setViewedPublicUsername(uname)}
            onOpenGodAdmin={
              currentUser.isGod
                ? () => {
                    setShowLeaderboardModal(false);
                    setShowGodAdminModal(true);
                  }
                : undefined
            }
            theme={currentTheme}
            themeId={settings.themeId}
          />
        )}
      </Suspense>

      {/* Theme Selector Modal */}
      <ThemeSelectorModal
        isOpen={showThemeModal}
        onClose={() => setShowThemeModal(false)}
        settings={settings}
        onUpdateSettings={setSettings}
        isGod={Boolean(currentUser?.isGod)}
        isOwner={Boolean(currentUser?.isOwner || currentUser?.isGod)}
        isVip={Boolean(currentUser?.isVip || currentUser?.isOwner || currentUser?.isGod)}
        currentUsername={currentUser?.username}
        onVipActivated={(updated) => setCurrentUser(updated)}
      />

      {/* Security & Password Management Modal */}
      <SecuritySettingsModal
        isOpen={showSecurityModal}
        onClose={() => setShowSecurityModal(false)}
        onLockNow={handleLockNow}
        themeId={settings.themeId}
        isGod={Boolean(currentUser?.isGod)}
        username={currentUser?.username}
        onSecurityUpdated={({ isProtected }) => setWebProtectionActive(isProtected)}
      />
    </div>
  );
}

