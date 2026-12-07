import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { WebSocketServer, WebSocket } from 'ws';

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '10mb' }));

// Supabase configuration (read strictly from environment variables; fallback to local files when unset)
const SUPABASE_URL = String(process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const SUPABASE_SERVICE_KEY = String(
  process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || ''
).trim();
const SUPABASE_BADGES_BUCKET =
  String(process.env.SUPABASE_BADGES_BUCKET || 'custom-badges').trim() || 'custom-badges';

function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_KEY);
}

function getSupabaseHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return {
    apikey: SUPABASE_SERVICE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
    ...extra,
  };
}

function getSupabaseBadgePublicUrl(filename: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/${encodeURIComponent(
    SUPABASE_BADGES_BUCKET
  )}/${encodeURIComponent(filename)}`;
}

// Safe directory creator that never crashes the server on read-only filesystems (EROFS / EACCES / ENOENT)
function safeMkdirSync(dirPath: string): boolean {
  try {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    return true;
  } catch {
    return false;
  }
}

// Clean JSON / body-parser error handler so oversized or malformed payloads never crash Express
app.use((err: any, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err && (err.type === 'entity.too.large' || err.status === 413)) {
    return res.status(413).json({
      success: false,
      message: 'Ukuran data melebihi batas server (10MB). File tetap tersimpan secara lokal di perangkat Anda.',
    });
  }
  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Format data JSON tidak valid.',
    });
  }
  return next(err);
});

// Static route for built-in custom badges in public/custom-badges
const CUSTOM_BADGES_DIR = path.join(process.cwd(), 'public', 'custom-badges');
safeMkdirSync(CUSTOM_BADGES_DIR);
app.use(
  '/custom-badges',
  express.static(CUSTOM_BADGES_DIR, {
    maxAge: '365d',
    immutable: true,
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    },
  })
);

// Static route for SVG icons in public/icons with immutable cache headers
const PUBLIC_ICONS_DIR = path.join(process.cwd(), 'public', 'icons');
safeMkdirSync(PUBLIC_ICONS_DIR);
app.use(
  '/icons',
  express.static(PUBLIC_ICONS_DIR, {
    maxAge: process.env.NODE_ENV === 'production' ? '1d' : 0,
    setHeaders: (res) => {
      res.setHeader(
        'Cache-Control',
        process.env.NODE_ENV === 'production' ? 'public, max-age=86400' : 'no-cache'
      );
    },
  })
);

// Static route for GOD-exclusive profile photos (disk cache when writable; served from DB avatarDataUrl when read-only)
const CUSTOM_AVATARS_DIR = path.join(process.cwd(), 'public', 'custom-avatars');
safeMkdirSync(CUSTOM_AVATARS_DIR);

// Ensure local data directories exist when filesystem is writable
const DATA_DIR = path.join(process.cwd(), 'data');
safeMkdirSync(DATA_DIR);
const SAVED_QUIZZES_DIR = path.resolve(DATA_DIR, 'saved-quizzes');
safeMkdirSync(SAVED_QUIZZES_DIR);
const DB_FILE = path.join(DATA_DIR, 'database.json');

export interface ModeratorPermissions {
  canBan: boolean;
  canBroadcast: boolean;
  canSpectate: boolean;
  canIntervene: boolean;
  canTroll: boolean;
  canBlessSmite: boolean;
  canGhostMode: boolean;
}

export const DEFAULT_MOD_PERMISSIONS: ModeratorPermissions = {
  canBan: false,
  canBroadcast: true,
  canSpectate: true,
  canIntervene: false,
  canTroll: false,
  canBlessSmite: false,
  canGhostMode: false,
};

export const ALL_GOD_PERMISSIONS: ModeratorPermissions = {
  canBan: true,
  canBroadcast: true,
  canSpectate: true,
  canIntervene: true,
  canTroll: true,
  canBlessSmite: true,
  canGhostMode: true,
};

// In-Memory Models
interface UserProfile {
  username: string;
  displayName: string;
  avatar: string;
  avatarDataUrl?: string;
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
  giftedBadges?: string[];
  ownerNameEffect?: string;
  ownerNameAnimation?: string;
  ownerThemeId?: string;
  godBorderStyle?: string;
  godTitleStyle?: string;
  godNameStyle?: string;
  godDisplayRole?: string;
  customTitle?: string;
  customTitleColor?: string;
  isBanned?: boolean;
  banReason?: string;
  bannedReason?: string;
  bannedAt?: string;
  bannedBy?: string;
  isGhostMode?: boolean;
  blessingMultiplier?: number;
  blessingExpiresAt?: number;
}

interface TryoutHistoryItem {
  id: string;
  username: string;
  quizTitle: string;
  score: number;
  accuracy: number;
  correctCount: number;
  totalQuestions: number;
  timeSpentSeconds: number;
  date: string;
}

interface PvPHistoryItem {
  id: string;
  username: string;
  roomCode: string;
  roomName: string;
  quizTitle: string;
  score: number;
  rank: number;
  totalPlayers: number;
  opponents: string[];
  correctCount: number;
  totalQuestions: number;
  date: string;
}

interface PvPRoomPlayer {
  username: string;
  displayName?: string;
  avatar: string;
  isHost: boolean;
  isReady: boolean;
  score: number;
  currentQuestionIndex: number;
  hasFinished: boolean;
  rank?: number;
  correctCount?: number;
  timeSpentSeconds?: number;
  streak?: number;
  playerStatus?: 'thinking' | 'answered' | 'finished';
  lastSelectedOption?: string | number;
  lastAnswerCorrect?: boolean;
  questionTimeRemaining?: number;
  isGod?: boolean;
  isModerator?: boolean;
  isOwner?: boolean;
  isVip?: boolean;
  activeBadgeId?: string;
  ownerNameEffect?: string;
  ownerNameAnimation?: string;
  ownerThemeId?: string;
  godBorderStyle?: string;
  godTitleStyle?: string;
  godNameStyle?: string;
  godDisplayRole?: string;
  customTitle?: string;
  customTitleColor?: string;
}

interface PvPSpectatorInfo {
  username: string;
  displayName: string;
  avatar: string;
  isGod?: boolean;
  isModerator?: boolean;
  silent?: boolean;
  watchingUsername?: string;
}

interface PvPRoom {
  code: string;
  name: string;
  hostUsername: string;
  status: 'waiting' | 'in_game' | 'finished';
  questions: any[];
  quizTitle: string;
  noTimer?: boolean;
  readQuestionTimer: number;
  questionTimer: number;
  answerTimer: number;
  players: PvPRoomPlayer[];
  spectators?: PvPSpectatorInfo[];
  isTimeFrozen?: boolean;
  frozenBy?: string;
  bonusMultiplier?: 1 | 2 | 3;
  bonusQuestionIndex?: number;
  createdAt: number;
}

// Web Security Config stored in DB (editable exclusively by GOD accounts)
interface WebSecurityConfig {
  password: string;
  isProtected: boolean;
  hint: string;
}

// Database Structure
interface Database {
  users: Record<string, UserProfile>;
  tryoutHistory: TryoutHistoryItem[];
  pvpHistory: PvPHistoryItem[];
  vipPassword?: string;
  webSecurity?: WebSecurityConfig;
  siteCreatorUsername?: string;
  siteCreatorDisplayName?: string;
}

const DEFAULT_WEB_SECURITY: WebSecurityConfig = {
  password: 'jangan nangis',
  isProtected: true,
  hint: '',
};

// Default Seed Data
const defaultDb: Database = {
  vipPassword: 'VIP123',
  webSecurity: { ...DEFAULT_WEB_SECURITY },
  users: {
    afif: {
      username: 'afif',
      displayName: 'Afif Owner',
      avatar: '♛',
      createdAt: new Date(Date.now() - 86400000 * 7).toISOString(),
      totalScore: 0,
      tryoutMatches: 0,
      tryoutAvgAccuracy: 0,
      pvpMatches: 0,
      pvpWins: 0,
      isOwner: true,
      activeBadgeId: '/custom-badges/13_20260924_084100_0012.png',
      ownerNameEffect: 'gold-glow',
      ownerNameAnimation: 'shimmer',
      ownerThemeId: 'royal-gold',
    },
  },
  tryoutHistory: [],
  pvpHistory: [],
};

const DEMO_SEED_USERS = [
  'juara_siti',
  'budi_speed',
  'rina_matematika',
  'nadia_kuis',
  'rizky_pro',
  'alya_belajar',
  'bima_rank',
];

function normalizeLoadedDatabase(parsed: Partial<Database>): { data: Database; changed: boolean } {
  let changed = false;
  const normalized: Database = {
    users: parsed.users && typeof parsed.users === 'object' ? { ...parsed.users } : { ...defaultDb.users },
    tryoutHistory: Array.isArray(parsed.tryoutHistory) ? [...parsed.tryoutHistory] : [],
    pvpHistory: Array.isArray(parsed.pvpHistory) ? [...parsed.pvpHistory] : [],
    vipPassword: parsed.vipPassword || 'VIP123',
    webSecurity: parsed.webSecurity ? { ...DEFAULT_WEB_SECURITY, ...parsed.webSecurity } : { ...DEFAULT_WEB_SECURITY },
    siteCreatorUsername: parsed.siteCreatorUsername,
    siteCreatorDisplayName: parsed.siteCreatorDisplayName,
  };
  if (!parsed.vipPassword || !parsed.webSecurity) {
    changed = true;
  }
  DEMO_SEED_USERS.forEach((u) => {
    if (normalized.users[u]) {
      delete normalized.users[u];
      changed = true;
    }
  });
  const beforeTryout = normalized.tryoutHistory.length;
  normalized.tryoutHistory = normalized.tryoutHistory.filter(
    (h) => !DEMO_SEED_USERS.includes(String(h?.username || '').toLowerCase())
  );
  if (normalized.tryoutHistory.length !== beforeTryout) changed = true;

  const beforePvp = normalized.pvpHistory.length;
  normalized.pvpHistory = normalized.pvpHistory.filter(
    (p) => !DEMO_SEED_USERS.includes(String(p?.username || '').toLowerCase())
  );
  if (normalized.pvpHistory.length !== beforePvp) changed = true;

  return { data: normalized, changed };
}

function loadDatabase(): Database {
  try {
    if (fs.existsSync(DB_FILE)) {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed: Partial<Database> = JSON.parse(content);
      const { data, changed } = normalizeLoadedDatabase(parsed);
      if (changed && !isSupabaseConfigured()) {
        saveDatabase(data);
      }
      return data;
    }
  } catch (err) {
    console.error('Failed to load local database file:', err);
  }
  const fallback: Database = {
    ...defaultDb,
    users: { ...defaultDb.users },
    tryoutHistory: [],
    pvpHistory: [],
    vipPassword: 'VIP123',
    webSecurity: { ...DEFAULT_WEB_SECURITY },
  };
  if (!isSupabaseConfigured()) {
    saveDatabase(fallback);
  }
  return fallback;
}

// Debounced, single-flight, atomic, compact database persistence.
// Saves to Supabase (app_state table) when SUPABASE_URL & SUPABASE_SERVICE_KEY are set,
// otherwise falls back cleanly to local data/database.json (never crashing on read-only disk).
let pendingDbSaveTimer: NodeJS.Timeout | null = null;
let isDbWriteInFlight = false;
let needsAnotherDbWrite = false;
let pendingDbRef: Database | null = null;

function trimDatabaseCollections(targetDb: Database) {
  if (Array.isArray(targetDb.tryoutHistory) && targetDb.tryoutHistory.length > 500) {
    targetDb.tryoutHistory = targetDb.tryoutHistory.slice(0, 500);
  }
  if (Array.isArray(targetDb.pvpHistory) && targetDb.pvpHistory.length > 500) {
    targetDb.pvpHistory = targetDb.pvpHistory.slice(0, 500);
  }
}

async function saveDatabaseToSupabase(snapshotDb: Database): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/app_state?on_conflict=id`, {
      method: 'POST',
      headers: getSupabaseHeaders({
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      }),
      body: JSON.stringify([
        {
          id: 'main',
          data: snapshotDb,
          updated_at: new Date().toISOString(),
        },
      ]),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.error(`Supabase app_state upsert failed (${res.status}):`, errText);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Failed to save database to Supabase:', err);
    return false;
  }
}

