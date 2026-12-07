import {
  UserProfile,
  LeaderboardEntry,
  TryoutHistoryItem,
  PvPHistoryItem,
  PvPRoom,
  CustomBadgeItem,
  CustomBadgeFileItem,
  CustomTitleColor,
  ModeratorPermissions,
  BroadcastSoundType,
  TrollEffectType,
  SoundboardType,
  GodBroadcastEvent,
  TrollActionEvent,
  SoundboardEvent,
  DivineGiftEvent,
  OnlineUserSummary,
  SavedQuiz,
} from '../types';

export const CURRENT_USER_KEY = 'wayground_current_username';

export function getStoredUsername(): string | null {
  try {
    return localStorage.getItem(CURRENT_USER_KEY);
  } catch {
    return null;
  }
}

export function setStoredUsername(username: string): void {
  try {
    localStorage.setItem(CURRENT_USER_KEY, username.toLowerCase());
  } catch (err) {
    console.error('Failed to store username:', err);
  }
}

export function clearStoredUsername(): void {
  try {
    localStorage.removeItem(CURRENT_USER_KEY);
  } catch {
    // ignore
  }
}

// REST API Methods
export async function checkUsernameAvailability(username: string): Promise<{
  available: boolean;
  message: string;
  isSecretGod?: boolean;
  isSecretOwner?: boolean;
  cleanUsername?: string;
  banned?: boolean;
  isBanned?: boolean;
  reason?: string;
  banReason?: string;
  bannedReason?: string;
  bannedAt?: string;
  bannedBy?: string;
  existingUser?: {
    displayName: string;
    avatar: string;
    isGod?: boolean;
    isModerator?: boolean;
    isOwner?: boolean;
    godBorderStyle?: string;
    godTitleStyle?: string;
    godNameStyle?: string;
    banned?: boolean;
    isBanned?: boolean;
    reason?: string;
    banReason?: string;
    bannedReason?: string;
    bannedAt?: string;
    bannedBy?: string;
  };
}> {
  try {
    const res = await fetch(`/api/users/check-username?username=${encodeURIComponent(username)}`);
    return await res.json();
  } catch {
    return { available: false, message: 'Gagal menghubungi server' };
  }
}

export async function registerUserProfile(
  username: string,
  displayName: string,
  avatar: string,
  isOwner?: boolean,
  activeBadgeId?: string,
  isGod?: boolean,
  options?: {
    preserveExisting?: boolean;
    explicitAvatarChange?: boolean;
  }
): Promise<{
  success: boolean;
  user?: UserProfile;
  message?: string;
  banned?: boolean;
  isBanned?: boolean;
  reason?: string;
  banReason?: string;
  bannedReason?: string;
  bannedAt?: string;
  bannedBy?: string;
}> {
  try {
    const res = await fetch('/api/users/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username,
        displayName,
        avatar,
        isOwner,
        activeBadgeId,
        isGod,
        preserveExisting: options?.preserveExisting,
        explicitAvatarChange: options?.explicitAvatarChange,
      }),
    });
    return await res.json();
  } catch (err) {
    return { success: false, message: 'Koneksi server gagal' };
  }
}

export async function updateOwnerBadge(
  username: string,
  activeBadgeId: string
): Promise<{ success: boolean; user?: UserProfile; message?: string }> {
  try {
    const res = await fetch('/api/users/badge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, activeBadgeId }),
    });
    return await res.json();
  } catch (err) {
    return { success: false, message: 'Gagal menyimpan badge ke server' };
  }
}

export async function updateOwnerStyle(
  username: string,
  params: {
    displayName?: string;
    ownerThemeId?: string;
    ownerNameEffect?: string;
    ownerNameAnimation?: string;
    activeBadgeId?: string;
    godBorderStyle?: string;
    godTitleStyle?: string;
    godNameStyle?: string;
    godDisplayRole?: 'god' | 'owner' | 'vip';
  }
): Promise<{ success: boolean; user?: UserProfile; message?: string }> {
  try {
    const res = await fetch('/api/users/owner-style', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, ...params }),
    });
    return await res.json();
  } catch (err) {
    return { success: false, message: 'Gagal menyimpan kustomisasi Owner ke database' };
  }
}

