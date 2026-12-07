import { FlashcardQuestion, OptionKey } from '../types';

const BASE_OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];
const ALL_OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D', 'E'];

/**
 * Cryptographically strong random number generator between 0 and 1.
 * Falls back to Math.random if Web Crypto API is unavailable.
 */
export function secureRandom(): number {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] / (0xffffffff + 1);
  }
  return Math.random();
}

/**
 * Fisher-Yates unbiased array shuffle algorithm using secure random.
 */
export function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(secureRandom() * (i + 1));
    const temp = arr[i];
    arr[i] = arr[j];
    arr[j] = temp;
  }
  return arr;
}

/**
 * Safely returns the active option keys for a question:
 * - ['A', 'B', 'C', 'D', 'E'] if option E has text, image, or is the correctAnswer
 * - ['A', 'B', 'C', 'D'] otherwise
 */
export function getActiveOptionKeys(q: FlashcardQuestion | null | undefined): OptionKey[] {
  if (!q) return [...BASE_OPTION_KEYS];
  const hasOptEText = typeof q.options?.E === 'string' && q.options.E.trim().length > 0;
  const hasOptEImage = typeof q.optionImages?.E === 'string' && q.optionImages.E.trim().length > 0;
  const isCorrectE = String(q.correctAnswer || '').trim().toUpperCase() === 'E';
  if (hasOptEText || hasOptEImage || isCorrectE) {
    return [...ALL_OPTION_KEYS];
  }
  return [...BASE_OPTION_KEYS];
}

/**
 * Normalizes a question's correctAnswer to a valid OptionKey present in its activeKeys.
 */
function normalizeCorrectKey(rawKey: unknown, activeKeys: OptionKey[]): OptionKey {
  const upper = String(rawKey || '')
    .trim()
    .toUpperCase();
  if (activeKeys.includes(upper as OptionKey)) {
    return upper as OptionKey;
  }
  return activeKeys[0] || 'A';
}

/**
 * Deranges an array of questions so that no question stays in its original index
 * when there are at least 2 questions (uses original indices, never breaks on duplicate/missing IDs).
 */
export function derangeQuestions(questions: FlashcardQuestion[]): FlashcardQuestion[] {
  if (!Array.isArray(questions) || questions.length <= 1) {
    return Array.isArray(questions) ? [...questions] : [];
  }

  const indexed = questions.map((item, origIdx) => ({ item, origIdx }));

  // Fast exact case for 2 items: guaranteed swap
  if (indexed.length === 2) {
    return [indexed[1].item, indexed[0].item];
  }

  let attempts = 0;
  while (attempts < 35) {
    const candidate = shuffleArray(indexed);
    const hasFixedPoint = candidate.some((entry, idx) => entry.origIdx === idx);
    if (!hasFixedPoint) {
      return candidate.map((entry) => entry.item);
    }
    attempts++;
  }

  // Deterministic guaranteed derangement fallback: non-zero cyclic shift (0 fixed points guaranteed)
  const offset = 1 + Math.floor(secureRandom() * (indexed.length - 1));
  return indexed.map((_, idx) => indexed[(idx + offset) % indexed.length].item);
}

/**
 * Generates an evenly distributed, non-repeating sequence of target correct answer
 * keys ('A'-'D' or 'A'-'E') across N questions.
 */
