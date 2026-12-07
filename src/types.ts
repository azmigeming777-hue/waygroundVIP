export type OptionKey = 'A' | 'B' | 'C' | 'D' | 'E';

export interface FlashcardQuestion {
  id: string;
  question: string;
  imageUrl?: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
    E?: string;
  };
  optionImages?: {
    A?: string;
    B?: string;
    C?: string;
    D?: string;
    E?: string;
  };
  correctAnswer: OptionKey;
  explanation?: string;
}

export interface UserAnswerResult {
  questionId: string;
  questionNumber: number;
  questionText: string;
  selectedOption: OptionKey | null;
  correctOption: OptionKey;
  selectedText: string;
  correctText: string;
  selectedImage?: string;
  correctImage?: string;
  isCorrect: boolean;
  isTimedOut: boolean;
  timeSpent: number; // in seconds
}

export type ThemeId =
  | 'cyber-purple'
  | 'aurora-frost'
  | 'sakura-glass'
  | 'midnight-sapphire'
  | 'amethyst-prism'
  | 'jade-horizon'
  | 'volcanic-ember'
  | 'tokyo-cyberpunk'
  | 'emerald-matrix'
  | 'ocean-abyss'
  | 'solar-flare'
  | 'synth-vaporwave'
  | 'carbon-stealth'
  // 6 Exclusive Owner / VIP Themes:
  | 'obsidian-gold'
  | 'cyber-neon-cyan'
  | 'deep-purple-glow'
  | 'crimson-blood'
  | 'celestial-pearl'
  | 'phantom-emerald'
  // Exclusive GOD Elemental Page Themes:
  | 'god-infernal'
  | 'god-azure'
  | 'god-emerald'
  | 'god-solar'
  | 'god-void'
  | 'god-frost'
  | 'god-phantom'
  | 'god-seraphic'
  | 'god-titanium'
  | 'god-obsidian';

export type GodStyleId =
  | 'inferno-red'
  | 'celestial-blue'
  | 'emerald-venom'
  | 'solar-gold'
  | 'abyss-violet'
  | 'frost-cyan'
  | 'sakura-phantom'
  | 'divine-white'
  | 'titanium-ash'
  | 'obsidian-black';

export type GodDisplayRole = 'god' | 'owner' | 'vip';

export type CustomTitleColor =
  | 'gold'
  | 'crimson'
  | 'cyan'
  | 'emerald'
  | 'violet'
  | 'rose'
  | 'rainbow'
  | 'white'
  | 'ash'
  | 'obsidian';

export interface QuizSettings {
  themeId: ThemeId;
  noTimer?: boolean;         // Mode kuis santai tanpa batas waktu
  readQuestionTimer: number; // default: 3 seconds (waktu membaca soal sebelum opsi muncul)
  questionTimer: number;     // default: 5 seconds (waktu memilih opsi setelah opsi muncul)
  answerTimer: number;       // default: 3 seconds (waktu kartu menampilkan kunci jawaban)
  soundEnabled: boolean;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  liteMode?: boolean;        // Mode performa 60 FPS (matikan partikel & blur berat)
  bgImageUrl: string | null;
  bgBlur: number;            // in px, e.g. 8
  bgOpacity: number;         // 0 to 100
}

export interface SavedQuiz {
  id: string;
  title: string;
  fileName: string;
  uploadedAt: string;
  questionsCount: number;
  questions: FlashcardQuestion[];
}

export type QuizState = 'setup' | 'playing' | 'results';
export type CardPhase = 'reading' | 'answering' | 'revealed' | 'transitioning';
export type CardSide = 'front' | 'back';

export interface SecurityConfig {
  isProtectionEnabled: boolean;
  passwordHash: string;
  passwordHint: string;
  createdAt: number;
  lastChangedAt: number;
}

