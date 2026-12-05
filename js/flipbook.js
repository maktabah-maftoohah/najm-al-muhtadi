/**
 * Maktabah Maftoohah — Najm al-Muhtadi RTL Evidence Flipbook
 * Zero-build ES6 viewer powered by self-hosted WebP page scans (./pages/v{vol}/{leaf4}.webp).
 */

import { escapeHtml, findChapterForPage, scanUrls } from './search-utils.js';

const STRINGS = {
  ms: {
    backText: '← Pembaca',
    title: 'Flipbook Najm al-Muhtadi',
    volShort: 'Jil.',
    volFull: 'Jilid',
    pageShort: 'Hlm.',
    pageFull: 'Halaman',
    leafWord: 'Daun',
    coverLabel: 'Kulit Hadapan',
    jumpPlaceholder: 'Hlm',
    jumpBtn: 'Pergi',
    hal551Btn: '★ Hal. 551',
    spreadTwo: '📖 2 Hlm',
    spreadOne: '📄 1 Hlm',
    copyLink: '🔗 Salin Pautan Bukti',
    copied: 'Pautan bukti disalin!',
    evidenceBtn: '📜 Teks & Terjemahan',
    evidenceTitle: 'Teks Rujukan & Terjemahan',
    targetBadge: '★ Rujukan Sasaran',
    transMsLabel: 'Terjemahan Bahasa Melayu',
    transEnLabel: 'English Translation',
    jumpOutOfRange: 'Halaman di luar julat jilid ini.',
    noChapterText: 'Tiada teks bab berindeks untuk daun hadapan/belakang ini.',
    chapterWord: 'Bab'
  },
  en: {
    backText: '← Reader',
    title: 'Najm al-Muhtadi Flipbook',
    volShort: 'Vol.',
    volFull: 'Volume',
    pageShort: 'p.',
    pageFull: 'Page',
    leafWord: 'Leaf',
    coverLabel: 'Front Cover',
    jumpPlaceholder: 'Page',
    jumpBtn: 'Go',
    hal551Btn: '★ p. 551',
    spreadTwo: '📖 2 Pages',
    spreadOne: '📄 1 Page',
    copyLink: '🔗 Copy Evidence Link',
    copied: 'Evidence link copied!',
    evidenceBtn: '📜 Text & Translation',
    evidenceTitle: 'Reference Text & Translation',
    targetBadge: '★ Target Reference',
    transMsLabel: 'Malay Translation',
    transEnLabel: 'English Translation',
    jumpOutOfRange: 'Page is out of range for this volume.',
    noChapterText: 'Front/back matter leaf — no indexed chapter text.',
    chapterWord: 'Ch.'
  },
  ar: {
    backText: '→ القارئ',
    title: 'متصفح كتاب نجم المهتدي',
    volShort: 'ج',
    volFull: 'الجزء',
    pageShort: 'ص',
    pageFull: 'صفحة',
    leafWord: 'ورقة',
    coverLabel: 'الغلاف',
    jumpPlaceholder: 'ص',
    jumpBtn: 'انتقال',
    hal551Btn: '★ ص ٥٥١',
    spreadTwo: '📖 صفحتان',
    spreadOne: '📄 صفحة',
    copyLink: '🔗 نسخ رابط التوثيق',
    copied: 'تم نسخ رابط التوثيق!',
    evidenceBtn: '📜 النص والترجمة',
    evidenceTitle: 'النص والترجمة المرافقة',
    targetBadge: '★ الموضع المقصود',
    transMsLabel: 'الترجمة الملايوية',
    transEnLabel: 'الترجمة الإنجليزية',
    jumpOutOfRange: 'رقم الصفحة خارج نطاق هذا الجزء.',
    noChapterText: 'صفحة غلاف أو فهرس أولي.',
    chapterWord: 'الباب'
  }
};