export function generateBalancedAnswerKeys(
  count: number,
  availableKeys: OptionKey[] = BASE_OPTION_KEYS
): OptionKey[] {
  const keys: OptionKey[] = availableKeys.length >= 2 ? [...availableKeys] : [...BASE_OPTION_KEYS];
  if (count <= 0) return [];
  if (count === 1) return [keys[Math.floor(secureRandom() * keys.length)]];

  const pool: OptionKey[] = [];
  const fullCycles = Math.floor(count / keys.length);
  const remainder = count % keys.length;

  for (let c = 0; c < fullCycles; c++) {
    pool.push(...keys);
  }

  const extraKeys = shuffleArray([...keys]);
  for (let r = 0; r < remainder; r++) {
    pool.push(extraKeys[r]);
  }

  // Multi-attempt shuffle to guarantee NO consecutive identical keys
  let attempts = 0;
  while (attempts < 40) {
    const candidate = shuffleArray(pool);
    let hasConsecutiveSame = false;
    for (let i = 0; i < candidate.length - 1; i++) {
      if (candidate[i] === candidate[i + 1]) {
        hasConsecutiveSame = true;
        break;
      }
    }
    if (!hasConsecutiveSame) {
      return candidate;
    }
    attempts++;
  }

  // Greedy resolution for any remaining adjacent collisions
  const result = shuffleArray(pool);
  for (let i = 0; i < result.length - 1; i++) {
    if (result[i] === result[i + 1]) {
      for (let j = 0; j < result.length; j++) {
        if (
          result[j] !== result[i] &&
          (j === 0 || result[j - 1] !== result[i]) &&
          (j === result.length - 1 || result[j + 1] !== result[i])
        ) {
          const temp = result[i + 1];
          result[i + 1] = result[j];
          result[j] = temp;
          break;
        }
      }
    }
  }

  return result;
}

/**
 * Generates balanced, non-repeating target keys where each question may independently
 * have either 4 options (A-D) or 5 options (A-E).
 */
function generatePerQuestionBalancedKeys(questionList: FlashcardQuestion[]): OptionKey[] {
  if (questionList.length === 0) return [];

  const keySets = questionList.map((q) => getActiveOptionKeys(q));
  const allSameCount = keySets.every((ks) => ks.length === keySets[0].length);
  if (allSameCount) {
    return generateBalancedAnswerKeys(questionList.length, keySets[0]);
  }

  // Mixed 4-option and 5-option quiz: pick least-used valid key avoiding consecutive duplicates
  const usageCounts: Record<OptionKey, number> = { A: 0, B: 0, C: 0, D: 0, E: 0 };
  const result: OptionKey[] = [];

  for (let i = 0; i < keySets.length; i++) {
    const allowed = keySets[i];
    const prevKey = i > 0 ? result[i - 1] : null;
    const nonRepeating = allowed.filter((k) => k !== prevKey);
    const candidates = nonRepeating.length > 0 ? nonRepeating : allowed;

    const minUsage = Math.min(...candidates.map((k) => usageCounts[k]));
    const leastUsed = candidates.filter((k) => usageCounts[k] === minUsage);
    const chosen = leastUsed[Math.floor(secureRandom() * leastUsed.length)] || allowed[0];

    result.push(chosen);
    usageCounts[chosen] += 1;
  }

  return result;
}

/**
 * Shuffles options (A-D or A-E) for a question by placing the correct answer (text + image)
 * into targetKey and randomizing all remaining incorrect options (text + image) into the other slots.
 */
export function shuffleQuestionWithOptionsTarget(
  q: FlashcardQuestion,
  targetKey: OptionKey
): FlashcardQuestion {
  const activeKeys = getActiveOptionKeys(q);
  const safeCorrectKey = normalizeCorrectKey(q.correctAnswer, activeKeys);
  const safeTargetKey: OptionKey = activeKeys.includes(targetKey)
    ? targetKey
    : activeKeys[Math.floor(secureRandom() * activeKeys.length)];

  const originalOptions = q.options || { A: '', B: '', C: '', D: '' };
  const originalImages = q.optionImages;

  const correctEntry = {
    text: typeof originalOptions[safeCorrectKey] === 'string' ? originalOptions[safeCorrectKey]! : '',
    image: originalImages?.[safeCorrectKey],
  };

  const incorrectKeys = activeKeys.filter((k) => k !== safeCorrectKey);
  const incorrectEntries = shuffleArray(
    incorrectKeys.map((k) => ({
      text: typeof originalOptions[k] === 'string' ? originalOptions[k]! : '',
      image: originalImages?.[k],
    }))
  );

  const remainingKeys = shuffleArray(activeKeys.filter((k) => k !== safeTargetKey));

  const newOptions: FlashcardQuestion['options'] = {
    A: '',
    B: '',
    C: '',
    D: '',
    ...(activeKeys.includes('E') ? { E: '' } : {}),
  };
  const newOptionImages: Partial<Record<OptionKey, string>> = {};

  // Place correct entry (text + image paired) in target slot
  newOptions[safeTargetKey] = correctEntry.text;
  if (correctEntry.image) {
    newOptionImages[safeTargetKey] = correctEntry.image;
  }

  // Place remaining incorrect entries in remaining slots
  remainingKeys.forEach((key, idx) => {
    const entry = incorrectEntries[idx];
    if (!entry) return;
    newOptions[key] = entry.text;
    if (entry.image) {
      newOptionImages[key] = entry.image;
    }
  });

  const hasAnyOptionImg = activeKeys.some((k) => Boolean(newOptionImages[k]));

  return {
    ...q,
    options: newOptions,
    optionImages: hasAnyOptionImg ? newOptionImages : undefined,
    correctAnswer: safeTargetKey,
  };
}

