import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import { FlashcardQuestion } from '../types';

/**
 * Normalizes a header key to lowercase alphanumeric for robust column matching
 */
function normalizeHeaderKey(key: string): string {
  return String(key || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Finds the column index in a header array matching any of possibleKeys,
 * optionally excluding columns whose normalized name contains forbidden substrings
 * (e.g., so "Gambar A" never accidentally matches "Pilihan A").
 */
function findColumnIndex(
  headers: string[],
  possibleKeys: string[],
  excludeSubstrings: string[] = []
): number {
  const normalizedHeaders = headers.map(normalizeHeaderKey);
  const isExcluded = (h: string) =>
    excludeSubstrings.some((ex) => ex && h.includes(ex));

  // 1. Exact match
  for (const target of possibleKeys) {
    const normTarget = normalizeHeaderKey(target);
    const exactIdx = normalizedHeaders.findIndex(
      (h) => h === normTarget && !isExcluded(h)
    );
    if (exactIdx !== -1) return exactIdx;
  }

  // 2. Prefix match (e.g. "Gambar Soal (Opsional)", "Pertanyaan (LaTeX)")
  for (const target of possibleKeys) {
    const normTarget = normalizeHeaderKey(target);
    if (normTarget.length < 3) continue;
    const prefixIdx = normalizedHeaders.findIndex(
      (h) => h.startsWith(normTarget) && !isExcluded(h)
    );
    if (prefixIdx !== -1) return prefixIdx;
  }

  // 3. Contains match for multi-word headers (e.g. "Teks Pertanyaan LaTeX", "Kunci Jawaban Benar")
  for (const target of possibleKeys) {
    const normTarget = normalizeHeaderKey(target);
    if (normTarget.length < 4) continue;
    const includesIdx = normalizedHeaders.findIndex(
      (h) => h.includes(normTarget) && !isExcluded(h)
    );
    if (includesIdx !== -1) return includesIdx;
  }

  return -1;
}

/**
 * Validates and normalizes an image URL or base64 data URI from an Excel cell
 */
function normalizeImageUrl(raw: unknown): string | undefined {
  if (raw === undefined || raw === null) return undefined;
  const val = String(raw).trim();
  if (!val) return undefined;
  // Guard against LaTeX expressions starting with slash-like patterns or plain text
  if (val.startsWith('\\')) return undefined;
  if (
    val.startsWith('http://') ||
    val.startsWith('https://') ||
    val.startsWith('data:image/') ||
    (val.startsWith('/') && /\.(png|jpe?g|gif|webp|svg|bmp)(\?.*)?$/i.test(val))
  ) {
    return val;
  }
  return undefined;
}

/**
 * Resolves a MIME type from an image filename inside an XLSX archive
 */
function getImageMimeType(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.bmp')) return 'image/bmp';
  return 'image/png';
}

/**
 * Resolves a relative path from an XML relationship inside an XLSX zip archive
 */
function resolveZipPath(baseDir: string, target: string): string {
  if (target.startsWith('/')) {
    return target.slice(1);
  }
  const baseParts = baseDir ? baseDir.split('/').filter(Boolean) : [];
  const targetParts = target.split('/').filter(Boolean);
  for (const part of targetParts) {
    if (part === '..') {
      baseParts.pop();
    } else if (part !== '.') {
      baseParts.push(part);
    }
  }
  return baseParts.join('/');
}

/**
 * Extracts embedded images placed inside an .xlsx worksheet using JSZip
 * Returns a Map keyed by `${row0}:${col0}` (0-indexed sheet row and column) -> data URI
 */
async function extractEmbeddedExcelImages(
  arrayBuffer: ArrayBuffer,
  sheetNumber1Based: number = 1
): Promise<Map<string, string>> {
  const cellImageMap = new Map<string, string>();
  try {
    const zip = await JSZip.loadAsync(arrayBuffer);

    let drawingPath = `xl/drawings/drawing${sheetNumber1Based}.xml`;

    const sheetRelsFile = zip.file(`xl/worksheets/_rels/sheet${sheetNumber1Based}.xml.rels`);
    if (sheetRelsFile) {
      const sheetRelsXml = await sheetRelsFile.async('text');
      const drawingMatch = sheetRelsXml.match(
        /Type="[^"]*\/drawing"[^>]*Target="([^"]+)"|Target="([^"]+)"[^>]*Type="[^"]*\/drawing"/i
      );
      const rawTarget = drawingMatch?.[1] || drawingMatch?.[2];
      if (rawTarget) {
        drawingPath = resolveZipPath('xl/worksheets', rawTarget);
      }
    }

    const drawingFile = zip.file(drawingPath);
    if (!drawingFile) {
      return cellImageMap;
    }

    const drawingDir = drawingPath.includes('/')
      ? drawingPath.slice(0, drawingPath.lastIndexOf('/'))
      : '';
    const drawingFileName = drawingPath.split('/').pop() || 'drawing1.xml';
    const drawingRelsPath = `${drawingDir}/_rels/${drawingFileName}.rels`;
    const drawingRelsFile = zip.file(drawingRelsPath);
    if (!drawingRelsFile) {
      return cellImageMap;
    }

    const drawingRelsXml = await drawingRelsFile.async('text');
    const relMap = new Map<string, string>();
    const relRegex = /<Relationship\b[^>]*>/gi;
    let relTagMatch: RegExpExecArray | null;
    while ((relTagMatch = relRegex.exec(drawingRelsXml)) !== null) {
      const tag = relTagMatch[0];
      const idMatch = tag.match(/\bId="([^"]+)"/i);
      const targetMatch = tag.match(/\bTarget="([^"]+)"/i);
      if (idMatch && targetMatch) {
        relMap.set(idMatch[1], resolveZipPath(drawingDir, targetMatch[1]));
      }
    }

    const drawingXml = await drawingFile.async('text');
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(drawingXml, 'application/xml');

    const anchors = [
      ...Array.from(xmlDoc.getElementsByTagName('*')).filter(
        (el) => el.localName === 'twoCellAnchor' || el.localName === 'oneCellAnchor'
      ),
    ];

    const mediaCache = new Map<string, string>();

    for (const anchor of anchors) {
      const fromEl = Array.from(anchor.children).find((c) => c.localName === 'from');
      if (!fromEl) continue;

      const colEl = Array.from(fromEl.children).find((c) => c.localName === 'col');
      const rowEl = Array.from(fromEl.children).find((c) => c.localName === 'row');
      if (!colEl || !rowEl) continue;

      const colIdx = parseInt(colEl.textContent || '', 10);
      const rowIdx = parseInt(rowEl.textContent || '', 10);
      if (Number.isNaN(colIdx) || Number.isNaN(rowIdx)) continue;

      const blipEl = Array.from(anchor.getElementsByTagName('*')).find(
        (el) => el.localName === 'blip'
      );
      if (!blipEl) continue;

      const embedId =
        blipEl.getAttribute('r:embed') ||
        blipEl.getAttributeNS(
          'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
          'embed'
        );
      if (!embedId) continue;

      const mediaPath = relMap.get(embedId);
      if (!mediaPath) continue;

      let dataUri = mediaCache.get(mediaPath);
      if (!dataUri) {
        const mediaFile = zip.file(mediaPath);
        if (!mediaFile) continue;
        const base64 = await mediaFile.async('base64');
        const mime = getImageMimeType(mediaPath);
        dataUri = `data:${mime};base64,${base64}`;
        mediaCache.set(mediaPath, dataUri);
      }

      const key = `${rowIdx}:${colIdx}`;
      if (!cellImageMap.has(key)) {
        cellImageMap.set(key, dataUri);
      }
    }
  } catch {
    // Non-zip formats (.csv, .xls, .tex) or sheets without embedded media simply return empty map
  }
  return cellImageMap;
}