class FlipbookApp {
  constructor() {
    this.lang = 'ms';
    this.manifest = null;
    this.collection = null;
    this.chapterCache = new Map();

    this.edition = 'print';
    this.volume = 2;
    this.leaf = 429; // defaults to Vol. 2, p. 430 (hal. 551) when no params given
    this.targetVol = 2;
    this.targetLeaf = 429;
    this.singleMode = window.innerWidth < 820;
    this.zoom = 100;

    // DOM refs
    this.fbBackLink = document.getElementById('fbBackLink');
    this.fbBrandText = document.getElementById('fbBrandText');
    this.fbTitle = document.getElementById('fbTitle');
    this.fbPageIndicator = document.getElementById('fbPageIndicator');
    this.fbVol1Btn = document.getElementById('fbVol1Btn');
    this.fbVol2Btn = document.getElementById('fbVol2Btn');
    this.fbEditionSelect = document.getElementById('fbEditionSelect');
    this.fbChapterSelect = document.getElementById('fbChapterSelect');
    this.fbJumpInput = document.getElementById('fbJumpInput');
    this.fbJumpBtn = document.getElementById('fbJumpBtn');
    this.fbHal551Btn = document.getElementById('fbHal551Btn');
    this.fbSpreadToggleBtn = document.getElementById('fbSpreadToggleBtn');
    this.fbZoomOutBtn = document.getElementById('fbZoomOutBtn');
    this.fbZoomResetBtn = document.getElementById('fbZoomResetBtn');
    this.fbZoomInBtn = document.getElementById('fbZoomInBtn');
    this.fbCopyLinkBtn = document.getElementById('fbCopyLinkBtn');
    this.fbEvidenceBtn = document.getElementById('fbEvidenceBtn');
    this.fbFullscreenBtn = document.getElementById('fbFullscreenBtn');
    this.fbThemeBtn = document.getElementById('fbThemeBtn');
    this.fbLangBtn = document.getElementById('fbLangBtn');

    this.fbViewport = document.getElementById('fbViewport');
    this.fbBook = document.getElementById('fbBook');
    this.fbPageLeft = document.getElementById('fbPageLeft');
    this.fbPageRight = document.getElementById('fbPageRight');
    this.fbSpine = document.getElementById('fbSpine');
    this.fbImgLeft = document.getElementById('fbImgLeft');
    this.fbImgRight = document.getElementById('fbImgRight');
    this.fbCapLeft = document.getElementById('fbCapLeft');
    this.fbCapRight = document.getElementById('fbCapRight');
    this.fbTargetLeft = document.getElementById('fbTargetLeft');
    this.fbTargetRight = document.getElementById('fbTargetRight');
    this.fbPrevBtn = document.getElementById('fbPrevBtn');
    this.fbNextBtn = document.getElementById('fbNextBtn');
    this.fbScrubber = document.getElementById('fbScrubber');
    this.fbScrubberStart = document.getElementById('fbScrubberStart');
    this.fbScrubberEnd = document.getElementById('fbScrubberEnd');
    this.fbScrubberStatus = document.getElementById('fbScrubberStatus');
    this.fbEvidenceDrawer = document.getElementById('fbEvidenceDrawer');
    this.fbEvidenceTitle = document.getElementById('fbEvidenceTitle');
    this.fbEvidenceBody = document.getElementById('fbEvidenceBody');
    this.fbEvidenceCloseBtn = document.getElementById('fbEvidenceCloseBtn');
    this.fbToast = document.getElementById('fbToast');
  }

  t(key) {
    return STRINGS[this.lang]?.[key] || STRINGS.ms[key] || key;
  }

  activeEditionConfig() {
    const eds = this.manifest?.editions;
    if (Array.isArray(eds) && eds.length > 0) {
      return eds.find(e => e.id === this.edition) || eds[0];
    }
    return null;
  }

  maxLeaf(vol = this.volume) {
    const ed = this.activeEditionConfig();
    const info = ed?.volumes?.[String(vol)] || this.manifest?.volumes?.[String(vol)];
    return info ? info.total_leaves - 1 : (vol === 1 ? 639 : 671);
  }

  leafImageUrl(vol, leaf) {
    const ed = this.activeEditionConfig();
    const volDir = ed?.volumes?.[String(vol)]?.dir;
    if (volDir) return `${volDir}/${String(leaf).padStart(4, '0')}.webp`;
    return scanUrls(vol, leaf).image;
  }

