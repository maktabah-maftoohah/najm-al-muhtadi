/**
 * Maktabah Maftoohah — Najm al-Muhtadi
 * Arabic-aware search, pagination, and Archive.org scan utilities
 * (Pure ES6 module — zero DOM dependencies so it can be unit-tested directly in Node.)
 */

// Tashkeel (U+064B–U+065F), superscript alef (U+0670), and tatweel (U+0640)
const DROP_RE = /[\u064B-\u065F\u0670\u0640]/;

const CHAR_FOLD = {
  'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا',
  'ى': 'ي', 'ئ': 'ي',
  'ة': 'ه',
  'ؤ': 'و'
};

/**
 * Normalize Arabic text for diacritic-insensitive search.
 * @param {string} str
 * @returns {string}
 */
export function normalizeArabic(str) {
  return normalizeWithMap(str).norm;
}

/**
 * Normalize text and return an index map back to the original string.
 * map[i] = index in `str` of the character that produced norm[i].
 * Whitespace runs are collapsed to a single space.
 * @param {string} str
 * @returns {{norm: string, map: number[]}}
 */
export function normalizeWithMap(str) {
  const src = str == null ? '' : String(str);
  let norm = '';
  const map = [];
  let prevSpace = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (DROP_RE.test(ch)) continue;
    if (/\s/.test(ch)) {
      if (prevSpace) continue;
      norm += ' ';
      map.push(i);
      prevSpace = true;
      continue;
    }
    prevSpace = false;
    const folded = (CHAR_FOLD[ch] || ch).toLowerCase();
    for (const f of folded) {
      norm += f;
      map.push(i);
    }
  }
  return { norm, map };
}

/**
 * Find all match ranges of `query` inside `text` (diacritic-insensitive).
 * Ranges are expressed in ORIGINAL text offsets: [start, endExclusive].
 * Trailing diacritics after the last matched letter are included so
 * highlighting never splits a base letter from its haraka.
 * @param {string} text
 * @param {string} query
 * @param {{norm: string, map: number[]}} [pre]
 * @returns {Array<[number, number]>}
 */
export function findMatchRanges(text, query, pre) {
  const src = text == null ? '' : String(text);
  const q = normalizeArabic(query).trim();
  if (!q || !src) return [];
  const { norm, map } = pre || normalizeWithMap(src);
  const ranges = [];
  let from = 0;
  while (from <= norm.length - q.length) {
    const pos = norm.indexOf(q, from);
    if (pos === -1) break;
    const start = map[pos];
    let end = map[pos + q.length - 1] + 1;
    while (end < src.length && DROP_RE.test(src[end])) end++;
    ranges.push([start, end]);
    from = pos + q.length;
  }
  return ranges;
}

/**
 * Count matches of `query` in `text`.
 * @param {string} text
 * @param {string} query
 * @param {{norm: string, map: number[]}} [pre]
 * @returns {number}
 */
export function countMatches(text, query, pre) {
  return findMatchRanges(text, query, pre).length;
}

/**
 * Escape a string for safe insertion into HTML.
 * @param {string} str
 * @returns {string}
 */