async function loadDatabaseFromSupabase(): Promise<Database | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/app_state?id=eq.main&select=data`, {
      method: 'GET',
      headers: getSupabaseHeaders({ Accept: 'application/json' }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.error(`Supabase app_state fetch failed (${res.status}):`, errText);
      return null;
    }
    const rows = (await res.json()) as Array<{ data?: Partial<Database> }>;
    if (Array.isArray(rows) && rows.length > 0 && rows[0]?.data && typeof rows[0].data === 'object') {
      const { data } = normalizeLoadedDatabase(rows[0].data);
      return data;
    }
    return null;
  } catch (err) {
    console.error('Failed to load database from Supabase:', err);
    return null;
  }
}

async function flushDatabaseAsync() {
  if (!pendingDbRef) return;
  if (isDbWriteInFlight) {
    needsAnotherDbWrite = true;
    return;
  }
  isDbWriteInFlight = true;
  needsAnotherDbWrite = false;
  const snapshotDb = pendingDbRef;

  try {
    trimDatabaseCollections(snapshotDb);
    if (isSupabaseConfigured()) {
      await saveDatabaseToSupabase(snapshotDb);
    } else {
      const payload = JSON.stringify(snapshotDb);
      const tmpFile = `${DB_FILE}.tmp-${process.pid}-${Date.now()}`;
      try {
        await fs.promises.mkdir(DATA_DIR, { recursive: true });
        await fs.promises.writeFile(tmpFile, payload, 'utf-8');
        await fs.promises.rename(tmpFile, DB_FILE);
      } catch (diskErr) {
        try {
          await fs.promises.unlink(tmpFile);
        } catch {
          // ignore cleanup failure on read-only FS
        }
        console.error('Failed to save local database file (disk may be read-only):', diskErr);
      }
    }
  } catch (err) {
    console.error('Failed to save database:', err);
  } finally {
    isDbWriteInFlight = false;
    if (needsAnotherDbWrite) {
      needsAnotherDbWrite = false;
      void flushDatabaseAsync();
    }
  }
}

function flushDatabaseSync() {
  if (!pendingDbRef) return;
  if (pendingDbSaveTimer) {
    clearTimeout(pendingDbSaveTimer);
    pendingDbSaveTimer = null;
  }
  if (isSupabaseConfigured()) {
    // Async flush handled by graceful shutdown handler
    return;
  }
  try {
    trimDatabaseCollections(pendingDbRef);
    safeMkdirSync(DATA_DIR);
    const tmpFile = `${DB_FILE}.tmp-${process.pid}-${Date.now()}`;
    fs.writeFileSync(tmpFile, JSON.stringify(pendingDbRef), 'utf-8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch (err) {
    console.error('Failed to flush local database synchronously:', err);
  }
}

function saveDatabase(targetDb: Database) {
  pendingDbRef = targetDb;
  if (pendingDbSaveTimer) return;
  pendingDbSaveTimer = setTimeout(() => {
    pendingDbSaveTimer = null;
    void flushDatabaseAsync();
  }, 150);
}

const db = loadDatabase();
pendingDbRef = db;

async function hydrateDatabaseOnStartup() {
  if (!isSupabaseConfigured()) {
    console.log('Storage mode: Local JSON files (SUPABASE_URL / SUPABASE_SERVICE_KEY not set)');
    return;
  }
  console.log('Storage mode: Supabase REST + Storage');
  const remoteDb = await loadDatabaseFromSupabase();
  if (remoteDb) {
    // Mutate db object in-place so all existing references stay bound
    db.users = remoteDb.users;
    db.tryoutHistory = remoteDb.tryoutHistory;
    db.pvpHistory = remoteDb.pvpHistory;
    db.vipPassword = remoteDb.vipPassword;
    db.webSecurity = remoteDb.webSecurity;
    db.siteCreatorUsername = remoteDb.siteCreatorUsername;
    db.siteCreatorDisplayName = remoteDb.siteCreatorDisplayName;
    console.log(`Hydrated database from Supabase (${Object.keys(db.users).length} users).`);
  } else {
    // Bootstrap Supabase app_state row from initial/local DB
    await saveDatabaseToSupabase(db);
    console.log('Initialized Supabase app_state row from initial database.');
  }
  // Best-effort local avatar cache hydration (silently skipped if disk is read-only)
  Object.values(db.users).forEach((u) => {
    ensureUserAvatarFileOnDisk(u);
  });
}

let isShuttingDown = false;
async function handleGracefulShutdown() {
  if (isShuttingDown) return;
  isShuttingDown = true;
  if (pendingDbSaveTimer) {
    clearTimeout(pendingDbSaveTimer);
    pendingDbSaveTimer = null;
  }
  if (isSupabaseConfigured()) {
    const timeout = new Promise((resolve) => setTimeout(resolve, 2500));
    await Promise.race([flushDatabaseAsync(), timeout]);
  } else {
    flushDatabaseSync();
  }
  process.exit(0);
}

process.on('SIGINT', () => {
  void handleGracefulShutdown();
});
process.on('SIGTERM', () => {
  void handleGracefulShutdown();
});
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

function sanitizeUserForClient(user: UserProfile): Omit<UserProfile, 'avatarDataUrl'> {
  const { avatarDataUrl: _omit, ...safeUser } = user;
  const syncedReason = user.banReason || user.bannedReason;
  return {
    ...safeUser,
    banReason: syncedReason,
    bannedReason: syncedReason,
    moderatorPermissions: user.isGod
      ? { ...ALL_GOD_PERMISSIONS }
      : user.isModerator
      ? { ...DEFAULT_MOD_PERMISSIONS, ...(user.moderatorPermissions || {}) }
      : undefined,
  };
}

function getActiveBlessingMultiplier(user: UserProfile | undefined): number {
  if (!user) return 1;
  if (
    typeof user.blessingMultiplier === 'number' &&
    user.blessingMultiplier > 1 &&
    typeof user.blessingExpiresAt === 'number' &&
    user.blessingExpiresAt > Date.now()
  ) {
    return user.blessingMultiplier;
  }
  return 1;
}

function buildBanResponse(user: UserProfile) {
  const reason = user.banReason || user.bannedReason || 'Melanggar aturan arena Wayground.';
  return {
    success: false,
    banned: true,
    isBanned: true,
    username: user.username,
    reason,
    banReason: reason,
    bannedReason: reason,
    bannedAt: user.bannedAt,
    bannedBy: user.bannedBy || 'GOD',
    message: `Akun @${user.username} telah dibanned.${reason ? ` Alasan: ${reason}` : ''}`,
  };
}

function decodeDataUrlToBuffer(dataUrl: string): { buffer: Buffer; mime: string; ext: string } | null {
  try {
    const matches = dataUrl.match(/^data:(image\/([a-zA-Z0-9.+_-]+))(?:;[^;,]+)*;base64,([\s\S]+)$/);
    if (!matches) return null;
    const mime = matches[1].toLowerCase();
    const rawSubtype = matches[2].toLowerCase();
    let ext = 'png';
    if (rawSubtype === 'jpeg' || rawSubtype === 'jpg' || rawSubtype === 'pjpeg') ext = 'jpg';
    else if (rawSubtype === 'webp') ext = 'webp';
    else if (rawSubtype === 'gif') ext = 'gif';
    else if (rawSubtype.includes('svg')) ext = 'svg';
    else if (rawSubtype === 'avif') ext = 'avif';
    else if (rawSubtype === 'png' || rawSubtype === 'x-png') ext = 'png';

    const cleanBase64 = matches[3].replace(/\s+/g, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    if (!buffer || buffer.length === 0) return null;
    return { buffer, mime, ext };
  } catch {
    return null;
  }
}

function ensureUserAvatarFileOnDisk(user: UserProfile): boolean {
  try {
    if (user.avatar && user.avatar.startsWith('/custom-avatars/')) {
      const safeName = path.basename(user.avatar);
      const targetPath = path.join(CUSTOM_AVATARS_DIR, safeName);
      if (user.avatarDataUrl) {
        if (!fs.existsSync(targetPath)) {
          const decoded = decodeDataUrlToBuffer(user.avatarDataUrl);
          if (decoded) {
            try {
              if (safeMkdirSync(CUSTOM_AVATARS_DIR)) {
                fs.writeFileSync(targetPath, decoded.buffer);
              }
            } catch {
              // ignore disk write errors on read-only FS
            }
          }
        }
      } else if (fs.existsSync(targetPath)) {
        // Backfill avatarDataUrl for photos uploaded prior to permanent DB backup
        const ext = path.extname(safeName).toLowerCase().replace('.', '');
        const mime =
          ext === 'jpg' || ext === 'jpeg'
            ? 'image/jpeg'
            : ext === 'webp'
            ? 'image/webp'
            : ext === 'gif'
            ? 'image/gif'
            : ext === 'svg'
            ? 'image/svg+xml'
            : 'image/png';
        const buf = fs.readFileSync(targetPath);
        if (buf.length > 0 && buf.length < 3 * 1024 * 1024) {
          user.avatarDataUrl = `data:${mime};base64,${buf.toString('base64')}`;
          return true;
        }
      }
    }
  } catch (e) {
    console.error('Failed to rehydrate GOD avatar file:', e);
  }
  return false;
}

// Rehydrate any saved GOD profile photos on server startup so cross-device logins always display them
let didBackfillAvatars = false;
Object.values(db.users).forEach((u) => {
  if (ensureUserAvatarFileOnDisk(u)) didBackfillAvatars = true;
});
if (didBackfillAvatars) {
  saveDatabase(db);
}

// Self-healing route for GOD profile photos: serves from disk if cached, or straight from DB avatarDataUrl (works on read-only FS)
app.get('/custom-avatars/:filename', (req, res, next) => {
  const safeName = path.basename(String(req.params.filename || ''));
  if (!safeName) return res.status(404).end();
  const filePath = path.join(CUSTOM_AVATARS_DIR, safeName);
  try {
    if (fs.existsSync(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return res.sendFile(filePath);
    }
  } catch {
    // ignore fs read errors on read-only/ephemeral FS
  }
  const owner = Object.values(db.users).find(
    (u) => u.avatar === `/custom-avatars/${safeName}` && typeof u.avatarDataUrl === 'string'
  );
  if (owner?.avatarDataUrl) {
    const decoded = decodeDataUrlToBuffer(owner.avatarDataUrl);
    if (decoded) {
      try {
        if (safeMkdirSync(CUSTOM_AVATARS_DIR)) {
          fs.writeFileSync(filePath, decoded.buffer);
        }
      } catch {
        // ignore disk write error on read-only FS and still serve directly from memory
      }
      res.setHeader('Content-Type', decoded.mime);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return res.send(decoded.buffer);
    }
  }
  return next();
});
app.use(
  '/custom-avatars',
  express.static(CUSTOM_AVATARS_DIR, {
    maxAge: '365d',
    immutable: true,
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    },
  })
);

function isImageAvatarValue(val: unknown): boolean {
  if (typeof val !== 'string') return false;
  return (
    val.startsWith('data:image/') ||
    val.startsWith('/custom-avatars/') ||
    val.startsWith('/custom-badges/') ||
    val.startsWith('http://') ||
    val.startsWith('https://')
  );
}

function saveBase64AvatarFile(username: string, dataUrl: string): string {
  const decoded = decodeDataUrlToBuffer(dataUrl);
  if (!decoded) return dataUrl;
  const safeUser = String(username || 'god').replace(/[^a-zA-Z0-9_-]/g, '') || 'god';
  const filename = `avatar_${safeUser}_${Date.now()}.${decoded.ext}`;
  try {
    if (safeMkdirSync(CUSTOM_AVATARS_DIR)) {
      fs.writeFileSync(path.join(CUSTOM_AVATARS_DIR, filename), decoded.buffer);
    }
  } catch {
    // Read-only filesystem (EROFS): avatarDataUrl is persisted in DB and served dynamically by GET /custom-avatars/:filename
  }
  return `/custom-avatars/${filename}`;
}

// In-Memory PvP Rooms & Client Sockets
const activeRooms = new Map<string, PvPRoom>();
const clientRooms = new Map<
  WebSocket,
  { username: string; roomCode: string | null; spectatingRoomCode?: string | null }
>();

// Helper to broadcast to all clients (players + spectators) in a specific room
function broadcastToRoom(roomCode: string, payload: any) {
  const message = JSON.stringify(payload);
  for (const [client, info] of clientRooms.entries()) {
    if (
      (info.roomCode === roomCode || info.spectatingRoomCode === roomCode) &&
      client.readyState === WebSocket.OPEN
    ) {
      client.send(message);
    }
  }
}

// Helper to broadcast to a specific username across all active WebSocket tabs
function broadcastToUser(targetUsername: string, payload: any) {
  const cleanTarget = String(targetUsername || '').trim().toLowerCase();
  if (!cleanTarget) return;
  const message = JSON.stringify(payload);
  for (const [client, info] of clientRooms.entries()) {
    if (info.username.toLowerCase() === cleanTarget && client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
}

// Helper to broadcast to all connected clients (with optional God immunity if triggered by a Moderator)
function broadcastToAllOnline(
  payload: any,
  options?: { skipGodIfFromMod?: boolean; actorIsGod?: boolean }
) {
  const message = JSON.stringify(payload);
  for (const [client, info] of clientRooms.entries()) {
    if (client.readyState !== WebSocket.OPEN) continue;
    if (options?.skipGodIfFromMod && !options?.actorIsGod && info.username) {
      const targetUser = db.users[info.username.toLowerCase()];
      if (targetUser?.isGod) continue;
    }
    client.send(message);
  }
}

function getOnlineUsernamesSet(): Set<string> {
  const set = new Set<string>();
  for (const [client, info] of clientRooms.entries()) {
    if (client.readyState === WebSocket.OPEN && info.username) {
      set.add(info.username.toLowerCase());
    }
  }
  return set;
}

const VALID_CUSTOM_TITLE_COLORS = new Set([
  'gold',
  'crimson',
  'cyan',
  'emerald',
  'violet',
  'rose',
  'rainbow',
  'white',
  'ash',
  'obsidian',
]);

function sanitizePlainText(input: unknown, maxLen: number): string {
  return String(input || '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function hasGodOrPerm(actor: UserProfile | undefined, perm: keyof ModeratorPermissions): boolean {
  if (!actor || actor.isBanned) return false;
  if (actor.isGod) return true;
  if (actor.isModerator && actor.moderatorPermissions && actor.moderatorPermissions[perm]) {
    return true;
  }
  return false;
}

function requireGodOrPerm(perm: keyof ModeratorPermissions) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const rawActor = String(req.body?.actorUsername || req.query?.actorUsername || '');
    const cleanActor = parseSecretTrigger(rawActor).cleanUsername;
    const actor = db.users[cleanActor];
    if (!actor) {
      return res.status(403).json({
        success: false,
        message: 'Akses ditolak! Akun eksekutor tidak ditemukan.',
      });
    }
    if (actor.isBanned && !actor.isGod) {
      return res.status(403).json(buildBanResponse(actor));
    }
    if (!hasGodOrPerm(actor, perm)) {
      return res.status(403).json({
        success: false,
        message: `Akses ditolak (403 Forbidden)! Anda tidak memiliki izin "${perm}".`,
      });
    }
    (req as any).godOrModActor = actor;
    next();
  };
}

function kickUserFromActiveRooms(username: string, reasonMessage: string) {
  const targetLower = String(username || '').trim().toLowerCase();
  if (!targetLower) return;

  for (const [roomCode, room] of activeRooms.entries()) {
    if (Array.isArray(room.spectators)) {
      room.spectators = room.spectators.filter((s) => s.username.toLowerCase() !== targetLower);
    }
    const existed = room.players.some((p) => p.username.toLowerCase() === targetLower);
    if (!existed) continue;
    room.players = room.players.filter((p) => p.username.toLowerCase() !== targetLower);
    if (room.players.length === 0) {
      activeRooms.delete(roomCode);
    } else {
      if (room.hostUsername.toLowerCase() === targetLower) {
        room.hostUsername = room.players[0].username;
        room.players[0].isHost = true;
        room.players[0].isReady = true;
      }
      broadcastToRoom(roomCode, {
        type: 'ROOM_UPDATE',
        room,
        event: 'PLAYER_LEFT',
        username: targetLower,
      });
    }
  }

  const targetUser = db.users[targetLower];
  for (const [client, info] of clientRooms.entries()) {
    if (info.username.toLowerCase() === targetLower) {
      if (client.readyState === WebSocket.OPEN) {
        if (targetUser?.isBanned) {
          client.send(
            JSON.stringify({
              type: 'FORCE_BANNED',
              ...buildBanResponse(targetUser),
            })
          );
        } else {
          client.send(JSON.stringify({ type: 'ERROR', message: reasonMessage }));
        }
      }
      info.roomCode = null;
      info.spectatingRoomCode = null;
    }
  }
}

// REST API Endpoints
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

function enforceSingleGodAccount(godUsername: string) {
  const cleanGod = String(godUsername || '').trim().toLowerCase();
  if (!cleanGod) return;

  db.siteCreatorUsername = cleanGod;

  for (const u of Object.values(db.users || {})) {
    if (u.username.toLowerCase() !== cleanGod && u.isGod) {
      u.isGod = false;
      u.godBorderStyle = undefined;
      u.godTitleStyle = undefined;
      u.godNameStyle = undefined;
      u.godDisplayRole = undefined;
      if (u.ownerNameEffect === 'crimson-inferno') {
        u.ownerNameEffect = u.isOwner ? 'sovereign-gold' : u.isVip ? 'cyberpunk-rgb' : 'default';
      }
      if (u.ownerNameAnimation === 'flame-flicker') {
        u.ownerNameAnimation = u.isOwner ? 'sovereign-float' : 'none';
      }
      if (isImageAvatarValue(u.avatar)) {
        u.avatar = '✦';
        u.avatarDataUrl = undefined;
      }
    }
  }
}

function buildSiteCreatorPayload() {
  const allUsers = Object.values(db.users || {});
  let creator: UserProfile | undefined;

  if (db.siteCreatorUsername) {
    const candidate = db.users[db.siteCreatorUsername.toLowerCase()];
    if (candidate && candidate.isGod && !candidate.isBanned) {
      creator = candidate;
    }
  }
  if (!creator) {
    creator = allUsers.find((u) => Boolean(u.isGod) && !u.isBanned);
    if (creator) {
      enforceSingleGodAccount(creator.username);
    }
  }

  const customLabel = sanitizePlainText(db.siteCreatorDisplayName, 24);

  if (!creator) {
    const fallbackName = customLabel || 'apip';
    return {
      username: 'apip',
      creatorLabel: fallbackName,
      displayName: fallbackName,
      avatar: '✦',
      isGod: true,
      isOwner: true,
      isVip: true,
      activeBadgeId: 'owner_crown',
      ownerNameEffect: 'crimson-inferno',
      ownerNameAnimation: 'flame-flicker',
      godBorderStyle: 'inferno-red',
      godTitleStyle: 'inferno-red',
      godNameStyle: 'inferno-red',
      godDisplayRole: 'god',
      hasProfile: Boolean(db.users['apip'] && !db.users['apip'].isBanned),
    };
  }

  ensureUserAvatarFileOnDisk(creator);
  const safeCreator = sanitizeUserForClient(creator);
  const resolvedLabel = customLabel || safeCreator.username;

  return {
    username: safeCreator.username,
    creatorLabel: resolvedLabel,
    displayName: safeCreator.displayName || safeCreator.username,
    avatar: safeCreator.avatar || '✦',
    isGod: true,
    isOwner: true,
    isVip: true,
    activeBadgeId: safeCreator.activeBadgeId || 'owner_crown',
    ownerNameEffect: safeCreator.ownerNameEffect || 'crimson-inferno',
    ownerNameAnimation: safeCreator.ownerNameAnimation || 'flame-flicker',
    godBorderStyle: safeCreator.godBorderStyle || 'inferno-red',
    godTitleStyle: safeCreator.godTitleStyle || 'inferno-red',
    godNameStyle: safeCreator.godNameStyle || 'inferno-red',
    godDisplayRole: safeCreator.godDisplayRole || 'god',
    hasProfile: true,
  };
}

// Public Site Creator (GOD) Showcase Endpoint — visible to all visitors
app.get('/api/site-creator', (req, res) => {
  res.json({
    success: true,
    creator: buildSiteCreatorPayload(),
  });
});

// GOD-Exclusive Endpoint: Change Hero H1 Creator Name (visible to everyone)
app.post('/api/god/site-creator', (req, res) => {
  const { actorUsername, creatorName } = req.body || {};
  const cleanActor = parseSecretTrigger(String(actorUsername || '')).cleanUsername;
  const actor = db.users[cleanActor];

  if (!actor || !actor.isGod) {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak! Hanya akun GOD yang dapat mengubah nama kreator di beranda.',
    });
  }

  const cleanName = sanitizePlainText(creatorName, 24);
  enforceSingleGodAccount(actor.username);
  db.siteCreatorDisplayName = cleanName || undefined;
  saveDatabase(db);

  const payload = buildSiteCreatorPayload();
  res.json({
    success: true,
    creator: payload,
    message: cleanName
      ? `Nama kreator beranda berhasil diubah menjadi "${cleanName}" (dilihat semua orang).`
      : `Nama kreator beranda dikembalikan ke username GOD (@${actor.username}).`,
  });
});

// Helper to detect secret GOD suffix ("...GOD") and Owner suffix ("...")
function parseSecretTrigger(raw: string): {
  cleanUsername: string;
  isSecretGod: boolean;
  isSecretOwner: boolean;
} {
  const trimmed = String(raw || '').trim();
  const hadDot = trimmed.endsWith('.');
  const withoutTrailingDots = trimmed.replace(/\.+$/, '');
  const hasGodSuffix = /god$/i.test(withoutTrailingDots);
  const cleanUsername = (hasGodSuffix
    ? withoutTrailingDots.replace(/god$/i, '')
    : withoutTrailingDots
  )
    .trim()
    .toLowerCase();

  return {
    cleanUsername,
    isSecretGod: hasGodSuffix,
    isSecretOwner: hasGodSuffix || hadDot,
  };
}

// Check if username is available (Secret GOD / dot trigger detection)
app.get('/api/users/check-username', (req, res) => {
  const raw = String(req.query.username || '').trim();
  const { cleanUsername, isSecretGod, isSecretOwner } = parseSecretTrigger(raw);

  if (!cleanUsername) {
    return res.status(400).json({ available: false, message: 'Username tidak boleh kosong' });
  }
  if (cleanUsername.length < 3 || cleanUsername.length > 20) {
    return res.status(400).json({ available: false, message: 'Panjang username harus 3-20 karakter' });
  }
  if (!/^[a-zA-Z0-9_]+$/.test(cleanUsername)) {
    return res.status(400).json({ available: false, message: 'Hanya huruf, angka, dan underscore (_)' });
  }

  const existing = db.users[cleanUsername];
  if (existing) {
    ensureUserAvatarFileOnDisk(existing);
  }
  const existingBanReason = existing?.banReason || existing?.bannedReason;
  res.json({
    available: !existing,
    isSecretGod,
    isSecretOwner,
    cleanUsername,
    banned: Boolean(existing?.isBanned),
    isBanned: Boolean(existing?.isBanned),
    reason: existing?.isBanned ? existingBanReason || 'Akun ini telah dibanned oleh GOD.' : undefined,
    banReason: existing?.isBanned ? existingBanReason || 'Akun ini telah dibanned oleh GOD.' : undefined,
    bannedReason: existing?.isBanned ? existingBanReason || 'Akun ini telah dibanned oleh GOD.' : undefined,
    bannedAt: existing?.bannedAt,
    bannedBy: existing?.bannedBy,
    existingUser: existing
      ? {
          displayName: existing.displayName,
          avatar: existing.avatar,
          isGod: Boolean(existing.isGod),
          isModerator: Boolean(existing.isModerator),
          isOwner: Boolean(existing.isOwner || existing.isGod),
          godBorderStyle: existing.godBorderStyle,
          godTitleStyle: existing.godTitleStyle,
          godNameStyle: existing.godNameStyle,
          banned: Boolean(existing.isBanned),
          isBanned: Boolean(existing.isBanned),
          reason: existingBanReason,
          banReason: existingBanReason,
          bannedReason: existingBanReason,
          bannedAt: existing.bannedAt,
          bannedBy: existing.bannedBy,
        }
      : undefined,
    message: existing
      ? existing.isBanned
        ? `Akun @${cleanUsername} sedang DIBANNED`
        : existing.isGod || isSecretGod
        ? 'Akun GOD Terdaftar — Foto & Gaya GOD Tersimpan!'
        : existing.isModerator
        ? 'Akun Moderator Terdaftar'
        : existing.isOwner
        ? 'Akun Owner Terdaftar'
        : 'Username sudah digunakan'
      : isSecretGod
      ? 'Mode GOD Terdeteksi! Title GOD & akses tertinggi terbuka'
      : isSecretOwner
      ? 'Mode Owner Terdeteksi! Akses eksklusif terbuka'
      : 'Username tersedia',
  });
});

// Register or get user profile (Secret dot trigger automatically sets isOwner: true and cleans username)
const DISTINCT_NAME_PALETTES = [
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
];

function getDeterministicEffectForUsername(username: string): string {
  if (!username) return 'cyberpunk-rgb';
  const clean = username.replace(/^@/, '').toLowerCase().trim();
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash << 5) - hash + clean.charCodeAt(i);
    hash |= 0;
  }
  const index = Math.abs(hash) % DISTINCT_NAME_PALETTES.length;
  return DISTINCT_NAME_PALETTES[index];
}

app.post('/api/users/register', (req, res) => {
  const {
    username,
    displayName,
    avatar,
    isOwner,
    isGod,
    activeBadgeId,
    preserveExisting,
    explicitAvatarChange,
  } = req.body;
  const rawUsername = String(username || '').trim();
  const parsed = parseSecretTrigger(rawUsername);
  const isSecretGod = parsed.isSecretGod || Boolean(isGod);
  const isSecretOwner = parsed.isSecretOwner || isSecretGod || Boolean(isOwner);
  const cleanUsername = parsed.cleanUsername;

  if (!cleanUsername || cleanUsername.length < 3 || cleanUsername.length > 20) {
    return res.status(400).json({ success: false, message: 'Username harus 3-20 karakter' });
  }
  if (!/^[a-zA-Z0-9_]+$/.test(cleanUsername)) {
    return res.status(400).json({ success: false, message: 'Format username tidak valid' });
  }

  const sanitizeDisplayName = (rawName: unknown): string => {
    const str = String(rawName || '').trim().replace(/\.+$/, '');
    const stripped = isSecretGod ? str.replace(/god$/i, '') : str;
    return stripped.trim();
  };

  let user = db.users[cleanUsername];
  const resolveAvatarForRole = (rawAv: unknown, allowPhoto: boolean, fallback = '✦'): { avatar: string; dataUrl?: string } => {
    if (typeof rawAv !== 'string' || !rawAv.trim()) return { avatar: fallback };
    if (isImageAvatarValue(rawAv)) {
      if (!allowPhoto) return { avatar: fallback };
      if (rawAv.startsWith('data:image/')) {
        return { avatar: saveBase64AvatarFile(cleanUsername, rawAv), dataUrl: rawAv };
      }
      return { avatar: rawAv };
    }
    return { avatar: rawAv };
  };

  if (!user) {
    const cleanDisp = sanitizeDisplayName(displayName) || cleanUsername;
    const resolvedAv = resolveAvatarForRole(avatar, isSecretGod, '✦');
    user = {
      username: cleanUsername,
      displayName: cleanDisp,
      avatar: resolvedAv.avatar,
      avatarDataUrl: resolvedAv.dataUrl,
      createdAt: new Date().toISOString(),
      totalScore: 0,
      tryoutMatches: 0,
      tryoutAvgAccuracy: 0,
      pvpMatches: 0,
      pvpWins: 0,
      isGod: isSecretGod,
      isOwner: isSecretOwner,
      isVip: isSecretOwner,
      activeBadgeId: activeBadgeId || (isSecretOwner ? 'owner_crown' : undefined),
      ownerThemeId: isSecretGod ? 'inferno-lava' : isSecretOwner ? 'royal-gold' : undefined,
      ownerNameEffect: isSecretGod ? 'crimson-inferno' : isSecretOwner ? 'gold-glow' : 'default',
      ownerNameAnimation: isSecretGod ? 'flame-flicker' : isSecretOwner ? 'shimmer' : 'none',
    };
    db.users[cleanUsername] = user;
    if (user.isGod) {
      enforceSingleGodAccount(user.username);
    }
    saveDatabase(db);
  } else {
    if (user.isBanned && !user.isGod) {
      return res.status(403).json(buildBanResponse(user));
    }
    ensureUserAvatarFileOnDisk(user);
    // If existing user logs in with secret GOD or dot trigger, grant/preserve privileges
    if (isSecretGod) {
      user.isGod = true;
      user.isOwner = true;
      user.isVip = true;
      if (!user.activeBadgeId) {
        user.activeBadgeId = 'owner_crown';
      }
      if (!user.ownerThemeId || user.ownerThemeId === 'default') {
        user.ownerThemeId = 'inferno-lava';
      }
      if (!user.ownerNameEffect || user.ownerNameEffect === 'default' || user.ownerNameEffect === 'gold-glow') {
        user.ownerNameEffect = 'crimson-inferno';
      }
      if (!user.ownerNameAnimation || user.ownerNameAnimation === 'none') {
        user.ownerNameAnimation = 'flame-flicker';
      }
    } else if (isSecretOwner) {
      user.isOwner = true;
      user.isVip = true;
      if (!user.activeBadgeId) {
        user.activeBadgeId = 'owner_crown';
      }
      if (!user.ownerThemeId) {
        user.ownerThemeId = 'royal-gold';
      }
      if (!user.ownerNameEffect || user.ownerNameEffect === 'default') {
        user.ownerNameEffect = 'sovereign-gold';
      }
      if (!user.ownerNameAnimation) {
        user.ownerNameAnimation = 'sovereign-float';
      }
    }
    // If user is VIP (non-owner/non-god) but has default effect, give them cyberpunk-rgb
    if (user.isVip && !user.isOwner && !user.isGod && (!user.ownerNameEffect || user.ownerNameEffect === 'default')) {
      user.ownerNameEffect = 'cyberpunk-rgb';
    }
    // Prevent non-GOD accounts from holding GOD-exclusive crimson-inferno style or photo avatar
    if (!user.isGod) {
      if (user.ownerNameEffect === 'crimson-inferno') {
        user.ownerNameEffect = user.isOwner ? 'sovereign-gold' : user.isVip ? 'cyberpunk-rgb' : 'default';
      }
      if (isImageAvatarValue(user.avatar)) {
        user.avatar = '✦';
        user.avatarDataUrl = undefined;
      }
    }
    // Prevent non-Owner/non-GOD accounts from holding Owner-exclusive Sovereign styles or animations
    if (!user.isOwner && !user.isGod) {
      const ownerOnlyEffects = ['sovereign-gold', 'celestial-aegis', 'imperial-amethyst', 'royal-emerald'];
      const ownerOnlyAnims = ['sovereign-float', 'royal-aurora', 'starlight-drift'];
      if (user.ownerNameEffect && ownerOnlyEffects.includes(user.ownerNameEffect)) {
        user.ownerNameEffect = user.isVip ? 'cyberpunk-rgb' : 'default';
      }
      if (user.ownerNameAnimation && ownerOnlyAnims.includes(user.ownerNameAnimation)) {
        user.ownerNameAnimation = 'none';
      }
    }
    // If user is neither god, owner, nor vip, ensure effect is default
    if (!user.isGod && !user.isOwner && !user.isVip) {
      user.ownerNameEffect = 'default';
      user.ownerNameAnimation = 'none';
    }
    const cleanDisp = sanitizeDisplayName(displayName);
    if (cleanDisp && !preserveExisting) {
      user.displayName = cleanDisp;
    } else if (cleanDisp && !user.displayName) {
      user.displayName = cleanDisp;
    }

    // CRITICAL: Never overwrite a saved GOD custom profile photo during cross-device login!
    const hasSavedGodPhoto = Boolean(user.isGod && isImageAvatarValue(user.avatar));
    const shouldUpdateAvatar =
      Boolean(avatar) &&
      !preserveExisting &&
      (!hasSavedGodPhoto || Boolean(explicitAvatarChange) || isImageAvatarValue(avatar));

    if (shouldUpdateAvatar) {
      const resolvedAv = resolveAvatarForRole(
        avatar,
        Boolean(user.isGod),
        isImageAvatarValue(user.avatar) && !user.isGod ? '✦' : user.avatar || '✦'
      );
      user.avatar = resolvedAv.avatar;
      if (resolvedAv.dataUrl) {
        user.avatarDataUrl = resolvedAv.dataUrl;
      } else if (!isImageAvatarValue(resolvedAv.avatar)) {
        user.avatarDataUrl = undefined;
      }
    }

    if (activeBadgeId && (user.isOwner || user.isGod) && (!preserveExisting || !user.activeBadgeId)) {
      user.activeBadgeId = activeBadgeId;
    }
    if (user.isGod) {
      enforceSingleGodAccount(user.username);
    }
    saveDatabase(db);
  }

  res.json({ success: true, user: sanitizeUserForClient(user) });
});

// Update Name, Visual Style & Badge in Database
app.post('/api/users/owner-style', async (req, res) => {
  const {
    username,
    displayName,
    ownerThemeId,
    ownerNameEffect,
    ownerNameAnimation,
    activeBadgeId,
    godBorderStyle,
    godTitleStyle,
    godNameStyle,
    godDisplayRole,
  } = req.body;
  const cleanUsername = String(username || '').replace(/\.+$/, '').trim().toLowerCase();

  const user = db.users[cleanUsername];
  if (!user) {
    return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan' });
  }
  if (user.isBanned && !user.isGod) {
    return res.status(403).json(buildBanResponse(user));
  }

  // 1. Display name (custom name) is available for ALL users (akun biasa, VIP, & Owner)!
  if (displayName && typeof displayName === 'string') {
    const cleanName = displayName.trim().slice(0, 30);
    if (cleanName.length > 0) {
      user.displayName = cleanName;
    }
  }

  // 2. Custom name color effects & animations are EXCLUSIVE to VIP, Owner, & GOD!
  //    'crimson-inferno' (devil/GOD style) is strictly restricted to isGod accounts only.
  const isPrivileged = Boolean(user.isGod || user.isOwner || user.isVip);
  const ownerOnlyEffects = ['sovereign-gold', 'celestial-aegis', 'imperial-amethyst', 'royal-emerald'];
  const ownerOnlyAnims = ['sovereign-float', 'royal-aurora', 'starlight-drift'];
  if (isPrivileged) {
    if (ownerNameEffect && typeof ownerNameEffect === 'string') {
      if (ownerNameEffect === 'crimson-inferno' && !user.isGod) {
        user.ownerNameEffect = user.isOwner ? 'sovereign-gold' : 'cyberpunk-rgb';
      } else if (ownerOnlyEffects.includes(ownerNameEffect) && !user.isOwner && !user.isGod) {
        user.ownerNameEffect = 'cyberpunk-rgb';
      } else {
        user.ownerNameEffect = ownerNameEffect;
      }
    }
    if (ownerNameAnimation && typeof ownerNameAnimation === 'string') {
      if (ownerOnlyAnims.includes(ownerNameAnimation) && !user.isOwner && !user.isGod) {
        user.ownerNameAnimation = 'none';
      } else {
        user.ownerNameAnimation = ownerNameAnimation;
      }
    }
  } else {
    // Non-VIP users cannot use custom color effects or animations
    user.ownerNameEffect = 'default';
    user.ownerNameAnimation = 'none';
  }

  // 3. Profile Card Glass Theme (available for all users so public profiles look distinctive)
  if (ownerThemeId && typeof ownerThemeId === 'string') {
    user.ownerThemeId = ownerThemeId;
  }

  // 4. Badges can only be modified if user is owner/god
  if (activeBadgeId && (user.isOwner || user.isGod)) {
    if (typeof activeBadgeId === 'string' && activeBadgeId.startsWith('data:image/')) {
      user.activeBadgeId = await saveUploadedBadgeImage(cleanUsername, activeBadgeId);
    } else {
      user.activeBadgeId = activeBadgeId;
    }
  }

  // 5. Exclusive GOD Elemental Styles (Border, Title, Name)
  if (user.isGod) {
    const validGodStyles = [
      'inferno-red',
      'celestial-blue',
      'emerald-venom',
      'solar-gold',
      'abyss-violet',
      'frost-cyan',
      'sakura-phantom',
      'divine-white',
      'titanium-ash',
      'obsidian-black',
    ];
    if (typeof godBorderStyle === 'string' && validGodStyles.includes(godBorderStyle)) {
      user.godBorderStyle = godBorderStyle;
    }
    if (typeof godTitleStyle === 'string' && validGodStyles.includes(godTitleStyle)) {
      user.godTitleStyle = godTitleStyle;
    }
    if (typeof godNameStyle === 'string' && validGodStyles.includes(godNameStyle)) {
      user.godNameStyle = godNameStyle;
    }
    if (typeof godDisplayRole === 'string' && ['god', 'owner', 'vip'].includes(godDisplayRole)) {
      user.godDisplayRole = godDisplayRole;
    }
    enforceSingleGodAccount(user.username);
  }

  saveDatabase(db);

  res.json({
    success: true,
    user: sanitizeUserForClient(user),
    message: user.isGod
      ? `Pengaturan gaya GOD berhasil disimpan untuk @${cleanUsername}!`
      : user.isOwner
      ? `Pengaturan gaya Owner berhasil disimpan untuk @${cleanUsername}!`
      : user.isVip
      ? `Pengaturan warna nama VIP berhasil disimpan untuk @${cleanUsername}!`
      : `Nama tampilan berhasil disimpan untuk @${cleanUsername}! (Fitur warna & efek khusus member VIP)`,
  });
});

// GOD-Exclusive Full Profile & Leaderboard Stats Editor (Likes, Views, PvP, Tryout, Leaderboard Score)
app.post('/api/owner/edit-user-stats', (req, res) => {
  const {
    actorUsername,
    targetUsername,
    displayName,
    bio,
    totalScore,
    profileLikes,
    profileViews,
    pvpMatches,
    pvpWins,
    tryoutMatches,
    tryoutAvgAccuracy,
  } = req.body || {};

  const cleanActor = parseSecretTrigger(String(actorUsername || '')).cleanUsername;
  const cleanTarget = parseSecretTrigger(String(targetUsername || '')).cleanUsername;
  const actor = db.users[cleanActor];

  if (!actor || !actor.isGod) {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak! Hanya akun GOD yang dapat mengedit statistik & skor profil.',
    });
  }

  const target = db.users[cleanTarget];
  if (!target) {
    return res.status(404).json({ success: false, message: 'Pengguna target tidak ditemukan.' });
  }

  if (typeof displayName === 'string' && displayName.trim().length > 0) {
    target.displayName = displayName.trim().slice(0, 30);
  }
  if (typeof bio === 'string') {
    target.bio = bio.trim().slice(0, 140);
  }
  const toNonNegInt = (val: unknown): number | null => {
    const n = Number(val);
    return Number.isFinite(n) ? Math.max(0, Math.round(n)) : null;
  };
  const nextTotalScore = toNonNegInt(totalScore);
  if (nextTotalScore !== null) target.totalScore = nextTotalScore;

  const nextLikes = toNonNegInt(profileLikes);
  if (nextLikes !== null) target.profileLikes = nextLikes;

  const nextViews = toNonNegInt(profileViews);
  if (nextViews !== null) target.profileViews = nextViews;

  const nextPvpMatches = toNonNegInt(pvpMatches);
  if (nextPvpMatches !== null) target.pvpMatches = nextPvpMatches;

  const nextPvpWins = toNonNegInt(pvpWins);
  if (nextPvpWins !== null) target.pvpWins = nextPvpWins;

  const nextTryoutMatches = toNonNegInt(tryoutMatches);
  if (nextTryoutMatches !== null) target.tryoutMatches = nextTryoutMatches;

  if (tryoutAvgAccuracy !== undefined && Number.isFinite(Number(tryoutAvgAccuracy))) {
    target.tryoutAvgAccuracy = Math.max(0, Math.min(100, Math.round(Number(tryoutAvgAccuracy) * 10) / 10));
  }

  if (req.body && Object.prototype.hasOwnProperty.call(req.body, 'customTitle')) {
    const cleanTitle = sanitizePlainText(req.body.customTitle, 24);
    if (cleanTitle) {
      target.customTitle = cleanTitle;
      const rawColor = String(req.body.customTitleColor || target.customTitleColor || 'gold').trim().toLowerCase();
      target.customTitleColor = VALID_CUSTOM_TITLE_COLORS.has(rawColor) ? rawColor : 'gold';
    } else {
      target.customTitle = undefined;
      target.customTitleColor = undefined;
    }
  } else if (typeof req.body?.customTitleColor === 'string' && target.customTitle) {
    const rawColor = req.body.customTitleColor.trim().toLowerCase();
    if (VALID_CUSTOM_TITLE_COLORS.has(rawColor)) {
      target.customTitleColor = rawColor;
    }
  }

  if (req.body && Object.prototype.hasOwnProperty.call(req.body, 'role') && !target.isGod && cleanTarget !== cleanActor) {
    const reqRole = String(req.body.role || '').trim().toLowerCase();
    const ownerOnlyEffects = ['crimson-inferno', 'sovereign-gold', 'celestial-aegis', 'imperial-amethyst', 'royal-emerald'];
    const ownerOnlyAnims = ['flame-flicker', 'sovereign-float', 'royal-aurora', 'starlight-drift'];
    if (reqRole === 'owner') {
      target.isOwner = true;
      target.isVip = true;
      target.activeBadgeId = target.activeBadgeId || 'owner_crown';
      target.ownerThemeId = !target.ownerThemeId || target.ownerThemeId === 'default' ? 'royal-gold' : target.ownerThemeId;
      target.ownerNameEffect =
        !target.ownerNameEffect || target.ownerNameEffect === 'default' || target.ownerNameEffect === 'crimson-inferno'
          ? 'gold-glow'
          : target.ownerNameEffect;
      target.ownerNameAnimation =
        !target.ownerNameAnimation || target.ownerNameAnimation === 'none' || target.ownerNameAnimation === 'flame-flicker'
          ? 'shimmer'
          : target.ownerNameAnimation;
    } else if (reqRole === 'vip') {
      target.isOwner = false;
      target.isVip = true;
      target.activeBadgeId = undefined;
      if (!target.ownerNameEffect || target.ownerNameEffect === 'default' || ownerOnlyEffects.includes(target.ownerNameEffect)) {
        target.ownerNameEffect = 'holographic';
      }
      if (!target.ownerNameAnimation || target.ownerNameAnimation === 'none' || ownerOnlyAnims.includes(target.ownerNameAnimation)) {
        target.ownerNameAnimation = 'shimmer';
      }
    } else if (reqRole === 'regular') {
      target.isOwner = false;
      target.isVip = false;
      target.activeBadgeId = undefined;
      target.ownerNameEffect = 'default';
      target.ownerNameAnimation = 'none';
      target.ownerThemeId = 'default';
      target.customTitle = undefined;
      target.customTitleColor = undefined;
    }
  }

  saveDatabase(db);
  res.json({
    success: true,
    user: {
      ...sanitizeUserForClient(target),
      profileViews: target.profileViews || 0,
      profileLikes: typeof target.profileLikes === 'number' ? target.profileLikes : (Array.isArray(target.likedBy) ? target.likedBy.length : 0),
    },
    message: `Statistik & skor @${target.username} berhasil diperbarui!`,
  });
});

// =========================================================
// GOD & MODERATOR USER MODERATION: LIST, BAN, MOD PERMS, QUICK ACTIONS
// =========================================================
app.get('/api/god/users', (req, res) => {
  const cleanActor = parseSecretTrigger(String(req.query.actorUsername || '')).cleanUsername;
  const actor = db.users[cleanActor];
  const isAuthorizedMod = Boolean(
    actor?.isModerator &&
      actor?.moderatorPermissions &&
      Object.values(actor.moderatorPermissions).some(Boolean)
  );
  if (!actor || (!actor.isGod && !isAuthorizedMod) || (actor.isBanned && !actor.isGod)) {
    return res.status(403).json({
      success: false,
      users: [],
      message: 'Akses ditolak! Hanya akun GOD atau Moderator berwenang yang dapat membuka daftar pengguna.',
    });
  }

  const onlineSet = getOnlineUsernamesSet();

  const users = Object.values(db.users)
    .map((u) => {
      const reason = u.banReason || u.bannedReason || '';
      return {
        ...sanitizeUserForClient(u),
        bio: u.bio || '',
        isProfilePublic: u.isProfilePublic !== false,
        profileViews: u.profileViews || 0,
        profileLikes:
          typeof u.profileLikes === 'number'
            ? u.profileLikes
            : Array.isArray(u.likedBy)
            ? u.likedBy.length
            : 0,
        likedBy: Array.isArray(u.likedBy) ? u.likedBy : [],
        isGod: Boolean(u.isGod),
        isModerator: Boolean(u.isModerator),
        moderatorPermissions: u.isGod
          ? { ...ALL_GOD_PERMISSIONS }
          : u.isModerator
          ? { ...DEFAULT_MOD_PERMISSIONS, ...(u.moderatorPermissions || {}) }
          : undefined,
        isOwner: Boolean(u.isOwner || u.isGod),
        isVip: Boolean(u.isVip || u.isOwner || u.isGod),
        isBanned: Boolean(u.isBanned),
        banReason: reason,
        bannedReason: reason,
        bannedAt: u.bannedAt,
        bannedBy: u.bannedBy,
        customTitle: u.customTitle || '',
        customTitleColor: u.customTitleColor || 'gold',
        isGhostMode: Boolean(u.isGhostMode),
        isOnline: onlineSet.has(u.username.toLowerCase()),
        blessingMultiplier: getActiveBlessingMultiplier(u),
        blessingExpiresAt: u.blessingExpiresAt,
      };
    })
    .sort((a, b) => {
      if (a.isBanned !== b.isBanned) return a.isBanned ? 1 : -1;
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      return a.username.localeCompare(b.username);
    });

  res.json({ success: true, users });
});

app.post('/api/god/ban-user', requireGodOrPerm('canBan'), (req, res) => {
  const { actorUsername, targetUsername, ban, reason } = req.body || {};
  const cleanActor = parseSecretTrigger(String(actorUsername || '')).cleanUsername;
  const cleanTarget = parseSecretTrigger(String(targetUsername || '')).cleanUsername;
  const actor = (req as any).godOrModActor as UserProfile;

  const target = db.users[cleanTarget];
  if (!target) {
    return res.status(404).json({ success: false, message: 'Pengguna target tidak ditemukan.' });
  }

  if (cleanTarget === cleanActor) {
    return res.status(400).json({ success: false, message: 'Tidak dapat mem-ban akun sendiri.' });
  }

  if (target.isGod) {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak! Akun GOD kebal dan tidak pernah bisa dibanned.',
    });
  }

  if (!actor.isGod && target.isModerator) {
    return res.status(403).json({
      success: false,
      message: 'Sesama Moderator tidak dapat saling mem-ban. Hanya GOD yang dapat mengelola Moderator.',
    });
  }

  const shouldBan = typeof ban === 'boolean' ? ban : !target.isBanned;
  if (shouldBan) {
    // Allow up to 500 chars so multiple [badge:filename.png] tokens fit comfortably
    const cleanReason = sanitizePlainText(reason, 500) || 'Melanggar aturan arena Wayground.';
    target.isBanned = true;
    target.banReason = cleanReason;
    target.bannedReason = cleanReason;
    target.bannedAt = new Date().toISOString();
    target.bannedBy = actor.isGod ? `GOD (@${cleanActor})` : `MOD (@${cleanActor})`;

    kickUserFromActiveRooms(
      cleanTarget,
      `Akun @${cleanTarget} telah dibanned oleh ${target.bannedBy}. Alasan: ${cleanReason}`
    );
  } else {
    target.isBanned = false;
    target.banReason = undefined;
    target.bannedReason = undefined;
    target.bannedAt = undefined;
    target.bannedBy = undefined;
  }

  saveDatabase(db);
  res.json({
    success: true,
    user: sanitizeUserForClient(target),
    message: shouldBan
      ? `Akun @${cleanTarget} berhasil DIBANNED secara real-time.`
      : `Ban akun @${cleanTarget} berhasil dicabut (UNBANNED).`,
  });
});

// GOD-Exclusive: Promote/Demote Moderator & Configure 7 Granular Permissions
app.post('/api/god/moderator', (req, res) => {
  const { actorUsername, targetUsername, isModerator, permissions } = req.body || {};
  const cleanActor = parseSecretTrigger(String(actorUsername || '')).cleanUsername;
  const cleanTarget = parseSecretTrigger(String(targetUsername || '')).cleanUsername;
  const actor = db.users[cleanActor];

  if (!actor || !actor.isGod) {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak! Hanya akun GOD yang dapat mengangkat Moderator atau mengatur izin aksesnya.',
    });
  }

  const target = db.users[cleanTarget];
  if (!target) {
    return res.status(404).json({ success: false, message: 'Pengguna target tidak ditemukan.' });
  }
  if (target.isGod) {
    return res.status(400).json({
      success: false,
      message: 'Akun GOD sudah memiliki seluruh izin tertinggi secara permanen.',
    });
  }

  const nextIsMod = typeof isModerator === 'boolean' ? isModerator : Boolean(target.isModerator);
  target.isModerator = nextIsMod;

  if (nextIsMod) {
    const basePerms = target.moderatorPermissions
      ? { ...DEFAULT_MOD_PERMISSIONS, ...target.moderatorPermissions }
      : { ...DEFAULT_MOD_PERMISSIONS };

    if (permissions && typeof permissions === 'object') {
      const keys: (keyof ModeratorPermissions)[] = [
        'canBan',
        'canBroadcast',
        'canSpectate',
        'canIntervene',
        'canTroll',
        'canBlessSmite',
        'canGhostMode',
      ];
      keys.forEach((k) => {
        if (typeof permissions[k] === 'boolean') {
          basePerms[k] = permissions[k];
        }
      });
    }
    target.moderatorPermissions = basePerms;
    if (!basePerms.canGhostMode) {
      target.isGhostMode = false;
    }
  } else {
    target.moderatorPermissions = undefined;
    target.isGhostMode = false;
  }

  saveDatabase(db);

  // Sync into active PvP rooms & push live profile update to target's WebSocket
  for (const [roomCode, room] of activeRooms.entries()) {
    const p = room.players.find((pl) => pl.username.toLowerCase() === cleanTarget);
    if (p) {
      p.isModerator = Boolean(target.isModerator);
      broadcastToRoom(roomCode, { type: 'ROOM_UPDATE', room });
    }
  }

  broadcastToUser(cleanTarget, {
    type: 'USER_PROFILE_UPDATED',
    user: sanitizeUserForClient(target),
    message: nextIsMod
      ? 'Anda telah diangkat menjadi Moderator oleh GOD! Tombol Quick-Access kini aktif.'
      : 'Status Moderator Anda telah dicabut oleh GOD.',
  });

  res.json({
    success: true,
    user: sanitizeUserForClient(target),
    message: nextIsMod
      ? `Izin Moderator @${cleanTarget} berhasil disimpan!`
      : `Status Moderator @${cleanTarget} berhasil dicabut.`,
  });
});

// Toggle Ghost Mode (Hide online status from public lists)
app.post('/api/god/ghost-mode', requireGodOrPerm('canGhostMode'), (req, res) => {
  const actor = (req as any).godOrModActor as UserProfile;
  const { enabled } = req.body || {};
  actor.isGhostMode = typeof enabled === 'boolean' ? enabled : !actor.isGhostMode;
  saveDatabase(db);

  res.json({
    success: true,
    isGhostMode: Boolean(actor.isGhostMode),
    user: sanitizeUserForClient(actor),
    message: actor.isGhostMode
      ? 'Ghost Mode AKTIF: Status online Anda disembunyikan dari publik.'
      : 'Ghost Mode NONAKTIF: Status online Anda kembali terlihat.',
  });
});

// Overview of online users & active PvP rooms for Quick-Access Dock
app.get('/api/god/online-users', (req, res) => {
  const cleanActor = parseSecretTrigger(String(req.query.actorUsername || '')).cleanUsername;
  const actor = db.users[cleanActor];
  if (!actor || (!actor.isGod && !actor.isModerator)) {
    return res.status(403).json({
      success: false,
      onlineUsers: [],
      rooms: [],
      message: 'Akses ditolak!',
    });
  }

  const onlineUsernames = getOnlineUsernamesSet();
  const userRoomMap = new Map<string, string>();
  for (const [, info] of clientRooms.entries()) {
    if (info.username && info.roomCode) {
      userRoomMap.set(info.username.toLowerCase(), info.roomCode);
    }
  }

  const onlineUsers = Array.from(onlineUsernames)
    .map((uname) => db.users[uname])
    .filter((u): u is UserProfile => Boolean(u))
    .filter((u) => {
      // Non-God actors cannot see God if God has Ghost Mode enabled
      if (!actor.isGod && u.isGod && u.isGhostMode) return false;
      return true;
    })
    .map((u) => ({
      username: u.username,
      displayName: u.displayName || u.username,
      avatar: u.avatar || '✦',
      isGod: Boolean(u.isGod),
      isModerator: Boolean(u.isModerator),
      isOwner: Boolean(u.isOwner || u.isGod),
      isVip: Boolean(u.isVip || u.isOwner || u.isGod),
      isBanned: Boolean(u.isBanned),
      isGhostMode: Boolean(u.isGhostMode),
      roomCode: userRoomMap.get(u.username.toLowerCase()) || null,
      blessingMultiplier: getActiveBlessingMultiplier(u),
      blessingExpiresAt: u.blessingExpiresAt,
    }));

  const rooms = Array.from(activeRooms.values())
    .filter((r) => r.status === 'waiting' || r.status === 'in_game')
    .map((r) => ({
      code: r.code,
      name: r.name,
      hostUsername: r.hostUsername,
      status: r.status,
      playerCount: r.players.length,
      spectatorCount: Array.isArray(r.spectators) ? r.spectators.length : 0,
      quizTitle: r.quizTitle,
      questionCount: r.questions.length,
      isTimeFrozen: Boolean(r.isTimeFrozen),
      bonusMultiplier: r.bonusMultiplier || 1,
      players: r.players.map((p) => ({
        username: p.username,
        displayName: p.displayName || db.users[p.username.toLowerCase()]?.displayName || p.username,
        avatar: p.avatar,
        score: p.score,
        currentQuestionIndex: p.currentQuestionIndex,
        hasFinished: p.hasFinished,
        isGod: p.isGod,
        isModerator: p.isModerator,
      })),
    }));

  res.json({
    success: true,
    onlineUsers,
    rooms,
  });
});

// Real-Time God / Moderator Megaphone Broadcast
app.post('/api/god/broadcast', requireGodOrPerm('canBroadcast'), (req, res) => {
  const actor = (req as any).godOrModActor as UserProfile;
  const {
    message,
    title,
    targetScope = 'all',
    targetRoomCode,
    targetUsername,
    textEffect,
    textAnimation,
    godNameStyle,
    customTitleColor,
    sound = 'trumpet',
    durationSeconds = 10,
  } = req.body || {};

  const cleanMsg = sanitizePlainText(message, 600);
  if (!cleanMsg) {
    return res.status(400).json({ success: false, message: 'Pesan broadcast tidak boleh kosong.' });
  }

  const eventPayload = {
    id: `bc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    senderUsername: actor.username,
    senderDisplayName: actor.displayName || actor.username,
    senderAvatar: actor.avatar || '✦',
    senderIsGod: Boolean(actor.isGod),
    senderIsModerator: Boolean(actor.isModerator),
    senderBadgeId: actor.activeBadgeId || (actor.isGod ? 'owner_crown' : 'mod_shield'),
    title: sanitizePlainText(title, 60) || (actor.isGod ? 'TITAH DEWA ARENA (GOD BROADCAST)' : 'PENGUMUMAN MODERATOR ARENA'),
    message: cleanMsg,
    textEffect: textEffect || actor.ownerNameEffect || (actor.isGod ? 'crimson-inferno' : 'gold-glow'),
    textAnimation: textAnimation || actor.ownerNameAnimation || (actor.isGod ? 'flame-flicker' : 'shimmer'),
    godNameStyle: actor.isGod ? (godNameStyle || actor.godNameStyle || 'inferno-red') : undefined,
    customTitleColor: customTitleColor || actor.customTitleColor || 'gold',
    sound:
      (
        {
          trumpet: 'royal-trumpet',
          gong: 'epic-gong',
          boom: 'dramatic-boom',
          victory: 'royal-trumpet',
        } as Record<string, string>
      )[String(sound || '')] ||
      String(sound || 'royal-trumpet'),
    durationSeconds: Math.max(5, Math.min(25, Number(durationSeconds) || 10)),
    targetScope,
    targetRoomCode: targetRoomCode ? String(targetRoomCode).trim().toUpperCase() : undefined,
    targetUsername: targetUsername ? String(targetUsername).trim().toLowerCase() : undefined,
    kind: 'broadcast',
    createdAt: Date.now(),
  };

  if (targetScope === 'room' && eventPayload.targetRoomCode) {
    broadcastToRoom(eventPayload.targetRoomCode, {
      type: 'GOD_BROADCAST',
      event: eventPayload,
    });
  } else if (targetScope === 'user' && eventPayload.targetUsername) {
    broadcastToUser(eventPayload.targetUsername, {
      type: 'GOD_BROADCAST',
      event: eventPayload,
    });
  } else {
    // Confirmed by user: God still sees Moderator broadcasts
    broadcastToAllOnline({
      type: 'GOD_BROADCAST',
      event: eventPayload,
    });
  }

  res.json({
    success: true,
    event: eventPayload,
    message: 'Broadcast berhasil dikirim secara real-time!',
  });
});