  async init() {
    this.setupTheme();
    this.parseUrl();
    this.bindEvents();

    const [manResp, colResp] = await Promise.all([
      fetch('./data/flipbook-manifest.json').catch(() => null),
      fetch('./data/collection.json')
    ]);
    if (manResp && manResp.ok) {
      this.manifest = await manResp.json();
      const eds = this.manifest?.editions || [];
      if (this.fbEditionSelect && eds.length > 1) {
        this.fbEditionSelect.hidden = false;
        this.fbEditionSelect.innerHTML = eds.map(ed => `<option value="${escapeHtml(ed.id)}">${escapeHtml(ed[`label_${this.lang}`] || ed.label_ms)}</option>`).join('');
        this.fbEditionSelect.value = this.edition;
        this.fbEditionSelect.addEventListener('change', (e) => {
          this.edition = e.target.value;
          this.renderSpread();
        });
      }
    }
    this.collection = await colResp.json();

    this.populateChapters();
    this.applyLanguage();
    this.renderSpread();
  }

  parseUrl() {
    const p = new URLSearchParams(window.location.search);
    const lang = p.get('lang');
    if (lang && ['ms', 'en', 'ar'].includes(lang.toLowerCase())) {
      this.lang = lang.toLowerCase();
    }

    const vol = parseInt(p.get('vol'), 10);
    if (vol === 1 || vol === 2) {
      this.volume = vol;
    }

    const leaf = parseInt(p.get('leaf'), 10);
    const page = parseInt(p.get('page'), 10);
    if (!isNaN(leaf) && leaf >= 0) {
      this.leaf = leaf;
    } else if (!isNaN(page) && page >= 1) {
      this.leaf = page - 1;
    } else if (vol === 1 || vol === 2) {
      this.leaf = 0;
    } else {
      // Default landing: Hal. 551 (Vol. 2, p. 430 -> leaf 429)
      this.volume = 2;
      this.leaf = 429;
    }

    this.targetVol = this.volume;
    this.targetLeaf = this.leaf;
  }

  updateUrl() {
    const p = new URLSearchParams();
    if (this.lang !== 'ms') p.set('lang', this.lang);
    p.set('vol', this.volume);
    p.set('page', this.leaf + 1);
    p.set('leaf', this.leaf);
    const newUrl = `${window.location.pathname}?${p.toString()}`;
    window.history.replaceState({}, '', newUrl);
  }

  setupTheme() {
    const saved = localStorage.getItem('najm_theme');
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    document.body.setAttribute('data-theme', theme);
    if (this.fbThemeBtn) this.fbThemeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
  }