export function escapeHtml(str) {
  if (str == null || str === '') return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Return HTML of `text` with every diacritic-insensitive match of `query`
 * wrapped in <mark>. All text segments are HTML-escaped.
 * @param {string} text
 * @param {string} query
 * @returns {string}
 */
export function highlightHtml(text, query) {
  const src = text == null ? '' : String(text);
  const ranges = findMatchRanges(src, query);
  if (ranges.length === 0) return escapeHtml(src);
  let out = '';
  let cursor = 0;
  for (const [s, e] of ranges) {
    out += escapeHtml(src.slice(cursor, s));
    out += `<mark>${escapeHtml(src.slice(s, e))}</mark>`;
    cursor = e;
  }
  out += escapeHtml(src.slice(cursor));
  return out;
}

/**
 * Build a snippet around the first match, cut at ORIGINAL offsets.
 * @param {string} text
 * @param {string} query
 * @param {number} [radius=110]
 * @param {{norm: string, map: number[]}} [pre]
 * @returns {{snippet: string, prefix: boolean, suffix: boolean, count: number}}
 */
export function buildSnippet(text, query, radius = 110, pre) {
  const src = text == null ? '' : String(text);
  const ranges = findMatchRanges(src, query, pre);
  if (ranges.length === 0) {
    return { snippet: src.slice(0, radius * 2), prefix: false, suffix: src.length > radius * 2, count: 0 };
  }
  const [s, e] = ranges[0];
  let start = Math.max(0, s - radius);
  let end = Math.min(src.length, e + radius);
  if (start > 0) {
    const sp = src.indexOf(' ', start);
    if (sp !== -1 && sp < s) start = sp + 1;
  }
  if (end < src.length) {
    const sp = src.lastIndexOf(' ', end);
    if (sp > e) end = sp;
  }
  return {
    snippet: src.slice(start, end),
    prefix: start > 0,
    suffix: end < src.length,
    count: ranges.length
  };
}

/**
 * Resolve which chapter contains a given printed (volume, page) across the whole 2-volume book.
 * Supports `volume_page_spans` (preferred) and falls back to `page_range`.
 * @param {Array<object>} chapters
 * @param {number} volume 1 or 2
 * @param {number} page printed page number
 * @returns {number|null} chapter number or null if out of range
 */
export function findChapterForPage(chapters, volume, page) {
  const volNum = Number(volume);
  const pageNum = Number(page);
  if (!Number.isFinite(volNum) || !Number.isFinite(pageNum) || pageNum <= 0) return null;

  for (const ch of chapters || []) {
    if (Array.isArray(ch.volume_page_spans) && ch.volume_page_spans.length > 0) {
      for (const span of ch.volume_page_spans) {
        if (span.volume === volNum && pageNum >= span.start_page && pageNum <= span.end_page) {
          return ch.number;
        }
      }
      continue;
    }
    const pr = ch.page_range;
    if (!pr) continue;
    const key = (v, p) => v * 100000 + p;
    const target = key(volNum, pageNum);
    if (target >= key(pr.start_volume, pr.start_page) && target <= key(pr.end_volume, pr.end_page)) {
      return ch.number;
    }
  }
  return null;
}

/**
 * Official Internet Archive IIIF & BookReader URLs for a given volume and 0-based leaf.
 * Item `njmmuhtdi` holds two volumes: nmrm1 (Vol. 1) and nmrm2 (Vol. 2).
 * Verified against scans: printed_page = leaf + 1 in both volumes.
 * @param {number} volume 1 or 2
 * @param {number} leaf 0-based scan leaf index
 * @returns {{image: string, imageLarge: string, imageFallback: string, viewer: string}}
 */
export function scanUrls(volume, leaf) {
  const book = `nmrm${volume}`;
  const padded = String(leaf).padStart(4, '0');
  const iiifId = `njmmuhtdi%2F${book}_jp2.zip%2F${book}_jp2%2F${book}_${padded}.jp2`;
  return {
    image: `https://iiif.archive.org/image/iiif/2/${iiifId}/full/1000,/0/default.jpg`,
    imageLarge: `https://iiif.archive.org/image/iiif/2/${iiifId}/full/max/0/default.jpg`,
    imageFallback: `https://archive.org/download/njmmuhtdi/${book}_jp2.zip/${book}_jp2%2F${book}_${padded}.jp2&ext=jpg`,
    viewer: `https://archive.org/details/njmmuhtdi/${book}/page/n${leaf}/mode/1up`
  };
}

/**
 * Simple debounce utility.
 * @param {Function} fn
 * @param {number} waitMs
 * @returns {Function}
 */
export function debounce(fn, waitMs = 220) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), waitMs);
  };
}