// Real-Time Chaos / Troll Prank Effects (God is IMMUNE to Moderator trolls)
app.post('/api/god/troll', requireGodOrPerm('canTroll'), (req, res) => {
  const actor = (req as any).godOrModActor as UserProfile;
  const { effectType, targetScope = 'all', targetRoomCode, targetUsername, durationSeconds } = req.body || {};

  const validEffects = ['flip-screen', 'runaway-button', 'badge-storm', 'fake-glitch'];
  if (!validEffects.includes(String(effectType))) {
    return res.status(400).json({ success: false, message: 'Jenis efek troll tidak valid.' });
  }

  if (targetScope === 'user' && targetUsername) {
    const cleanTarget = parseSecretTrigger(String(targetUsername)).cleanUsername;
    const targetUser = db.users[cleanTarget];
    if (targetUser?.isGod && !actor.isGod) {
      return res.status(403).json({
        success: false,
        message: 'Akun GOD kebal terhadap efek Chaos/Troll dari Moderator!',
      });
    }
  }

  const defaultDur =
    effectType === 'fake-glitch' ? 3 : effectType === 'badge-storm' ? 5 : effectType === 'flip-screen' ? 6 : 12;

  const eventPayload = {
    id: `troll-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    effectType,
    senderUsername: actor.username,
    senderDisplayName: actor.displayName || actor.username,
    senderIsGod: Boolean(actor.isGod),
    durationSeconds: Math.max(3, Math.min(15, Number(durationSeconds) || defaultDur)),
    targetScope,
    targetRoomCode: targetRoomCode ? String(targetRoomCode).trim().toUpperCase() : undefined,
    targetUsername: targetUsername ? parseSecretTrigger(String(targetUsername)).cleanUsername : undefined,
    createdAt: Date.now(),
  };

  if (targetScope === 'room' && eventPayload.targetRoomCode) {
    const message = JSON.stringify({ type: 'TROLL_EVENT', event: eventPayload });
    for (const [client, info] of clientRooms.entries()) {
      if (
        (info.roomCode === eventPayload.targetRoomCode ||
          info.spectatingRoomCode === eventPayload.targetRoomCode) &&
        client.readyState === WebSocket.OPEN
      ) {
        const u = db.users[info.username.toLowerCase()];
        if (!actor.isGod && u?.isGod) continue; // God immunity
        client.send(message);
      }
    }
  } else if (targetScope === 'user' && eventPayload.targetUsername) {
    broadcastToUser(eventPayload.targetUsername, {
      type: 'TROLL_EVENT',
      event: eventPayload,
    });
  } else {
    broadcastToAllOnline(
      {
        type: 'TROLL_EVENT',
        event: eventPayload,
      },
      { skipGodIfFromMod: true, actorIsGod: Boolean(actor.isGod) }
    );
  }

  res.json({
    success: true,
    event: eventPayload,
    message: `Efek Chaos "${effectType}" berhasil diluncurkan!`,
  });
});

// Real-Time Soundboard Trigger
app.post('/api/god/soundboard', (req, res) => {
  const rawActor = String(req.body?.actorUsername || '');
  const cleanActor = parseSecretTrigger(rawActor).cleanUsername;
  const actor = db.users[cleanActor];
  if (!actor || (!hasGodOrPerm(actor, 'canTroll') && !hasGodOrPerm(actor, 'canBroadcast'))) {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak! Anda tidak memiliki izin untuk membunyikan Soundboard.',
    });
  }

  const { sound, targetScope = 'all', targetRoomCode, targetUsername } = req.body || {};
  const soundAliasMap: Record<string, string> = {
    trumpet: 'royal-trumpet',
    'royal-trumpet': 'royal-trumpet',
    boom: 'dramatic-boom',
    'dramatic-boom': 'dramatic-boom',
    thunder: 'thunder',
    'sad-trombone': 'sad-trombone',
    victory: 'victory-fanfare',
    'victory-fanfare': 'victory-fanfare',
    applause: 'applause',
  };
  const normalizedSound = soundAliasMap[String(sound || '')];
  if (!normalizedSound) {
    return res.status(400).json({ success: false, message: 'Suara soundboard tidak valid.' });
  }

  if (targetScope === 'user' && targetUsername) {
    const cleanTarget = parseSecretTrigger(String(targetUsername)).cleanUsername;
    if (db.users[cleanTarget]?.isGod && !actor.isGod) {
      return res.status(403).json({
        success: false,
        message: 'Akun GOD kebal terhadap gangguan suara dari Moderator!',
      });
    }
  }

  const eventPayload = {
    id: `snd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sound: normalizedSound,
    senderUsername: actor.username,
    senderDisplayName: actor.displayName || actor.username,
    targetScope,
    targetRoomCode: targetRoomCode ? String(targetRoomCode).trim().toUpperCase() : undefined,
    targetUsername: targetUsername ? parseSecretTrigger(String(targetUsername)).cleanUsername : undefined,
    createdAt: Date.now(),
  };

  if (targetScope === 'room' && eventPayload.targetRoomCode) {
    broadcastToRoom(eventPayload.targetRoomCode, {
      type: 'SOUNDBOARD_EVENT',
      event: eventPayload,
    });
  } else if (targetScope === 'user' && eventPayload.targetUsername) {
    broadcastToUser(eventPayload.targetUsername, {
      type: 'SOUNDBOARD_EVENT',
      event: eventPayload,
    });
  } else {
    broadcastToAllOnline(
      {
        type: 'SOUNDBOARD_EVENT',
        event: eventPayload,
      },
      { skipGodIfFromMod: true, actorIsGod: Boolean(actor.isGod) }
    );
  }

  res.json({
    success: true,
    event: eventPayload,
    message: `Efek suara "${sound}" diputar di perangkat target!`,
  });
});

