import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  normalizeArabic,
  normalizeWithMap,
  findMatchRanges,
  countMatches,
  highlightHtml,
  buildSnippet,
  escapeHtml,
  findChapterForPage,
  scanUrls
} from '../js/search-utils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const collection = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'data', 'collection.json'), 'utf8')
);

test('normalizeArabic folds diacritics, alef variants, ya, and taa marbuta', () => {
  assert.equal(normalizeArabic('الإِمَامُ الشَّافِعِيُّ'), 'الامام الشافعي');
  assert.equal(normalizeArabic('رَوْضَةُ الطَّالِبِينَ'), 'روضه الطالبين');
  assert.equal(normalizeArabic('استوى على العرش'), 'استوي علي العرش');
});

test('findMatchRanges maps normalized matches back to original voweled offsets', () => {
  const voweled = 'وَنَقَلَ الشَّيْخُ مُحْيِي الدِّينِ النَّوَوِيُّ رَضِيَ اللَّهُ عَنْهُ';
  const ranges = findMatchRanges(voweled, 'النووي');
  assert.equal(ranges.length, 1);
  const [start, end] = ranges[0];
  assert.equal(voweled.slice(start, end), 'النَّوَوِيُّ');
});

test('highlightHtml wraps voweled Arabic matches and escapes HTML safely', () => {
  const sample = 'قال <script>alert(1)</script> الشَّافِعِيُّ رضي الله عنه';
  const out = highlightHtml(sample, 'الشافعي');
  assert.ok(out.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(out.includes('<mark>الشَّافِعِيُّ</mark>'));
  assert.ok(!out.includes('<script>'));
});

test('buildSnippet aligns around original offsets even after long voweled prefix', () => {
  const prefix = 'بِسْمِ اللَّهِ الرَّحْمَـٰنِ الرَّحِيمِ '.repeat(12);
  const target = 'القَاضِي الحُسَيْنُ';
  const suffix = ' عَنْ نَصِّ الإِمَامِ الشَّافِعِيِّ رَضِيَ اللَّهُ عَنْهُ';
  const full = prefix + target + suffix;
  const res = buildSnippet(full, 'القاضي الحسين', 40);
  assert.equal(res.count, 1);
  assert.ok(res.snippet.includes('القَاضِي الحُسَيْنُ'), `Snippet missed target: ${res.snippet}`);
  assert.equal(res.prefix, true);
});

test('countMatches finds multiple occurrences across a page', () => {
  const text = 'الشَّافِعِيُّ قال كذا وقال الشافعي أيضا';
  assert.equal(countMatches(text, 'الشافعي'), 2);
});

test('findChapterForPage resolves Vol 1, Vol 2, split Bab 9, and out-of-range', () => {
  const chs = collection.chapters;
  assert.equal(findChapterForPage(chs, 1, 53), 0);
  assert.equal(findChapterForPage(chs, 1, 500), 9);
  assert.equal(findChapterForPage(chs, 2, 10), 9);
  assert.equal(findChapterForPage(chs, 2, 430), 15);
  assert.equal(findChapterForPage(chs, 2, 542), 16);
  assert.equal(findChapterForPage(chs, 1, 999), null);
  assert.equal(findChapterForPage(chs, 2, 1), null);
});

test('scanUrls builds valid official Archive.org IIIF and BookReader URLs', () => {
  const u = scanUrls(2, 429);
  assert.equal(
    u.image,
    'https://iiif.archive.org/image/iiif/2/njmmuhtdi%2Fnmrm2_jp2.zip%2Fnmrm2_jp2%2Fnmrm2_0429.jp2/full/1000,/0/default.jpg'
  );
  assert.equal(u.viewer, 'https://archive.org/details/njmmuhtdi/nmrm2/page/n429/mode/1up');
});

test('escapeHtml handles special characters and empty values', () => {
  assert.equal(escapeHtml(null), '');
  assert.equal(escapeHtml(`"a" & 'b' <c>`), '&quot;a&quot; &amp; &#039;b&#039; &lt;c&gt;');
});