/**
 * Normalizes a single question cleanly without mutating the source reference.
 */
function cloneAndNormalizeQuestion(q: FlashcardQuestion, fallbackIdx: number): FlashcardQuestion {
  const activeKeys = getActiveOptionKeys(q);
  const safeCorrect = normalizeCorrectKey(q.correctAnswer, activeKeys);
  const opts = q.options || { A: '', B: '', C: '', D: '' };
  const imgs = q.optionImages;

  const cleanOptions: FlashcardQuestion['options'] = {
    A: typeof opts.A === 'string' ? opts.A : String(opts.A ?? ''),
    B: typeof opts.B === 'string' ? opts.B : String(opts.B ?? ''),
    C: typeof opts.C === 'string' ? opts.C : String(opts.C ?? ''),
    D: typeof opts.D === 'string' ? opts.D : String(opts.D ?? ''),
    ...(activeKeys.includes('E')
      ? { E: typeof opts.E === 'string' ? opts.E : String(opts.E ?? '') }
      : {}),
  };

  const cleanImages: Partial<Record<OptionKey, string>> = {};
  if (imgs) {
    for (const k of activeKeys) {
      if (typeof imgs[k] === 'string' && imgs[k]!.trim().length > 0) {
        cleanImages[k] = imgs[k];
      }
    }
  }
  const hasAnyImg = activeKeys.some((k) => Boolean(cleanImages[k]));

  return {
    ...q,
    id: q.id || `q-auto-${fallbackIdx}`,
    question: typeof q.question === 'string' ? q.question : String(q.question ?? ''),
    options: cleanOptions,
    optionImages: hasAnyImg ? cleanImages : undefined,
    correctAnswer: safeCorrect,
  };
}

/**
 * Prepares questions for a quiz session based on user settings:
 * - Shuffles question ordering completely (derangement) if shuffleQuestions is enabled
 * - Shuffles options (A-D or A-E, preserving text + image pairs) with balanced non-repeating key distribution if shuffleOptions is enabled
 */
export function prepareQuizQuestions(
  rawQuestions: FlashcardQuestion[],
  options: { shuffleQuestions: boolean; shuffleOptions: boolean }
): FlashcardQuestion[] {
  if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) return [];

  // Deep clone & normalize every question to prevent mutations or malformed option errors
  let list: FlashcardQuestion[] = rawQuestions
    .filter((q): q is FlashcardQuestion => Boolean(q && typeof q === 'object'))
    .map((q, idx) => cloneAndNormalizeQuestion(q, idx));

  if (list.length === 0) return [];

  // 1. Shuffle Questions with complete derangement (index-based)
  if (options.shuffleQuestions && list.length > 1) {
    list = derangeQuestions(list);
  }

  // 2. Shuffle Options (supports both 4-option A-D and 5-option A-E + image options)
  if (options.shuffleOptions) {
    const balancedKeys = generatePerQuestionBalancedKeys(list);
    list = list.map((q, idx) => {
      const activeKeys = getActiveOptionKeys(q);
      const targetKey = balancedKeys[idx] || activeKeys[idx % activeKeys.length];
      return shuffleQuestionWithOptionsTarget(q, targetKey);
    });
  }

  return list;
}