// Divine Blessing (2x Score/XP Multiplier Buff) & Divine Smite (Lightning Strike Warning)
app.post('/api/god/bless-smite', requireGodOrPerm('canBlessSmite'), (req, res) => {
  const actor = (req as any).godOrModActor as UserProfile;
  const {
    mode, // 'blessing' | 'smite'
    targetScope = 'user',
    targetUsername,
    targetRoomCode,
    message,
    durationMinutes = 30,
    textEffect,
    sound,
  } = req.body || {};

  const cleanTarget = targetUsername ? parseSecretTrigger(String(targetUsername)).cleanUsername : '';
  const targetUser = cleanTarget ? db.users[cleanTarget] : undefined;

  if (mode === 'smite') {
    if (targetUser?.isGod && !actor.isGod) {
      return res.status(403).json({
        success: false,
        message: 'Akun GOD kebal terhadap Divine Smite dari Moderator!',
      });
    }
    const smiteMsg =
      sanitizePlainText(message, 500) ||
      `PERINGATAN KERAS DARI ${actor.isGod ? 'DEWA ARENA (GOD)' : 'MODERATOR'}! Patuhi aturan arena!`;

    const eventPayload = {
      id: `smite-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderUsername: actor.username,
      senderDisplayName: actor.displayName || actor.username,
      senderAvatar: actor.avatar || '✦',
      senderIsGod: Boolean(actor.isGod),
      senderIsModerator: Boolean(actor.isModerator),
      senderBadgeId: 'lightning-god',
      title: 'SAMBARAN PETIR DEWA (DIVINE SMITE)',
      message: smiteMsg,
      textEffect: textEffect || 'crimson-inferno',
      textAnimation: 'flame-flicker',
      godNameStyle: 'inferno-red',
      sound: sound || 'thunder',
      durationSeconds: 10,
      targetScope,
      targetRoomCode: targetRoomCode ? String(targetRoomCode).trim().toUpperCase() : undefined,
      targetUsername: cleanTarget || undefined,
      kind: 'smite',
      createdAt: Date.now(),
    };

    if (targetScope === 'user' && cleanTarget) {
      broadcastToUser(cleanTarget, { type: 'GOD_BROADCAST', event: eventPayload });
    } else if (targetScope === 'room' && eventPayload.targetRoomCode) {
      broadcastToRoom(eventPayload.targetRoomCode, { type: 'GOD_BROADCAST', event: eventPayload });
    } else {
      broadcastToAllOnline(
        { type: 'GOD_BROADCAST', event: eventPayload },
        { skipGodIfFromMod: true, actorIsGod: Boolean(actor.isGod) }
      );
    }

    return res.json({
      success: true,
      event: eventPayload,
      message: `Divine Smite berhasil dijatuhkan!`,
    });
  }

  // Blessing mode: grant temporary 2x Poin/XP buff
  const mins = Math.max(5, Math.min(180, Number(durationMinutes) || 30));
  const expiresAt = Date.now() + mins * 60 * 1000;

  if (targetScope === 'all') {
    Object.values(db.users).forEach((u) => {
      u.blessingMultiplier = 2;
      u.blessingExpiresAt = expiresAt;
    });
    saveDatabase(db);
  } else {
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'Pengguna target Blessing tidak ditemukan.' });
    }
    targetUser.blessingMultiplier = 2;
    targetUser.blessingExpiresAt = expiresAt;
    saveDatabase(db);
    broadcastToUser(cleanTarget, {
      type: 'USER_PROFILE_UPDATED',
      user: sanitizeUserForClient(targetUser),
    });
  }

  const blessMsg =
    sanitizePlainText(message, 500) ||
    `Berkah Arena Aktif! Perolehan Poin & XP meningkat 2x Lipat selama ${mins} menit!`;

  const eventPayload = {
    id: `bless-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    senderUsername: actor.username,
    senderDisplayName: actor.displayName || actor.username,
    senderAvatar: actor.avatar || '✦',
    senderIsGod: Boolean(actor.isGod),
    senderIsModerator: Boolean(actor.isModerator),
    senderBadgeId: 'owner_crown',
    title: `DIVINE BLESSING (2X POIN — ${mins} MENIT)`,
    message: blessMsg,
    textEffect: textEffect || 'sovereign-gold',
    textAnimation: 'sovereign-float',
    customTitleColor: 'gold',
    sound: sound || 'victory',
    durationSeconds: 10,
    targetScope,
    targetUsername: cleanTarget || undefined,
    kind: 'blessing',
    blessingMultiplier: 2,
    blessingExpiresAt: expiresAt,
    createdAt: Date.now(),
  };

  if (targetScope === 'user' && cleanTarget) {
    broadcastToUser(cleanTarget, { type: 'GOD_BROADCAST', event: eventPayload });
  } else {
    broadcastToAllOnline({ type: 'GOD_BROADCAST', event: eventPayload });
  }

  res.json({
    success: true,
    event: eventPayload,
    message:
      targetScope === 'all'
        ? `Divine Blessing (2x Poin ${mins} menit) diberikan ke seluruh pemain online!`
        : `Divine Blessing (2x Poin ${mins} menit) diberikan kepada @${cleanTarget}!`,
  });
});

// Divine Gift Drop: Gift an existing badge from public/custom-badges/ or Supabase Storage, or a Custom Title
app.post('/api/god/divine-gift', requireGodOrPerm('canBlessSmite'), async (req, res) => {
  const actor = (req as any).godOrModActor as UserProfile;
  const {
    targetUsername,
    giftType, // 'badge' | 'title'
    badgeFilename,
    customTitle,
    customTitleColor = 'gold',
    ownerNameEffect,
    message,
  } = req.body || {};

  const cleanTarget = parseSecretTrigger(String(targetUsername || '')).cleanUsername;
  const target = db.users[cleanTarget];
  if (!target) {
    return res.status(404).json({ success: false, message: 'Pengguna penerima hadiah tidak ditemukan.' });
  }

  let badgeUrl: string | undefined;
  let cleanTitle: string | undefined;
  const safeColor = VALID_CUSTOM_TITLE_COLORS.has(String(customTitleColor).toLowerCase())
    ? String(customTitleColor).toLowerCase()
    : 'gold';

  if (giftType === 'badge') {
    const resolvedBadgeUrl = await resolveCustomBadgeUrlAsync(String(badgeFilename || ''));
    if (!resolvedBadgeUrl) {
      return res.status(400).json({
        success: false,
        message: 'File badge tidak ditemukan di folder public/custom-badges/ maupun Supabase Storage.',
      });
    }
    badgeUrl = resolvedBadgeUrl;
    const currentGifted = Array.isArray(target.giftedBadges) ? [...target.giftedBadges] : [];
    if (!currentGifted.includes(badgeUrl)) {
      currentGifted.push(badgeUrl);
    }
    target.giftedBadges = currentGifted;
    target.activeBadgeId = badgeUrl;
    target.isVip = true;
    target.isOwner = true;
  } else if (giftType === 'title') {
    cleanTitle = sanitizePlainText(customTitle, 24);
    if (!cleanTitle) {
      return res.status(400).json({ success: false, message: 'Nama Custom Title tidak boleh kosong.' });
    }
    target.customTitle = cleanTitle;
    target.customTitleColor = safeColor;
    target.isVip = true;
    if (typeof ownerNameEffect === 'string' && ownerNameEffect.trim()) {
      target.ownerNameEffect = ownerNameEffect.trim();
    }
  } else {
    return res.status(400).json({ success: false, message: 'Tipe hadiah tidak valid.' });
  }

  saveDatabase(db);

  // Sync into active PvP rooms
  for (const [roomCode, room] of activeRooms.entries()) {
    const p = room.players.find((pl) => pl.username.toLowerCase() === cleanTarget);
    if (p) {
      p.isOwner = Boolean(target.isOwner);
      p.isVip = Boolean(target.isVip);
      p.activeBadgeId = target.activeBadgeId;
      p.customTitle = target.customTitle;
      p.customTitleColor = target.customTitleColor;
      p.ownerNameEffect = target.ownerNameEffect;
      broadcastToRoom(roomCode, { type: 'ROOM_UPDATE', room });
    }
  }

  const giftEvent = {
    id: `gift-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    senderUsername: actor.username,
    senderDisplayName: actor.displayName || actor.username,
    targetUsername: target.username,
    giftType,
    badgeUrl,
    customTitle: cleanTitle,
    customTitleColor: safeColor,
    ownerNameEffect: target.ownerNameEffect,
    message:
      sanitizePlainText(message, 400) ||
      (giftType === 'badge'
        ? `Selamat! Anda menerima hadiah lencana eksklusif dari @${actor.username}!`
        : `Selamat! Anda dianugerahi gelar "${cleanTitle}" oleh @${actor.username}!`),
    createdAt: Date.now(),
  };

  broadcastToUser(cleanTarget, {
    type: 'DIVINE_GIFT_EVENT',
    event: giftEvent,
    user: sanitizeUserForClient(target),
  });

  res.json({
    success: true,
    user: sanitizeUserForClient(target),
    event: giftEvent,
    message:
      giftType === 'badge'
        ? `Divine Gift Badge berhasil dikirim ke @${cleanTarget}!`
        : `Divine Gift Title "${cleanTitle}" berhasil dikirim ke @${cleanTarget}!`,
  });
});

// Arena Intervention from Spectate HUD or Quick Dock (Time Freeze & 2x/3x Bonus Round)
app.post('/api/god/intervene', requireGodOrPerm('canIntervene'), (req, res) => {
  const actor = (req as any).godOrModActor as UserProfile;
  const { roomCode, action } = req.body || {};
  const cleanCode = String(roomCode || '').trim().toUpperCase();
  const room = activeRooms.get(cleanCode);
  if (!room) {
    return res.status(404).json({ success: false, message: 'Room PvP tidak ditemukan.' });
  }

  if (action === 'freeze') {
    room.isTimeFrozen = true;
    room.frozenBy = actor.displayName || actor.username;
  } else if (action === 'unfreeze') {
    room.isTimeFrozen = false;
    room.frozenBy = undefined;
  } else if (action === 'bonus2x') {
    room.bonusMultiplier = 2;
  } else if (action === 'bonus3x') {
    room.bonusMultiplier = 3;
  } else if (action === 'bonus1x') {
    room.bonusMultiplier = 1;
  } else {
    return res.status(400).json({ success: false, message: 'Aksi intervensi tidak valid.' });
  }

  broadcastToRoom(cleanCode, {
    type: 'ARENA_INTERVENTION',
    roomCode: cleanCode,
    action,
    isTimeFrozen: Boolean(room.isTimeFrozen),
    frozenBy: room.frozenBy,
    bonusMultiplier: room.bonusMultiplier || 1,
    actorUsername: actor.username,
    actorDisplayName: actor.displayName || actor.username,
    actorIsGod: Boolean(actor.isGod),
  });

  res.json({
    success: true,
    roomCode: cleanCode,
    isTimeFrozen: Boolean(room.isTimeFrozen),
    bonusMultiplier: room.bonusMultiplier || 1,
    message:
      action === 'freeze'
        ? `Waktu di Room ${cleanCode} DIBEKUKAN (Time Freeze)!`
        : action === 'unfreeze'
        ? `Waktu di Room ${cleanCode} dilanjutkan kembali!`
        : `Bonus Round (${room.bonusMultiplier}x Poin) diaktifkan di Room ${cleanCode}!`,
  });
});

app.post('/api/god/delete-user', (req, res) => {
  const { actorUsername, targetUsername } = req.body || {};
  const cleanActor = parseSecretTrigger(String(actorUsername || '')).cleanUsername;
  const cleanTarget = parseSecretTrigger(String(targetUsername || '')).cleanUsername;
  const actor = db.users[cleanActor];

  if (!actor || !actor.isGod) {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak! Hanya akun GOD yang dapat menghapus akun secara permanen.',
    });
  }

  const target = db.users[cleanTarget];
  if (!target) {
    return res.status(404).json({ success: false, message: 'Pengguna target tidak ditemukan.' });
  }

  if (cleanTarget === cleanActor) {
    return res.status(400).json({ success: false, message: 'Tidak dapat menghapus akun GOD sendiri.' });
  }

  if (target.isGod) {
    return res.status(403).json({ success: false, message: 'Akun GOD tidak dapat dihapus.' });
  }

  // Safely delete custom avatar file if present and strictly confined inside CUSTOM_AVATARS_DIR
  if (target.avatar && target.avatar.startsWith('/custom-avatars/')) {
    try {
      const safeName = path.basename(target.avatar);
      const resolvedBase = path.resolve(CUSTOM_AVATARS_DIR);
      const resolvedFile = path.resolve(CUSTOM_AVATARS_DIR, safeName);
      if (resolvedFile.startsWith(resolvedBase + path.sep) && fs.existsSync(resolvedFile)) {
        fs.unlinkSync(resolvedFile);
      }
    } catch {
      // ignore file cleanup failure
    }
  }

  kickUserFromActiveRooms(cleanTarget, `Akun @${cleanTarget} telah dihapus secara permanen oleh GOD.`);

  delete db.users[cleanTarget];
  db.tryoutHistory = db.tryoutHistory.filter((h) => h.username.toLowerCase() !== cleanTarget);
  db.pvpHistory = db.pvpHistory.filter((p) => p.username.toLowerCase() !== cleanTarget);

  // Clean target username from other users' likedBy lists
  Object.values(db.users).forEach((u) => {
    if (Array.isArray(u.likedBy) && u.likedBy.includes(cleanTarget)) {
      u.likedBy = u.likedBy.filter((l) => l !== cleanTarget);
    }
  });

  saveDatabase(db);
  res.json({
    success: true,
    deletedUsername: cleanTarget,
    message: `Akun @${cleanTarget} beserta seluruh riwayatnya berhasil dihapus permanen.`,
  });
});

app.post('/api/god/set-custom-title', (req, res) => {
  const { actorUsername, targetUsername, customTitle, customTitleColor } = req.body || {};
  const cleanActor = parseSecretTrigger(String(actorUsername || '')).cleanUsername;
  const cleanTarget = parseSecretTrigger(String(targetUsername || '')).cleanUsername;
  const actor = db.users[cleanActor];

  if (!actor || !actor.isGod) {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak! Hanya akun GOD yang dapat memberikan title khusus ke pengguna.',
    });
  }

  const target = db.users[cleanTarget];
  if (!target) {
    return res.status(404).json({ success: false, message: 'Pengguna target tidak ditemukan.' });
  }

  const cleanTitle = sanitizePlainText(customTitle, 24);
  const rawColor = String(customTitleColor || target.customTitleColor || 'gold').trim().toLowerCase();
  const safeColor = VALID_CUSTOM_TITLE_COLORS.has(rawColor) ? rawColor : 'gold';

  if (cleanTitle) {
    target.customTitle = cleanTitle;
    target.customTitleColor = safeColor;
  } else {
    target.customTitle = undefined;
    target.customTitleColor = undefined;
  }

  // Sync into any active PvP rooms immediately
  for (const [roomCode, room] of activeRooms.entries()) {
    const p = room.players.find((pl) => pl.username.toLowerCase() === cleanTarget);
    if (p) {
      p.customTitle = target.customTitle;
      p.customTitleColor = target.customTitleColor;
      broadcastToRoom(roomCode, { type: 'ROOM_UPDATE', room });
    }
  }

  saveDatabase(db);
  res.json({
    success: true,
    user: sanitizeUserForClient(target),
    message: cleanTitle
      ? `Title khusus "${cleanTitle}" berhasil diberikan kepada @${cleanTarget}!`
      : `Title khusus @${cleanTarget} berhasil dihapus.`,
  });
});

// GOD-Exclusive Endpoint: Grant OWNER / VIP Role Title or Remove Title (back to Regular User)
app.post('/api/god/set-user-role', (req, res) => {
  const { actorUsername, targetUsername, role } = req.body || {};
  const cleanActor = parseSecretTrigger(String(actorUsername || '')).cleanUsername;
  const cleanTarget = parseSecretTrigger(String(targetUsername || '')).cleanUsername;
  const actor = db.users[cleanActor];

  if (!actor || !actor.isGod) {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak! Hanya akun GOD yang dapat memberikan atau menghapus title Owner/VIP.',
    });
  }

  const target = db.users[cleanTarget];
  if (!target) {
    return res.status(404).json({ success: false, message: 'Pengguna target tidak ditemukan.' });
  }

  if (cleanTarget === cleanActor) {
    return res.status(400).json({ success: false, message: 'Tidak dapat mengubah role akun GOD sendiri di sini.' });
  }

  if (target.isGod) {
    return res.status(403).json({ success: false, message: 'Role akun GOD lain tidak dapat diubah.' });
  }

  const normalizedRole = String(role || '').trim().toLowerCase();
  if (!['owner', 'vip', 'regular'].includes(normalizedRole)) {
    return res.status(400).json({ success: false, message: 'Role title tidak valid. Pilih owner, vip, atau regular.' });
  }

  const ownerOnlyEffects = ['crimson-inferno', 'sovereign-gold', 'celestial-aegis', 'imperial-amethyst', 'royal-emerald'];
  const ownerOnlyAnims = ['flame-flicker', 'sovereign-float', 'royal-aurora', 'starlight-drift'];

  if (normalizedRole === 'owner') {
    target.isOwner = true;
    target.isVip = true;
    target.activeBadgeId = target.activeBadgeId || 'owner_crown';
    target.ownerThemeId =
      !target.ownerThemeId || target.ownerThemeId === 'default' ? 'royal-gold' : target.ownerThemeId;
    target.ownerNameEffect =
      !target.ownerNameEffect || target.ownerNameEffect === 'default' || target.ownerNameEffect === 'crimson-inferno'
        ? 'gold-glow'
        : target.ownerNameEffect;
    target.ownerNameAnimation =
      !target.ownerNameAnimation || target.ownerNameAnimation === 'none' || target.ownerNameAnimation === 'flame-flicker'
        ? 'shimmer'
        : target.ownerNameAnimation;
  } else if (normalizedRole === 'vip') {
    target.isOwner = false;
    target.isVip = true;
    target.activeBadgeId = undefined;
    if (!target.ownerNameEffect || target.ownerNameEffect === 'default' || ownerOnlyEffects.includes(target.ownerNameEffect)) {
      target.ownerNameEffect = 'holographic';
    }
    if (!target.ownerNameAnimation || target.ownerNameAnimation === 'none' || ownerOnlyAnims.includes(target.ownerNameAnimation)) {
      target.ownerNameAnimation = 'shimmer';
    }
  } else {
    // 'regular' — Remove all Owner/VIP titles & privileges
    target.isOwner = false;
    target.isVip = false;
    target.activeBadgeId = undefined;
    target.ownerNameEffect = 'default';
    target.ownerNameAnimation = 'none';
    target.ownerThemeId = 'default';
    target.customTitle = undefined;
    target.customTitleColor = undefined;
  }

  // Sync updated role & cosmetics into active PvP rooms immediately
  for (const [roomCode, room] of activeRooms.entries()) {
    const p = room.players.find((pl) => pl.username.toLowerCase() === cleanTarget);
    if (p) {
      p.isOwner = Boolean(target.isOwner);
      p.isVip = Boolean(target.isVip);
      p.activeBadgeId = target.activeBadgeId;
      p.ownerNameEffect = target.ownerNameEffect;
      p.ownerNameAnimation = target.ownerNameAnimation;
      p.ownerThemeId = target.ownerThemeId;
      p.customTitle = target.customTitle;
      p.customTitleColor = target.customTitleColor;
      broadcastToRoom(roomCode, { type: 'ROOM_UPDATE', room });
    }
  }

  saveDatabase(db);
  res.json({
    success: true,
    user: sanitizeUserForClient(target),
    message:
      normalizedRole === 'owner'
        ? `Title OWNER berhasil diberikan ke @${cleanTarget}! User kini bisa mencoba seluruh fitur Owner.`
        : normalizedRole === 'vip'
        ? `Title VIP berhasil diberikan ke @${cleanTarget}! User kini bisa mencoba seluruh fitur VIP.`
        : `Title @${cleanTarget} berhasil dihapus (kembali menjadi User Biasa).`,
  });
});

// Toggle / Activate VIP Status Endpoint
app.post('/api/users/toggle-vip', (req, res) => {
  const { username, passCode, grantVip, targetUsername } = req.body;
  const cleanRequester = String(username || '').replace(/\.+$/, '').trim().toLowerCase();
  const requester = db.users[cleanRequester];

  if (!requester) {
    return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan' });
  }

  // Case 1: Owner / GOD grants/revokes VIP to another user directly
  if (targetUsername && (requester.isOwner || requester.isGod)) {
    const cleanTarget = String(targetUsername).replace(/\.+$/, '').trim().toLowerCase();
    const targetUser = db.users[cleanTarget];
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'Pengguna target tidak ditemukan' });
    }
    targetUser.isVip = typeof grantVip === 'boolean' ? grantVip : !targetUser.isVip;
    if (targetUser.isVip && (!targetUser.ownerNameEffect || targetUser.ownerNameEffect === 'default')) {
      targetUser.ownerNameEffect = 'cyberpunk-rgb';
    } else if (!targetUser.isVip && !targetUser.isOwner && !targetUser.isGod) {
      targetUser.ownerNameEffect = 'default';
      targetUser.ownerNameAnimation = 'none';
    }
    saveDatabase(db);
    return res.json({
      success: true,
      user: targetUser,
      message: `Status VIP @${cleanTarget} berhasil ${targetUser.isVip ? 'diaktifkan' : 'dinonaktifkan'}!`,
    });
  }

  // Case 2: User activates VIP status using PASSWORD
  const inputCode = String(passCode || '').trim();
  if (!inputCode) {
    return res.status(400).json({
      success: false,
      message: 'Password VIP wajib diisi! Masukkan password untuk mengaktifkan status VIP.',
    });
  }

  const currentVipPass = (db.vipPassword || 'VIP123').trim();
  const validCodes = [
    currentVipPass.toUpperCase(),
    'VIP123',
    'VIP2025',
    'VIP2026',
    'WAYGROUNDVIP',
    'SULTAN',
    'VIPPASS',
    'VIP'
  ];

  if (validCodes.includes(inputCode.toUpperCase()) || inputCode === currentVipPass) {
    requester.isVip = true;
    if (!requester.ownerNameEffect || requester.ownerNameEffect === 'default') {
      requester.ownerNameEffect = 'cyberpunk-rgb';
    }
    saveDatabase(db);
    return res.json({
      success: true,
      user: requester,
      message: 'Password VIP Valid! Selamat, akun Anda kini berstatus VIP Wayground. Seluruh Fitur Warna Nama Neon, Animasi Teks, 4 Tema Owner, & Lencana VIP telah aktif!',
    });
  } else {
    return res.status(401).json({
      success: false,
      message: 'Password VIP salah! Silakan coba lagi atau tanyakan password kepada Owner.',
    });
  }
});

// Get VIP Password (Owner & GOD Only)
app.get('/api/vip/password', (req, res) => {
  const username = String(req.query.username || '').replace(/\.+$/, '').trim().toLowerCase();
  const user = db.users[username];
  if (!user || (!user.isOwner && !user.isGod)) {
    return res.status(403).json({ success: false, message: 'Hanya Owner/GOD yang berhak melihat password VIP' });
  }
  res.json({
    success: true,
    vipPassword: db.vipPassword || 'VIP123',
  });
});

// Update VIP Password (Owner & GOD Only)
app.post('/api/vip/password', (req, res) => {
  const { username, newPassword } = req.body;
  const cleanUsername = String(username || '').replace(/\.+$/, '').trim().toLowerCase();
  const user = db.users[cleanUsername];
  if (!user || (!user.isOwner && !user.isGod)) {
    return res.status(403).json({ success: false, message: 'Hanya Owner/GOD yang berhak mengubah password VIP' });
  }
  const cleanPass = String(newPassword || '').trim();
  if (!cleanPass || cleanPass.length < 3) {
    return res.status(400).json({ success: false, message: 'Password VIP minimal 3 karakter' });
  }
  db.vipPassword = cleanPass;
  saveDatabase(db);
  res.json({
    success: true,
    vipPassword: db.vipPassword,
    message: `Password VIP berhasil diperbarui menjadi "${cleanPass}"!`,
  });
});

// GOD-Exclusive Profile Photo Upload / Avatar Update Endpoint
app.post('/api/users/avatar', (req, res) => {
  try {
    const { username, avatar, isGod, displayName } = req.body || {};
    const parsed = parseSecretTrigger(String(username || ''));
    const cleanUsername = parsed.cleanUsername;

    if (!cleanUsername) {
      return res.status(400).json({ success: false, message: 'Username tidak valid' });
    }

    let user = db.users[cleanUsername];

    // Auto-rehydrate GOD account if database was reset while user still has an active GOD session
    if (!user && (parsed.isSecretGod || Boolean(isGod))) {
      user = {
        username: cleanUsername,
        displayName: String(displayName || cleanUsername).trim() || cleanUsername,
        avatar: '✦',
        createdAt: new Date().toISOString(),
        totalScore: 0,
        tryoutMatches: 0,
        tryoutAvgAccuracy: 0,
        pvpMatches: 0,
        pvpWins: 0,
        isGod: true,
        isOwner: true,
        isVip: true,
        activeBadgeId: 'owner_crown',
        ownerThemeId: 'inferno-lava',
        ownerNameEffect: 'crimson-inferno',
        ownerNameAnimation: 'flame-flicker',
      };
      db.users[cleanUsername] = user;
    }

    if (!user) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan. Silakan masuk ulang.' });
    }

    if (parsed.isSecretGod) {
      user.isGod = true;
      user.isOwner = true;
      user.isVip = true;
    }

    if (isImageAvatarValue(avatar) && !user.isGod) {
      return res.status(403).json({
        success: false,
        message: 'Foto profil khusus hanya dapat digunakan oleh akun GOD!',
      });
    }

    if (!avatar || typeof avatar !== 'string') {
      return res.status(400).json({ success: false, message: 'Avatar tidak valid' });
    }

    if (avatar.startsWith('data:image/')) {
      user.avatar = saveBase64AvatarFile(cleanUsername, avatar);
      user.avatarDataUrl = avatar;
    } else {
      user.avatar = avatar;
      if (!isImageAvatarValue(avatar)) {
        user.avatarDataUrl = undefined;
      }
    }

    if (user.isGod) {
      enforceSingleGodAccount(user.username);
    }
    saveDatabase(db);
    res.json({
      success: true,
      user: sanitizeUserForClient(user),
      message: isImageAvatarValue(user.avatar)
        ? 'Foto profil GOD berhasil disimpan permanen!'
        : 'Avatar simbol berhasil diperbarui!',
    });
  } catch (err) {
    console.error('Error updating avatar:', err);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server saat menyimpan foto profil.' });
  }
});

// Public Web Security Status (returns protection toggle & hint, never exposes password)
app.get('/api/security/status', (req, res) => {
  const sec = db.webSecurity || DEFAULT_WEB_SECURITY;
  res.json({
    success: true,
    isProtected: Boolean(sec.isProtected),
    hint: sec.hint || '',
  });
});

// Public Web Password Verification Endpoint
app.post('/api/security/verify', (req, res) => {
  const sec = db.webSecurity || DEFAULT_WEB_SECURITY;
  if (!sec.isProtected) {
    return res.json({ success: true });
  }
  const inputPass = String(req.body?.password || '').trim();
  if (inputPass === String(sec.password || '').trim()) {
    return res.json({ success: true });
  }
  return res.status(401).json({
    success: false,
    message: 'Kata sandi salah. Silakan hubungi GOD / pengelola kuis untuk mendapatkan akses.',
  });
});

// Get Full Web Security Config (Strictly GOD-Only)
app.get('/api/security/config', (req, res) => {
  const username = String(req.query.username || '').replace(/\.+$/, '').trim().toLowerCase();
  const user = db.users[username];
  if (!user || !user.isGod) {
    return res.status(403).json({
      success: false,
      message: 'Hanya akun GOD yang berhak mengakses pengaturan password web!',
    });
  }
  const sec = db.webSecurity || DEFAULT_WEB_SECURITY;
  res.json({
    success: true,
    password: sec.password,
    isProtected: Boolean(sec.isProtected),
    hint: sec.hint || '',
  });
});

// Update Web Security Password / Toggle / Hint Anytime (Strictly GOD-Only)
app.post('/api/security/config', (req, res) => {
  const { username, password, isProtected, hint } = req.body;
  const cleanUsername = String(username || '').replace(/\.+$/, '').trim().toLowerCase();
  const user = db.users[cleanUsername];

  if (!user || !user.isGod) {
    return res.status(403).json({
      success: false,
      message: 'Hanya akun GOD yang berhak mengganti password web!',
    });
  }

  const nextProtected = typeof isProtected === 'boolean' ? isProtected : Boolean(db.webSecurity?.isProtected ?? true);
  const nextPassword = typeof password === 'string' ? password.trim() : (db.webSecurity?.password || DEFAULT_WEB_SECURITY.password);
  const nextHint = typeof hint === 'string' ? hint.trim().slice(0, 80) : (db.webSecurity?.hint || '');

  if (nextProtected && !nextPassword) {
    return res.status(400).json({
      success: false,
      message: 'Password web tidak boleh kosong saat proteksi aktif!',
    });
  }

  db.webSecurity = {
    password: nextPassword || DEFAULT_WEB_SECURITY.password,
    isProtected: nextProtected,
    hint: nextHint,
  };
  saveDatabase(db);

  res.json({
    success: true,
    password: db.webSecurity.password,
    isProtected: db.webSecurity.isProtected,
    hint: db.webSecurity.hint,
    message: 'Password & keamanan web berhasil diperbarui!',
  });
});

interface CustomBadgeFileRecord {
  id: string;
  filename: string;
  name: string;
  url: string;
  createdAt: number;
  sizeBytes: number;
  sizeFormatted: string;
}

const ALLOWED_BADGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg']);
let supabaseBadgesCache: { items: CustomBadgeFileRecord[]; fetchedAt: number } | null = null;

function formatBadgeDisplayName(file: string, fallbackIndex: number): string {
  const cleanName = file
    .replace(/\.[^/.]+$/, '')
    .replace(/^[0-9_]+/, '')
    .replace(/^badge_[^_]+_/, '')
    .replace(/[_-]+/g, ' ')
    .trim();
  return cleanName ? `Badge: ${cleanName}` : `Badge #${fallbackIndex + 1}`;
}

async function saveUploadedBadgeImage(cleanUsername: string, dataUrl: string): Promise<string> {
  const decoded = decodeDataUrlToBuffer(dataUrl);
  if (!decoded) return dataUrl;

  const safeUser = String(cleanUsername || 'owner').replace(/[^a-zA-Z0-9_-]/g, '') || 'owner';
  const filename = `badge_${safeUser}_${Date.now()}.${decoded.ext}`;

  if (isSupabaseConfigured()) {
    try {
      const uploadUrl = `${SUPABASE_URL}/storage/v1/object/${encodeURIComponent(
        SUPABASE_BADGES_BUCKET
      )}/${encodeURIComponent(filename)}`;
      const res = await fetch(uploadUrl, {
        method: 'POST',
        headers: getSupabaseHeaders({
          'Content-Type': decoded.mime,
          'x-upsert': 'true',
        }),
        body: new Uint8Array(decoded.buffer),
      });
      if (res.ok) {
        supabaseBadgesCache = null;
        return getSupabaseBadgePublicUrl(filename);
      }
      const errText = await res.text().catch(() => '');
      console.error(`Supabase Storage badge upload failed (${res.status}):`, errText);
    } catch (err) {
      console.error('Failed to upload custom badge to Supabase Storage:', err);
    }
    // Fallback to storing data URL directly in DB if storage upload fails
    return dataUrl;
  }

  // Local mode fallback: write to public/custom-badges when filesystem is writable
  try {
    if (safeMkdirSync(CUSTOM_BADGES_DIR)) {
      const filePath = path.join(CUSTOM_BADGES_DIR, filename);
      fs.writeFileSync(filePath, decoded.buffer);
      return `/custom-badges/${filename}`;
    }
  } catch (e) {
    console.error('Failed to write custom badge image file (disk may be read-only):', e);
  }
  return dataUrl;
}

// Update Owner Active Badge ID in Database
app.post('/api/users/badge', async (req, res) => {
  const { username, activeBadgeId } = req.body || {};
  const cleanUsername = String(username || '').replace(/\.+$/, '').trim().toLowerCase();

  const user = db.users[cleanUsername];
  if (!user) {
    return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan' });
  }

  // If badge is base64 data URL, upload to Supabase Storage (when configured) or save locally
  if (activeBadgeId && typeof activeBadgeId === 'string' && activeBadgeId.startsWith('data:image/')) {
    user.activeBadgeId = await saveUploadedBadgeImage(cleanUsername, activeBadgeId);
  } else {
    user.activeBadgeId = activeBadgeId;
  }

  if (!user.isOwner && !user.isGod) {
    // If setting a badge, promote to owner
    user.isOwner = true;
  }
  saveDatabase(db);

  return res.json({
    success: true,
    user: sanitizeUserForClient(user),
    message: 'Badge Owner berhasil diperbarui di database publik!',
  });
});

// Helper to scan built-in public/custom-badges directory safely (read-only FS safe)
function readCustomBadgesDirectory(): CustomBadgeFileRecord[] {
  try {
    if (!fs.existsSync(CUSTOM_BADGES_DIR)) {
      return [];
    }
    const files = fs.readdirSync(CUSTOM_BADGES_DIR);
    return files
      .filter((file) => {
        if (file.startsWith('.') || file === '.gitkeep') return false;
        const ext = path.extname(file).toLowerCase();
        return ALLOWED_BADGE_EXTS.has(ext);
      })
      .map((file, idx) => {
        let createdAt = Date.now();
        let sizeBytes = 0;
        try {
          const stats = fs.statSync(path.join(CUSTOM_BADGES_DIR, file));
          createdAt = stats.birthtimeMs || stats.mtimeMs || createdAt;
          sizeBytes = stats.size || 0;
        } catch {
          // ignore stat errors
        }
        return {
          id: `/custom-badges/${file}`,
          filename: file,
          name: formatBadgeDisplayName(file, idx),
          url: `/custom-badges/${file}`,
          createdAt,
          sizeBytes,
          sizeFormatted: `${(sizeBytes / 1024).toFixed(1)} KB`,
        };
      })
      .sort((a, b) => a.filename.localeCompare(b.filename, undefined, { numeric: true }));
  } catch (err) {
    console.error('Failed to read local custom-badges directory:', err);
    return [];
  }
}

async function listSupabaseCustomBadgesAsync(): Promise<CustomBadgeFileRecord[]> {
  if (!isSupabaseConfigured()) return [];
  if (supabaseBadgesCache && Date.now() - supabaseBadgesCache.fetchedAt < 30000) {
    return supabaseBadgesCache.items;
  }
  try {
    const res = await fetch(
      `${SUPABASE_URL}/storage/v1/object/list/${encodeURIComponent(SUPABASE_BADGES_BUCKET)}`,
      {
        method: 'POST',
        headers: getSupabaseHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          prefix: '',
          limit: 200,
          offset: 0,
          sortBy: { column: 'created_at', order: 'desc' },
        }),
      }
    );
    if (!res.ok) {
      return supabaseBadgesCache?.items || [];
    }
    const rows = (await res.json()) as Array<{
      name?: string;
      created_at?: string;
      updated_at?: string;
      metadata?: { size?: number };
    }>;
    if (!Array.isArray(rows)) return [];

    const items: CustomBadgeFileRecord[] = rows
      .filter((row) => {
        const name = String(row?.name || '');
        if (!name || name.startsWith('.') || name === '.emptyFolderPlaceholder') return false;
        const ext = path.extname(name).toLowerCase();
        return ALLOWED_BADGE_EXTS.has(ext);
      })
      .map((row, idx) => {
        const file = path.basename(String(row.name));
        const publicUrl = getSupabaseBadgePublicUrl(file);
        const sizeBytes = Number(row.metadata?.size) || 0;
        const createdAt = Date.parse(row.created_at || row.updated_at || '') || Date.now();
        return {
          id: publicUrl,
          filename: file,
          name: formatBadgeDisplayName(file, idx),
          url: publicUrl,
          createdAt,
          sizeBytes,
          sizeFormatted: `${(sizeBytes / 1024).toFixed(1)} KB`,
        };
      });

    supabaseBadgesCache = { items, fetchedAt: Date.now() };
    return items;
  } catch (err) {
    console.error('Failed to list Supabase Storage custom badges:', err);
    return supabaseBadgesCache?.items || [];
  }
}

async function listAllCustomBadgesAsync(): Promise<CustomBadgeFileRecord[]> {
  const localBadges = readCustomBadgesDirectory();
  const remoteBadges = await listSupabaseCustomBadgesAsync();
  if (remoteBadges.length === 0) return localBadges;

  const seenFilenames = new Set(localBadges.map((b) => b.filename));
  const merged = [...localBadges];
  for (const rb of remoteBadges) {
    if (!seenFilenames.has(rb.filename)) {
      seenFilenames.add(rb.filename);
      merged.push(rb);
    }
  }
  return merged;
}

async function resolveCustomBadgeUrlAsync(rawBadgeRef: string): Promise<string | null> {
  const trimmed = String(rawBadgeRef || '').trim();
  if (!trimmed) return null;

  // Direct Supabase Storage public URL for our configured bucket
  if (
    isSupabaseConfigured() &&
    trimmed.startsWith(`${SUPABASE_URL}/storage/v1/object/public/${encodeURIComponent(SUPABASE_BADGES_BUCKET)}/`)
  ) {
    return trimmed;
  }

  const cleanFile = path.basename(trimmed);
  if (!cleanFile) return null;

  // 1. Check built-in local disk badges
  try {
    const resolvedBase = path.resolve(CUSTOM_BADGES_DIR);
    const fullPath = path.resolve(CUSTOM_BADGES_DIR, cleanFile);
    if (fullPath.startsWith(resolvedBase + path.sep) && fs.existsSync(fullPath)) {
      return `/custom-badges/${cleanFile}`;
    }
  } catch {
    // ignore fs read errors
  }

  // 2. Check Supabase Storage uploaded badges
  if (isSupabaseConfigured()) {
    const remoteBadges = await listSupabaseCustomBadgesAsync();
    const match = remoteBadges.find((b) => b.filename === cleanFile || b.url === trimmed);
    if (match) return match.url;
  }

  return null;
}

// List all custom badges (built-in public/custom-badges + uploaded Supabase Storage badges)
app.get('/api/custom-badges', async (_req, res) => {
  try {
    const badges = await listAllCustomBadgesAsync();
    res.json({ success: true, badges });
  } catch (err) {
    console.error('Failed to read custom badges:', err);
    res.status(500).json({ success: false, badges: [], message: 'Gagal membaca folder custom-badges' });
  }
});

// Dedicated endpoint for Custom Badge Emoji Picker & Spectator Live Reactions
app.get('/api/custom-badges-list', async (_req, res) => {
  try {
    const badges = await listAllCustomBadgesAsync();
    res.json({ success: true, badges });
  } catch (err) {
    console.error('Failed to read custom badges list:', err);
    res.status(500).json({ success: false, badges: [], message: 'Gagal membaca daftar custom-badges' });
  }
});

// Update Public Profile Bio, Visibility & Glass Card Theme
app.post('/api/users/bio', (req, res) => {
  const { username, bio, isProfilePublic, ownerThemeId } = req.body;
  const cleanUsername = String(username || '').replace(/\.+$/, '').trim().toLowerCase();
  const user = db.users[cleanUsername];
  if (!user) {
    return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan' });
  }
  if (user.isBanned && !user.isGod) {
    return res.status(403).json(buildBanResponse(user));
  }
  if (typeof bio === 'string') {
    user.bio = bio.trim().slice(0, 140);
  }
  if (typeof isProfilePublic === 'boolean') {
    user.isProfilePublic = isProfilePublic;
  }
  if (typeof ownerThemeId === 'string' && ownerThemeId.trim()) {
    user.ownerThemeId = ownerThemeId.trim();
  }
  saveDatabase(db);
  res.json({
    success: true,
    user,
    message: 'Profil publik berhasil diperbarui!',
  });
});

// Increment Profile View Counter (when another visitor views a public profile)
app.post('/api/users/:username/view', (req, res) => {
  const target = req.params.username.replace(/\.+$/, '').trim().toLowerCase();
  const viewer = String(req.body?.viewerUsername || '').replace(/\.+$/, '').trim().toLowerCase();
  const user = db.users[target];
  if (!user) {
    return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan' });
  }
  if (viewer !== target) {
    user.profileViews = (user.profileViews || 0) + 1;
    saveDatabase(db);
  }
  res.json({
    success: true,
    profileViews: user.profileViews || 0,
  });
});

// Toggle Like / Apresiasi on a Public Profile
app.post('/api/users/:username/like', (req, res) => {
  const target = req.params.username.replace(/\.+$/, '').trim().toLowerCase();
  const liker = String(req.body?.likerUsername || '').replace(/\.+$/, '').trim().toLowerCase();
  const user = db.users[target];
  if (!user) {
    return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan' });
  }
  if (!liker) {
    return res.status(400).json({ success: false, message: 'Login diperlukan untuk menyukai profil' });
  }
  if (db.users[liker]?.isBanned) {
    return res.status(403).json({ success: false, message: 'Akun Anda sedang dibanned.' });
  }
  if (liker === target) {
    return res.status(400).json({ success: false, message: 'Tidak bisa menyukai profil sendiri' });
  }

  const likedBy = Array.isArray(user.likedBy) ? [...user.likedBy] : [];
  const currentLikes = typeof user.profileLikes === 'number' ? user.profileLikes : likedBy.length;
  const existingIdx = likedBy.indexOf(liker);
  let liked = false;
  if (existingIdx >= 0) {
    likedBy.splice(existingIdx, 1);
    liked = false;
    user.profileLikes = Math.max(0, currentLikes - 1);
  } else {
    likedBy.push(liker);
    liked = true;
    user.profileLikes = currentLikes + 1;
  }
  user.likedBy = likedBy;
  saveDatabase(db);

  res.json({
    success: true,
    liked,
    profileLikes: user.profileLikes,
    likedBy: user.likedBy,
  });
});

// Public Community Profiles Directory (Discover & View All Public Profiles)
app.get('/api/profiles', (req, res) => {
  const userList = Object.values(db.users)
    .filter((u) => u.isProfilePublic !== false && !u.isBanned)
    .map((u) => ({
      username: u.username,
      displayName: u.displayName,
      avatar: u.avatar,
      bio: u.bio || '',
      isProfilePublic: u.isProfilePublic !== false,
      profileViews: u.profileViews || 0,
      profileLikes: typeof u.profileLikes === 'number' ? u.profileLikes : (Array.isArray(u.likedBy) ? u.likedBy.length : 0),
      likedBy: Array.isArray(u.likedBy) ? u.likedBy : [],
      totalScore: u.totalScore,
      pvpMatches: u.pvpMatches,
      pvpWins: u.pvpWins,
      tryoutMatches: u.tryoutMatches,
      tryoutAvgAccuracy: u.tryoutAvgAccuracy,
      lastActive: u.createdAt,
      isGod: Boolean(u.isGod),
      isOwner: Boolean(u.isOwner || u.isGod),
      isVip: Boolean(u.isVip || u.isOwner || u.isGod),
      activeBadgeId: u.activeBadgeId || (u.isOwner || u.isGod ? 'owner_crown' : undefined),
      ownerThemeId: u.ownerThemeId || (u.isGod ? 'inferno-lava' : u.isOwner ? 'royal-gold' : 'default'),
      ownerNameEffect: u.ownerNameEffect || (u.isGod ? 'crimson-inferno' : u.isOwner ? 'gold-glow' : 'default'),
      ownerNameAnimation: u.ownerNameAnimation || (u.isGod ? 'flame-flicker' : u.isOwner ? 'shimmer' : 'none'),
      godBorderStyle: u.isGod ? (u.godBorderStyle || 'inferno-red') : undefined,
      godTitleStyle: u.isGod ? (u.godTitleStyle || 'inferno-red') : undefined,
      godNameStyle: u.isGod ? (u.godNameStyle || 'inferno-red') : undefined,
      godDisplayRole: u.isGod ? (u.godDisplayRole || 'god') : undefined,
      customTitle: u.customTitle || undefined,
      customTitleColor: u.customTitle ? (u.customTitleColor || 'gold') : undefined,
    }));

  userList.sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    return b.profileLikes - a.profileLikes || b.profileViews - a.profileViews;
  });

  const ranked = userList.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));

  res.json({ success: true, profiles: ranked });
});