export async function ownerEditUserStats(
  actorUsername: string,
  targetUsername: string,
  updates: {
    displayName?: string;
    bio?: string;
    totalScore?: number;
    profileLikes?: number;
    profileViews?: number;
    pvpMatches?: number;
    pvpWins?: number;
    tryoutMatches?: number;
    tryoutAvgAccuracy?: number;
    customTitle?: string;
    customTitleColor?: CustomTitleColor;
  }
): Promise<{ success: boolean; user?: UserProfile; message?: string }> {
  try {
    const res = await fetch('/api/owner/edit-user-stats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        actorUsername,
        targetUsername,
        ...updates,
      }),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal menghubungi server untuk memperbarui statistik.' };
  }
}

export async function fetchGodUsers(actorUsername: string): Promise<{
  success: boolean;
  users: UserProfile[];
  message?: string;
}> {
  try {
    const res = await fetch(`/api/god/users?actorUsername=${encodeURIComponent(actorUsername)}`);
    return await res.json();
  } catch {
    return { success: false, users: [], message: 'Gagal memuat daftar akun pengguna.' };
  }
}

export async function godBanUser(
  actorUsername: string,
  targetUsername: string,
  ban: boolean,
  reason?: string
): Promise<{ success: boolean; user?: UserProfile; message?: string }> {
  try {
    const res = await fetch('/api/god/ban-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actorUsername, targetUsername, ban, reason }),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal memproses ban/unban pengguna.' };
  }
}

export async function godSetModerator(
  actorUsername: string,
  targetUsername: string,
  isModerator: boolean,
  permissions?: Partial<ModeratorPermissions>
): Promise<{ success: boolean; user?: UserProfile; message?: string }> {
  try {
    const res = await fetch('/api/god/moderator', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actorUsername, targetUsername, isModerator, permissions }),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal menyimpan izin Moderator.' };
  }
}

export async function godToggleGhostMode(
  actorUsername: string,
  enabled?: boolean
): Promise<{ success: boolean; isGhostMode?: boolean; user?: UserProfile; message?: string }> {
  try {
    const res = await fetch('/api/god/ghost-mode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actorUsername, enabled }),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal mengubah status Ghost Mode.' };
  }
}

export async function fetchGodOnlineOverview(actorUsername: string): Promise<{
  success: boolean;
  onlineUsers: OnlineUserSummary[];
  rooms: any[];
  message?: string;
}> {
  try {
    const res = await fetch(`/api/god/online-users?actorUsername=${encodeURIComponent(actorUsername)}`);
    return await res.json();
  } catch {
    return { success: false, onlineUsers: [], rooms: [] };
  }
}

export async function sendGodBroadcast(params: {
  actorUsername: string;
  message: string;
  title?: string;
  targetScope?: 'all' | 'room' | 'user';
  targetRoomCode?: string;
  targetUsername?: string;
  textEffect?: string;
  textAnimation?: string;
  godNameStyle?: string;
  customTitleColor?: CustomTitleColor;
  sound?: BroadcastSoundType;
  durationSeconds?: number;
}): Promise<{ success: boolean; event?: GodBroadcastEvent; message?: string }> {
  try {
    const res = await fetch('/api/god/broadcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal mengirim Broadcast.' };
  }
}