/**
 * Checks if a string contains Arabic characters or diacritics
 */
export function isArabicText(text: string): boolean {
  if (!text) return false;
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text);
}

/**
 * Normalizes Arabic text and ensures isolated diacritical marks (harakat)
 * have an appropriate carrier so that harakat are visibly rendered.
 */
export function normalizeHarakatText(text: string): string {
  if (!text) return '';
  const trimmed = text.trim();

  const isOnlyDiacritics = /^[\u064B-\u065F\u0670\s]+$/.test(trimmed);
  if (isOnlyDiacritics) {
    return `ـ${trimmed.trim()}`;
  }

  return trimmed;
}

/**
 * Clean option text while strictly preserving LaTeX expressions ($...$, \frac, a - b),
 * numbers, mathematical formulas, and Arabic harakat / diacritics.
 */
export function cleanOptionText(text: string): string {
  if (!text) return '';
  const raw = String(text).trim();
  if (!raw) return '';

  // Never strip prefix if option starts with LaTeX delimiter or backslash command
  if (raw.startsWith('$') || raw.startsWith('\\')) {
    return normalizeHarakatText(raw);
  }

  // Only strip unambiguous option labels like "A. ", "B) ", "(C) ", "[D] ", "A: "
  // Avoid stripping "a - b" or "a-b" algebraic expressions!
  const prefixRegex = /^(\s*(?:(\(|\[)[A-Da-d](\)|\])|[A-Da-d](\)|\.|\:))\s+)/;
  let cleaned = raw;
  if (prefixRegex.test(raw)) {
    const candidate = raw.replace(prefixRegex, '').trim();
    if (candidate.length > 0) {
      cleaned = candidate;
    }
  }

  return normalizeHarakatText(cleaned);
}

/**
 * Safely extract a raw string from a SheetJS cell object, recovering LaTeX/math formulas
 * when Excel mistakenly treats a cell starting with "=" (e.g. "= \frac{1}{2}") as a broken formula (#NAME?).
 */
function readSafeCellString(cell: XLSX.CellObject | undefined): string {
  if (!cell) return '';

  // If Excel flagged a formula error (e.g. #NAME?, #VALUE!) because the user typed "= \frac{1}{2}" or "= 2x+1"
  if (cell.t === 'e' && typeof cell.f === 'string' && cell.f.trim().length > 0) {
    return `=${cell.f.trim()}`;
  }

  // String cell: preserve exact raw LaTeX backslashes, braces, and newlines
  if (cell.t === 's') {
    return String(cell.v ?? '').trim();
  }

  // Formatted display string (preserves fractions/numbers nicely) or raw value
  if (typeof cell.w === 'string' && cell.w.trim().length > 0 && !cell.w.startsWith('#')) {
    return cell.w.trim();
  }

  if (cell.v !== undefined && cell.v !== null) {
    return String(cell.v).trim();
  }

  if (typeof cell.f === 'string' && cell.f.trim().length > 0) {
    return `=${cell.f.trim()}`;
  }

  return '';
}

/**
 * Converts a SheetJS worksheet into a 2D string matrix safely without losing formula-error LaTeX cells.
 */
function worksheetToSafeMatrix(worksheet: XLSX.WorkSheet): {
  matrix: string[][];
  startRowOffset: number;
  startColOffset: number;
} {
  const ref = worksheet['!ref'];
  if (!ref) {
    // Fallback: inspect cell keys directly
    const fallback = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1, defval: '' });
    return {
      matrix: fallback.map((row) =>
        (Array.isArray(row) ? row : []).map((c) => String(c ?? '').trim())
      ),
      startRowOffset: 0,
      startColOffset: 0,
    };
  }

  const range = XLSX.utils.decode_range(ref);
  const numRows = range.e.r - range.s.r + 1;
  const numCols = range.e.c - range.s.c + 1;

  // Guard against absurdly sparse Excel ranges with empty formatting rows (cap to reasonable bounds)
  const maxRows = Math.min(numRows, 5000);
  const maxCols = Math.min(numCols, 64);

  const matrix: string[][] = [];
  for (let r = 0; r < maxRows; r++) {
    const rowArr: string[] = [];
    for (let c = 0; c < maxCols; c++) {
      const addr = XLSX.utils.encode_cell({ r: range.s.r + r, c: range.s.c + c });
      rowArr.push(readSafeCellString(worksheet[addr] as XLSX.CellObject | undefined));
    }
    matrix.push(rowArr);
  }

  return {
    matrix,
    startRowOffset: range.s.r || 0,
    startColOffset: range.s.c || 0,
  };
}

/**
 * Normalizes math/LaTeX string for lenient equality comparison against Kunci Jawaban
 */
function normalizeMathForMatch(text: string): string {
  return String(text || '')
    .trim()
    .replace(/^\$\$?|\$\$?$/g, '')
    .replace(/^\\\(|\\\)$/g, '')
    .replace(/^\\\[|\\\]$/g, '')
    .replace(/\s+/g, '')
    .toLowerCase();
}

/**
 * Resolves Kunci Jawaban ('A' | 'B' | 'C' | 'D') safely even when options or key contain LaTeX.
 */