// Get user profile & history (for transparent public view + active session ban check)
app.get('/api/users/:username', (req, res) => {
  const target = parseSecretTrigger(req.params.username).cleanUsername;
  const user = db.users[target];
  if (!user) {
    return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan' });
  }
  const isSessionCheck = req.query.sessionCheck === '1';
  if (isSessionCheck && user.isBanned && !user.isGod) {
    return res.status(403).json(buildBanResponse(user));
  }

  const clientUser = {
    ...sanitizeUserForClient(user),
    bio: user.bio || '',
    isProfilePublic: user.isProfilePublic !== false,
    profileViews: user.profileViews || 0,
    profileLikes: typeof user.profileLikes === 'number' ? user.profileLikes : (Array.isArray(user.likedBy) ? user.likedBy.length : 0),
    likedBy: Array.isArray(user.likedBy) ? user.likedBy : [],
    blessingMultiplier: getActiveBlessingMultiplier(user),
  };

  // Fast path for background session/role sync: skip disk check & heavy history sorting
  if (isSessionCheck) {
    return res.json({
      success: true,
      banned: Boolean(user.isBanned && !user.isGod),
      reason: user.banReason || user.bannedReason,
      bannedAt: user.bannedAt,
      bannedBy: user.bannedBy,
      user: clientUser,
    });
  }

  ensureUserAvatarFileOnDisk(user);

  const tryoutHistory = db.tryoutHistory
    .filter((h) => h.username.toLowerCase() === target)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 100);

  const pvpHistory = db.pvpHistory
    .filter((h) => h.username.toLowerCase() === target)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 100);

  return res.json({
    success: true,
    banned: Boolean(user.isBanned && !user.isGod),
    reason: user.banReason || user.bannedReason,
    bannedAt: user.bannedAt,
    bannedBy: user.bannedBy,
    user: clientUser,
    tryoutHistory,
    pvpHistory,
  });
});

