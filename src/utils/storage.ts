import { QuizSettings, SavedQuiz } from '../types';

const SETTINGS_KEY = 'wayground_quiz_settings_v2';
const HISTORY_KEY = 'wayground_saved_quizzes_v1';

export const DEFAULT_SETTINGS: QuizSettings = {
  themeId: 'cyber-purple',
  noTimer: false,
  readQuestionTimer: 3,
  questionTimer: 5,
  answerTimer: 3,
  soundEnabled: true,
  shuffleQuestions: true,
  shuffleOptions: true,
  bgImageUrl: null,
  bgBlur: 6,
  bgOpacity: 75,
};

export function loadStoredSettings(): QuizSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        themeId: parsed.themeId || 'cyber-purple',
        noTimer: Boolean(parsed.noTimer),
        readQuestionTimer: Number.isFinite(Number(parsed.readQuestionTimer)) ? Number(parsed.readQuestionTimer) : 3,
        questionTimer: Number.isFinite(Number(parsed.questionTimer)) ? Number(parsed.questionTimer) : 5,
        answerTimer: Number.isFinite(Number(parsed.answerTimer)) ? Number(parsed.answerTimer) : 3,
        shuffleQuestions: parsed.shuffleQuestions !== undefined ? Boolean(parsed.shuffleQuestions) : true,
        shuffleOptions: parsed.shuffleOptions !== undefined ? Boolean(parsed.shuffleOptions) : true,
      };
    }

    // Auto-migrate from v1: preserve user theme & custom timers, but enforce shuffle defaults to true
    const oldRaw = localStorage.getItem('wayground_quiz_settings_v1');
    if (oldRaw) {
      try {
        const oldParsed = JSON.parse(oldRaw);
        const migrated: QuizSettings = {
          ...DEFAULT_SETTINGS,
          themeId: oldParsed.themeId || 'cyber-purple',
          noTimer: Boolean(oldParsed.noTimer),
          readQuestionTimer: Number.isFinite(Number(oldParsed.readQuestionTimer)) ? Number(oldParsed.readQuestionTimer) : 3,
          questionTimer: Number.isFinite(Number(oldParsed.questionTimer)) ? Number(oldParsed.questionTimer) : 5,
          answerTimer: Number.isFinite(Number(oldParsed.answerTimer)) ? Number(oldParsed.answerTimer) : 3,
          soundEnabled: oldParsed.soundEnabled !== undefined ? Boolean(oldParsed.soundEnabled) : true,
          shuffleQuestions: true,
          shuffleOptions: true,
          bgImageUrl: oldParsed.bgImageUrl || null,
          bgBlur: Number(oldParsed.bgBlur) || 6,
          bgOpacity: Number(oldParsed.bgOpacity) || 75,
        };
        saveStoredSettings(migrated);
        return migrated;
      } catch {
        // fallback to default
      }
    }

    return DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveStoredSettings(settings: QuizSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error('Failed to save settings to localStorage:', err);
  }
}

const HISTORY_DB_NAME = 'wayground_quiz_history_db';
const HISTORY_DB_VERSION = 1;
const HISTORY_STORE_NAME = 'saved_quizzes';
const MAX_SAVED_QUIZZES = 30;