export async function sendGodTroll(params: {
  actorUsername: string;
  effectType: TrollEffectType;
  targetScope?: 'all' | 'room' | 'user';
  targetRoomCode?: string;
  targetUsername?: string;
  durationSeconds?: number;
}): Promise<{ success: boolean; event?: TrollActionEvent; message?: string }> {
  try {
    const res = await fetch('/api/god/troll', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal mengirim efek Chaos/Troll.' };
  }
}

export async function sendGodSoundboard(params: {
  actorUsername: string;
  sound: SoundboardType;
  targetScope?: 'all' | 'room' | 'user';
  targetRoomCode?: string;
  targetUsername?: string;
}): Promise<{ success: boolean; event?: SoundboardEvent; message?: string }> {
  try {
    const res = await fetch('/api/god/soundboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal mengirim efek suara Soundboard.' };
  }
}

export async function sendGodBlessSmite(params: {
  actorUsername: string;
  mode: 'blessing' | 'smite';
  targetScope?: 'all' | 'room' | 'user';
  targetUsername?: string;
  targetRoomCode?: string;
  message?: string;
  durationMinutes?: number;
  textEffect?: string;
  sound?: BroadcastSoundType;
}): Promise<{ success: boolean; event?: GodBroadcastEvent; message?: string }> {
  try {
    const res = await fetch('/api/god/bless-smite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal mengirim Blessing / Smite.' };
  }
}

export async function sendGodDivineGift(params: {
  actorUsername: string;
  targetUsername: string;
  giftType: 'badge' | 'title';
  badgeFilename?: string;
  customTitle?: string;
  customTitleColor?: CustomTitleColor;
  ownerNameEffect?: string;
  message?: string;
}): Promise<{ success: boolean; user?: UserProfile; event?: DivineGiftEvent; message?: string }> {
  try {
    const res = await fetch('/api/god/divine-gift', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal mengirim Divine Gift.' };
  }
}

export async function sendArenaIntervention(params: {
  actorUsername: string;
  roomCode: string;
  action: 'freeze' | 'unfreeze' | 'bonus2x' | 'bonus3x' | 'bonus1x';
}): Promise<{
  success: boolean;
  isTimeFrozen?: boolean;
  bonusMultiplier?: number;
  message?: string;
}> {
  try {
    const res = await fetch('/api/god/intervene', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal menjalankan intervensi arena.' };
  }
}

export async function godDeleteUser(
  actorUsername: string,
  targetUsername: string
): Promise<{ success: boolean; deletedUsername?: string; message?: string }> {
  try {
    const res = await fetch('/api/god/delete-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actorUsername, targetUsername }),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal menghapus akun pengguna.' };
  }
}

export async function godSetCustomTitle(
  actorUsername: string,
  targetUsername: string,
  customTitle: string,
  customTitleColor: CustomTitleColor = 'gold'
): Promise<{ success: boolean; user?: UserProfile; message?: string }> {
  try {
    const res = await fetch('/api/god/set-custom-title', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actorUsername, targetUsername, customTitle, customTitleColor }),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal menyimpan title khusus pengguna.' };
  }
}

export async function godSetUserRole(
  actorUsername: string,
  targetUsername: string,
  role: 'owner' | 'vip' | 'regular'
): Promise<{ success: boolean; user?: UserProfile; message?: string }> {
  try {
    const res = await fetch('/api/god/set-user-role', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actorUsername, targetUsername, role }),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal memperbarui title role pengguna.' };
  }
}

export async function godUpdateSiteCreatorName(
  actorUsername: string,
  creatorName: string
): Promise<{ success: boolean; creator?: SiteCreatorInfo; message?: string }> {
  try {
    const res = await fetch('/api/god/site-creator', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actorUsername, creatorName }),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal mengubah nama kreator beranda.' };
  }
}

export async function activateVipStatus(
  username: string,
  passCode?: string
): Promise<{ success: boolean; user?: UserProfile; message?: string }> {
  try {
    const res = await fetch('/api/users/toggle-vip', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, passCode }),
    });
    return await res.json();
  } catch (err) {
    return { success: false, message: 'Gagal mengaktifkan VIP' };
  }
}

export async function toggleUserVipByOwner(
  ownerUsername: string,
  targetUsername: string,
  grantVip: boolean
): Promise<{ success: boolean; user?: UserProfile; message?: string }> {
  try {
    const res = await fetch('/api/users/toggle-vip', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: ownerUsername, targetUsername, grantVip }),
    });
    return await res.json();
  } catch (err) {
    return { success: false, message: 'Gagal mengubah status VIP pengguna' };
  }
}

