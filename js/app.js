/**
 * Maktabah Maftoohah — Najm al-Muhtadi wa Rajm al-Mu'tadi Reader Application
 * Zero-Build Vanilla ES6 Architecture | Offline-First PWA
 */

const UI_STRINGS = {
  ms: {
    featuredTab: '★ Petikan Terpilih',
    chaptersTab: '📚 Katalog 16 Bab',
    readerTab: '📜 Pembaca Penuh',
    searchPlaceholder: 'Cari tajuk bab, ulama, atau teks Arab (tanpa baris)...',
    deepSearch: '🔎 Carian Penuh Kitab',
    fontLabel: 'Saiz Arab:',
    allVolumes: 'Semua (2 Jilid)',
    vol1: 'Jilid 1 (Bab 0–9)',
    vol2: 'Jilid 2 (Bab 9–16)',
    openReader: 'Buka dalam Pembaca Penuh ↗',
    copyCitation: 'Salin Rujukan',
    copiedToast: 'Rujukan & pautan disalin!',
    prevChapter: '← Bab Sebelumnya',
    nextChapter: 'Bab Seterusnya →',
    jumpPageLabel: 'Pergi ke Hlm:',
    jumpBtn: 'Pergi',
    showingPages: 'Memaparkan halaman',
    of: 'daripada',
    ocrBanner: 'Nota Sumber Digital: Teks halaman penuh diekstrak secara deterministik daripada edisi cetak Dar al-Taqwa (2019, 2 Jilid) melalui arkib digital (njmmuhtdi) bagi rujukan kajian terbuka tanpa tokok tambah oleh AI.',
    provenanceHeading: 'Sumber Primer, Manuskrip & Integriti Teks',
    noResults: 'Tiada Padanan Ditemui',
    deepSearching: 'Menyemak merentasi 17 fail bab (1,092 halaman)...',
    deepResultsTitle: 'Keputusan Carian Penuh Kitab',
    openPage: 'Buka Halaman Ini →',
    hal551Label: '★ Rujukan Hal. 551 (Jil. 2, Hlm. 429)'
  },
  en: {
    featuredTab: '★ Featured Excerpts',
    chaptersTab: '📚 16-Chapter Catalogue',
    readerTab: '📜 Full Text Reader',
    searchPlaceholder: 'Search chapters, scholars, or Arabic text (diacritic-free)...',
    deepSearch: '🔎 Full-Book Search',
    fontLabel: 'Arabic Size:',
    allVolumes: 'All (2 Volumes)',
    vol1: 'Vol. 1 (Ch. 0–9)',
    vol2: 'Vol. 2 (Ch. 9–16)',
    openReader: 'Open in Full Reader ↗',
    copyCitation: 'Copy Citation',
    copiedToast: 'Citation & link copied!',
    prevChapter: '← Previous Chapter',
    nextChapter: 'Next Chapter →',
    jumpPageLabel: 'Go to Page:',
    jumpBtn: 'Go',
    showingPages: 'Showing pages',
    of: 'of',
    ocrBanner: 'Digital Source Note: Full page text is deterministically extracted from the digitized Dar al-Taqwa (2019, 2 Vols.) edition (njmmuhtdi) for open scholarly lookup with zero AI text generation.',
    provenanceHeading: 'Primary Edition, Manuscripts & Text Integrity',
    noResults: 'No Matches Found',
    deepSearching: 'Searching across 17 chapter files (1,092 pages)...',
    deepResultsTitle: 'Full-Book Search Results',
    openPage: 'Open This Page →',
    hal551Label: '★ Key Citation p. 551 (Vol. 2, p. 429)'
  },
  ar: {
    featuredTab: '★ مختارات محققة',
    chaptersTab: '📚 فهرس الأبواب (١٦)',
    readerTab: '📜 قارئ النص الكامل',
    searchPlaceholder: 'ابحث في عناوين الأبواب أو الأعلام أو النص العربي...',
    deepSearch: '🔎 بحث شامل في الكتاب',
    fontLabel: 'حجم الخط:',
    allVolumes: 'الكل (مجلدان)',
    vol1: 'الجزء الأول (٠–٩)',
    vol2: 'الجزء الثاني (٩–١٦)',
    openReader: 'افتح في القارئ الكامل ↗',
    copyCitation: 'نسخ الإحالة',
    copiedToast: 'تم نسخ الإحالة والرابط!',
    prevChapter: '← الباب السابق',
    nextChapter: 'الباب التالي →',
    jumpPageLabel: 'انتقل إلى صفحة:',
    jumpBtn: 'انتقال',
    showingPages: 'عرض الصفحات',
    of: 'من',
    ocrBanner: 'ملاحظة المصدر الرقمي: استُخرج نص الصفحات آلياً من الطبعة الرقمية (دار التقوى ٢٠١٩، مجلدان) لأغراض البحث العلمي المفتوح دون أي توليد نصي.',
    provenanceHeading: 'توثيق الطبعة والمخطوطات وأمانة النص',
    noResults: 'لا توجد نتائج مطابقة',
    deepSearching: 'جارٍ البحث في جميع أبواب الكتاب (١٠٩٢ صفحة)...',
    deepResultsTitle: 'نتائج البحث الشامل في الكتاب',
    openPage: 'افتح هذه الصفحة ←',
    hal551Label: '★ الإحالة الشهيرة ص ٥٥١ (ج٢ ص ٤٢٩)'
  }
};