// Global Leaderboard (Publicly visible with score, owner status, and active badge)
app.get('/api/leaderboard', (req, res) => {
  const userList = Object.values(db.users)
    .filter((u) => !u.isBanned)
    .map((u) => {
      return {
        username: u.username,
        displayName: u.displayName,
        avatar: u.avatar,
        bio: u.bio || '',
        isProfilePublic: u.isProfilePublic !== false,
        profileViews: u.profileViews || 0,
        profileLikes: typeof u.profileLikes === 'number' ? u.profileLikes : (Array.isArray(u.likedBy) ? u.likedBy.length : 0),
        likedBy: Array.isArray(u.likedBy) ? u.likedBy : [],
        totalScore: u.totalScore,
        pvpMatches: u.pvpMatches,
        pvpWins: u.pvpWins,
        tryoutMatches: u.tryoutMatches,
        tryoutAvgAccuracy: u.tryoutAvgAccuracy,
        lastActive: u.createdAt,
        isGod: Boolean(u.isGod),
        isModerator: Boolean(u.isModerator),
        isOwner: Boolean(u.isOwner || u.isGod),
        isVip: Boolean(u.isVip || u.isOwner || u.isGod),
        activeBadgeId: u.activeBadgeId || (u.isOwner || u.isGod ? 'owner_crown' : u.isModerator ? 'mod_shield' : undefined),
        ownerThemeId: u.ownerThemeId || (u.isGod ? 'inferno-lava' : u.isOwner ? 'royal-gold' : 'default'),
        ownerNameEffect: u.ownerNameEffect || (u.isGod ? 'crimson-inferno' : u.isOwner ? 'gold-glow' : 'default'),
        ownerNameAnimation: u.ownerNameAnimation || (u.isGod ? 'flame-flicker' : u.isOwner ? 'shimmer' : 'none'),
        godBorderStyle: u.isGod ? (u.godBorderStyle || 'inferno-red') : undefined,
        godTitleStyle: u.isGod ? (u.godTitleStyle || 'inferno-red') : undefined,
        godNameStyle: u.isGod ? (u.godNameStyle || 'inferno-red') : undefined,
        godDisplayRole: u.isGod ? (u.godDisplayRole || 'god') : undefined,
        customTitle: u.customTitle || undefined,
        customTitleColor: u.customTitle ? (u.customTitleColor || 'gold') : undefined,
      };
    });

  // Sort by totalScore descending, then pvpWins
  userList.sort((a, b) => {
    if (b.totalScore !== a.totalScore) {
      return b.totalScore - a.totalScore;
    }
    return b.pvpWins - a.pvpWins;
  });

  // Assign ranks
  const ranked = userList.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));

  res.json({ success: true, leaderboard: ranked });
});

// Record Tryout History
app.post('/api/history/tryout', (req, res) => {
  const { username, quizTitle, score, accuracy, correctCount, totalQuestions, timeSpentSeconds } = req.body;
  const cleanUsername = String(username || '').trim().toLowerCase();

  const user = db.users[cleanUsername];
  if (!user) {
    return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
  }
  if (user.isBanned && !user.isGod) {
    return res.status(403).json(buildBanResponse(user));
  }

  const blessMult = getActiveBlessingMultiplier(user);
  const rawScore = Number(score) || 0;
  const finalScore = Math.round(rawScore * blessMult);

  const record: TryoutHistoryItem = {
    id: `tryout-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    username: cleanUsername,
    quizTitle: quizTitle || 'Latihan Tryout',
    score: finalScore,
    accuracy: Number(accuracy) || 0,
    correctCount: Number(correctCount) || 0,
    totalQuestions: Number(totalQuestions) || 0,
    timeSpentSeconds: Number(timeSpentSeconds) || 0,
    date: new Date().toISOString(),
  };

  db.tryoutHistory.unshift(record);

  // Update user stats
  const currentTotal = user.tryoutMatches;
  const newTotal = currentTotal + 1;
  const currentSum = user.tryoutAvgAccuracy * currentTotal;
  const newAvg = (currentSum + record.accuracy) / newTotal;

  user.tryoutMatches = newTotal;
  user.tryoutAvgAccuracy = Math.round(newAvg * 10) / 10;
  user.totalScore += record.score;

  saveDatabase(db);
  res.json({ success: true, record, user: sanitizeUserForClient(user), blessingMultiplier: blessMult });
});

// Record PvP History (called when PvP finishes or via server WS finalize)
app.post('/api/history/pvp', (req, res) => {
  const { results, roomCode, roomName, quizTitle, totalQuestions } = req.body;
  if (!Array.isArray(results)) {
    return res.status(400).json({ success: false, message: 'Results array diperlukan' });
  }

  const allUsernames = results.map((r) => r.username);

  results.forEach((r) => {
    const cleanUsername = String(r.username || '').trim().toLowerCase();
    const user = db.users[cleanUsername];
    if (user) {
      const opponents = allUsernames.filter((u) => u.toLowerCase() !== cleanUsername);
      const record: PvPHistoryItem = {
        id: `pvp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        username: cleanUsername,
        roomCode: roomCode || 'WG-PVP',
        roomName: roomName || 'Room Pertandingan',
        quizTitle: quizTitle || 'PvP Flashcard',
        score: Number(r.score) || 0,
        rank: Number(r.rank) || 1,
        totalPlayers: results.length,
        opponents,
        correctCount: Number(r.correctCount) || 0,
        totalQuestions: Number(totalQuestions) || 0,
        date: new Date().toISOString(),
      };

      db.pvpHistory.unshift(record);
      user.pvpMatches += 1;
      if (r.rank === 1) {
        user.pvpWins += 1;
      }
      user.totalScore += record.score;
    }
  });

  saveDatabase(db);
  res.json({ success: true, message: 'PvP history saved' });
});

// =========================================================
// PER-USER UPLOADED QUIZ HISTORY (Saved Quizzes Persistence)
// =========================================================
interface ServerSavedQuizQuestion {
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
  correctAnswer: 'A' | 'B' | 'C' | 'D' | 'E';
  explanation?: string;
}

interface ServerSavedQuiz {
  id: string;
  title: string;
  fileName: string;
  uploadedAt: string;
  questionsCount: number;
  questions: ServerSavedQuizQuestion[];
}

const MAX_SERVER_SAVED_QUIZZES = 12;
const MAX_SERVER_QUIZ_FILE_BYTES = 2 * 1024 * 1024; // 2MB max per user on server (large embedded-image quizzes live in browser IndexedDB)
const VALID_OPTION_KEYS = new Set(['A', 'B', 'C', 'D', 'E']);
const savedQuizzesCache = new Map<string, ServerSavedQuiz[]>();

function setSavedQuizzesCache(username: string, list: ServerSavedQuiz[]) {
  if (savedQuizzesCache.size >= 20 && !savedQuizzesCache.has(username)) {
    const oldestKey = savedQuizzesCache.keys().next().value;
    if (oldestKey) savedQuizzesCache.delete(oldestKey);
  }
  savedQuizzesCache.set(username, list);
}

function sanitizeQuizImageUrl(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/') ||
    (trimmed.startsWith('/') && !trimmed.startsWith('//'))
  ) {
    return trimmed;
  }
  return undefined;
}

function sanitizeSavedQuizPayload(raw: unknown): ServerSavedQuiz | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.questions) || obj.questions.length === 0) return null;

  const rawQuestions = obj.questions.slice(0, 1000);
  const cleanQuestions: ServerSavedQuizQuestion[] = [];

  for (let i = 0; i < rawQuestions.length; i++) {
    const q = rawQuestions[i];
    if (!q || typeof q !== 'object') continue;
    const qObj = q as Record<string, unknown>;
    const rawOpts = qObj.options && typeof qObj.options === 'object' ? (qObj.options as Record<string, unknown>) : {};
    const options: ServerSavedQuizQuestion['options'] = {
      A: String(rawOpts.A ?? ''),
      B: String(rawOpts.B ?? ''),
      C: String(rawOpts.C ?? ''),
      D: String(rawOpts.D ?? ''),
    };
    if (rawOpts.E !== undefined && rawOpts.E !== null && String(rawOpts.E) !== '') {
      options.E = String(rawOpts.E);
    }

    let optionImages: ServerSavedQuizQuestion['optionImages'] | undefined;
    if (qObj.optionImages && typeof qObj.optionImages === 'object') {
      const rawOptImgs = qObj.optionImages as Record<string, unknown>;
      const cleanedOptImgs: NonNullable<ServerSavedQuizQuestion['optionImages']> = {};
      (['A', 'B', 'C', 'D', 'E'] as const).forEach((k) => {
        const img = sanitizeQuizImageUrl(rawOptImgs[k]);
        if (img) cleanedOptImgs[k] = img;
      });
      if (Object.keys(cleanedOptImgs).length > 0) {
        optionImages = cleanedOptImgs;
      }
    }

    const rawCorrect = String(qObj.correctAnswer || 'A').trim().toUpperCase();
    const correctAnswer = (VALID_OPTION_KEYS.has(rawCorrect) ? rawCorrect : 'A') as 'A' | 'B' | 'C' | 'D' | 'E';
    const imageUrl = sanitizeQuizImageUrl(qObj.imageUrl);
    const explanation = typeof qObj.explanation === 'string' && qObj.explanation.trim() ? qObj.explanation : undefined;

    cleanQuestions.push({
      id: typeof qObj.id === 'string' && qObj.id.trim() ? qObj.id.trim().slice(0, 120) : `q-${i + 1}`,
      question: String(qObj.question ?? ''),
      ...(imageUrl ? { imageUrl } : {}),
      options,
      ...(optionImages ? { optionImages } : {}),
      correctAnswer,
      ...(explanation ? { explanation } : {}),
    });
  }

  if (cleanQuestions.length === 0) return null;

  const id =
    typeof obj.id === 'string' && obj.id.trim()
      ? obj.id.trim().slice(0, 120)
      : `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const title =
    typeof obj.title === 'string' && obj.title.trim()
      ? obj.title.trim().slice(0, 200)
      : 'Kuis Tanpa Judul';
  const fileName =
    typeof obj.fileName === 'string' && obj.fileName.trim()
      ? obj.fileName.trim().slice(0, 260)
      : `${title}.xlsx`;
  const uploadedAt =
    typeof obj.uploadedAt === 'string' && !Number.isNaN(Date.parse(obj.uploadedAt))
      ? obj.uploadedAt
      : new Date().toISOString();

  return {
    id,
    title,
    fileName,
    uploadedAt,
    questionsCount: cleanQuestions.length,
    questions: cleanQuestions,
  };
}

function getUserSavedQuizzesFilePath(cleanUsername: string): string | null {
  const safeSlug = String(cleanUsername || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
  if (!safeSlug || safeSlug.length > 64) return null;
  const resolved = path.resolve(SAVED_QUIZZES_DIR, `${safeSlug}.json`);
  if (!resolved.startsWith(SAVED_QUIZZES_DIR + path.sep)) return null;
  return resolved;
}

function mergeServerSavedQuizzes(...lists: ServerSavedQuiz[][]): ServerSavedQuiz[] {
  const byId = new Map<string, ServerSavedQuiz>();
  const byKey = new Map<string, string>();

  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      const normalized = sanitizeSavedQuizPayload(item);
      if (!normalized) continue;
      const key = `${normalized.title.toLowerCase()}::${normalized.fileName.toLowerCase()}`;
      const existingById = byId.get(normalized.id);
      const existingIdByKey = byKey.get(key);

      if (existingById) {
        if ((Date.parse(normalized.uploadedAt) || 0) >= (Date.parse(existingById.uploadedAt) || 0)) {
          byId.set(normalized.id, normalized);
          byKey.set(key, normalized.id);
        }
        continue;
      }
      if (existingIdByKey && byId.has(existingIdByKey)) {
        const prev = byId.get(existingIdByKey)!;
        if ((Date.parse(normalized.uploadedAt) || 0) >= (Date.parse(prev.uploadedAt) || 0)) {
          byId.delete(existingIdByKey);
          byId.set(normalized.id, normalized);
          byKey.set(key, normalized.id);
        }
        continue;
      }
      byId.set(normalized.id, normalized);
      byKey.set(key, normalized.id);
    }
  }

  return Array.from(byId.values())
    .sort((a, b) => (Date.parse(b.uploadedAt) || 0) - (Date.parse(a.uploadedAt) || 0))
    .slice(0, MAX_SERVER_SAVED_QUIZZES);
}

async function readUserSavedQuizzesAsync(cleanUsername: string): Promise<ServerSavedQuiz[]> {
  const cached = savedQuizzesCache.get(cleanUsername);
  if (cached) return cached;

  if (isSupabaseConfigured()) {
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/user_saved_quizzes?username=eq.${encodeURIComponent(
          cleanUsername
        )}&select=quizzes`,
        {
          method: 'GET',
          headers: getSupabaseHeaders({ Accept: 'application/json' }),
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<{ quizzes?: ServerSavedQuiz[] }>;
        const rawList = Array.isArray(rows) && rows.length > 0 && Array.isArray(rows[0]?.quizzes)
          ? rows[0].quizzes
          : [];
        const merged = mergeServerSavedQuizzes(rawList);
        setSavedQuizzesCache(cleanUsername, merged);
        return merged;
      }
      const errText = await res.text().catch(() => '');
      console.error(`Supabase user_saved_quizzes fetch failed (${res.status}):`, errText);
    } catch (err) {
      console.error(`Failed to fetch saved quizzes from Supabase for ${cleanUsername}:`, err);
    }
    return [];
  }

  const filePath = getUserSavedQuizzesFilePath(cleanUsername);
  if (!filePath) return [];
  try {
    const raw = await fs.promises.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const merged = mergeServerSavedQuizzes(parsed);
    setSavedQuizzesCache(cleanUsername, merged);
    return merged;
  } catch (err: any) {
    if (err?.code !== 'ENOENT') {
      console.error(`Failed to read saved quizzes for ${cleanUsername}:`, err);
    }
    return [];
  }
}