export type OwnerThemeId =
  | 'royal-gold'
  | 'cyberpunk-void'
  | 'galactic-cosmos'
  | 'inferno-lava'
  | 'aurora-glass'
  | 'sakura-crystal'
  | 'emerald-glass'
  | 'frosted-obsidian'
  | 'default';

export type OwnerNameEffect =
  | 'default'
  | 'gold-glow'
  | 'cyberpunk-rgb'
  | 'fire-lava'
  | 'holographic'
  | 'diamond-ice'
  | 'amethyst-void'
  | 'emerald-matrix'
  | 'ocean-abyss'
  | 'sunset-flare'
  | 'ruby-rose'
  | 'purple-galaxy'
  | 'neon-mint'
  | 'ice-blue'
  | 'electric-violet'
  | 'prism-glass'
  | 'sakura-blossom'
  | 'aurora-borealis'
  | 'cyber-lime'
  | 'solar-eclipse'
  | 'nebula-dream'
  | 'frost-platinum'
  | 'seraphic-white'
  | 'titanium-ash'
  | 'obsidian-black'
  | 'crimson-inferno'
  | 'sovereign-gold'
  | 'celestial-aegis'
  | 'imperial-amethyst'
  | 'royal-emerald';

export type OwnerNameAnimation =
  | 'none'
  | 'shimmer'
  | 'neon-glow'
  | 'pulse-wave'
  | 'flame-flicker'
  | 'glitch'
  | 'aurora-flow'
  | 'cosmic-sparkle'
  | 'electric-spark'
  | 'rainbow-cycle'
  | 'floating-levitate'
  | 'heartbeat-pulse'
  | 'neon-breathe'
  | 'crystal-prism'
  | 'liquid-glass'
  | 'cyber-scan'
  | 'meteor-glow'
  | 'wave-glide'
  | 'frost-shimmer'
  | 'solar-flare-pulse'
  | 'sovereign-float'
  | 'royal-aurora'
  | 'starlight-drift';

export type ModeratorPermissionKey =
  | 'canBan'
  | 'canBroadcast'
  | 'canSpectate'
  | 'canIntervene'
  | 'canTroll'
  | 'canBlessSmite'
  | 'canGhostMode';

export interface ModeratorPermissions {
  canBan: boolean;
  canBroadcast: boolean;
  canSpectate: boolean;
  canIntervene: boolean;
  canTroll: boolean;
  canBlessSmite: boolean;
  canGhostMode: boolean;
}

export interface BanInfo {
  banned: boolean;
  username?: string;
  reason: string;
  bannedAt?: string;
  bannedBy?: string;
}

export type BroadcastSoundType =
  | 'royal-trumpet'
  | 'epic-gong'
  | 'dramatic-boom'
  | 'thunder'
  | 'siren'
  | 'silent';

export type SoundboardType =
  | 'royal-trumpet'
  | 'dramatic-boom'
  | 'thunder'
  | 'sad-trombone'
  | 'victory-fanfare'
  | 'applause';

export type TrollEffectType =
  | 'flip-screen'
  | 'runaway-button'
  | 'badge-storm'
  | 'fake-glitch';

export interface GodBroadcastEvent {
  id: string;
  kind: 'broadcast' | 'smite' | 'blessing';
  title?: string;
  message: string;
  senderUsername: string;
  senderDisplayName: string;
  senderAvatar: string;
  senderIsGod: boolean;
  senderIsModerator?: boolean;
  senderBadgeId?: string;
  textEffect?: OwnerNameEffect;
  textAnimation?: OwnerNameAnimation;
  godStyle?: GodStyleId;
  godNameStyle?: GodStyleId;
  accentColor?: CustomTitleColor;
  customTitleColor?: CustomTitleColor;
  sound: BroadcastSoundType;
  durationSec?: number;
  durationSeconds?: number;
  targetScope: 'all' | 'room' | 'user';
  targetRoomCode?: string;
  targetUsername?: string;
  blessingMultiplier?: number;
  blessingDurationMinutes?: number;
  createdAt: number;
}