function normalizeArabic(str) {
  if (!str) return '';
  return String(str)
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase();
}

class NajmReader {
  constructor() {
    this.collection = null;
    this.chapterCache = new Map();
    this.currentLang = 'ms';
    this.currentView = 'featured'; // 'featured' | 'chapters' | 'reader' | 'search'
    this.currentVolume = 0; // 0 = all, 1, 2
    this.currentChapter = 15; // default chapter when entering reader
    this.targetVol = null;
    this.targetPage = null;
    this.readerSliceStart = 0;
    this.pagesPerSlice = 12;
    this.searchQuery = '';
    this.deepSearchResults = null;
    this.arabicFontSize = 1.55;

    // DOM elements
    this.contentView = document.getElementById('contentView');
    this.chapterStrip = document.getElementById('chapterStrip');
    this.provenanceCard = document.getElementById('provenanceCard');
    this.searchInput = document.getElementById('searchInput');
    this.searchClear = document.getElementById('searchClear');
    this.deepSearchBtn = document.getElementById('deepSearchBtn');
    this.langToggle = document.getElementById('langToggle');
    this.themeToggle = document.getElementById('themeToggle');
    this.quickHal551Btn = document.getElementById('quickHal551Btn');
    this.viewFeaturedBtn = document.getElementById('viewFeaturedBtn');
    this.viewChaptersBtn = document.getElementById('viewChaptersBtn');
    this.viewReaderBtn = document.getElementById('viewReaderBtn');
    this.fontDecBtn = document.getElementById('fontDecBtn');
    this.fontResetBtn = document.getElementById('fontResetBtn');
    this.fontIncBtn = document.getElementById('fontIncBtn');
    this.fontLabel = document.getElementById('fontLabel');

    this.toastEl = document.createElement('div');
    this.toastEl.className = 'toast';
    document.body.appendChild(this.toastEl);
  }

  t(key) {
    return (UI_STRINGS[this.currentLang] && UI_STRINGS[this.currentLang][key]) || UI_STRINGS.ms[key] || key;
  }

  async init() {
    this.parseUrlAndHash();
    this.setupTheme();
    this.setupEventListeners();
    this.registerServiceWorker();
    this.applyUiLanguage();

    try {
      const resp = await fetch('./data/collection.json');
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      this.collection = await resp.json();
      this.renderProvenance();
      this.renderChapterStrip();
      await this.render();
    } catch (err) {
      console.error('Error loading Najm al-Muhtadi collection:', err);
      this.contentView.innerHTML = `
        <div class="empty-state">
          <h3>Ralat Memuatkan Data Kitab</h3>
          <p>Sila muat semula halaman atau jalankan pelayan tempatan.</p>
        </div>
      `;
    }
  }