async function writeUserSavedQuizzesAsync(cleanUsername: string, quizzes: ServerSavedQuiz[]): Promise<boolean> {
  let bounded = quizzes.slice(0, MAX_SERVER_SAVED_QUIZZES);
  let serialized = JSON.stringify(bounded);
  while (Buffer.byteLength(serialized, 'utf-8') > MAX_SERVER_QUIZ_FILE_BYTES && bounded.length > 1) {
    bounded = bounded.slice(0, bounded.length - 1);
    serialized = JSON.stringify(bounded);
  }
  if (Buffer.byteLength(serialized, 'utf-8') > MAX_SERVER_QUIZ_FILE_BYTES) {
    return false;
  }

  setSavedQuizzesCache(cleanUsername, bounded);

  if (isSupabaseConfigured()) {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/user_saved_quizzes?on_conflict=username`, {
        method: 'POST',
        headers: getSupabaseHeaders({
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        }),
        body: JSON.stringify([
          {
            username: cleanUsername,
            quizzes: bounded,
            updated_at: new Date().toISOString(),
          },
        ]),
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        console.error(`Supabase user_saved_quizzes upsert failed (${res.status}):`, errText);
        return false;
      }
      return true;
    } catch (err) {
      console.error(`Failed to write saved quizzes to Supabase for ${cleanUsername}:`, err);
      return false;
    }
  }

  const filePath = getUserSavedQuizzesFilePath(cleanUsername);
  if (!filePath) return false;
  const tmpPath = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  try {
    await fs.promises.mkdir(SAVED_QUIZZES_DIR, { recursive: true });
    await fs.promises.writeFile(tmpPath, serialized, 'utf-8');
    await fs.promises.rename(tmpPath, filePath);
    return true;
  } catch (err) {
    try {
      await fs.promises.unlink(tmpPath);
    } catch {
      // ignore cleanup error on read-only FS
    }
    console.error(`Failed to write saved quizzes for ${cleanUsername}:`, err);
    return false;
  }
}

app.get('/api/users/:username/saved-quizzes', async (req, res) => {
  const target = parseSecretTrigger(req.params.username).cleanUsername;
  const user = db.users[target];
  if (!user) {
    return res.status(404).json({ success: false, quizzes: [], message: 'Pengguna tidak ditemukan' });
  }
  if (user.isBanned && !user.isGod) {
    return res.status(403).json(buildBanResponse(user));
  }
  const quizzes = await readUserSavedQuizzesAsync(target);
  return res.json({ success: true, quizzes });
});

app.post('/api/users/:username/saved-quizzes', async (req, res) => {
  const target = parseSecretTrigger(req.params.username).cleanUsername;
  const user = db.users[target];
  if (!user) {
    return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan' });
  }
  if (user.isBanned && !user.isGod) {
    return res.status(403).json(buildBanResponse(user));
  }

  const incomingSingle = req.body?.quiz ? sanitizeSavedQuizPayload(req.body.quiz) : null;
  const incomingList = Array.isArray(req.body?.quizzes)
    ? req.body.quizzes
        .slice(0, 5)
        .map((item: unknown) => sanitizeSavedQuizPayload(item))
        .filter((q: ServerSavedQuiz | null): q is ServerSavedQuiz => q !== null)
    : [];

  const toAdd = incomingSingle ? [incomingSingle, ...incomingList] : incomingList;
  if (toAdd.length === 0) {
    return res.status(400).json({ success: false, message: 'Data soal tidak valid atau kosong.' });
  }

  const singleSize = Buffer.byteLength(JSON.stringify(toAdd[0]), 'utf-8');
  if (singleSize > MAX_SERVER_QUIZ_FILE_BYTES) {
    return res.status(200).json({
      success: true,
      localOnly: true,
      savedId: toAdd[0].id,
      message: 'File berukuran besar disimpan secara lokal di IndexedDB perangkat.',
    });
  }

  const existing = await readUserSavedQuizzesAsync(target);
  const merged = mergeServerSavedQuizzes(toAdd, existing);
  const ok = await writeUserSavedQuizzesAsync(target, merged);
  if (!ok) {
    return res.status(200).json({
      success: true,
      localOnly: true,
      savedId: toAdd[0].id,
      message: 'Tersimpan secara lokal di perangkat Anda.',
    });
  }
  return res.json({
    success: true,
    savedId: toAdd[0].id,
    count: merged.length,
  });
});

app.delete('/api/users/:username/saved-quizzes/:quizId', async (req, res) => {
  const target = parseSecretTrigger(req.params.username).cleanUsername;
  const user = db.users[target];
  if (!user) {
    return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan' });
  }
  if (user.isBanned && !user.isGod) {
    return res.status(403).json(buildBanResponse(user));
  }
  const quizId = String(req.params.quizId || '').trim();
  if (!quizId) {
    return res.status(400).json({ success: false, message: 'ID kuis diperlukan.' });
  }
  const existing = await readUserSavedQuizzesAsync(target);
  const updated = existing.filter((q) => q.id !== quizId);
  await writeUserSavedQuizzesAsync(target, updated);
  return res.json({ success: true, count: updated.length });
});

// Clear / Remove Demo Data from Database Endpoint
app.post('/api/admin/clean-demo-data', (req, res) => {
  const demoUsernames = ['juara_siti', 'budi_speed', 'rina_matematika', 'demo_user', 'bot_1', 'bot_2', 'nadia_kuis', 'rizky_pro', 'alya_belajar', 'bima_rank'];
  demoUsernames.forEach((u) => {
    delete db.users[u];
  });
  db.tryoutHistory = db.tryoutHistory.filter((h) => !demoUsernames.includes(h.username.toLowerCase()));
  db.pvpHistory = db.pvpHistory.filter((p) => !demoUsernames.includes(p.username.toLowerCase()));
  saveDatabase(db);
  res.json({ success: true, message: 'Data demo di leaderboard berhasil dibersihkan!' });
});

// List Active Rooms (waiting & in_game so God/Moderators can Spectate live matches)
app.get('/api/rooms', (req, res) => {
  const includeInGame = req.query.includeInGame !== '0';
  const rooms = Array.from(activeRooms.values())
    .filter((r) => r.status === 'waiting' || (includeInGame && r.status === 'in_game'))
    .map((r) => {
      const hostUser = db.users[r.hostUsername.toLowerCase()];
      const isHostGod = Boolean(hostUser?.isGod);
      const isHostModerator = Boolean(hostUser?.isModerator);
      const isHostOwner = Boolean(hostUser?.isOwner || isHostGod);
      return {
        code: r.code,
        name: r.name,
        status: r.status,
        hostUsername: r.hostUsername,
        isHostGod,
        isHostModerator,
        isHostOwner,
        hostBadgeId: hostUser?.activeBadgeId,
        hostNameEffect: hostUser?.ownerNameEffect || (isHostGod ? 'crimson-inferno' : isHostOwner ? 'gold-glow' : 'default'),
        hostNameAnimation: hostUser?.ownerNameAnimation || (isHostGod ? 'flame-flicker' : isHostOwner ? 'shimmer' : 'none'),
        hostGodTitleStyle: isHostGod ? hostUser?.godTitleStyle : undefined,
        hostGodNameStyle: isHostGod ? hostUser?.godNameStyle : undefined,
        hostGodDisplayRole: isHostGod ? (hostUser?.godDisplayRole || 'god') : undefined,
        hostCustomTitle: hostUser?.customTitle || undefined,
        hostCustomTitleColor: hostUser?.customTitle ? (hostUser?.customTitleColor || 'gold') : undefined,
        playerCount: r.players.length,
        spectatorCount: Array.isArray(r.spectators) ? r.spectators.filter((s) => !s.silent).length : 0,
        quizTitle: r.quizTitle,
        questionCount: r.questions.length,
        noTimer: Boolean(r.noTimer || r.questionTimer === 0),
        readQuestionTimer: typeof r.readQuestionTimer === 'number' ? r.readQuestionTimer : 3,
        questionTimer: typeof r.questionTimer === 'number' ? r.questionTimer : 5,
        answerTimer: typeof r.answerTimer === 'number' ? r.answerTimer : 3,
        isTimeFrozen: Boolean(r.isTimeFrozen),
        bonusMultiplier: r.bonusMultiplier || 1,
        createdAt: r.createdAt,
      };
    });
  res.json({ success: true, rooms });
});

// Create Room REST endpoint
app.post('/api/rooms/create', (req, res) => {
  const { name, hostUsername, questions, quizTitle, noTimer, readQuestionTimer, questionTimer, answerTimer } = req.body;
  if (!hostUsername || !questions || !Array.isArray(questions) || questions.length === 0) {
    return res.status(400).json({ success: false, message: 'Data room tidak lengkap' });
  }

  const cleanHost = String(hostUsername).replace(/\.+$/, '').trim().toLowerCase();
  const hostDbUser = db.users[cleanHost];
  if (hostDbUser?.isBanned && !hostDbUser?.isGod) {
    return res.status(403).json(buildBanResponse(hostDbUser));
  }
  const hostUser: Partial<UserProfile> = hostDbUser || {
    username: cleanHost,
    displayName: cleanHost,
    avatar: '👑',
    isGod: false,
    isModerator: false,
    isOwner: false,
    isVip: false,
    activeBadgeId: undefined,
  };

  // Generate 6-char room code
  const code = 'WG-' + Math.floor(1000 + Math.random() * 9000);
  const isUntimed = Boolean(noTimer) || Number(questionTimer) === 0;

  const room: PvPRoom = {
    code,
    name: (name || `Room ${cleanHost}`).trim(),
    hostUsername: cleanHost,
    status: 'waiting',
    questions,
    quizTitle: quizTitle || 'PvP Flashcard Quiz',
    noTimer: isUntimed,
    readQuestionTimer: isUntimed ? 0 : Math.max(0, Math.min(30, Number.isFinite(Number(readQuestionTimer)) ? Number(readQuestionTimer) : 2)),
    questionTimer: isUntimed ? 0 : Math.max(0, Math.min(60, Number.isFinite(Number(questionTimer)) ? Number(questionTimer) : 5)),
    answerTimer: isUntimed ? 0 : Math.max(0, Math.min(30, Number.isFinite(Number(answerTimer)) ? Number(answerTimer) : 3)),
    players: [
      {
        username: cleanHost,
        displayName: hostUser.displayName || cleanHost,
        avatar: hostUser.avatar || '👑',
        isHost: true,
        isReady: true,
        score: 0,
        currentQuestionIndex: 0,
        hasFinished: false,
        streak: 0,
        playerStatus: 'thinking',
        isGod: Boolean(hostUser.isGod),
        isModerator: Boolean(hostUser.isModerator),
        isOwner: Boolean(hostUser.isOwner || hostUser.isGod),
        isVip: Boolean(hostUser.isVip || hostUser.isOwner || hostUser.isGod),
        activeBadgeId: hostUser.activeBadgeId,
        ownerThemeId: hostUser.ownerThemeId,
        ownerNameEffect: hostUser.ownerNameEffect,
        ownerNameAnimation: hostUser.ownerNameAnimation,
        godBorderStyle: hostUser.isGod ? (hostUser.godBorderStyle || 'inferno-red') : undefined,
        godTitleStyle: hostUser.isGod ? (hostUser.godTitleStyle || 'inferno-red') : undefined,
        godNameStyle: hostUser.isGod ? (hostUser.godNameStyle || 'inferno-red') : undefined,
        godDisplayRole: hostUser.isGod ? (hostUser.godDisplayRole || 'god') : undefined,
        customTitle: hostUser.customTitle || undefined,
        customTitleColor: hostUser.customTitle ? (hostUser.customTitleColor || 'gold') : undefined,
      },
    ],
    spectators: [],
    isTimeFrozen: false,
    bonusMultiplier: 1,
    createdAt: Date.now(),
  };

  activeRooms.set(code, room);
  res.json({ success: true, roomCode: code, room });
});

// Start HTTP + WebSocket Server
async function start() {
  await hydrateDatabaseOnStartup();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws: WebSocket) => {
    clientRooms.set(ws, { username: '', roomCode: null, spectatingRoomCode: null });

    ws.on('message', async (raw: string) => {
      try {
        const data = JSON.parse(raw.toString());
        const { type } = data;

        // 0. REGISTER GLOBAL SESSION (Binds online presence & enforces instant ban check)
        if (type === 'REGISTER_SESSION') {
          const cleanUsername = parseSecretTrigger(String(data.username || '')).cleanUsername;
          const existingInfo = clientRooms.get(ws) || { username: '', roomCode: null, spectatingRoomCode: null };
          if (cleanUsername) {
            existingInfo.username = cleanUsername;
            clientRooms.set(ws, existingInfo);
            const dbUser = db.users[cleanUsername];
            if (dbUser?.isBanned && !dbUser?.isGod) {
              ws.send(
                JSON.stringify({
                  type: 'FORCE_BANNED',
                  ...buildBanResponse(dbUser),
                })
              );
              return;
            }
          }
          return;
        }

        // 1. JOIN ROOM
        if (type === 'JOIN_ROOM') {
          const { roomCode, username, avatar, isOwner, activeBadgeId } = data;
          const cleanUsername = String(username || '').trim().toLowerCase();
          const cleanCode = String(roomCode || '').trim().toUpperCase();

          const room = activeRooms.get(cleanCode);
          if (!room) {
            ws.send(JSON.stringify({ type: 'ERROR', message: 'Room tidak ditemukan atau sudah ditutup' }));
            return;
          }

          const dbUser = db.users[cleanUsername];
          if (dbUser?.isBanned && !dbUser?.isGod) {
            ws.send(
              JSON.stringify({
                type: 'FORCE_BANNED',
                ...buildBanResponse(dbUser),
              })
            );
            return;
          }

          let player = room.players.find((p) => p.username.toLowerCase() === cleanUsername);

          if (room.status !== 'waiting' && !player) {
            ws.send(JSON.stringify({ type: 'ERROR', message: 'Permainan di room ini sudah berlangsung' }));
            return;
          }

          const resolvedIsGod = Boolean(data.isGod || dbUser?.isGod);
          const resolvedIsMod = Boolean(data.isModerator || dbUser?.isModerator);
          const resolvedIsOwner = Boolean(isOwner || dbUser?.isOwner || resolvedIsGod);
          const resolvedIsVip = Boolean(data.isVip || dbUser?.isVip || resolvedIsOwner || resolvedIsGod);
          const resolvedBadgeId = activeBadgeId || dbUser?.activeBadgeId;
          const resolvedThemeId = data.ownerThemeId || dbUser?.ownerThemeId || (resolvedIsGod ? 'inferno-lava' : resolvedIsOwner ? 'royal-gold' : undefined);
          const resolvedEffect = data.ownerNameEffect || dbUser?.ownerNameEffect || (resolvedIsGod ? 'crimson-inferno' : resolvedIsOwner ? 'gold-glow' : 'default');
          const resolvedAnim = data.ownerNameAnimation || dbUser?.ownerNameAnimation || (resolvedIsGod ? 'flame-flicker' : resolvedIsOwner ? 'shimmer' : 'none');
          const resolvedGodBorder = resolvedIsGod ? (data.godBorderStyle || dbUser?.godBorderStyle || 'inferno-red') : undefined;
          const resolvedGodTitle = resolvedIsGod ? (data.godTitleStyle || dbUser?.godTitleStyle || 'inferno-red') : undefined;
          const resolvedGodName = resolvedIsGod ? (data.godNameStyle || dbUser?.godNameStyle || 'inferno-red') : undefined;
          const resolvedGodRole = resolvedIsGod ? (data.godDisplayRole || dbUser?.godDisplayRole || 'god') : undefined;
          const resolvedCustomTitle = dbUser?.customTitle || undefined;
          const resolvedCustomTitleColor = resolvedCustomTitle ? (dbUser?.customTitleColor || 'gold') : undefined;

          if (!player) {
            player = {
              username: cleanUsername,
              displayName: dbUser?.displayName || cleanUsername,
              avatar: avatar || dbUser?.avatar || '🐱',
              isHost: room.hostUsername.toLowerCase() === cleanUsername,
              isReady: room.hostUsername.toLowerCase() === cleanUsername,
              score: 0,
              currentQuestionIndex: 0,
              hasFinished: false,
              streak: 0,
              playerStatus: 'thinking',
              isGod: resolvedIsGod,
              isModerator: resolvedIsMod,
              isOwner: resolvedIsOwner,
              isVip: resolvedIsVip,
              activeBadgeId: resolvedBadgeId,
              ownerThemeId: resolvedThemeId,
              ownerNameEffect: resolvedEffect,
              ownerNameAnimation: resolvedAnim,
              godBorderStyle: resolvedGodBorder,
              godTitleStyle: resolvedGodTitle,
              godNameStyle: resolvedGodName,
              godDisplayRole: resolvedGodRole,
              customTitle: resolvedCustomTitle,
              customTitleColor: resolvedCustomTitleColor,
            };
            room.players.push(player);
          } else {
            player.displayName = dbUser?.displayName || player.displayName || cleanUsername;
            player.avatar = avatar || player.avatar;
            player.isGod = resolvedIsGod;
            player.isModerator = resolvedIsMod;
            player.isVip = resolvedIsVip;
            player.isOwner = resolvedIsOwner;
            player.activeBadgeId = resolvedBadgeId;
            player.ownerThemeId = resolvedThemeId;
            player.ownerNameEffect = resolvedEffect;
            player.ownerNameAnimation = resolvedAnim;
            player.godBorderStyle = resolvedGodBorder;
            player.godTitleStyle = resolvedGodTitle;
            player.godNameStyle = resolvedGodName;
            player.godDisplayRole = resolvedGodRole;
            player.customTitle = resolvedCustomTitle;
            player.customTitleColor = resolvedCustomTitleColor;
          }

          clientRooms.set(ws, { username: cleanUsername, roomCode: cleanCode, spectatingRoomCode: null });

          broadcastToRoom(cleanCode, {
            type: 'ROOM_UPDATE',
            room,
            event: 'PLAYER_JOINED',
            player,
          });
        }

        // 1b. SPECTATE ROOM (Lobby Spectate, Quick Dock Spectate, or Post-Finish Spectate)
        else if (type === 'SPECTATE_ROOM') {
          const { roomCode, username, silent, watchingUsername } = data;
          const cleanCode = String(roomCode || '').trim().toUpperCase();
          const cleanUsername = parseSecretTrigger(String(username || '')).cleanUsername;
          const room = activeRooms.get(cleanCode);
          if (!room) {
            ws.send(JSON.stringify({ type: 'ERROR', message: 'Room yang ingin ditonton tidak ditemukan.' }));
            return;
          }

          const dbUser = db.users[cleanUsername];
          if (dbUser?.isBanned && !dbUser?.isGod) {
            ws.send(JSON.stringify({ type: 'FORCE_BANNED', ...buildBanResponse(dbUser) }));
            return;
          }

          const existingPlayerInRoom = room.players.find((p) => p.username.toLowerCase() === cleanUsername);
          const canUserSpectate =
            hasGodOrPerm(dbUser, 'canSpectate') || Boolean(existingPlayerInRoom && existingPlayerInRoom.hasFinished);

          if (!canUserSpectate) {
            ws.send(JSON.stringify({ type: 'ERROR', message: 'Akses ditolak! Anda tidak memiliki izin Spectate.' }));
            return;
          }

          const currentInfo = clientRooms.get(ws) || { username: cleanUsername, roomCode: null, spectatingRoomCode: null };
          currentInfo.username = cleanUsername;
          currentInfo.spectatingRoomCode = cleanCode;
          clientRooms.set(ws, currentInfo);

          if (!Array.isArray(room.spectators)) {
            room.spectators = [];
          }
          const isSilent = typeof silent === 'boolean' ? silent : Boolean(dbUser?.isGhostMode);
          const existingSpec = room.spectators.find((s) => s.username.toLowerCase() === cleanUsername);
          if (existingSpec) {
            existingSpec.silent = isSilent;
            if (watchingUsername) existingSpec.watchingUsername = watchingUsername;
          } else {
            room.spectators.push({
              username: cleanUsername,
              displayName: dbUser?.displayName || cleanUsername,
              avatar: dbUser?.avatar || '✦',
              isGod: Boolean(dbUser?.isGod),
              isModerator: Boolean(dbUser?.isModerator),
              silent: isSilent,
              watchingUsername: watchingUsername || room.players[0]?.username,
            });
          }

          // Send full spectate sync to spectator (including questions with correctAnswer)
          ws.send(
            JSON.stringify({
              type: 'SPECTATE_SYNC',
              room,
              spectators: room.spectators,
            })
          );

          // Notify room of active spectators
          broadcastToRoom(cleanCode, {
            type: 'SPECTATORS_UPDATED',
            spectators: room.spectators,
            visibleSpectators: room.spectators.filter((s) => !s.silent),
          });
        }

        // 1c. TOGGLE SILENT SPECTATE / UPDATE WATCHED PLAYER
        else if (type === 'UPDATE_SPECTATE_STATE') {
          const { roomCode, username, silent, watchingUsername } = data;
          const cleanCode = String(roomCode || '').trim().toUpperCase();
          const cleanUsername = parseSecretTrigger(String(username || '')).cleanUsername;
          const room = activeRooms.get(cleanCode);
          if (room && Array.isArray(room.spectators)) {
            const spec = room.spectators.find((s) => s.username.toLowerCase() === cleanUsername);
            if (spec) {
              if (typeof silent === 'boolean') spec.silent = silent;
              if (typeof watchingUsername === 'string') spec.watchingUsername = watchingUsername;
              broadcastToRoom(cleanCode, {
                type: 'SPECTATORS_UPDATED',
                spectators: room.spectators,
                visibleSpectators: room.spectators.filter((s) => !s.silent),
              });
            }
          }
        }

        // 1d. LEAVE SPECTATE
        else if (type === 'LEAVE_SPECTATE') {
          const { roomCode, username } = data;
          const cleanCode = String(roomCode || '').trim().toUpperCase();
          const cleanUsername = parseSecretTrigger(String(username || '')).cleanUsername;
          const info = clientRooms.get(ws);
          if (info) {
            info.spectatingRoomCode = null;
            clientRooms.set(ws, info);
          }
          const room = activeRooms.get(cleanCode);
          if (room && Array.isArray(room.spectators)) {
            room.spectators = room.spectators.filter((s) => s.username.toLowerCase() !== cleanUsername);
            broadcastToRoom(cleanCode, {
              type: 'SPECTATORS_UPDATED',
              spectators: room.spectators,
              visibleSpectators: room.spectators.filter((s) => !s.silent),
            });
          }
        }

        // 2. TOGGLE READY
        else if (type === 'TOGGLE_READY') {
          const { roomCode, username } = data;
          const cleanCode = String(roomCode || '').trim().toUpperCase();
          const cleanUsername = String(username || '').trim().toLowerCase();
          const room = activeRooms.get(cleanCode);

          if (room) {
            const player = room.players.find((p) => p.username.toLowerCase() === cleanUsername);
            if (player) {
              player.isReady = !player.isReady;
              broadcastToRoom(cleanCode, {
                type: 'ROOM_UPDATE',
                room,
              });
            }
          }
        }

        // 3. START GAME (Host only)
        else if (type === 'START_GAME') {
          const { roomCode, username } = data;
          const cleanCode = String(roomCode || '').trim().toUpperCase();
          const cleanUsername = String(username || '').trim().toLowerCase();
          const room = activeRooms.get(cleanCode);

          if (!room) return;

          if (room.hostUsername.toLowerCase() !== cleanUsername) {
            ws.send(JSON.stringify({ type: 'ERROR', message: 'Hanya host yang dapat memulai kuis' }));
            return;
          }

          room.status = 'in_game';
          room.isTimeFrozen = false;
          room.bonusMultiplier = 1;
          room.players.forEach((p) => {
            p.score = 0;
            p.currentQuestionIndex = 0;
            p.hasFinished = false;
            p.correctCount = 0;
            p.streak = 0;
            p.playerStatus = 'thinking';
            p.lastSelectedOption = undefined;
            p.lastAnswerCorrect = undefined;
          });

          broadcastToRoom(cleanCode, {
            type: 'GAME_STARTED',
            room,
            startTime: Date.now(),
          });
        }

        // 3b. PLAYER PROGRESS TELEMETRY (Real-time question index, timer, thinking/answered state for Spectators)
        else if (type === 'PLAYER_PROGRESS_UPDATE') {
          const {
            roomCode,
            username,
            currentQuestionIndex,
            playerStatus,
            questionTimeRemaining,
            lastSelectedOption,
            lastAnswerCorrect,
          } = data;
          const cleanCode = String(roomCode || '').trim().toUpperCase();
          const cleanUsername = String(username || '').trim().toLowerCase();
          const room = activeRooms.get(cleanCode);
          if (room) {
            const player = room.players.find((p) => p.username.toLowerCase() === cleanUsername);
            if (player) {
              if (typeof currentQuestionIndex === 'number') {
                player.currentQuestionIndex = currentQuestionIndex;
              }
              if (playerStatus) {
                player.playerStatus = playerStatus;
              }
              if (typeof questionTimeRemaining === 'number') {
                player.questionTimeRemaining = questionTimeRemaining;
              }
              if (typeof lastSelectedOption === 'number' || lastSelectedOption === null) {
                player.lastSelectedOption = lastSelectedOption ?? undefined;
              }
              if (typeof lastAnswerCorrect === 'boolean') {
                player.lastAnswerCorrect = lastAnswerCorrect;
              }

              broadcastToRoom(cleanCode, {
                type: 'SPECTATE_TELEMETRY',
                roomCode: cleanCode,
                players: room.players,
                isTimeFrozen: Boolean(room.isTimeFrozen),
                bonusMultiplier: room.bonusMultiplier || 1,
              });
            }
          }
        }

        // 4. SUBMIT ANSWER (Live Scoreboard + Spectator Telemetry + Bonus/Blessing Multipliers)
        else if (type === 'SUBMIT_ANSWER') {
          const { roomCode, username, questionIndex, isCorrect, scoreGained, selectedOption } = data;
          const cleanCode = String(roomCode || '').trim().toUpperCase();
          const cleanUsername = String(username || '').trim().toLowerCase();
          const room = activeRooms.get(cleanCode);

          if (room && room.status === 'in_game') {
            const player = room.players.find((p) => p.username.toLowerCase() === cleanUsername);
            if (player) {
              const dbUser = db.users[cleanUsername];
              const roomMult = room.bonusMultiplier || 1;
              const blessMult = getActiveBlessingMultiplier(dbUser);
              const baseGain = Number(scoreGained) || 0;
              const finalGain = Math.round(baseGain * roomMult * blessMult);

              player.score += finalGain;
              player.currentQuestionIndex = (Number(questionIndex) || 0) + 1;
              player.playerStatus = 'answered';
              if (typeof selectedOption === 'string' || typeof selectedOption === 'number') {
                player.lastSelectedOption = selectedOption;
              }
              player.lastAnswerCorrect = Boolean(isCorrect);

              if (isCorrect) {
                player.correctCount = (player.correctCount || 0) + 1;
                player.streak = (player.streak || 0) + 1;
              } else {
                player.streak = 0;
              }

              const scores = room.players
                .map((p) => ({
                  username: p.username,
                  displayName: p.displayName,
                  avatar: p.avatar,
                  score: p.score,
                  currentQuestionIndex: p.currentQuestionIndex,
                  hasFinished: p.hasFinished,
                  streak: p.streak || 0,
                  playerStatus: p.playerStatus || 'thinking',
                  lastSelectedOption: p.lastSelectedOption,
                  lastAnswerCorrect: p.lastAnswerCorrect,
                  isGod: p.isGod,
                  isModerator: p.isModerator,
                  isOwner: p.isOwner,
                  isVip: p.isVip,
                  activeBadgeId: p.activeBadgeId,
                  ownerNameEffect: p.ownerNameEffect,
                  ownerNameAnimation: p.ownerNameAnimation,
                  godBorderStyle: p.godBorderStyle,
                  godTitleStyle: p.godTitleStyle,
                  godNameStyle: p.godNameStyle,
                  godDisplayRole: p.godDisplayRole,
                  customTitle: p.customTitle,
                  customTitleColor: p.customTitleColor,
                }))
                .sort((a, b) => b.score - a.score);

              broadcastToRoom(cleanCode, {
                type: 'LIVE_SCOREBOARD',
                scores,
                players: room.players,
              });
            }
          }
        }

        // 4b. GOD LIVE PVP SCORE EDITOR (Edit any player's PvP score in real time or after finish)
        else if (type === 'GOD_SET_PVP_SCORE' || type === 'OWNER_SET_PVP_SCORE') {
          const { roomCode, actorUsername, targetUsername, newScore } = data;
          const cleanCode = String(roomCode || '').trim().toUpperCase();
          const cleanActor = parseSecretTrigger(String(actorUsername || '')).cleanUsername;
          const cleanTarget = parseSecretTrigger(String(targetUsername || '')).cleanUsername;
          const actorUser = db.users[cleanActor];
          const room = activeRooms.get(cleanCode);

          if (room && actorUser?.isGod) {
            const targetPlayer = room.players.find((p) => p.username.toLowerCase() === cleanTarget);
            const parsedScore = Math.max(0, Math.round(Number(newScore) || 0));
            if (targetPlayer) {
              const prevScore = targetPlayer.score;
              targetPlayer.score = parsedScore;

              const scores = room.players
                .map((p) => ({
                  username: p.username,
                  displayName: p.displayName,
                  avatar: p.avatar,
                  score: p.score,
                  currentQuestionIndex: p.currentQuestionIndex,
                  hasFinished: p.hasFinished,
                  streak: p.streak || 0,
                  playerStatus: p.playerStatus,
                  isGod: p.isGod,
                  isModerator: p.isModerator,
                  isOwner: p.isOwner,
                  isVip: p.isVip,
                  activeBadgeId: p.activeBadgeId,
                  ownerNameEffect: p.ownerNameEffect,
                  ownerNameAnimation: p.ownerNameAnimation,
                  godBorderStyle: p.godBorderStyle,
                  godTitleStyle: p.godTitleStyle,
                  godNameStyle: p.godNameStyle,
                  godDisplayRole: p.godDisplayRole,
                  customTitle: p.customTitle,
                  customTitleColor: p.customTitleColor,
                }))
                .sort((a, b) => b.score - a.score);

              broadcastToRoom(cleanCode, {
                type: 'LIVE_SCOREBOARD',
                scores,
                players: room.players,
              });

              if (room.status === 'finished') {
                const sorted = [...room.players].sort((a, b) => {
                  if (b.score !== a.score) return b.score - a.score;
                  return (a.timeSpentSeconds || 0) - (b.timeSpentSeconds || 0);
                });
                sorted.forEach((p, idx) => {
                  p.rank = idx + 1;
                });
                room.players = sorted;

                const targetDbUser = db.users[cleanTarget];
                if (targetDbUser) {
                  targetDbUser.totalScore = Math.max(0, targetDbUser.totalScore + (parsedScore - prevScore));
                  const latestRec = db.pvpHistory.find(
                    (h) => h.roomCode === room.code && h.username.toLowerCase() === cleanTarget
                  );
                  if (latestRec) {
                    latestRec.score = parsedScore;
                    latestRec.rank = targetPlayer.rank || latestRec.rank;
                  }
                  saveDatabase(db);
                }

                broadcastToRoom(cleanCode, {
                  type: 'GAME_FINISHED',
                  finalLeaderboard: sorted,
                  room,
                });
              }
            }
          }
        }

        // 4c. LIVE CUSTOM BADGE REACTION IN SPECTATOR / ROOM (1-click from public/custom-badges/)
        else if (type === 'SEND_BADGE_REACTION') {
          const { roomCode, username, badgeFilename, targetUsername } = data;
          const cleanCode = String(roomCode || '').trim().toUpperCase();
          const cleanActor = parseSecretTrigger(String(username || '')).cleanUsername;
          const actorUser = db.users[cleanActor];
          const room = activeRooms.get(cleanCode);

          if (!room || !actorUser || (!actorUser.isGod && !actorUser.isModerator && !hasGodOrPerm(actorUser, 'canSpectate'))) {
            return;
          }

          const resolvedBadgeUrl = await resolveCustomBadgeUrlAsync(String(badgeFilename || ''));
          if (!resolvedBadgeUrl) {
            return;
          }
          const cleanFile = path.basename(String(badgeFilename || '').trim());

          const reactionEvent = {
            id: `react-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            roomCode: cleanCode,
            targetUsername: targetUsername ? String(targetUsername).trim().toLowerCase() : undefined,
            senderUsername: actorUser.username,
            senderDisplayName: actorUser.displayName || actorUser.username,
            senderAvatar: actorUser.avatar || '✦',
            senderIsGod: Boolean(actorUser.isGod),
            senderIsModerator: Boolean(actorUser.isModerator),
            senderCustomTitle: actorUser.customTitle,
            senderNameEffect: actorUser.ownerNameEffect || (actorUser.isGod ? 'crimson-inferno' : 'gold-glow'),
            badgeUrl: resolvedBadgeUrl,
            badgeFilename: cleanFile,
            createdAt: Date.now(),
          };

          broadcastToRoom(cleanCode, {
            type: 'LIVE_BADGE_REACTION',
            reaction: reactionEvent,
          });
        }

        // 4d. ARENA INTERVENTION OVER WEBSOCKET (Time Freeze / 2x-3x Bonus Round)
        else if (type === 'ARENA_INTERVENE') {
          const { roomCode, username, action } = data;
          const cleanCode = String(roomCode || '').trim().toUpperCase();
          const cleanActor = parseSecretTrigger(String(username || '')).cleanUsername;
          const actorUser = db.users[cleanActor];
          const room = activeRooms.get(cleanCode);

          if (!room || !hasGodOrPerm(actorUser, 'canIntervene')) {
            return;
          }

          if (action === 'freeze') {
            room.isTimeFrozen = true;
            room.frozenBy = actorUser?.displayName || cleanActor;
          } else if (action === 'unfreeze') {
            room.isTimeFrozen = false;
            room.frozenBy = undefined;
          } else if (action === 'bonus2x') {
            room.bonusMultiplier = 2;
          } else if (action === 'bonus3x') {
            room.bonusMultiplier = 3;
          } else if (action === 'bonus1x') {
            room.bonusMultiplier = 1;
          }

          broadcastToRoom(cleanCode, {
            type: 'ARENA_INTERVENTION',
            roomCode: cleanCode,
            action,
            isTimeFrozen: Boolean(room.isTimeFrozen),
            frozenBy: room.frozenBy,
            bonusMultiplier: room.bonusMultiplier || 1,
            actorUsername: cleanActor,
            actorDisplayName: actorUser?.displayName || cleanActor,
            actorIsGod: Boolean(actorUser?.isGod),
          });
        }

        // 5. PLAYER FINISHED
        else if (type === 'PLAYER_FINISHED') {
          const { roomCode, username, score, correctCount, timeSpent } = data;
          const cleanCode = String(roomCode || '').trim().toUpperCase();
          const cleanUsername = String(username || '').trim().toLowerCase();
          const room = activeRooms.get(cleanCode);

          if (room) {
            const player = room.players.find((p) => p.username.toLowerCase() === cleanUsername);
            if (player) {
              player.hasFinished = true;
              player.playerStatus = 'finished';
              if (typeof score === 'number' && score > player.score) {
                player.score = score;
              }
              player.correctCount = Number(correctCount) || player.correctCount;
              player.timeSpentSeconds = Number(timeSpent) || 0;
            }

            const allFinished = room.players.every((p) => p.hasFinished);

            if (allFinished || (player?.isHost && room.players.length === 1)) {
              room.status = 'finished';
              room.isTimeFrozen = false;
              const sorted = [...room.players].sort((a, b) => {
                if (b.score !== a.score) return b.score - a.score;
                return (a.timeSpentSeconds || 0) - (b.timeSpentSeconds || 0);
              });

              sorted.forEach((p, idx) => {
                p.rank = idx + 1;
              });
              room.players = sorted;

              const allUsernames = sorted.map((p) => p.username);
              sorted.forEach((p) => {
                const user = db.users[p.username.toLowerCase()];
                if (user) {
                  const opponents = allUsernames.filter((u) => u.toLowerCase() !== p.username.toLowerCase());
                  const rec: PvPHistoryItem = {
                    id: `pvp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
                    username: p.username.toLowerCase(),
                    roomCode: room.code,
                    roomName: room.name,
                    quizTitle: room.quizTitle,
                    score: p.score,
                    rank: p.rank || 1,
                    totalPlayers: sorted.length,
                    opponents,
                    correctCount: p.correctCount || 0,
                    totalQuestions: room.questions.length,
                    date: new Date().toISOString(),
                  };
                  db.pvpHistory.unshift(rec);
                  user.pvpMatches += 1;
                  if (p.rank === 1) {
                    user.pvpWins += 1;
                  }
                  user.totalScore += p.score;
                }
              });
              saveDatabase(db);

              broadcastToRoom(cleanCode, {
                type: 'GAME_FINISHED',
                finalLeaderboard: sorted,
                room,
              });
            } else {
              broadcastToRoom(cleanCode, {
                type: 'PLAYER_WAITING_OTHERS',
                username: cleanUsername,
                players: room.players,
              });
            }
          }
        }

        // 6. CHAT MESSAGE
        else if (type === 'CHAT_MESSAGE') {
          const { roomCode, username, message, avatar, isGod, isOwner, activeBadgeId, ownerNameEffect, ownerNameAnimation } = data;
          const cleanCode = String(roomCode || '').trim().toUpperCase();
          if (cleanCode && message) {
            const dbUser = db.users[String(username || '').trim().toLowerCase()];
            if (dbUser?.isBanned && !dbUser?.isGod) {
              ws.send(JSON.stringify({ type: 'FORCE_BANNED', ...buildBanResponse(dbUser) }));
              return;
            }
            const resolvedIsGod = Boolean(isGod || dbUser?.isGod);
            const resolvedIsMod = Boolean(data.isModerator || dbUser?.isModerator);
            const resolvedIsOwner = Boolean(isOwner || dbUser?.isOwner || resolvedIsGod);
            const resolvedIsVip = Boolean(data.isVip || dbUser?.isVip || resolvedIsOwner || resolvedIsGod);
            const resolvedBadgeId = activeBadgeId || dbUser?.activeBadgeId;
            const resolvedEffect = ownerNameEffect || dbUser?.ownerNameEffect || (resolvedIsGod ? 'crimson-inferno' : resolvedIsOwner ? 'gold-glow' : 'default');
            const resolvedAnim = ownerNameAnimation || dbUser?.ownerNameAnimation || (resolvedIsGod ? 'flame-flicker' : resolvedIsOwner ? 'shimmer' : 'none');
            const resolvedGodBorder = resolvedIsGod ? (data.godBorderStyle || dbUser?.godBorderStyle) : undefined;
            const resolvedGodTitle = resolvedIsGod ? (data.godTitleStyle || dbUser?.godTitleStyle) : undefined;
            const resolvedGodName = resolvedIsGod ? (data.godNameStyle || dbUser?.godNameStyle) : undefined;
            const resolvedGodRole = resolvedIsGod ? (data.godDisplayRole || dbUser?.godDisplayRole || 'god') : undefined;
            const resolvedCustomTitle = dbUser?.customTitle || undefined;
            const resolvedCustomTitleColor = resolvedCustomTitle ? (dbUser?.customTitleColor || 'gold') : undefined;
            broadcastToRoom(cleanCode, {
              type: 'CHAT_MESSAGE',
              username,
              avatar: avatar || dbUser?.avatar || '🐱',
              isGod: resolvedIsGod,
              isModerator: resolvedIsMod,
              isOwner: resolvedIsOwner,
              isVip: resolvedIsVip,
              activeBadgeId: resolvedBadgeId,
              ownerNameEffect: resolvedEffect,
              ownerNameAnimation: resolvedAnim,
              godBorderStyle: resolvedGodBorder,
              godTitleStyle: resolvedGodTitle,
              godNameStyle: resolvedGodName,
              godDisplayRole: resolvedGodRole,
              customTitle: resolvedCustomTitle,
              customTitleColor: resolvedCustomTitleColor,
              message: String(message).slice(0, 150),
              timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
            });
          }
        }

        // 7. LEAVE ROOM
        else if (type === 'LEAVE_ROOM') {
          const { roomCode, username } = data;
          const cleanCode = String(roomCode || '').trim().toUpperCase();
          const cleanUsername = String(username || '').trim().toLowerCase();
          handlePlayerLeave(cleanCode, cleanUsername);
        }
      } catch (err) {
        console.error('Error handling WebSocket message:', err);
      }
    });

    ws.on('close', () => {
      const info = clientRooms.get(ws);
      if (info) {
        if (info.roomCode && info.username) {
          handlePlayerLeave(info.roomCode, info.username);
        }
        if (info.spectatingRoomCode && info.username) {
          const room = activeRooms.get(info.spectatingRoomCode);
          if (room && Array.isArray(room.spectators)) {
            room.spectators = room.spectators.filter(
              (s) => s.username.toLowerCase() !== info.username.toLowerCase()
            );
            broadcastToRoom(info.spectatingRoomCode, {
              type: 'SPECTATORS_UPDATED',
              spectators: room.spectators,
              visibleSpectators: room.spectators.filter((s) => !s.silent),
            });
          }
        }
      }
      clientRooms.delete(ws);
    });
  });

  function handlePlayerLeave(roomCode: string, username: string) {
    const room = activeRooms.get(roomCode);
    if (!room) return;

    room.players = room.players.filter((p) => p.username.toLowerCase() !== username.toLowerCase());
    if (Array.isArray(room.spectators)) {
      room.spectators = room.spectators.filter((s) => s.username.toLowerCase() !== username.toLowerCase());
    }

    if (room.players.length === 0) {
      activeRooms.delete(roomCode);
    } else {
      if (room.hostUsername.toLowerCase() === username.toLowerCase()) {
        room.hostUsername = room.players[0].username;
        room.players[0].isHost = true;
        room.players[0].isReady = true;
      }
      broadcastToRoom(roomCode, {
        type: 'ROOM_UPDATE',
        room,
        event: 'PLAYER_LEFT',
        username,
      });
    }
  }

  // Periodic memory hygiene: evict abandoned PvP rooms (>2h old) & dead WS references
  const memorySweepTimer = setInterval(() => {
    const now = Date.now();
    for (const [code, room] of activeRooms.entries()) {
      const ageMs = now - (room.createdAt || 0);
      if (ageMs > 2 * 60 * 60 * 1000 && (room.status === 'finished' || room.players.length === 0)) {
        activeRooms.delete(code);
      }
    }
    for (const ws of Array.from(clientRooms.keys())) {
      if (ws.readyState === WebSocket.CLOSED || ws.readyState === WebSocket.CLOSING) {
        clientRooms.delete(ws);
      }
    }
  }, 5 * 60 * 1000);
  memorySweepTimer.unref();

  // Vite middleware for development ONLY (dynamic import keeps ~100MB of dev bundler out of production RAM)
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(
      '/assets',
      express.static(path.join(distPath, 'assets'), {
        maxAge: '30d',
        immutable: true,
      })
    );
    app.use(express.static(distPath, { maxAge: '1h' }));
    app.get('*', (req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`WAYGROUND Full-Stack Server running on port ${PORT}`);
  });
}

start();