export interface LiveBadgeReactionEvent {
  id: string;
  badgeFilename: string;
  badgeUrl: string;
  senderUsername: string;
  senderDisplayName: string;
  senderAvatar: string;
  senderIsGod?: boolean;
  senderIsModerator?: boolean;
  senderCustomTitle?: string;
  senderCustomTitleColor?: CustomTitleColor;
  senderNameEffect?: OwnerNameEffect;
  targetUsername?: string;
  roomCode: string;
  createdAt: number;
}

export interface TrollActionEvent {
  id: string;
  effectType: TrollEffectType;
  durationSeconds: number;
  senderUsername: string;
  senderDisplayName: string;
  senderIsGod?: boolean;
  targetScope?: 'all' | 'room' | 'user';
  targetUsername?: string;
  targetRoomCode?: string;
  roomCode?: string;
  badgeUrls?: string[];
  createdAt: number;
}

export interface SoundboardEvent {
  id: string;
  sound: SoundboardType;
  senderUsername: string;
  senderDisplayName: string;
  targetUsername?: string;
  roomCode?: string;
  createdAt: number;
}

export interface DivineGiftEvent {
  id: string;
  giftType: 'badge' | 'title';
  badgeFilename?: string;
  badgeUrl?: string;
  titleText?: string;
  titleColor?: CustomTitleColor;
  titleEffect?: OwnerNameEffect;
  message?: string;
  senderUsername: string;
  senderDisplayName: string;
  targetUsername: string;
  createdAt: number;
}

export interface CustomBadgeFileItem {
  filename: string;
  name: string;
  url: string;
}

export interface OnlineUserSummary {
  username: string;
  displayName: string;
  avatar: string;
  isGod?: boolean;
  isModerator?: boolean;
  isOwner?: boolean;
  isVip?: boolean;
  isGhostMode?: boolean;
  roomCode?: string | null;
  customTitle?: string;
  customTitleColor?: CustomTitleColor;
}

// User Profile
export interface UserProfile {
  username: string;
  displayName: string;
  avatar: string; // emoji or icon code e.g. "🐱", "🚀", "⚡"
  bio?: string;
  isProfilePublic?: boolean;
  profileViews?: number;
  profileLikes?: number;
  likedBy?: string[];
  createdAt: string;
  totalScore: number;
  tryoutMatches: number;
  tryoutAvgAccuracy: number;
  pvpMatches: number;
  pvpWins: number;
  isGod?: boolean;
  isModerator?: boolean;
  moderatorPermissions?: ModeratorPermissions;
  isOwner?: boolean;
  isVip?: boolean;
  activeBadgeId?: string;
  ownerThemeId?: OwnerThemeId;
  ownerNameEffect?: OwnerNameEffect;
  ownerNameAnimation?: OwnerNameAnimation;
  godBorderStyle?: GodStyleId;
  godTitleStyle?: GodStyleId;
  godNameStyle?: GodStyleId;
  godDisplayRole?: GodDisplayRole;
  customTitle?: string;
  customTitleColor?: CustomTitleColor;
  isBanned?: boolean;
  banReason?: string;
  bannedReason?: string;
  bannedAt?: string;
  bannedBy?: string;
  isGhostMode?: boolean;
  blessingMultiplier?: number;
  blessingExpiresAt?: number;
  giftedBadges?: string[];
}

// Individual History: Tryout vs PvP
export interface TryoutHistoryItem {
  id: string;
  username: string;
  quizTitle: string;
  score: number;
  accuracy: number; // percentage e.g. 85.5
  correctCount: number;
  totalQuestions: number;
  timeSpentSeconds: number;
  date: string;
}