export async function fetchVipPassword(
  ownerUsername: string
): Promise<{ success: boolean; vipPassword?: string; message?: string }> {
  try {
    const res = await fetch(`/api/vip/password?username=${encodeURIComponent(ownerUsername)}`);
    return await res.json();
  } catch (err) {
    return { success: false, message: 'Gagal memuat password VIP' };
  }
}

export async function updateVipPassword(
  ownerUsername: string,
  newPassword: string
): Promise<{ success: boolean; vipPassword?: string; message?: string }> {
  try {
    const res = await fetch('/api/vip/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: ownerUsername, newPassword }),
    });
    return await res.json();
  } catch (err) {
    return { success: false, message: 'Gagal memperbarui password VIP' };
  }
}

let cachedCustomBadgesList: CustomBadgeFileItem[] | null = null;

export async function fetchCustomBadgesList(forceRefresh = false): Promise<CustomBadgeFileItem[]> {
  if (cachedCustomBadgesList && !forceRefresh) {
    return cachedCustomBadgesList;
  }
  try {
    const res = await fetch('/api/custom-badges-list');
    const data = await res.json();
    if (data.success && Array.isArray(data.badges)) {
      cachedCustomBadgesList = data.badges;
      return data.badges;
    }
    return [];
  } catch {
    return [];
  }
}

export async function fetchCustomBadges(): Promise<{
  success: boolean;
  badges: CustomBadgeItem[];
  message?: string;
}> {
  try {
    const res = await fetch('/api/custom-badges');
    return await res.json();
  } catch {
    return { success: false, badges: [] };
  }
}

export async function updateGodAvatar(
  username: string,
  avatar: string,
  options?: { isGod?: boolean; displayName?: string }
): Promise<{ success: boolean; user?: UserProfile; message?: string }> {
  try {
    const res = await fetch('/api/users/avatar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username,
        avatar,
        ...(options?.isGod !== undefined ? { isGod: options.isGod } : {}),
        ...(options?.displayName ? { displayName: options.displayName } : {}),
      }),
    });
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      if (res.status === 413) {
        return { success: false, message: 'Ukuran file foto terlalu besar untuk server.' };
      }
      return { success: false, message: `Server mengembalikan respons tidak valid (HTTP ${res.status}).` };
    }
  } catch {
    return { success: false, message: 'Gagal menyimpan foto profil ke server' };
  }
}

export async function fetchSecurityStatus(): Promise<{
  success: boolean;
  isProtected: boolean;
  hint: string;
}> {
  try {
    const res = await fetch('/api/security/status');
    return await res.json();
  } catch {
    return { success: false, isProtected: true, hint: '' };
  }
}

export async function verifyWebPasswordServer(
  password: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const res = await fetch('/api/security/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal menghubungi server verifikasi sandi' };
  }
}

export async function fetchWebSecurityConfig(username: string): Promise<{
  success: boolean;
  password?: string;
  isProtected?: boolean;
  hint?: string;
  message?: string;
}> {
  try {
    const res = await fetch(`/api/security/config?username=${encodeURIComponent(username)}`);
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal memuat pengaturan sandi web' };
  }
}

export async function updateWebSecurityConfig(params: {
  username: string;
  password: string;
  isProtected: boolean;
  hint: string;
}): Promise<{
  success: boolean;
  password?: string;
  isProtected?: boolean;
  hint?: string;
  message?: string;
}> {
  try {
    const res = await fetch('/api/security/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal menyimpan password web ke server' };
  }
}

export async function fetchUserProfile(
  username: string,
  options?: { sessionCheck?: boolean }
): Promise<{
  success: boolean;
  user?: UserProfile;
  tryoutHistory?: TryoutHistoryItem[];
  pvpHistory?: PvPHistoryItem[];
  banned?: boolean;
  isBanned?: boolean;
  reason?: string;
  banReason?: string;
  bannedReason?: string;
  bannedAt?: string;
  bannedBy?: string;
  message?: string;
}> {
  try {
    const query = options?.sessionCheck ? '?sessionCheck=1' : '';
    const res = await fetch(`/api/users/${encodeURIComponent(username)}${query}`);
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal mengambil data profil' };
  }
}