function resolveCorrectAnswer(
  rawKey: string,
  options: { A: string; B: string; C: string; D: string },
  rawOptions: { A: string; B: string; C: string; D: string }
): 'A' | 'B' | 'C' | 'D' {
  const trimmed = String(rawKey || '').trim();
  if (!trimmed) return 'A';

  const upper = trimmed.toUpperCase();

  // 1. Direct single letter A/B/C/D or A./A)/A: or (A)/[A]
  const directLetter = upper.match(/^(?:\(|\[)?([ABCD])(?:\)|\]|\.|\:)?$/);
  if (directLetter) {
    return directLetter[1] as 'A' | 'B' | 'C' | 'D';
  }

  // 2. Numeric key 1/2/3/4
  if (upper === '1') return 'A';
  if (upper === '2') return 'B';
  if (upper === '3') return 'C';
  if (upper === '4') return 'D';

  // 3. Labeled key like "Pilihan B", "Opsi C", "Option D", "Jawaban B", "Kunci: C"
  const labeledMatch = upper.match(
    /(?:PILIHAN|OPSI|OPTION|OPT|JAWABAN|KUNCI|ANSWER|CHOICE|HURUF)\s*[:\-]?\s*\(?([ABCD1-4])\)?/i
  );
  if (labeledMatch) {
    const token = labeledMatch[1].toUpperCase();
    if (token === '1') return 'A';
    if (token === '2') return 'B';
    if (token === '3') return 'C';
    if (token === '4') return 'D';
    if (token === 'A' || token === 'B' || token === 'C' || token === 'D') {
      return token;
    }
  }

  // 4. Exact or math-normalized comparison with option text (handles LaTeX answers like "$\frac{1}{2}$")
  const normKeyMath = normalizeMathForMatch(trimmed);
  const keys: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
  for (const k of keys) {
    const optClean = options[k];
    const optRaw = rawOptions[k];
    if (
      (optClean && normalizeMathForMatch(optClean) === normKeyMath) ||
      (optRaw && normalizeMathForMatch(optRaw) === normKeyMath)
    ) {
      return k;
    }
  }

  // 5. Starts with "A. ...", "B) ..."
  const startMatch = upper.match(/^(?:\(|\[)?([ABCD])(?:\)|\]|\.|\:)\s+/);
  if (startMatch) {
    return startMatch[1] as 'A' | 'B' | 'C' | 'D';
  }

  // 6. Standalone word boundary letter A/B/C/D (never grabs 'A' from "JAWABAN" or "\FRAC")
  const wordBoundaryMatch = upper.match(/(?:^|[\s(:])([ABCD])(?:$|[\s).,:])/);
  if (wordBoundaryMatch) {
    return wordBoundaryMatch[1] as 'A' | 'B' | 'C' | 'D';
  }

  return 'A';
}

interface ColumnMap {
  headerRowIdx: number;
  dataStartRow: number;
  colQuestion: number;
  colOptA: number;
  colOptB: number;
  colOptC: number;
  colOptD: number;
  colKey: number;
  colQuestionImg: number;
  colImgA: number;
  colImgB: number;
  colImgC: number;
  colImgD: number;
  colExplanation: number;
}

const QUESTION_KEYS = [
  'Pertanyaan',
  'Question',
  'Question Text',
  'Soal',
  'Teks Soal',
  'Isi Soal',
  'Pertanyaan Soal',
  'Pertanyaan Latex',
  'Soal Latex',
  'Latex',
  'Prompt',
  'Teks Pertanyaan',
  'Uraian Soal',
];

const OPT_A_KEYS = ['Pilihan A', 'Option A', 'Opsi A', 'Jawaban A', 'Choice A', 'Opt A', 'A', 'Pilihan 1', 'Option 1', 'Opsi 1', 'Choice 1'];
const OPT_B_KEYS = ['Pilihan B', 'Option B', 'Opsi B', 'Jawaban B', 'Choice B', 'Opt B', 'B', 'Pilihan 2', 'Option 2', 'Opsi 2', 'Choice 2'];
const OPT_C_KEYS = ['Pilihan C', 'Option C', 'Opsi C', 'Jawaban C', 'Choice C', 'Opt C', 'C', 'Pilihan 3', 'Option 3', 'Opsi 3', 'Choice 3'];
const OPT_D_KEYS = ['Pilihan D', 'Option D', 'Opsi D', 'Jawaban D', 'Choice D', 'Opt D', 'D', 'Pilihan 4', 'Option 4', 'Opsi 4', 'Choice 4'];

const KEY_KEYS = [
  'Kunci Jawaban',
  'Kunci',
  'Jawaban Benar',
  'Jawaban',
  'Answer Key',
  'Correct Answer',
  'Correct',
  'Answer',
  'Key',
  'Solusi',
];

const QUESTION_IMG_KEYS = [
  'Gambar Soal',
  'Visual Soal',
  'Gambar',
  'Visual',
  'Image',
  'Image URL',
  'Foto Soal',
  'Media',
  'Laras Gambar',
];

const IMG_A_KEYS = ['Gambar A', 'Visual A', 'Image A', 'Foto A', 'Gambar Pilihan A', 'Visual Pilihan A', 'Gambar Opsi A'];
const IMG_B_KEYS = ['Gambar B', 'Visual B', 'Image B', 'Foto B', 'Gambar Pilihan B', 'Visual Pilihan B', 'Gambar Opsi B'];
const IMG_C_KEYS = ['Gambar C', 'Visual C', 'Image C', 'Foto C', 'Gambar Pilihan C', 'Visual Pilihan C', 'Gambar Opsi C'];
const IMG_D_KEYS = ['Gambar D', 'Visual D', 'Image D', 'Foto D', 'Gambar Pilihan D', 'Visual Pilihan D', 'Gambar Opsi D'];

const EXPLANATION_KEYS = [
  'Pembahasan',
  'Penjelasan',
  'Explanation',
  'Keterangan',
  'Penyelesaian',
  'Catatan',
];

/**
 * Scans the first 15 rows of a sheet to find the true header row (skipping title/banner rows),
 * and falls back gracefully to positional columns if the sheet has no headers.
 */