export interface PvPHistoryItem {
  id: string;
  username: string;
  roomCode: string;
  roomName: string;
  quizTitle: string;
  score: number;
  rank: number; // e.g. 1
  totalPlayers: number; // e.g. 4 -> "Rank 1 dari 4 pemain"
  opponents: string[]; // List of other players' usernames
  correctCount: number;
  totalQuestions: number;
  date: string;
}

// PvP Multiplayer Room
export interface PvPRoomPlayer {
  username: string;
  avatar: string;
  isHost: boolean;
  isReady: boolean;
  score: number;
  currentQuestionIndex: number;
  hasFinished: boolean;
  rank?: number;
  correctCount?: number;
  streak?: number;
  playerStatus?: 'thinking' | 'answered' | 'finished';
  lastSelectedOption?: OptionKey | null;
  lastAnswerCorrect?: boolean | null;
  questionTimeRemaining?: number;
  timeSpentSeconds?: number;
  isGod?: boolean;
  isModerator?: boolean;
  isOwner?: boolean;
  isVip?: boolean;
  activeBadgeId?: string;
  ownerThemeId?: OwnerThemeId;
  ownerNameEffect?: OwnerNameEffect;
  ownerNameAnimation?: OwnerNameAnimation;
  godBorderStyle?: GodStyleId;
  godTitleStyle?: GodStyleId;
  godNameStyle?: GodStyleId;
  godDisplayRole?: GodDisplayRole;
  customTitle?: string;
  customTitleColor?: CustomTitleColor;
}

export interface PvPSpectatorInfo {
  username: string;
  displayName: string;
  avatar: string;
  isGod?: boolean;
  isModerator?: boolean;
  silent: boolean;
  watchingUsername?: string;
}

export interface PvPRoom {
  code: string;
  name: string;
  hostUsername: string;
  status: 'waiting' | 'in_game' | 'finished';
  questions: FlashcardQuestion[];
  quizTitle: string;
  noTimer?: boolean; // Mode PvP santai tanpa waktu
  readQuestionTimer?: number; // in seconds (waktu baca soal)
  questionTimer: number; // in seconds (waktu menjawab)
  answerTimer?: number; // in seconds (waktu tinjau kunci jawaban)
  players: PvPRoomPlayer[];
  spectators?: PvPSpectatorInfo[];
  isTimeFrozen?: boolean;
  frozenBy?: string;
  bonusMultiplier?: 1 | 2 | 3;
  bonusQuestionIndex?: number | null;
  createdAt: number;
}

export interface CustomBadgeItem {
  id: string;
  filename: string;
  name: string;
  url: string;
  createdAt: number;
  sizeBytes: number;
  sizeFormatted: string;
}

// Global Leaderboard / Public Profile Directory Entry
export interface LeaderboardEntry {
  rank: number;
  username: string;
  displayName: string;
  avatar: string;
  bio?: string;
  isProfilePublic?: boolean;
  profileViews?: number;
  profileLikes?: number;
  likedBy?: string[];
  totalScore: number;
  pvpMatches: number;
  pvpWins: number;
  tryoutMatches: number;
  tryoutAvgAccuracy: number;
  lastActive: string;
  isGod?: boolean;
  isModerator?: boolean;
  moderatorPermissions?: ModeratorPermissions;
  isOwner?: boolean;
  isVip?: boolean;
  activeBadgeId?: string;
  ownerThemeId?: OwnerThemeId;
  ownerNameEffect?: OwnerNameEffect;
  ownerNameAnimation?: OwnerNameAnimation;
  godBorderStyle?: GodStyleId;
  godTitleStyle?: GodStyleId;
  godNameStyle?: GodStyleId;
  godDisplayRole?: GodDisplayRole;
  customTitle?: string;
  customTitleColor?: CustomTitleColor;
  isBanned?: boolean;
  banReason?: string;
  bannedReason?: string;
  bannedAt?: string;
  bannedBy?: string;
  isGhostMode?: boolean;
  blessingMultiplier?: number;
  blessingExpiresAt?: number;
}