export async function fetchPublicProfiles(): Promise<{
  success: boolean;
  profiles: LeaderboardEntry[];
}> {
  try {
    const res = await fetch('/api/profiles');
    return await res.json();
  } catch {
    return { success: false, profiles: [] };
  }
}

export interface SiteCreatorInfo {
  username: string;
  creatorLabel: string;
  displayName: string;
  avatar: string;
  isGod: boolean;
  isOwner?: boolean;
  isVip?: boolean;
  activeBadgeId?: string;
  ownerNameEffect?: UserProfile['ownerNameEffect'];
  ownerNameAnimation?: UserProfile['ownerNameAnimation'];
  godBorderStyle?: UserProfile['godBorderStyle'];
  godTitleStyle?: UserProfile['godTitleStyle'];
  godNameStyle?: UserProfile['godNameStyle'];
  godDisplayRole?: UserProfile['godDisplayRole'];
  hasProfile?: boolean;
}

export async function fetchSiteCreator(): Promise<{
  success: boolean;
  creator: SiteCreatorInfo | null;
}> {
  try {
    const res = await fetch('/api/site-creator');
    return await res.json();
  } catch {
    return { success: false, creator: null };
  }
}

export async function updateUserBioProfile(
  username: string,
  params: {
    bio?: string;
    isProfilePublic?: boolean;
    ownerThemeId?: string;
  }
): Promise<{ success: boolean; user?: UserProfile; message?: string }> {
  try {
    const res = await fetch('/api/users/bio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, ...params }),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal menyimpan pengaturan profil publik' };
  }
}

export async function recordProfileView(
  targetUsername: string,
  viewerUsername?: string
): Promise<{ success: boolean; profileViews?: number }> {
  try {
    const res = await fetch(`/api/users/${encodeURIComponent(targetUsername)}/view`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ viewerUsername }),
    });
    return await res.json();
  } catch {
    return { success: false };
  }
}

export async function toggleProfileLike(
  targetUsername: string,
  likerUsername: string
): Promise<{
  success: boolean;
  liked?: boolean;
  profileLikes?: number;
  likedBy?: string[];
  message?: string;
}> {
  try {
    const res = await fetch(`/api/users/${encodeURIComponent(targetUsername)}/like`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ likerUsername }),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal memperbarui apresiasi profil' };
  }
}

export function getShareableProfileUrl(username: string): string {
  try {
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('profile', username.replace(/^@/, '').trim().toLowerCase());
    return url.toString();
  } catch {
    return `?profile=${encodeURIComponent(username)}`;
  }
}

export async function fetchGlobalLeaderboard(): Promise<{ success: boolean; leaderboard: LeaderboardEntry[] }> {
  try {
    const res = await fetch('/api/leaderboard');
    return await res.json();
  } catch {
    return { success: false, leaderboard: [] };
  }
}

export async function cleanDemoLeaderboardData(): Promise<{ success: boolean; message?: string }> {
  try {
    const res = await fetch('/api/admin/clean-demo-data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal menghubungi server' };
  }
}