function detectColumns(matrix: string[][]): ColumnMap | null {
  const imgExcludes = ['gambar', 'visual', 'image', 'foto', 'media'];
  let bestScore = -1;
  let bestMap: ColumnMap | null = null;

  const scanLimit = Math.min(matrix.length, 15);
  for (let r = 0; r < scanLimit; r++) {
    const row = matrix[r] || [];
    if (!row.some((cell) => cell.length > 0)) continue;

    const colQuestion = findColumnIndex(row, QUESTION_KEYS, imgExcludes);
    const colOptA = findColumnIndex(row, OPT_A_KEYS, imgExcludes);
    const colOptB = findColumnIndex(row, OPT_B_KEYS, imgExcludes);
    const colOptC = findColumnIndex(row, OPT_C_KEYS, imgExcludes);
    const colOptD = findColumnIndex(row, OPT_D_KEYS, imgExcludes);
    const colKey = findColumnIndex(row, KEY_KEYS, imgExcludes);
    const colQuestionImg = findColumnIndex(row, QUESTION_IMG_KEYS);
    const colImgA = findColumnIndex(row, IMG_A_KEYS);
    const colImgB = findColumnIndex(row, IMG_B_KEYS);
    const colImgC = findColumnIndex(row, IMG_C_KEYS);
    const colImgD = findColumnIndex(row, IMG_D_KEYS);
    const colExplanation = findColumnIndex(row, EXPLANATION_KEYS, imgExcludes);

    let score = 0;
    if (colQuestion !== -1) score += 3;
    if (colOptA !== -1) score += 2;
    if (colOptB !== -1) score += 2;
    if (colOptC !== -1) score += 1;
    if (colOptD !== -1) score += 1;
    if (colKey !== -1) score += 2;

    if (score > bestScore && score >= 4) {
      bestScore = score;
      bestMap = {
        headerRowIdx: r,
        dataStartRow: r + 1,
        colQuestion,
        colOptA,
        colOptB,
        colOptC,
        colOptD,
        colKey,
        colQuestionImg,
        colImgA,
        colImgB,
        colImgC,
        colImgD,
        colExplanation,
      };
    }
  }

  if (bestMap) {
    // If question column matched but option columns didn't (e.g. non-standard labels), infer adjacent columns
    if (bestMap.colQuestion !== -1 && bestMap.colOptA === -1 && bestMap.colOptB === -1) {
      const base = bestMap.colQuestion;
      bestMap.colOptA = base + 1;
      bestMap.colOptB = base + 2;
      bestMap.colOptC = base + 3;
      bestMap.colOptD = base + 4;
      if (bestMap.colKey === -1) bestMap.colKey = base + 5;
    }
    return bestMap;
  }

  // Fallback for headerless sheets: find first row with >= 5 non-empty cells
  for (let r = 0; r < Math.min(matrix.length, 10); r++) {
    const row = matrix[r] || [];
    const nonEmptyCount = row.filter((c) => c.length > 0).length;
    if (nonEmptyCount >= 5) {
      // Check if col 0 looks like a sequence number ("1", "01", "No")
      const c0 = row[0] || '';
      const hasNumberCol =
        /^(?:no\.?|#|\d{1,4}\.?)$/i.test(c0) && row.length >= 6 && (row[1] || '').length > 0;
      const offset = hasNumberCol ? 1 : 0;
      const isProbableHeader = /^(?:no\.?|pertanyaan|soal|question)$/i.test(c0);

      return {
        headerRowIdx: isProbableHeader ? r : -1,
        dataStartRow: isProbableHeader ? r + 1 : r,
        colQuestion: offset,
        colOptA: offset + 1,
        colOptB: offset + 2,
        colOptC: offset + 3,
        colOptD: offset + 4,
        colKey: offset + 5,
        colQuestionImg: -1,
        colImgA: -1,
        colImgB: -1,
        colImgC: -1,
        colImgD: -1,
        colExplanation: row.length > offset + 6 ? offset + 6 : -1,
      };
    }
  }

  return null;
}

/**
 * Parses a single worksheet matrix into FlashcardQuestion[]
 */
function parseSheetMatrix(
  matrix: string[][],
  startRowOffset: number,
  startColOffset: number,
  embeddedImages: Map<string, string>
): FlashcardQuestion[] {
  if (!matrix || matrix.length === 0) return [];

  const colMap = detectColumns(matrix);
  if (!colMap) return [];

  const {
    dataStartRow,
    colQuestion,
    colOptA,
    colOptB,
    colOptC,
    colOptD,
    colKey,
    colQuestionImg,
    colImgA,
    colImgB,
    colImgC,
    colImgD,
    colExplanation,
  } = colMap;

  const getCellText = (row: string[], colIdx: number): string => {
    if (colIdx < 0 || colIdx >= row.length) return '';
    return row[colIdx] || '';
  };

  const getEmbeddedAt = (matrixRowIdx: number, colIdx: number): string | undefined => {
    if (colIdx < 0) return undefined;
    const absRow = startRowOffset + matrixRowIdx;
    const absCol = startColOffset + colIdx;
    return embeddedImages.get(`${absRow}:${absCol}`);
  };

  const questions: FlashcardQuestion[] = [];

  for (let r = dataStartRow; r < matrix.length; r++) {
    const row = matrix[r] || [];
    const rawQuestionText = getCellText(row, colQuestion);

    const questionImage =
      normalizeImageUrl(getCellText(row, colQuestionImg)) ||
      getEmbeddedAt(r, colQuestionImg) ||
      getEmbeddedAt(r, colQuestion);

    if (!rawQuestionText && !questionImage) {
      continue;
    }

    const questionText = rawQuestionText || 'Perhatikan gambar visual di bawah ini:';

    const imgA =
      normalizeImageUrl(getCellText(row, colImgA)) ||
      getEmbeddedAt(r, colImgA) ||
      getEmbeddedAt(r, colOptA);
    const imgB =
      normalizeImageUrl(getCellText(row, colImgB)) ||
      getEmbeddedAt(r, colImgB) ||
      getEmbeddedAt(r, colOptB);
    const imgC =
      normalizeImageUrl(getCellText(row, colImgC)) ||
      getEmbeddedAt(r, colImgC) ||
      getEmbeddedAt(r, colOptC);
    const imgD =
      normalizeImageUrl(getCellText(row, colImgD)) ||
      getEmbeddedAt(r, colImgD) ||
      getEmbeddedAt(r, colOptD);

    const rawCellA = getCellText(row, colOptA);
    const rawCellB = getCellText(row, colOptB);
    const rawCellC = getCellText(row, colOptC);
    const rawCellD = getCellText(row, colOptD);

    const directUrlA = normalizeImageUrl(rawCellA);
    const directUrlB = normalizeImageUrl(rawCellB);
    const directUrlC = normalizeImageUrl(rawCellC);
    const directUrlD = normalizeImageUrl(rawCellD);

    const finalImgA = imgA || directUrlA;
    const finalImgB = imgB || directUrlB;
    const finalImgC = imgC || directUrlC;
    const finalImgD = imgD || directUrlD;

    const rawOptA = directUrlA ? '' : rawCellA || (finalImgA ? '' : 'Pilihan A');
    const rawOptB = directUrlB ? '' : rawCellB || (finalImgB ? '' : 'Pilihan B');
    const rawOptC = directUrlC ? '' : rawCellC || (finalImgC ? '' : 'Pilihan C');
    const rawOptD = directUrlD ? '' : rawCellD || (finalImgD ? '' : 'Pilihan D');

    const optA = cleanOptionText(rawOptA);
    const optB = cleanOptionText(rawOptB);
    const optC = cleanOptionText(rawOptC);
    const optD = cleanOptionText(rawOptD);

    const rawKey = getCellText(row, colKey);
    const correctAnswer = resolveCorrectAnswer(
      rawKey,
      { A: optA, B: optB, C: optC, D: optD },
      { A: rawOptA, B: rawOptB, C: rawOptC, D: rawOptD }
    );

    const explanation = getCellText(row, colExplanation) || undefined;

    const hasOptionImages = Boolean(finalImgA || finalImgB || finalImgC || finalImgD);
    const optionImages = hasOptionImages
      ? {
          ...(finalImgA ? { A: finalImgA } : {}),
          ...(finalImgB ? { B: finalImgB } : {}),
          ...(finalImgC ? { C: finalImgC } : {}),
          ...(finalImgD ? { D: finalImgD } : {}),
        }
      : undefined;

    questions.push({
      id: `q-${r}-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      question: questionText,
      ...(questionImage ? { imageUrl: questionImage } : {}),
      options: {
        A: optA,
        B: optB,
        C: optC,
        D: optD,
      },
      ...(optionImages ? { optionImages } : {}),
      correctAnswer,
      ...(explanation ? { explanation } : {}),
    });
  }

  return questions;
}

/**
 * Strips LaTeX comment lines while preserving \% escaped percent signs
 */
function stripLatexComments(src: string): string {
  return src
    .split(/\r?\n/)
    .map((line) => {
      // Keep comment lines that explicitly hold answer keys like "% Kunci: B" or "% Answer: C"
      if (/^\s*%\s*(?:kunci|jawaban|answer|key|pembahasan|explanation)\b/i.test(line)) {
        return line.replace(/^\s*%\s*/, '');
      }
      let out = '';
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '\\' && line[i + 1] === '%') {
          out += '\\%';
          i++;
          continue;
        }
        if (line[i] === '%') break;
        out += line[i];
      }
      return out;
    })
    .join('\n');
}

/**
 * Parses direct LaTeX (.tex / .latex) quiz files supporting:
 * 1. Exam class (\question ... \begin{choices} \choice / \CorrectChoice \end{choices})
 * 2. Tabular tables (\begin{tabular} ... & ... \\ \end{tabular})
 * 3. Enumerate / numbered multiple-choice blocks (\item ... A. / B. / C. / D. + Kunci: X)
 */
function parseLatexQuizText(rawText: string): FlashcardQuestion[] {
  const cleanedDoc = stripLatexComments(rawText.replace(/^\uFEFF/, ''));

  // Extract body between \begin{document} and \end{document} if present
  const docMatch = cleanedDoc.match(/\\begin\{document\}([\s\S]*?)\\end\{document\}/);
  const body = (docMatch ? docMatch[1] : cleanedDoc).trim();

  const questions: FlashcardQuestion[] = [];

  // Pattern 1: LaTeX exam class (\question ... \begin{choices|oneparchoices} ... \end{choices|oneparchoices})
  if (/\\question\b/.test(body)) {
    const blocks = body.split(/\\question(?:\[[^\]]*\])?\s+/).slice(1);
    blocks.forEach((block, idx) => {
      const choicesMatch = block.match(
        /\\begin\{(?:choices|oneparchoices|checkboxes|oneparcheckboxes)\}([\s\S]*?)\\end\{(?:choices|oneparchoices|checkboxes|oneparcheckboxes)\}/
      );
      if (!choicesMatch) return;

      const questionText = block
        .slice(0, choicesMatch.index)
        .replace(/\\end\{questions\}[\s\S]*$/, '')
        .trim();
      const choicesBody = choicesMatch[1];
      const afterChoices = block.slice((choicesMatch.index || 0) + choicesMatch[0].length);

      const choiceRegex = /\\(CorrectChoice|choice)\b([\s\S]*?)(?=\\(?:CorrectChoice|choice)\b|$)/g;
      const parsedOpts: { text: string; isCorrect: boolean }[] = [];
      let m: RegExpExecArray | null;
      while ((m = choiceRegex.exec(choicesBody)) !== null) {
        parsedOpts.push({
          isCorrect: m[1] === 'CorrectChoice',
          text: cleanOptionText(m[2].trim()),
        });
      }

      if (!questionText || parsedOpts.length < 2) return;

      const letters: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
      let correctAnswer: 'A' | 'B' | 'C' | 'D' = 'A';
      parsedOpts.slice(0, 4).forEach((o, i) => {
        if (o.isCorrect) correctAnswer = letters[i];
      });

      const solMatch = afterChoices.match(/\\begin\{solution\}([\s\S]*?)\\end\{solution\}/);
      const explanation = solMatch ? solMatch[1].trim() : undefined;

      questions.push({
        id: `tex-q-${idx}-${Date.now().toString(36)}`,
        question: questionText,
        options: {
          A: parsedOpts[0]?.text || 'Pilihan A',
          B: parsedOpts[1]?.text || 'Pilihan B',
          C: parsedOpts[2]?.text || 'Pilihan C',
          D: parsedOpts[3]?.text || 'Pilihan D',
        },
        correctAnswer,
        ...(explanation ? { explanation } : {}),
      });
    });

    if (questions.length > 0) return questions;
  }

  // Pattern 2: LaTeX tabular table (\begin{tabular}{...} col1 & col2 & ... \\ \end{tabular})
  const tabularMatch = body.match(/\\begin\{tabular\}\{[^}]*\}([\s\S]*?)\\end\{tabular\}/);
  if (tabularMatch) {
    const rawRows = tabularMatch[1]
      .replace(/\\(?:hline|toprule|midrule|bottomrule|cline\{[^}]*\})/g, '')
      .split(/\\\\/)
      .map((r) => r.trim())
      .filter(Boolean);

    const matrix: string[][] = rawRows
      .map((r) => r.split(/(?<!\\)&/).map((cell) => cell.replace(/\\&/g, '&').trim()))
      .filter((cols) => cols.length >= 5);

    const tableQuestions = parseSheetMatrix(matrix, 0, 0, new Map());
    if (tableQuestions.length > 0) return tableQuestions;
  }

  // Pattern 3: Enumerate (\item) or numbered (1. / 2.) blocks with A./B./C./D. options
  const normalizedBody = body
    .replace(/\\begin\{(?:enumerate|itemize)\}(?:\[[^\]]*\])?/g, '\n')
    .replace(/\\end\{(?:enumerate|itemize)\}/g, '\n');

  const rawBlocks = normalizedBody
    .split(/\n(?=(?:\\item\b|\d+[\.\)]\s+))/)
    .map((b) => b.trim())
    .filter(Boolean);

  rawBlocks.forEach((block, idx) => {
    const cleanBlock = block.replace(/^(?:\\item\b|\d+[\.\)])\s*/, '').trim();
    const lines = cleanBlock.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 3) return;

    const qLines: string[] = [];
    const optMap: Partial<Record<'A' | 'B' | 'C' | 'D', string>> = {};
    let rawKey = '';
    let explanation = '';

    for (const line of lines) {
      const keyMatch = line.match(
        /^(?:\\textbf\{)?(?:kunci(?:\s+jawaban)?|jawaban(?:\s+benar)?|answer|key)\s*[:\-]\s*(.+?)\}?$/i
      );
      if (keyMatch) {
        rawKey = keyMatch[1].trim();
        continue;
      }
      const expMatch = line.match(/^(?:pembahasan|penjelasan|explanation|solusi)\s*[:\-]\s*(.+)$/i);
      if (expMatch) {
        explanation = expMatch[1].trim();
        continue;
      }
      const optMatch = line.match(/^(?:\\item\s+)?(?:\(|\[)?([A-Da-d])(?:\)|\]|\.|\:)\s+(.+)$/);
      if (optMatch) {
        const letter = optMatch[1].toUpperCase() as 'A' | 'B' | 'C' | 'D';
        optMap[letter] = cleanOptionText(optMatch[2]);
        continue;
      }
      if (Object.keys(optMap).length === 0) {
        qLines.push(line);
      }
    }

    const questionText = qLines.join('\n').trim();
    if (questionText && optMap.A && optMap.B) {
      const options = {
        A: optMap.A || 'Pilihan A',
        B: optMap.B || 'Pilihan B',
        C: optMap.C || 'Pilihan C',
        D: optMap.D || 'Pilihan D',
      };
      questions.push({
        id: `tex-enum-${idx}-${Date.now().toString(36)}`,
        question: questionText,
        options,
        correctAnswer: resolveCorrectAnswer(rawKey, options, options),
        ...(explanation ? { explanation } : {}),
      });
    }
  });

  return questions;
}

/**
 * Parse Excel (.xlsx, .xls, .csv, .tsv) or LaTeX (.tex) file content into FlashcardQuestion array.
 * Fully supports LaTeX math notation ($...$, $$...$$, \(...\), \[...\], \frac, \sqrt, etc.),
 * recovers Excel formula cells starting with "=", handles multiple sheets & title rows,
 * and supports optional question visuals & option visuals via URL/data-URI or embedded Excel images.
 */
export async function parseExcelQuizFile(file: File): Promise<FlashcardQuestion[]> {
  const fileNameLower = (file.name || '').toLowerCase();
  const data = await file.arrayBuffer();

  // 1. Direct .tex / .latex file support
  if (fileNameLower.endsWith('.tex') || fileNameLower.endsWith('.latex')) {
    const texText = new TextDecoder('utf-8').decode(data);
    const texQuestions = parseLatexQuizText(texText);
    if (texQuestions.length > 0) {
      return texQuestions;
    }
    throw new Error(
      'File LaTeX (.tex) terbaca tetapi tidak ditemukan soal pilihan ganda yang valid. Gunakan format \\question + \\begin{choices} atau daftar bernomor dengan pilihan A, B, C, D dan Kunci.'
    );
  }

  // 2. Check if a .txt or misnamed text file actually contains raw LaTeX document markup
  const isTextSpreadsheet =
    fileNameLower.endsWith('.csv') ||
    fileNameLower.endsWith('.tsv') ||
    fileNameLower.endsWith('.txt');

  let workbook: XLSX.WorkBook;

  if (isTextSpreadsheet) {
    // Decode UTF-8 explicitly so LaTeX backslashes, braces, Arabic, and math Unicode symbols never corrupt
    const rawText = new TextDecoder('utf-8').decode(data).replace(/^\uFEFF/, '');

    // If someone uploaded a LaTeX file saved as .txt, handle it seamlessly
    if (/\\documentclass|\\begin\{questions\}|\\question\b|\\begin\{tabular\}/.test(rawText)) {
      const texQuestions = parseLatexQuizText(rawText);
      if (texQuestions.length > 0) return texQuestions;
    }

    // Auto-detect delimiter for CSV/TSV (Excel in Indonesia often exports semicolon-delimited CSV!)
    const firstNonEmptyLine =
      rawText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .find((l) => l.length > 0) || '';
    const semiCount = (firstNonEmptyLine.match(/;/g) || []).length;
    const commaCount = (firstNonEmptyLine.match(/,/g) || []).length;
    const tabCount = (firstNonEmptyLine.match(/\t/g) || []).length;

    const fsChar = tabCount >= semiCount && tabCount > commaCount ? '\t' : semiCount > commaCount ? ';' : ',';

    try {
      workbook = XLSX.read(rawText, {
        type: 'string',
        raw: true,
        FS: fsChar,
      });
    } catch {
      workbook = XLSX.read(data, { type: 'array', raw: true });
    }
  } else {
    // Binary Excel (.xlsx / .xls / .ods)
    try {
      workbook = XLSX.read(data, {
        type: 'array',
        cellFormula: true,
        cellText: true,
        cellDates: false,
      });
    } catch {
      // Fallback: maybe the file has .xlsx/.xls extension but is actually UTF-8 CSV or LaTeX text
      const fallbackText = new TextDecoder('utf-8').decode(data).replace(/^\uFEFF/, '');
      if (/\\documentclass|\\begin\{questions\}|\\question\b/.test(fallbackText)) {
        const texQuestions = parseLatexQuizText(fallbackText);
        if (texQuestions.length > 0) return texQuestions;
      }
      try {
        workbook = XLSX.read(fallbackText, { type: 'string', raw: true });
      } catch {
        throw new Error(
          'File tidak dapat dibaca sebagai Excel (.xlsx/.xls/.csv) maupun LaTeX (.tex). Pastikan file tidak rusak atau terproteksi password.'
        );
      }
    }
  }

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('File Excel tidak memiliki sheet yang dapat dibaca.');
  }

  // Scan all sheets so files with a cover/petunjuk sheet still parse automatically
  for (let sIdx = 0; sIdx < workbook.SheetNames.length; sIdx++) {
    const sheetName = workbook.SheetNames[sIdx];
    const worksheet = workbook.Sheets[sheetName];
    if (!worksheet) continue;

    const { matrix, startRowOffset, startColOffset } = worksheetToSafeMatrix(worksheet);
    if (!matrix || matrix.length === 0) continue;

    // Extract any embedded images for this sheet (optional, non-blocking)
    const embeddedImages = isTextSpreadsheet
      ? new Map<string, string>()
      : await extractEmbeddedExcelImages(data, sIdx + 1);

    const parsed = parseSheetMatrix(matrix, startRowOffset, startColOffset, embeddedImages);
    if (parsed.length > 0) {
      return parsed;
    }
  }

  throw new Error(
    'Tidak ditemukan soal yang valid. Pastikan kolom sesuai format: Pertanyaan, Pilihan A, Pilihan B, Pilihan C, Pilihan D, Kunci Jawaban (mendukung teks biasa, rumus LaTeX $...$, dan gambar visual).'
  );
}

/**
 * Downloads a ready-to-use template Excel (.xlsx) file matching the exact expected format,
 * including LaTeX math examples, OPTIONAL visual columns (Gambar Soal, Gambar A-D) & Pembahasan.
 */
export function downloadExcelTemplate() {
  const templateData = [
    {
      'Pertanyaan': 'Tentukan hasil integral berikut: $\\int_0^2 3x^2\\,dx = \\dots$',
      'Gambar Soal': '',
      'Pilihan A': '$4$',
      'Pilihan B': '$6$',
      'Pilihan C': '$8$',
      'Pilihan D': '$12$',
      'Gambar A': '',
      'Gambar B': '',
      'Gambar C': '',
      'Gambar D': '',
      'Kunci Jawaban': 'C',
      'Pembahasan': 'Antiturunan $3x^2$ adalah $x^3$, sehingga $[x^3]_0^2 = 2^3 - 0^3 = 8$.',
    },
    {
      'Pertanyaan': 'Jika $f(x) = \\frac{x^2 - 4}{x - 2}$ untuk $x \\neq 2$, maka nilai $\\lim_{x \\to 2} f(x)$ adalah...',
      'Gambar Soal': '',
      'Pilihan A': '$0$',
      'Pilihan B': '$2$',
      'Pilihan C': '$4$',
      'Pilihan D': '$\\infty$',
      'Gambar A': '',
      'Gambar B': '',
      'Gambar C': '',
      'Gambar D': '',
      'Kunci Jawaban': 'C',
      'Pembahasan': 'Faktorkan pembilang: $\\frac{(x-2)(x+2)}{x-2} = x + 2$, lalu substitusi $x = 2$ menghasilkan $4$.',
    },
    {
      'Pertanyaan': 'Apa ibu kota negara Indonesia saat ini?',
      'Gambar Soal': '',
      'Pilihan A': 'Surabaya',
      'Pilihan B': 'Jakarta',
      'Pilihan C': 'Bandung',
      'Pilihan D': 'Medan',
      'Gambar A': '',
      'Gambar B': '',
      'Gambar C': '',
      'Gambar D': '',
      'Kunci Jawaban': 'B',
      'Pembahasan': 'Jakarta merupakan ibu kota negara Republik Indonesia.',
    },
    {
      'Pertanyaan': 'Berapakah nilai dari $\\sqrt{144} + \\frac{15}{3}$?',
      'Gambar Soal': '',
      'Pilihan A': '$15$',
      'Pilihan B': '$17$',
      'Pilihan C': '$19$',
      'Pilihan D': '$21$',
      'Gambar A': '',
      'Gambar B': '',
      'Gambar C': '',
      'Gambar D': '',
      'Kunci Jawaban': 'B',
      'Pembahasan': '$\\sqrt{144} = 12$ dan $\\frac{15}{3} = 5$, sehingga $12 + 5 = 17$.',
    },
    {
      'Pertanyaan': 'Planet manakah yang dijuluki sebagai Planet Merah?',
      'Gambar Soal': '',
      'Pilihan A': 'Venus',
      'Pilihan B': 'Jupiter',
      'Pilihan C': 'Mars',
      'Pilihan D': 'Saturnus',
      'Gambar A': '',
      'Gambar B': '',
      'Gambar C': '',
      'Gambar D': '',
      'Kunci Jawaban': 'C',
      'Pembahasan': 'Mars berwarna kemerahan karena kandungan oksida besi di permukaannya.',
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(templateData);

  worksheet['!cols'] = [
    { wch: 48 }, // Pertanyaan (mendukung teks & LaTeX)
    { wch: 28 }, // Gambar Soal (Opsional - URL / Sisipkan Gambar di Sel)
    { wch: 22 }, // Pilihan A
    { wch: 22 }, // Pilihan B
    { wch: 22 }, // Pilihan C
    { wch: 22 }, // Pilihan D
    { wch: 20 }, // Gambar A (Opsional)
    { wch: 20 }, // Gambar B (Opsional)
    { wch: 20 }, // Gambar C (Opsional)
    { wch: 20 }, // Gambar D (Opsional)
    { wch: 15 }, // Kunci Jawaban
    { wch: 44 }, // Pembahasan (Opsional)
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Soal Kuis');
  XLSX.writeFile(workbook, 'Template_Soal_Wayground_LaTeX_Visual.xlsx');
}

// Helper to create crisp inline SVG visual data URIs for the built-in Visual Demo Preset
const svgDataUri = (svgBody: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">${svgBody}</svg>`
  )}`;

/**
 * Built-in Preset Questions so user can test the app immediately without uploading
 */
export const SAMPLE_PRESET_QUIZZES: { title: string; desc: string; questions: FlashcardQuestion[] }[] = [
  {
    title: 'Kuis Matematika & Kalkulus (Demo LaTeX)',
    desc: '4 Soal rumus pecahan, akar, limit, dan integral dengan render LaTeX otomatis',
    questions: [
      {
        id: 'sample-latex-1',
        question: 'Tentukan nilai limit berikut:\n$$\\lim_{x \\to 3} \\frac{x^2 - 9}{x - 3}$$',
        options: {
          A: '$3$',
          B: '$6$',
          C: '$9$',
          D: '$0$',
        },
        correctAnswer: 'B',
        explanation: 'Faktorkan menjadi $\\frac{(x-3)(x+3)}{x-3} = x + 3$. Substitusi $x = 3$ menghasilkan $3 + 3 = 6$.',
      },
      {
        id: 'sample-latex-2',
        question: 'Hasil dari integral tentu $\\int_0^{\\pi} \\sin(x)\\,dx$ adalah...',
        options: {
          A: '$0$',
          B: '$1$',
          C: '$2$',
          D: '$\\pi$',
        },
        correctAnswer: 'C',
        explanation: '$\\int_0^{\\pi} \\sin(x)\\,dx = [-\\cos(x)]_0^{\\pi} = -(-1) - (-1) = 2$.',
      },
      {
        id: 'sample-latex-3',
        question: 'Jika $a = 3$ dan $b = 4$, berapakah nilai sisi miring $c = \\sqrt{a^2 + b^2}$?',
        options: {
          A: '$\\sqrt{7}$',
          B: '$5$',
          C: '$7$',
          D: '$25$',
        },
        correctAnswer: 'B',
        explanation: '$c = \\sqrt{3^2 + 4^2} = \\sqrt{9 + 16} = \\sqrt{25} = 5$.',
      },
      {
        id: 'sample-latex-4',
        question: 'Akar-akar persamaan kuadrat $x^2 - 5x + 6 = 0$ diberikan oleh rumus $x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$, yaitu...',
        options: {
          A: '$x_1 = 2,\\; x_2 = 3$',
          B: '$x_1 = -2,\\; x_2 = -3$',
          C: '$x_1 = 1,\\; x_2 = 6$',
          D: '$x_1 = -1,\\; x_2 = 6$',
        },
        correctAnswer: 'A',
        explanation: 'Persamaan $x^2 - 5x + 6 = (x - 2)(x - 3) = 0$ memiliki akar $x = 2$ dan $x = 3$.',
      },
    ],
  },
  {
    title: 'Kuis Visual Geometri & Pola (Demo Gambar)',
    desc: '3 Soal dengan Visual Soal & Visual Pilihan A-D',
    questions: [
      {
        id: 'sample-vis-1',
        question: 'Perhatikan diagram bangun datar berikut. Berapakah jumlah sudut pada bangun heksagon beraturan ini?',
        imageUrl: svgDataUri(
          `<rect width="320" height="180" rx="16" fill="#0f172a"/><polygon points="160,22 225,58 225,122 160,158 95,122 95,58" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="5"/><circle cx="160" cy="90" r="6" fill="#f43f5e"/><text x="160" y="96" text-anchor="middle" fill="#e0f2fe" font-family="sans-serif" font-size="14" font-weight="700">HEX</text>`
        ),
        options: {
          A: '5 Sudut',
          B: '6 Sudut',
          C: '7 Sudut',
          D: '8 Sudut',
        },
        correctAnswer: 'B',
        explanation: 'Heksagon (segi enam) memiliki 6 sisi dan 6 sudut dalam.',
      },
      {
        id: 'sample-vis-2',
        question: 'Manakah gambar visual yang menunjukkan bentuk Segitiga Sama Sisi berwarna Emas?',
        options: {
          A: 'Lingkaran Cyan',
          B: 'Persegi Ungu',
          C: 'Segitiga Emas',
          D: 'Belah Ketupat Merah',
        },
        optionImages: {
          A: svgDataUri(`<rect width="320" height="180" rx="16" fill="#0f172a"/><circle cx="160" cy="90" r="56" fill="rgba(34,211,238,0.25)" stroke="#22d3ee" stroke-width="6"/>`),
          B: svgDataUri(`<rect width="320" height="180" rx="16" fill="#0f172a"/><rect x="108" y="38" width="104" height="104" rx="8" fill="rgba(168,85,247,0.25)" stroke="#a855f7" stroke-width="6"/>`),
          C: svgDataUri(`<rect width="320" height="180" rx="16" fill="#0f172a"/><polygon points="160,28 228,146 92,146" fill="rgba(251,191,36,0.28)" stroke="#fbbf24" stroke-width="6"/>`),
          D: svgDataUri(`<rect width="320" height="180" rx="16" fill="#0f172a"/><polygon points="160,24 226,90 160,156 94,90" fill="rgba(244,63,94,0.25)" stroke="#f43f5e" stroke-width="6"/>`),
        },
        correctAnswer: 'C',
        explanation: 'Opsi C menampilkan segitiga sama sisi berwarna emas (#fbbf24).',
      },
      {
        id: 'sample-vis-3',
        question: 'Perhatikan rangkaian vektor panah pada diagram. Arah resultan yang tepat adalah...',
        imageUrl: svgDataUri(
          `<rect width="320" height="180" rx="16" fill="#0f172a"/><line x1="60" y1="130" x2="220" y2="130" stroke="#34d399" stroke-width="5"/><polygon points="220,130 204,121 204,139" fill="#34d399"/><line x1="220" y1="130" x2="220" y2="42" stroke="#f59e0b" stroke-width="5"/><polygon points="220,42 211,58 229,58" fill="#f59e0b"/><line x1="60" y1="130" x2="216" y2="46" stroke="#f43f5e" stroke-width="5" stroke-dasharray="8 6"/><text x="125" y="75" fill="#fda4af" font-family="sans-serif" font-size="16" font-weight="700">R = ?</text>`
        ),
        options: {
          A: 'Serong Kanan Atas (Timur Laut)',
          B: 'Serong Kiri Bawah (Barat Daya)',
          C: 'Lurus Ke Bawah (Selatan)',
          D: 'Lurus Ke Kiri (Barat)',
        },
        correctAnswer: 'A',
        explanation: 'Gabungan vektor ke kanan dan ke atas menghasilkan resultan serong kanan atas.',
      },
    ],
  },
  {
    title: 'Kuis Pengetahuan Umum & Sains',
    desc: '5 Soal tentang Geografi, Sains, dan Trivia Dunia',
    questions: [
      {
        id: 'sample-1',
        question: 'Apa nama ibukota negara Jepang?',
        options: {
          A: 'Kyoto',
          B: 'Osaka',
          C: 'Tokyo',
          D: 'Hiroshima',
        },
        correctAnswer: 'C',
      },
      {
        id: 'sample-2',
        question: 'Gas apa yang paling banyak terkandung di atmosfer bumi?',
        options: {
          A: 'Oksigen',
          B: 'Nitrogen',
          C: 'Karbon Dioksida',
          D: 'Argon',
        },
        correctAnswer: 'B',
      },
      {
        id: 'sample-3',
        question: 'Organ tubuh manusia yang berfungsi memompa darah ke seluruh tubuh adalah...',
        options: {
          A: 'Jantung',
          B: 'Paru-paru',
          C: 'Hati',
          D: 'Ginjal',
        },
        correctAnswer: 'A',
      },
      {
        id: 'sample-4',
        question: 'Siapakah ilmuwan yang mencetuskan Teori Relativitas?',
        options: {
          A: 'Isaac Newton',
          B: 'Galileo Galilei',
          C: 'Stephen Hawking',
          D: 'Albert Einstein',
        },
        correctAnswer: 'D',
      },
      {
        id: 'sample-5',
        question: 'Benua terbesar di dunia berdasarkan luas daratan adalah...',
        options: {
          A: 'Afrika',
          B: 'Asia',
          C: 'Amerika Utara',
          D: 'Eropa',
        },
        correctAnswer: 'B',
      },
    ],
  },
  {
    title: 'Kuis Huruf Hijaiyah & Tanda Harakat',
    desc: '4 Soal tanda baca harakat Arab lengkap dengan angka pilihan',
    questions: [
      {
        id: 'sample-arab-1',
        question: 'Manakah tanda harakat yang menghasilkan bunyi vokal "A" (Fathah)?',
        options: {
          A: '1. َ (Fathah)',
          B: '2. ِ (Kasrah)',
          C: '3. ُ (Dhammah)',
          D: '4. ْ (Sukun)',
        },
        correctAnswer: 'A',
      },
      {
        id: 'sample-arab-2',
        question: 'Tanda baca Tanwin Kasratain ("-in") ditunjukkan oleh nomor...',
        options: {
          A: '1. ً (Fathatain)',
          B: '2. ٍ (Kasratain)',
          C: '3. ٌ (Dhammatain)',
          D: '4. ّ (Tasydid)',
        },
        correctAnswer: 'B',
      },
      {
        id: 'sample-arab-3',
        question: 'Huruf yang berharakat Dhommah terdapat pada nomor...',
        options: {
          A: '1. بَ',
          B: '2. بِ',
          C: '3. بُ',
          D: '4. بْ',
        },
        correctAnswer: 'C',
      },
      {
        id: 'sample-arab-4',
        question: 'Tanda Sukun (mati) ditunjukkan oleh simbol nomor...',
        options: {
          A: '1. َ',
          B: '2. ِ',
          C: '3. ُ',
          D: '4. ْ',
        },
        correctAnswer: 'D',
      },
    ],
  },
];