  parseUrlAndHash() {
    const params = new URLSearchParams(window.location.search);
    const lang = params.get('lang');
    if (lang && ['ms', 'en', 'ar'].includes(lang.toLowerCase())) {
      this.currentLang = lang.toLowerCase();
    }

    const view = params.get('view');
    if (view && ['featured', 'chapters', 'reader'].includes(view.toLowerCase())) {
      this.currentView = view.toLowerCase();
    }

    const bab = parseInt(params.get('bab'), 10);
    if (!isNaN(bab) && bab >= 0 && bab <= 16) {
      this.currentChapter = bab;
      if (!view) this.currentView = 'reader';
    }

    const vol = parseInt(params.get('vol'), 10);
    if (!isNaN(vol) && (vol === 1 || vol === 2)) {
      this.targetVol = vol;
    }

    const page = parseInt(params.get('page'), 10);
    if (!isNaN(page) && page > 0) {
      this.targetPage = page;
      this.currentView = 'reader';
    }

    const q = params.get('q');
    if (q) {
      this.searchQuery = q.trim();
      if (this.searchInput) this.searchInput.value = this.searchQuery;
      if (this.searchClear) this.searchClear.style.display = 'block';
    }

    // Hash routing (#hal-551 or #bab/15 or #bab/15/2/429)
    const hash = window.location.hash.replace(/^#/, '');
    if (hash === 'hal-551') {
      this.currentView = 'featured';
    } else if (hash.startsWith('bab/')) {
      const parts = hash.split('/');
      const hBab = parseInt(parts[1], 10);
      if (!isNaN(hBab) && hBab >= 0 && hBab <= 16) {
        this.currentChapter = hBab;
        this.currentView = 'reader';
        if (parts[2]) this.targetVol = parseInt(parts[2], 10) || null;
        if (parts[3]) this.targetPage = parseInt(parts[3], 10) || null;
      }
    }
  }

  updateUrlParams() {
    const params = new URLSearchParams();
    if (this.currentLang !== 'ms') params.set('lang', this.currentLang);
    if (this.currentView !== 'featured' && this.currentView !== 'search') {
      params.set('view', this.currentView);
    }
    if (this.currentView === 'reader') {
      params.set('bab', this.currentChapter);
      if (this.targetVol) params.set('vol', this.targetVol);
      if (this.targetPage) params.set('page', this.targetPage);
    }
    if (this.searchQuery) params.set('q', this.searchQuery);
    const qs = params.toString();
    const newUrl = window.location.pathname + (qs ? `?${qs}` : '');
    window.history.replaceState({}, '', newUrl);
  }

  setupTheme() {
    const savedTheme = localStorage.getItem('najm_theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = savedTheme ? savedTheme === 'dark' : prefersDark;
    document.body.setAttribute('data-theme', isDark ? 'dark' : 'light');
    if (this.themeToggle) this.themeToggle.textContent = isDark ? '☀️' : '🌙';

    const savedSize = localStorage.getItem('najm_arabic_size');
    if (savedSize) {
      this.arabicFontSize = parseFloat(savedSize) || 1.55;
      document.documentElement.style.setProperty('--arabic-size', `${this.arabicFontSize}rem`);
    }
  }

  setupEventListeners() {
    this.themeToggle?.addEventListener('click', () => {
      const isDark = document.body.getAttribute('data-theme') === 'dark';
      const next = isDark ? 'light' : 'dark';
      document.body.setAttribute('data-theme', next);
      localStorage.setItem('najm_theme', next);
      this.themeToggle.textContent = next === 'dark' ? '☀️' : '🌙';
    });

    this.langToggle?.addEventListener('click', () => {
      if (this.currentLang === 'ms') this.currentLang = 'en';
      else if (this.currentLang === 'en') this.currentLang = 'ar';
      else this.currentLang = 'ms';
      this.applyUiLanguage();
      this.updateUrlParams();
      this.renderChapterStrip();
      this.renderProvenance();
      this.render();
    });

    this.quickHal551Btn?.addEventListener('click', () => {
      this.openChapterAtPage(15, 2, 429);
    });

    this.viewFeaturedBtn?.addEventListener('click', () => {
      this.currentView = 'featured';
      this.updateUrlParams();
      this.renderChapterStrip();
      this.render();
    });

    this.viewChaptersBtn?.addEventListener('click', () => {
      this.currentView = 'chapters';
      this.updateUrlParams();
      this.renderChapterStrip();
      this.render();
    });

    this.viewReaderBtn?.addEventListener('click', () => {
      this.currentView = 'reader';
      this.updateUrlParams();
      this.renderChapterStrip();
      this.render();
    });

    this.fontIncBtn?.addEventListener('click', () => {
      if (this.arabicFontSize < 2.4) {
        this.arabicFontSize += 0.15;
        this.applyFontSize();
      }
    });
    this.fontDecBtn?.addEventListener('click', () => {
      if (this.arabicFontSize > 1.15) {
        this.arabicFontSize -= 0.15;
        this.applyFontSize();
      }
    });
    this.fontResetBtn?.addEventListener('click', () => {
      this.arabicFontSize = 1.55;
      this.applyFontSize();
    });

    this.searchInput?.addEventListener('input', (e) => {
      this.searchQuery = e.target.value.trim();
      if (this.searchClear) this.searchClear.style.display = this.searchQuery ? 'block' : 'none';
      if (this.currentView !== 'search') {
        this.updateUrlParams();
        this.render();
      }
    });

    this.searchInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && this.searchQuery) {
        this.runDeepSearch();
      }
    });

    this.searchClear?.addEventListener('click', () => {
      this.searchQuery = '';
      this.deepSearchResults = null;
      if (this.searchInput) this.searchInput.value = '';
      if (this.searchClear) this.searchClear.style.display = 'none';
      if (this.currentView === 'search') this.currentView = 'featured';
      this.updateUrlParams();
      this.render();
    });