export async function recordTryoutHistory(data: {
  username: string;
  quizTitle: string;
  score: number;
  accuracy: number;
  correctCount: number;
  totalQuestions: number;
  timeSpentSeconds: number;
}): Promise<boolean> {
  try {
    const res = await fetch('/api/history/tryout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    return result.success;
  } catch {
    return false;
  }
}

export async function fetchActiveRooms(): Promise<{ success: boolean; rooms: any[] }> {
  try {
    const res = await fetch('/api/rooms');
    return await res.json();
  } catch {
    return { success: false, rooms: [] };
  }
}

export async function createPvPRoom(data: {
  name: string;
  hostUsername: string;
  questions: any[];
  quizTitle: string;
  noTimer?: boolean;
  readQuestionTimer?: number;
  questionTimer: number;
  answerTimer?: number;
}): Promise<{
  success: boolean;
  roomCode?: string;
  room?: PvPRoom;
  banned?: boolean;
  reason?: string;
  message?: string;
}> {
  try {
    const res = await fetch('/api/rooms/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  } catch {
    return { success: false, message: 'Gagal membuat room' };
  }
}

// WebSocket Helper for Real-Time PvP & Global Session Events
export class PvPWebSocketManager {
  private ws: WebSocket | null = null;
  private messageHandlers: ((data: any) => void)[] = [];
  private openHandlers: (() => void)[] = [];
  private closeHandlers: (() => void)[] = [];
  private pendingQueue: any[] = [];
  private shouldReconnect = true;

  connect() {
    this.shouldReconnect = true;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}/ws`;

    this.ws = new WebSocket(wsUrl);

    this.ws.onopen = () => {
      // Flush any messages queued while connecting
      while (this.pendingQueue.length > 0 && this.ws && this.ws.readyState === WebSocket.OPEN) {
        const queued = this.pendingQueue.shift();
        this.ws.send(JSON.stringify(queued));
      }
      this.openHandlers.forEach((h) => h());
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this.messageHandlers.forEach((h) => h(data));
      } catch (err) {
        console.error('Failed to parse WS message:', err);
      }
    };

    this.ws.onclose = () => {
      this.closeHandlers.forEach((h) => h());
      if (this.shouldReconnect) {
        setTimeout(() => {
          if (this.shouldReconnect) this.connect();
        }, 3000);
      }
    };

    this.ws.onerror = (err) => {
      console.warn('WebSocket error:', err);
    };
  }

  send(data: any) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    } else {
      this.pendingQueue.push(data);
    }
  }

  onMessage(handler: (data: any) => void) {
    this.messageHandlers.push(handler);
    return () => {
      this.messageHandlers = this.messageHandlers.filter((h) => h !== handler);
    };
  }

  onOpen(handler: () => void) {
    this.openHandlers.push(handler);
    return () => {
      this.openHandlers = this.openHandlers.filter((h) => h !== handler);
    };
  }

  onClose(handler: () => void) {
    this.closeHandlers.push(handler);
    return () => {
      this.closeHandlers = this.closeHandlers.filter((h) => h !== handler);
    };
  }

  disconnect() {
    this.shouldReconnect = false;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}

export async function fetchUserSavedQuizzes(
  username: string
): Promise<{ success: boolean; quizzes: SavedQuiz[]; message?: string }> {
  try {
    const res = await fetch(`/api/users/${encodeURIComponent(username)}/saved-quizzes`);
    const data = await res.json();
    if (res.ok && data?.success && Array.isArray(data.quizzes)) {
      return { success: true, quizzes: data.quizzes };
    }
    return { success: false, quizzes: [], message: data?.message };
  } catch {
    return { success: false, quizzes: [], message: 'Gagal memuat riwayat file kuis dari server.' };
  }
}

export async function saveUserSavedQuiz(
  username: string,
  quiz: SavedQuiz
): Promise<{ success: boolean; savedId?: string; count?: number; message?: string }> {
  try {
    const res = await fetch(`/api/users/${encodeURIComponent(username)}/saved-quizzes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quiz }),
    });
    const data = await res.json();
    if (res.ok && data?.success) {
      return { success: true, savedId: data.savedId, count: data.count };
    }
    return { success: false, message: data?.message || 'Gagal menyimpan riwayat file kuis ke server.' };
  } catch {
    return { success: false, message: 'Gagal menghubungi server untuk menyimpan riwayat kuis.' };
  }
}

export async function deleteUserSavedQuiz(
  username: string,
  quizId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const res = await fetch(
      `/api/users/${encodeURIComponent(username)}/saved-quizzes/${encodeURIComponent(quizId)}`,
      { method: 'DELETE' }
    );
    const data = await res.json();
    if (res.ok && data?.success) {
      return { success: true };
    }
    return { success: false, message: data?.message };
  } catch {
    return { success: false, message: 'Gagal menghapus riwayat file kuis dari server.' };
  }
}