export function normalizeSavedQuiz(raw: unknown): SavedQuiz | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<SavedQuiz>;
  if (!Array.isArray(obj.questions) || obj.questions.length === 0) return null;

  const id =
    typeof obj.id === 'string' && obj.id.trim()
      ? obj.id.trim()
      : `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const title =
    typeof obj.title === 'string' && obj.title.trim()
      ? obj.title.trim()
      : 'Kuis Tanpa Judul';
  const fileName =
    typeof obj.fileName === 'string' && obj.fileName.trim()
      ? obj.fileName.trim()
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
    questionsCount: obj.questions.length,
    questions: obj.questions,
  };
}

function getQuizDedupKey(quiz: SavedQuiz): string {
  const normTitle = String(quiz.title || '').trim().toLowerCase();
  const normFile = String(quiz.fileName || '').trim().toLowerCase();
  return `${normTitle}::${normFile}`;
}

/**
 * Safely merges multiple SavedQuiz lists without ever dropping valid quizzes.
 * Newer uploads (earlier arguments / later uploadedAt) win on ID or (title+fileName) collision.
 */
export function mergeSavedQuizzes(...lists: SavedQuiz[][]): SavedQuiz[] {
  const byId = new Map<string, SavedQuiz>();
  const byKey = new Map<string, string>();

  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const raw of list) {
      const normalized = normalizeSavedQuiz(raw);
      if (!normalized) continue;

      const dedupKey = getQuizDedupKey(normalized);
      const existingById = byId.get(normalized.id);
      const existingIdByKey = byKey.get(dedupKey);

      if (existingById) {
        const existingTs = Date.parse(existingById.uploadedAt) || 0;
        const incomingTs = Date.parse(normalized.uploadedAt) || 0;
        if (incomingTs > existingTs) {
          byId.set(normalized.id, normalized);
          byKey.set(dedupKey, normalized.id);
        }
        continue;
      }

      if (existingIdByKey && byId.has(existingIdByKey)) {
        const prev = byId.get(existingIdByKey)!;
        const prevTs = Date.parse(prev.uploadedAt) || 0;
        const incomingTs = Date.parse(normalized.uploadedAt) || 0;
        if (incomingTs > prevTs) {
          byId.delete(existingIdByKey);
          byId.set(normalized.id, normalized);
          byKey.set(dedupKey, normalized.id);
        }
        continue;
      }

      byId.set(normalized.id, normalized);
      byKey.set(dedupKey, normalized.id);
    }
  }

  return Array.from(byId.values())
    .sort((a, b) => (Date.parse(b.uploadedAt) || 0) - (Date.parse(a.uploadedAt) || 0))
    .slice(0, MAX_SAVED_QUIZZES);
}

function openHistoryDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      resolve(null);
      return;
    }
    try {
      const req = window.indexedDB.open(HISTORY_DB_NAME, HISTORY_DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(HISTORY_STORE_NAME)) {
          db.createObjectStore(HISTORY_STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readAllFromIndexedDb(): Promise<SavedQuiz[]> {
  const db = await openHistoryDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(HISTORY_STORE_NAME, 'readonly');
      const store = tx.objectStore(HISTORY_STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = Array.isArray(req.result)
          ? req.result
              .map((item) => normalizeSavedQuiz(item))
              .filter((q): q is SavedQuiz => q !== null)
          : [];
        db.close();
        resolve(items);
      };
      req.onerror = () => {
        db.close();
        resolve([]);
      };
    } catch {
      db.close();
      resolve([]);
    }
  });
}

async function writeAllToIndexedDb(quizzes: SavedQuiz[]): Promise<boolean> {
  const db = await openHistoryDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(HISTORY_STORE_NAME, 'readwrite');
      const store = tx.objectStore(HISTORY_STORE_NAME);
      store.clear();
      for (const quiz of quizzes) {
        const normalized = normalizeSavedQuiz(quiz);
        if (normalized) {
          store.put(normalized);
        }
      }
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
      tx.onabort = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

/**
 * Best-effort non-destructive mirror to localStorage.
 * Never wipes existing localStorage quizzes if a new oversized quiz exceeds the ~5MB quota.
 */
function tryMirrorQuizzesToLocalStorage(quizzes: SavedQuiz[]): boolean {
  if (quizzes.length === 0) {
    try {
      localStorage.setItem(HISTORY_KEY, '[]');
      return true;
    } catch {
      return false;
    }
  }
  const MAX_LOCAL_MIRROR_CHARS = 2_500_000;
  const fitting: SavedQuiz[] = [];
  let totalChars = 2;

  for (const q of quizzes) {
    try {
      const serialized = JSON.stringify(q);
      if (serialized.length > 1_500_000) {
        // Oversized embedded-image quiz stays safely in IndexedDB without stalling localStorage
        continue;
      }
      if (totalChars + serialized.length + 1 > MAX_LOCAL_MIRROR_CHARS) {
        break;
      }
      fitting.push(q);
      totalChars += serialized.length + 1;
    } catch {
      // skip unserializable item
    }
  }

  if (fitting.length === 0) return false;
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(fitting));
    return true;
  } catch {
    return false;
  }
}

export function loadSavedQuizzes(): SavedQuiz[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return mergeSavedQuizzes(parsed);
    }
    return [];
  } catch {
    return [];
  }
}

export async function loadSavedQuizzesAsync(): Promise<SavedQuiz[]> {
  const localItems = loadSavedQuizzes();
  const idbItems = await readAllFromIndexedDb();
  const merged = mergeSavedQuizzes(idbItems, localItems);

  // Auto-migrate legacy localStorage quizzes into IndexedDB if IndexedDB had fewer entries
  if (merged.length > idbItems.length) {
    await writeAllToIndexedDb(merged);
  }
  return merged;
}

export async function syncSavedQuizzesToLocal(quizzes: SavedQuiz[]): Promise<SavedQuiz[]> {
  const merged = mergeSavedQuizzes(quizzes);
  await writeAllToIndexedDb(merged);
  tryMirrorQuizzesToLocalStorage(merged);
  return merged;
}

export function saveQuizHistory(quiz: SavedQuiz, currentList: SavedQuiz[] = []): SavedQuiz[] {
  const normalized = normalizeSavedQuiz(quiz);
  const existingLocal = loadSavedQuizzes();
  if (!normalized) {
    return mergeSavedQuizzes(currentList, existingLocal);
  }
  const fullUpdated = mergeSavedQuizzes([normalized], currentList, existingLocal);
  tryMirrorQuizzesToLocalStorage(fullUpdated);
  // Fire-and-forget IndexedDB persistence so synchronous callers also get full-capacity storage
  void writeAllToIndexedDb(fullUpdated);
  return fullUpdated;
}

export async function saveQuizHistoryAsync(
  quiz: SavedQuiz,
  currentList: SavedQuiz[] = []
): Promise<SavedQuiz[]> {
  const normalized = normalizeSavedQuiz(quiz);
  const existingIdb = await readAllFromIndexedDb();
  const existingLocal = loadSavedQuizzes();
  const baseMerged = mergeSavedQuizzes(currentList, existingIdb, existingLocal);
  if (!normalized) return baseMerged;

  const fullUpdated = mergeSavedQuizzes([normalized], baseMerged);
  await writeAllToIndexedDb(fullUpdated);
  tryMirrorQuizzesToLocalStorage(fullUpdated);
  return fullUpdated;
}

export function deleteSavedQuiz(id: string, currentList: SavedQuiz[] = []): SavedQuiz[] {
  const existingLocal = loadSavedQuizzes();
  const base = mergeSavedQuizzes(currentList, existingLocal);
  const updated = base.filter((q) => q.id !== id);
  tryMirrorQuizzesToLocalStorage(updated);
  void writeAllToIndexedDb(updated);
  return updated;
}

export async function deleteSavedQuizAsync(
  id: string,
  currentList: SavedQuiz[] = []
): Promise<SavedQuiz[]> {
  const existingIdb = await readAllFromIndexedDb();
  const existingLocal = loadSavedQuizzes();
  const base = mergeSavedQuizzes(currentList, existingIdb, existingLocal);
  const updated = base.filter((q) => q.id !== id);
  await writeAllToIndexedDb(updated);
  tryMirrorQuizzesToLocalStorage(updated);
  return updated;
}