    this.deepSearchBtn?.addEventListener('click', () => {
      this.runDeepSearch();
    });
  }

  applyUiLanguage() {
    if (this.langToggle) this.langToggle.textContent = this.currentLang.toUpperCase();
    if (this.viewFeaturedBtn) this.viewFeaturedBtn.textContent = this.t('featuredTab');
    if (this.viewChaptersBtn) this.viewChaptersBtn.textContent = this.t('chaptersTab');
    if (this.viewReaderBtn) this.viewReaderBtn.textContent = this.t('readerTab');
    if (this.searchInput) this.searchInput.placeholder = this.t('searchPlaceholder');
    if (this.deepSearchBtn) this.deepSearchBtn.textContent = this.t('deepSearch');
    if (this.fontLabel) this.fontLabel.textContent = this.t('fontLabel');
  }

  applyFontSize() {
    document.documentElement.style.setProperty('--arabic-size', `${this.arabicFontSize.toFixed(2)}rem`);
    localStorage.setItem('najm_arabic_size', this.arabicFontSize.toString());
  }

  showToast(message) {
    this.toastEl.textContent = message;
    this.toastEl.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.toastEl.classList.remove('show'), 2200);
  }

  async loadChapter(chapterNum) {
    if (this.chapterCache.has(chapterNum)) {
      return this.chapterCache.get(chapterNum);
    }
    const numStr = String(chapterNum).padStart(2, '0');
    const resp = await fetch(`./data/chapters/${numStr}.json`);
    if (!resp.ok) throw new Error(`Failed loading chapter ${numStr}: HTTP ${resp.status}`);
    const data = await resp.json();
    this.chapterCache.set(chapterNum, data);
    return data;
  }

  async openChapterAtPage(chapterNum, vol = null, page = null) {
    this.currentChapter = chapterNum;
    this.targetVol = vol;
    this.targetPage = page;
    this.currentView = 'reader';
    this.readerSliceStart = 0;
    this.updateUrlParams();
    this.renderChapterStrip();
    await this.render();
    window.scrollTo({ top: 180, behavior: 'smooth' });
  }

  updateViewButtons() {
    this.viewFeaturedBtn?.classList.toggle('active', this.currentView === 'featured');
    this.viewChaptersBtn?.classList.toggle('active', this.currentView === 'chapters');
    this.viewReaderBtn?.classList.toggle('active', this.currentView === 'reader');
  }

  renderChapterStrip() {
    if (!this.chapterStrip || !this.collection) return;

    if (this.currentView === 'chapters') {
      const vols = [
        { id: 0, label: this.t('allVolumes') },
        { id: 1, label: this.t('vol1') },
        { id: 2, label: this.t('vol2') }
      ];
      this.chapterStrip.innerHTML = vols.map(v => `
        <button class="chip-btn ${this.currentVolume === v.id ? 'active' : ''}" data-vol="${v.id}">
          ${v.label}
        </button>
      `).join('');

      this.chapterStrip.querySelectorAll('.chip-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this.currentVolume = parseInt(btn.getAttribute('data-vol'), 10);
          this.renderChapterStrip();
          this.render();
        });
      });
      return;
    }

    // Chapter quick-jump chips (Muqaddimah + Bab 1..16)
    const chips = this.collection.chapters.map(ch => {
      const label = ch.number === 0
        ? (this.currentLang === 'ar' ? 'المقدمة' : (this.currentLang === 'en' ? 'Intro' : 'Mukadimah'))
        : (this.currentLang === 'ar' ? `الباب ${ch.number}` : (this.currentLang === 'en' ? `Ch. ${ch.number}` : `Bab ${ch.number}`));
      const isActive = this.currentView === 'reader' && this.currentChapter === ch.number;
      return `<button class="chip-btn ${isActive ? 'active' : ''}" data-bab="${ch.number}">${label}</button>`;
    }).join('');

    this.chapterStrip.innerHTML = chips;
    this.chapterStrip.querySelectorAll('.chip-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const bab = parseInt(btn.getAttribute('data-bab'), 10);
        this.openChapterAtPage(bab, null, null);
      });
    });
  }

  async render() {
    this.updateViewButtons();
    if (!this.collection || !this.contentView) return;

    if (this.currentView === 'featured') {
      this.renderFeaturedView();
    } else if (this.currentView === 'chapters') {
      this.renderChaptersView();
    } else if (this.currentView === 'search') {
      this.renderDeepSearchView();
    } else {
      await this.renderReaderView();
    }
  }

  renderFeaturedView() {
    const passages = this.collection.featured_passages || [];
    const normQ = normalizeArabic(this.searchQuery);

    const filtered = passages.filter(p => {
      if (!normQ) return true;
      const hay = normalizeArabic([
        p.title_ar, p.title_ms, p.title_en, p.arabic,
        p.translation_ms, p.translation_en, p.ms_citation, p.provenance_note_ms
      ].join(' '));
      return hay.includes(normQ);
    });

    if (filtered.length === 0) {
      this.contentView.innerHTML = `
        <div class="empty-state">
          <h3>${this.t('noResults')}</h3>
          <p>"${this.escapeHtml(this.searchQuery)}" — cuba klik <strong>${this.t('deepSearch')}</strong> untuk mencari dalam keseluruhan 1,092 halaman.</p>
          <button class="btn-primary" id="triggerDeepSearchBtn" style="margin-top:1rem;">${this.t('deepSearch')}</button>
        </div>
      `;
      document.getElementById('triggerDeepSearchBtn')?.addEventListener('click', () => this.runDeepSearch());
      return;
    }

    const html = filtered.map((p, idx) => {
      const titleTrans = this.currentLang === 'en' ? p.title_en : p.title_ms;
      const badge = this.currentLang === 'en' ? p.badge_en : p.badge_ms;
      const translation = this.currentLang === 'en' ? p.translation_en : p.translation_ms;
      const provNote = this.currentLang === 'en' ? p.provenance_note_en : p.provenance_note_ms;
      const isHighlight = idx === 0;

      return `
        <article class="passage-card ${isHighlight ? 'highlight-card' : ''}" id="${p.id}">
          <div class="passage-top">
            <span class="citation-badge">${this.escapeHtml(badge)}</span>
            <span class="theme-tag">${this.escapeHtml(p.ms_citation)}</span>
          </div>
          <h3 class="passage-title-ar" dir="rtl">${this.escapeHtml(p.title_ar)}</h3>
          ${this.currentLang !== 'ar' ? `<h4 class="passage-title">${this.escapeHtml(titleTrans)}</h4>` : ''}
          <div class="arabic-matn" dir="rtl">${this.escapeHtml(p.arabic)}</div>
          ${this.currentLang !== 'ar' ? `<div class="translation-box">${this.escapeHtml(translation)}</div>` : ''}
          <div class="passage-footer">
            <span>📌 ${this.escapeHtml(provNote)}</span>
            <div class="passage-actions">
              <button class="btn-pill copy-cite-btn" data-id="${p.id}">📋 ${this.t('copyCitation')}</button>
              <button class="btn-primary open-passage-btn" data-bab="${p.chapter}" data-vol="${p.volume}" data-page="${p.print_page}">
                ${this.t('openReader')}
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    this.contentView.innerHTML = `<div class="featured-grid">${html}</div>`;

    this.contentView.querySelectorAll('.open-passage-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const bab = parseInt(btn.getAttribute('data-bab'), 10);
        const vol = parseInt(btn.getAttribute('data-vol'), 10);
        const page = parseInt(btn.getAttribute('data-page'), 10);
        this.openChapterAtPage(bab, vol, page);
      });
    });

    this.contentView.querySelectorAll('.copy-cite-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const p = passages.find(item => item.id === id);
        if (!p) return;
        const shareUrl = `${window.location.origin}${window.location.pathname}?view=reader&bab=${p.chapter}&vol=${p.volume}&page=${p.print_page}`;
        const citeText = `Imam Fakhruddin Ibn al-Mu'allim al-Qurasyi, Najm al-Muhtadi wa Rajm al-Mu'tadi — ${p.badge_ms} (${p.ms_citation}) — ${shareUrl}`;
        navigator.clipboard?.writeText(citeText).then(() => this.showToast(this.t('copiedToast')));
      });
    });
  }

  renderChaptersView() {
    const vols = this.collection.volumes || [];
    const chapters = this.collection.chapters || [];
    const normQ = normalizeArabic(this.searchQuery);

    const volCards = vols.map(v => `
      <div class="volume-overview-card">
        <span class="chapter-num-pill">${this.currentLang === 'ar' ? `الجزء ${v.volume}` : (this.currentLang === 'en' ? `Volume ${v.volume}` : `Jilid ${v.volume}`)} · Hlm. ${v.pages_range}</span>
        <h3 dir="rtl">${this.escapeHtml(v.title_ar)}</h3>
        ${this.currentLang !== 'ar' ? `<h4>${this.escapeHtml(this.currentLang === 'en' ? v.title_en : v.title_ms)}</h4>` : ''}
        <p>${this.escapeHtml(this.currentLang === 'en' ? v.summary_en : v.summary_ms)}</p>
      </div>
    `).join('');

    const filtered = chapters.filter(ch => {
      if (this.currentVolume > 0 && !ch.volumes.includes(this.currentVolume)) return false;
      if (!normQ) return true;
      const hay = normalizeArabic([
        ch.title_ar, ch.title_ms, ch.title_en, ch.summary_ms, ch.summary_en, (ch.themes || []).join(' ')
      ].join(' '));
      return hay.includes(normQ);
    });

    if (filtered.length === 0) {
      this.contentView.innerHTML = `
        <div class="empty-state">
          <h3>${this.t('noResults')}</h3>
          <p>"${this.escapeHtml(this.searchQuery)}"</p>
        </div>
      `;
      return;
    }

    const chCards = filtered.map(ch => {
      const pr = ch.page_range;
      const rangeStr = pr.start_volume === pr.end_volume
        ? `Jil. ${pr.start_volume}, Hlm. ${pr.start_page}–${pr.end_page}`
        : `Jil. ${pr.start_volume} Hlm. ${pr.start_page} – Jil. ${pr.end_volume} Hlm. ${pr.end_page}`;
      const numLabel = ch.number === 0
        ? (this.currentLang === 'ar' ? 'المقدمة' : (this.currentLang === 'en' ? 'Intro' : 'Mukadimah'))
        : (this.currentLang === 'ar' ? `الباب ${ch.number}` : (this.currentLang === 'en' ? `Chapter ${ch.number}` : `Bab ${ch.number}`));
      const titleTrans = this.currentLang === 'en' ? ch.title_en : ch.title_ms;
      const summary = this.currentLang === 'en' ? ch.summary_en : ch.summary_ms;

      return `
        <div class="chapter-card" data-bab="${ch.number}">
          <div class="chapter-card-meta">
            <span class="chapter-num-pill">${numLabel}</span>
            <span>${rangeStr} (${ch.total_pages} hlm.)</span>
          </div>
          <h3 class="chapter-card-ar" dir="rtl">${this.escapeHtml(ch.title_ar)}</h3>
          ${this.currentLang !== 'ar' ? `<h4 class="chapter-card-title">${this.escapeHtml(titleTrans)}</h4>` : ''}
          <p class="chapter-card-summary">${this.escapeHtml(summary)}</p>
          <div class="themes-row">
            ${(ch.themes || []).map(t => `<span class="theme-tag">${this.escapeHtml(t)}</span>`).join('')}
          </div>
        </div>
      `;
    }).join('');

    this.contentView.innerHTML = `
      <div class="volumes-banner">${volCards}</div>
      <div class="chapters-grid">${chCards}</div>
    `;

    this.contentView.querySelectorAll('.chapter-card').forEach(card => {
      card.addEventListener('click', () => {
        const bab = parseInt(card.getAttribute('data-bab'), 10);
        this.openChapterAtPage(bab, null, null);
      });
    });
  }

  async renderReaderView() {
    this.contentView.innerHTML = `<p class="loading-state">Memuatkan Bab ${this.currentChapter}...</p>`;
    try {
      const chData = await this.loadChapter(this.currentChapter);
      const allPages = chData.pages || [];
      const normQ = normalizeArabic(this.searchQuery);

      const visiblePages = normQ
        ? allPages.filter(p => normalizeArabic(p.text).includes(normQ))
        : allPages;

      // If jumping to a specific page, adjust slice start automatically
      if (this.targetPage && !normQ) {
        const idx = visiblePages.findIndex(p =>
          p.page === this.targetPage && (!this.targetVol || p.volume === this.targetVol)
        );
        if (idx !== -1) {
          this.readerSliceStart = Math.floor(idx / this.pagesPerSlice) * this.pagesPerSlice;
        }
      }

      if (this.readerSliceStart >= visiblePages.length) {
        this.readerSliceStart = 0;
      }

      const sliceEnd = Math.min(this.readerSliceStart + this.pagesPerSlice, visiblePages.length);
      const pageSlice = visiblePages.slice(this.readerSliceStart, sliceEnd);

      const optionsHtml = this.collection.chapters.map(c => {
        const lbl = c.number === 0
          ? `00 — ${this.currentLang === 'en' ? c.title_en : c.title_ms}`
          : `${String(c.number).padStart(2, '0')} — ${this.currentLang === 'en' ? c.title_en : c.title_ms}`;
        return `<option value="${c.number}" ${c.number === this.currentChapter ? 'selected' : ''}>${this.escapeHtml(lbl)}</option>`;
      }).join('');

      const titleTrans = this.currentLang === 'en' ? chData.title_en : chData.title_ms;
      const summary = this.currentLang === 'en' ? chData.summary_en : chData.summary_ms;

      const pagesHtml = pageSlice.length === 0
        ? `<div class="empty-state"><h3>${this.t('noResults')}</h3><p>"${this.escapeHtml(this.searchQuery)}"</p></div>`
        : pageSlice.map(p => {
            const isTarget = this.targetPage && p.page === this.targetPage && (!this.targetVol || p.volume === this.targetVol);
            const isHal551 = p.volume === 2 && p.page === 429;
            const formattedText = normQ
              ? this.highlightArabic(p.text, this.searchQuery)
              : this.escapeHtml(p.text);

            return `
              <article class="page-card ${isTarget ? 'target-page' : ''}" id="page-v${p.volume}-p${p.page}">
                <div class="page-card-header">
                  <div style="display:flex; gap:0.45rem; flex-wrap:wrap; align-items:center;">
                    <span class="page-badge">${this.currentLang === 'ar' ? `الجزء ${p.volume} — صفحة ${p.page}` : `Jilid ${p.volume} · Halaman ${p.page}`}</span>
                    ${isHal551 ? `<span class="citation-badge">${this.t('hal551Label')}</span>` : ''}
                  </div>
                  <button class="btn-pill copy-page-link" data-vol="${p.volume}" data-page="${p.page}">
                    🔗 ${this.t('copyCitation')}
                  </button>
                </div>
                <div class="page-arabic-body" dir="rtl">${formattedText}</div>
              </article>
            `;
          }).join('');

      const totalSlices = Math.ceil(visiblePages.length / this.pagesPerSlice);
      const currentSliceIndex = Math.floor(this.readerSliceStart / this.pagesPerSlice) + 1;

      const paginationHtml = totalSlices > 1 ? `
        <div class="pagination-bar">
          <button class="btn-pill" id="prevSliceBtn" ${this.readerSliceStart === 0 ? 'disabled' : ''}>← Halaman Sebelumnya</button>
          <span style="font-size:0.85rem; color:var(--text-muted); font-weight:600;">
            ${this.t('showingPages')} ${this.readerSliceStart + 1}–${sliceEnd} ${this.t('of')} ${visiblePages.length} (${currentSliceIndex}/${totalSlices})
          </span>
          <button class="btn-pill" id="nextSliceBtn" ${sliceEnd >= visiblePages.length ? 'disabled' : ''}>Halaman Seterusnya →</button>
        </div>
      ` : '';

      this.contentView.innerHTML = `
        <div class="reader-toolbar">
          <div class="reader-header-top">
            <div>
              <h2 class="passage-title-ar" dir="rtl">${this.escapeHtml(chData.title_ar)}</h2>
              ${this.currentLang !== 'ar' ? `<h3 class="passage-title" style="margin-bottom:0.35rem;">${this.escapeHtml(titleTrans)}</h3>` : ''}
              <p style="font-size:0.88rem; color:var(--text-secondary);">${this.escapeHtml(summary)}</p>
            </div>
          </div>

          <div class="reader-nav-controls">
            <select id="chapterSelect" class="select-input" aria-label="Pilih Bab">${optionsHtml}</select>
            <button class="btn-pill" id="prevChapterBtn" ${this.currentChapter <= 0 ? 'disabled' : ''}>${this.t('prevChapter')}</button>
            <button class="btn-pill" id="nextChapterBtn" ${this.currentChapter >= 16 ? 'disabled' : ''}>${this.t('nextChapter')}</button>
            <label style="font-size:0.82rem; color:var(--text-muted); display:inline-flex; align-items:center; gap:0.35rem;">
              ${this.t('jumpPageLabel')}
              <input type="number" id="jumpPageInput" class="page-jump-input" placeholder="${chData.page_range.start_page}" value="${this.targetPage || ''}">
              <button class="btn-pill" id="jumpPageBtn">${this.t('jumpBtn')}</button>
            </label>
          </div>

          <div class="ocr-notice">ℹ️ ${this.t('ocrBanner')}</div>
        </div>

        <div class="pages-stack">${pagesHtml}</div>
        ${paginationHtml}
      `;

      // Bind reader controls
      document.getElementById('chapterSelect')?.addEventListener('change', (e) => {
        this.openChapterAtPage(parseInt(e.target.value, 10), null, null);
      });
      document.getElementById('prevChapterBtn')?.addEventListener('click', () => {
        if (this.currentChapter > 0) this.openChapterAtPage(this.currentChapter - 1, null, null);
      });
      document.getElementById('nextChapterBtn')?.addEventListener('click', () => {
        if (this.currentChapter < 16) this.openChapterAtPage(this.currentChapter + 1, null, null);
      });
      document.getElementById('jumpPageBtn')?.addEventListener('click', () => {
        const val = parseInt(document.getElementById('jumpPageInput')?.value, 10);
        if (!isNaN(val) && val > 0) {
          this.targetPage = val;
          this.targetVol = null;
          this.updateUrlParams();
          this.renderReaderView();
        }
      });
      document.getElementById('prevSliceBtn')?.addEventListener('click', () => {
        this.targetPage = null;
        this.readerSliceStart = Math.max(0, this.readerSliceStart - this.pagesPerSlice);
        this.renderReaderView();
        window.scrollTo({ top: 180, behavior: 'smooth' });
      });
      document.getElementById('nextSliceBtn')?.addEventListener('click', () => {
        this.targetPage = null;
        this.readerSliceStart = this.readerSliceStart + this.pagesPerSlice;
        this.renderReaderView();
        window.scrollTo({ top: 180, behavior: 'smooth' });
      });

      this.contentView.querySelectorAll('.copy-page-link').forEach(btn => {
        btn.addEventListener('click', () => {
          const v = btn.getAttribute('data-vol');
          const p = btn.getAttribute('data-page');
          const url = `${window.location.origin}${window.location.pathname}?view=reader&bab=${this.currentChapter}&vol=${v}&page=${p}`;
          const cite = `Najm al-Muhtadi wa Rajm al-Mu'tadi (Ibn al-Mu'allim al-Qurasyi), Bab ${this.currentChapter}, Jil. ${v}, Hlm. ${p} — ${url}`;
          navigator.clipboard?.writeText(cite).then(() => this.showToast(this.t('copiedToast')));
        });
      });

      // Smooth scroll to target page card if specified
      if (this.targetPage) {
        const targetEl = this.contentView.querySelector('.page-card.target-page');
        if (targetEl) {
          setTimeout(() => targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120);
        }
      }
    } catch (err) {
      console.error(err);
      this.contentView.innerHTML = `<div class="empty-state"><h3>Ralat memuatkan bab ${this.currentChapter}</h3></div>`;
    }
  }

  async runDeepSearch() {
    const q = this.searchQuery.trim();
    if (!q || !this.collection) return;

    this.currentView = 'search';
    this.updateViewButtons();
    this.contentView.innerHTML = `<p class="loading-state">${this.t('deepSearching')}</p>`;

    const normQ = normalizeArabic(q);
    const matches = [];

    for (const ch of this.collection.chapters) {
      try {
        const chData = await this.loadChapter(ch.number);
        for (const p of (chData.pages || [])) {
          const normText = normalizeArabic(p.text);
          const pos = normText.indexOf(normQ);
          if (pos !== -1) {
            const start = Math.max(0, pos - 90);
            const snippet = p.text.slice(start, start + 280);
            matches.push({
              chapter: ch.number,
              chapterTitle: this.currentLang === 'en' ? ch.title_en : ch.title_ms,
              chapterTitleAr: ch.title_ar,
              volume: p.volume,
              page: p.page,
              snippet
            });
            if (matches.length >= 60) break;
          }
        }
      } catch (e) {
        console.warn('Search skip chapter', ch.number, e);
      }
      if (matches.length >= 60) break;
    }

    this.deepSearchResults = matches;
    this.renderDeepSearchView();
  }

  renderDeepSearchView() {
    const results = this.deepSearchResults || [];
    if (results.length === 0) {
      this.contentView.innerHTML = `
        <div class="empty-state">
          <h3>${this.t('noResults')}</h3>
          <p>"${this.escapeHtml(this.searchQuery)}"</p>
        </div>
      `;
      return;
    }

    const itemsHtml = results.map(r => `
      <div class="search-result-card" data-bab="${r.chapter}" data-vol="${r.volume}" data-page="${r.page}">
        <div class="passage-top" style="margin-bottom:0.35rem;">
          <span class="page-badge">Bab ${r.chapter} · Jil. ${r.volume}, Hlm. ${r.page}</span>
          <span style="font-size:0.82rem; color:var(--primary); font-weight:700;">${this.t('openPage')}</span>
        </div>
        <div style="font-size:0.88rem; font-weight:600; color:var(--text-secondary);">${this.escapeHtml(r.chapterTitle)}</div>
        <div class="search-snippet" dir="rtl">...${this.highlightArabic(r.snippet, this.searchQuery)}...</div>
      </div>
    `).join('');

    this.contentView.innerHTML = `
      <div style="margin-bottom:1rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
        <h3>${this.t('deepResultsTitle')}: "${this.escapeHtml(this.searchQuery)}" (${results.length}${results.length >= 60 ? '+' : ''})</h3>
        <button class="btn-pill" id="backFromSearchBtn">← Kembali</button>
      </div>
      <div class="search-results-list">${itemsHtml}</div>
    `;

    document.getElementById('backFromSearchBtn')?.addEventListener('click', () => {
      this.currentView = 'featured';
      this.renderChapterStrip();
      this.render();
    });

    this.contentView.querySelectorAll('.search-result-card').forEach(card => {
      card.addEventListener('click', () => {
        const bab = parseInt(card.getAttribute('data-bab'), 10);
        const vol = parseInt(card.getAttribute('data-vol'), 10);
        const page = parseInt(card.getAttribute('data-page'), 10);
        this.openChapterAtPage(bab, vol, page);
      });
    });
  }

  renderProvenance() {
    if (!this.provenanceCard || !this.collection) return;
    const prov = this.collection.provenance;
    const author = this.collection.author;
    const note = this.currentLang === 'en' ? prov.text_integrity_note_en : prov.text_integrity_note_ms;
    const authorName = this.currentLang === 'en' ? author.name_en : (this.currentLang === 'ar' ? author.name_ar : author.name_ms);

    this.provenanceCard.innerHTML = `
      <h3>📜 ${this.t('provenanceHeading')}</h3>
      <p><strong>Pengarang / Author:</strong> ${this.escapeHtml(authorName)} (${this.escapeHtml(author.dates)})</p>
      <ul>
        <li><strong>Edisi Cetak Primer:</strong> ${this.escapeHtml(prov.primary_edition)}</li>
        <li><strong>Manuskrip Rujukan:</strong> ${prov.manuscripts.map(m => this.escapeHtml(m)).join(' · ')}</li>
        <li><strong>Arkib Digital Terbuka:</strong> ${this.escapeHtml(prov.digital_source)}</li>
      </ul>
      <p style="font-size:0.84rem; color:var(--text-muted);">${this.escapeHtml(note)}</p>
    `;
  }

  highlightArabic(text, query) {
    const escaped = this.escapeHtml(text);
    const trimmed = query.trim();
    if (!trimmed) return escaped;
    try {
      const safeQ = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return escaped.replace(new RegExp(`(${safeQ})`, 'gi'), '<mark>$1</mark>');
    } catch {
      return escaped;
    }
  }

  escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch((err) => {
          console.warn('ServiceWorker registration skipped:', err);
        });
      });
    }
  }
}

function startApp() {
  const reader = new NajmReader();
  reader.init();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startApp);
} else {
  startApp();
}