  bindEvents() {
    this.fbThemeBtn?.addEventListener('click', () => {
      const next = document.body.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.body.setAttribute('data-theme', next);
      localStorage.setItem('najm_theme', next);
      this.fbThemeBtn.textContent = next === 'dark' ? '☀️' : '🌙';
    });

    this.fbLangBtn?.addEventListener('click', () => {
      this.lang = this.lang === 'ms' ? 'en' : (this.lang === 'en' ? 'ar' : 'ms');
      this.populateChapters();
      this.applyLanguage();
      this.renderSpread();
      if (!this.fbEvidenceDrawer.hidden) this.renderEvidenceDrawer();
    });

    this.fbVol1Btn?.addEventListener('click', () => this.goToLeaf(1, 52));
    this.fbVol2Btn?.addEventListener('click', () => this.goToLeaf(2, 5));
    this.fbHal551Btn?.addEventListener('click', () => {
      this.targetVol = 2;
      this.targetLeaf = 429;
      this.goToLeaf(2, 429, 'next');
    });

    this.fbChapterSelect?.addEventListener('change', (e) => {
      const num = parseInt(e.target.value, 10);
      const ch = this.collection?.chapters?.find(c => c.number === num);
      if (!ch) return;
      const pr = ch.page_range;
      this.goToLeaf(pr.start_volume, pr.start_page - 1, 'next');
    });

    const triggerJump = () => {
      const page = parseInt(this.fbJumpInput?.value, 10);
      if (isNaN(page) || page < 1) return;
      const lf = page - 1;
      if (lf > this.maxLeaf()) {
        this.showToast(this.t('jumpOutOfRange'));
        return;
      }
      this.targetVol = this.volume;
      this.targetLeaf = lf;
      this.goToLeaf(this.volume, lf, lf >= this.leaf ? 'next' : 'prev');
    };
    this.fbJumpBtn?.addEventListener('click', triggerJump);
    this.fbJumpInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') triggerJump();
    });

    this.fbSpreadToggleBtn?.addEventListener('click', () => {
      this.singleMode = !this.singleMode;
      this.applyLanguage();
      this.renderSpread();
    });

    this.fbZoomInBtn?.addEventListener('click', () => this.setZoom(this.zoom + 20));
    this.fbZoomOutBtn?.addEventListener('click', () => this.setZoom(this.zoom - 20));
    this.fbZoomResetBtn?.addEventListener('click', () => this.setZoom(100));

    this.fbNextBtn?.addEventListener('click', () => this.step(1));
    this.fbPrevBtn?.addEventListener('click', () => this.step(-1));

    this.fbScrubber?.addEventListener('input', (e) => {
      const lf = parseInt(e.target.value, 10);
      if (!isNaN(lf)) {
        this.leaf = Math.max(0, Math.min(this.maxLeaf(), lf));
        this.renderSpread();
      }
    });

    this.fbCopyLinkBtn?.addEventListener('click', () => {
      const shareUrl = `${window.location.origin}${window.location.pathname}?vol=${this.volume}&page=${this.leaf + 1}`;
      navigator.clipboard?.writeText(shareUrl).then(() => this.showToast(this.t('copied')));
    });

    this.fbEvidenceBtn?.addEventListener('click', () => {
      this.fbEvidenceDrawer.hidden = !this.fbEvidenceDrawer.hidden;
      if (!this.fbEvidenceDrawer.hidden) this.renderEvidenceDrawer();
    });
    this.fbEvidenceCloseBtn?.addEventListener('click', () => {
      this.fbEvidenceDrawer.hidden = true;
    });

    this.fbFullscreenBtn?.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
      // In Arabic RTL book: ArrowLeft advances forward; ArrowRight goes back
      if (e.key === 'ArrowLeft') this.step(1);
      else if (e.key === 'ArrowRight') this.step(-1);
      else if (e.key === 'Home') this.goToLeaf(this.volume, 0, 'prev');
      else if (e.key === 'End') this.goToLeaf(this.volume, this.maxLeaf(), 'next');
    });

    // Touch swipe support
    let touchStartX = null;
    this.fbViewport?.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0]?.clientX ?? null;
    }, { passive: true });
    this.fbViewport?.addEventListener('touchend', (e) => {
      if (touchStartX == null) return;
      const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) < 45) return;
      // Swipe right -> next page in RTL; swipe left -> prev page
      if (dx > 0) this.step(1);
      else this.step(-1);
    }, { passive: true });
  }

  populateChapters() {
    if (!this.fbChapterSelect || !this.collection) return;
    this.fbChapterSelect.innerHTML = this.collection.chapters.map(c => {
      const title = this.lang === 'ar' ? c.title_ar : (this.lang === 'en' ? c.title_en : c.title_ms);
      return `<option value="${c.number}">${escapeHtml(`${String(c.number).padStart(2, '0')} — ${title}`)}</option>`;
    }).join('');
  }

  applyLanguage() {
    document.documentElement.lang = this.lang;
    this.fbLangBtn.textContent = this.lang.toUpperCase();
    this.fbBrandText.textContent = this.t('backText');
    this.fbTitle.textContent = this.t('title');
    this.fbVol1Btn.textContent = `${this.t('volShort')} 1`;
    this.fbVol2Btn.textContent = `${this.t('volShort')} 2`;
    this.fbJumpInput.placeholder = this.t('jumpPlaceholder');
    this.fbJumpBtn.textContent = this.t('jumpBtn');
    this.fbHal551Btn.textContent = this.t('hal551Btn');
    this.fbSpreadToggleBtn.textContent = this.singleMode ? this.t('spreadOne') : this.t('spreadTwo');
    this.fbCopyLinkBtn.textContent = this.t('copyLink');
    this.fbEvidenceBtn.textContent = this.t('evidenceBtn');
    this.fbEvidenceTitle.textContent = this.t('evidenceTitle');
    this.fbTargetLeft.textContent = this.t('targetBadge');
    this.fbTargetRight.textContent = this.t('targetBadge');
  }

  setZoom(val) {
    this.zoom = Math.max(80, Math.min(200, val));
    this.fbZoomResetBtn.textContent = `${this.zoom}%`;
    this.fbViewport.style.transform = `scale(${this.zoom / 100})`;
  }

  goToLeaf(vol, leaf, animDir = null) {
    this.volume = vol;
    this.leaf = Math.max(0, Math.min(this.maxLeaf(vol), leaf));
    if (animDir) this.triggerFlipAnim(animDir);
    this.renderSpread();
    if (!this.fbEvidenceDrawer.hidden) this.renderEvidenceDrawer();
  }

  step(dir) {
    const stepSize = (this.singleMode || this.leaf === 0) ? 1 : 2;
    let nextLeaf = this.leaf + dir * stepSize;
    if (dir > 0 && this.leaf === 0 && !this.singleMode) nextLeaf = 1;
    if (dir < 0 && this.leaf <= 2 && !this.singleMode && this.leaf > 0) nextLeaf = 0;
    nextLeaf = Math.max(0, Math.min(this.maxLeaf(), nextLeaf));
    if (nextLeaf === this.leaf) return;
    this.leaf = nextLeaf;
    this.triggerFlipAnim(dir > 0 ? 'next' : 'prev');
    this.renderSpread();
    if (!this.fbEvidenceDrawer.hidden) this.renderEvidenceDrawer();
  }

  triggerFlipAnim(dir) {
    this.fbBook.classList.remove('flipping-next', 'flipping-prev');
    void this.fbBook.offsetWidth;
    this.fbBook.classList.add(dir === 'next' ? 'flipping-next' : 'flipping-prev');
  }

  formatPageLabel(vol, lf) {
    if (lf === 0) return `${this.t('volShort')} ${vol} · ${this.t('coverLabel')}`;
    return `${this.t('volShort')} ${vol} · ${this.t('pageFull')} ${lf + 1} (${this.t('leafWord')} #${lf})`;
  }

  preloadAdjacent(vol, centerLeaf) {
    const max = this.maxLeaf(vol);
    for (let offset = -2; offset <= 3; offset++) {
      const lf = centerLeaf + offset;
      if (lf >= 0 && lf <= max) {
        const img = new Image();
        img.src = this.leafImageUrl(vol, lf);
      }
    }
  }

  renderSpread() {
    const max = this.maxLeaf();
    this.fbVol1Btn.classList.toggle('active', this.volume === 1);
    this.fbVol2Btn.classList.toggle('active', this.volume === 2);
    this.fbScrubber.max = String(max);
    this.fbScrubber.value = String(this.leaf);
    this.fbScrubberEnd.textContent = String(max + 1);

    const activeCh = findChapterForPage(this.collection?.chapters, this.volume, this.leaf + 1);
    if (activeCh !== null && this.fbChapterSelect) {
      this.fbChapterSelect.value = String(activeCh);
    }

    // Determine right & left leaves in RTL book order
    let rightLeaf = null;
    let leftLeaf = null;
    if (this.singleMode || this.leaf === 0) {
      rightLeaf = this.leaf;
      this.fbBook.classList.add('single-mode');
      this.fbPageLeft.hidden = true;
      this.fbSpine.hidden = true;
    } else {
      // Align spread to odd/even pair: (1,2), (3,4), ..., (429,430)
      rightLeaf = this.leaf % 2 === 1 ? this.leaf : this.leaf - 1;
      leftLeaf = rightLeaf + 1 <= max ? rightLeaf + 1 : null;
      this.fbBook.classList.remove('single-mode');
      this.fbPageLeft.hidden = leftLeaf === null;
      this.fbSpine.hidden = leftLeaf === null;
    }

    // Right page
    this.fbImgRight.src = this.leafImageUrl(this.volume, rightLeaf);
    this.fbCapRight.textContent = this.formatPageLabel(this.volume, rightLeaf);
    const isRightTarget = this.volume === this.targetVol && rightLeaf === this.targetLeaf;
    this.fbPageRight.classList.toggle('is-target', isRightTarget);
    this.fbTargetRight.hidden = !isRightTarget;

    // Left page
    if (leftLeaf !== null && !this.fbPageLeft.hidden) {
      this.fbImgLeft.src = this.leafImageUrl(this.volume, leftLeaf);
      this.fbCapLeft.textContent = this.formatPageLabel(this.volume, leftLeaf);
      const isLeftTarget = this.volume === this.targetVol && leftLeaf === this.targetLeaf;
      this.fbPageLeft.classList.toggle('is-target', isLeftTarget);
      this.fbTargetLeft.hidden = !isLeftTarget;
    } else {
      this.fbPageLeft.classList.remove('is-target');
      this.fbTargetLeft.hidden = true;
    }

    // Indicator & navigation buttons
    const spreadText = leftLeaf !== null && !this.fbPageLeft.hidden
      ? `${this.t('volFull')} ${this.volume} · ${this.t('pageShort')} ${rightLeaf + 1}–${leftLeaf + 1}`
      : `${this.t('volFull')} ${this.volume} · ${this.t('pageFull')} ${rightLeaf + 1}`;
    this.fbPageIndicator.textContent = spreadText;
    this.fbScrubberStatus.textContent = spreadText;
    this.fbPrevBtn.disabled = rightLeaf <= 0;
    this.fbNextBtn.disabled = (leftLeaf ?? rightLeaf) >= max;

    this.fbBackLink.href = activeCh !== null
      ? `./index.html?view=reader&bab=${activeCh}&vol=${this.volume}&page=${this.leaf + 1}`
      : './index.html';

    this.preloadAdjacent(this.volume, this.leaf);
    this.updateUrl();
  }

  async renderEvidenceDrawer() {
    const pageNum = this.leaf + 1;
    // Match featured passage first if on the exact page
    const fp = (this.collection?.featured_passages || []).find(
      item => item.volume === this.volume && (item.leaf === this.leaf || item.print_page === pageNum)
    );
    if (fp) {
      this.fbEvidenceBody.innerHTML = `
        <div style="font-weight:700; color:var(--fb-accent);">${escapeHtml(this.lang === 'en' ? fp.badge_en : fp.badge_ms)}</div>
        <div class="fb-ev-arabic" lang="ar" dir="rtl">${escapeHtml(fp.arabic)}</div>
        <div class="fb-ev-trans" lang="ms"><strong>${escapeHtml(this.t('transMsLabel'))}:</strong>\n${escapeHtml(fp.translation_ms)}</div>
        <div class="fb-ev-trans" lang="en"><strong>${escapeHtml(this.t('transEnLabel'))}:</strong>\n${escapeHtml(fp.translation_en)}</div>
      `;
      return;
    }

    const chNum = findChapterForPage(this.collection?.chapters, this.volume, pageNum);
    if (chNum === null) {
      this.fbEvidenceBody.innerHTML = `<p style="color:var(--fb-muted);">${escapeHtml(this.t('noChapterText'))}</p>`;
      return;
    }

    let chData = this.chapterCache.get(chNum);
    if (!chData) {
      const resp = await fetch(`./data/chapters/${String(chNum).padStart(2, '0')}.json`);
      chData = await resp.json();
      this.chapterCache.set(chNum, chData);
    }
    const pObj = (chData.pages || []).find(p => p.volume === this.volume && p.leaf === this.leaf);
    const chTitle = this.lang === 'ar' ? chData.title_ar : (this.lang === 'en' ? chData.title_en : chData.title_ms);
    const qRefs = Array.isArray(pObj?.quran_refs) ? pObj.quran_refs : [];
    const refsHtml = qRefs.length > 0
      ? `<div style="display:flex;flex-wrap:wrap;gap:0.35rem;margin-top:0.25rem;">${qRefs.map(r => `<a class="fb-btn" style="text-decoration:none;" href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(`${r.surah_name} (${r.identifier})`)} ↗</a>`).join('')}</div>`
      : '';

    this.fbEvidenceBody.innerHTML = `
      <div style="font-weight:700;">${escapeHtml(chTitle)} — ${escapeHtml(this.formatPageLabel(this.volume, this.leaf))}</div>
      <div class="fb-ev-arabic" lang="ar" dir="rtl">${escapeHtml(pObj?.matn || pObj?.text || this.t('noChapterText'))}</div>
      ${refsHtml}
    `;
  }

  showToast(msg) {
    this.fbToast.textContent = msg;
    this.fbToast.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.fbToast.classList.remove('show'), 2200);
  }
}

new FlipbookApp().init();
