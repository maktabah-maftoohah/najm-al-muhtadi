/**
 * Maktabah Maftoohah — Najm al-Muhtadi wa Rajm al-Mu'tadi Reader Application
 * Zero-Build Vanilla ES6 Architecture | Offline-First PWA
 *
 * Features:
 * - Verified printed page numbering (Dar al-Taqwa 2019: printed_page = leaf + 1)
 * - Integrated Archive.org IIIF Page Scan Viewer with zoom, prev/next & OCR comparison
 * - Full Bahasa Melayu (ms), English (en), and Arabic (ar) UI & dual-language translations
 * - Transparent OCR & AI-assisted translation provenance badges
 * - Diacritic-insensitive full-book parallel search with original-offset snippets & highlighting
 */

import {
  normalizeArabic,
  normalizeWithMap,
  findMatchRanges,
  highlightHtml,
  buildSnippet,
  escapeHtml,
  findChapterForPage,
  scanUrls,
  debounce
} from './search-utils.js';

const UI_STRINGS = {
  ms: {
    brandTitle: 'Ke Portal Maktabah Maftoohah',
    quickHal551Label: 'Hal. 551',
    quickHal551Title: 'Terus ke Bab 15 — Rujukan Hal. 551 (Dar al-Taqwa 2019: Jil. 2 Hlm. 430)',
    themeTitle: 'Tukar Tema (Gelap / Terang)',
    langTitle: 'Tukar Bahasa Paparan (MS / EN / AR)',
    heroHeading: "Najm al-Muhtadi wa Rajm al-Mu'tadi",
    heroMetaHtml: "Karya Agung Ilmu Akidah, Takwil, Tabaqat Ulama Ahlus Sunnah, dan Fatwa Tanzih (2 Jilid · 16 Bab · 1,092 Halaman).<br>Karangan <strong>Al-Imam Fakhruddin Ibn al-Mu'allim al-Qurasyi al-Dimasyqi al-Syafi'i</strong> (660–725 H / 1262–1325 M).",
    heroBadges: ['2 Jilid Lengkap', 'Mukadimah + 16 Bab', '1,092 Halaman Digital', 'Imbasan Asal Archive.org', 'Terjemahan MS & EN'],
    featuredTab: 'Petikan Terpilih',
    chaptersTab: 'Katalog 16 Bab',
    readerTab: 'Pembaca Penuh',
    searchPlaceholder: 'Cari tajuk bab, ulama, atau teks Arab (tanpa baris)...',
    searchClearTitle: 'Padam Carian',
    deepSearch: 'Carian Penuh Kitab',
    deepSearchTitle: 'Cari merentasi keseluruhan 1,092 halaman dalam 17 fail bab',
    fontLabel: 'Saiz Arab:',
    allVolumes: 'Semua (2 Jilid)',
    vol1: 'Jilid 1 (Bab 0–9 · Hlm. 53–620)',
    vol2: 'Jilid 2 (Bab 9–16 · Hlm. 6–542)',
    volShort: 'Jil.',
    volFull: 'Jilid',
    pageShort: 'Hlm.',
    pageFull: 'Halaman',
    pagesCountUnit: 'hlm.',
    leafLabel: 'Daun Imbasan',
    chapterWord: 'Bab',
    introWord: 'Mukadimah',
    openReader: 'Buka dalam Pembaca Penuh ↗',
    viewScan: 'Lihat Imbasan',
    openArchive: 'Buka di Archive.org ↗',
    copyCitation: 'Salin Rujukan',
    copiedToast: 'Rujukan & pautan disalin!',
    copyFailToast: 'Gagal menyalin ke papan keratan.',
    prevChapter: '← Bab Sebelumnya',
    nextChapter: 'Bab Seterusnya →',
    prevPages: '← Halaman Sebelumnya',
    nextPages: 'Halaman Seterusnya →',
    jumpPageLabel: 'Pergi ke:',
    jumpBtn: 'Pergi',
    jumpNotFound: 'Halaman tersebut di luar julat cetakan (Jil. 1: 53–620, Jil. 2: 6–542).',
    showingPages: 'Memaparkan halaman',
    of: 'daripada',
    ocrBanner: 'Amaran OCR Mentah: Teks halaman penuh di bawah diekstrak daripada lapisan hOCR mentah (BELUM disemak pruf) cetakan Dar al-Taqwa (2019) di Internet Archive (njmmuhtdi) dan mengandungi ralat aksara. Sila klik «Lihat Imbasan» pada mana-mana halaman untuk menyemak imbasan cetak asal sebelum memetik.',
    ocrRawBadge: 'OCR Mentah',
    ocrDividerBadge: 'Halaman Pemisah / Judul',
    dividerNotice: 'Halaman ini ialah halaman pemisah/judul bab berhias atau hasil OCR mentah tidak dapat dibaca dengan jelas. Sila lihat imbasan cetakan asal untuk bacaan tepat.',
    showRawOcr: 'Tunjukkan teks OCR mentah',
    scanVerifiedBadge: '✓ Teks Arab disemak pada imbasan',
    aiTransBadge: '🤖 Terjemahan berbantu AI — menunggu semakan sarjana',
    transModeLabel: 'Bahasa Terjemahan:',
    transModeMs: 'Bahasa Melayu',
    transModeEn: 'English',
    transModeBoth: 'Dwi-bahasa (MS + EN)',
    transModeAr: 'Arab Sahaja',
    transHeaderMs: 'Terjemahan Bahasa Melayu (Berbantu AI)',
    transHeaderEn: 'English Translation (AI-Assisted)',
    provenanceHeading: 'Sumber Primer, Manuskrip & Integriti Teks',
    provAuthorLabel: 'Pengarang:',
    provEditionLabel: 'Edisi Cetak Primer:',
    provManuscriptLabel: 'Manuskrip Rujukan:',
    provDigitalLabel: 'Arkib Digital Terbuka:',
    noResults: 'Tiada Padanan Ditemui',
    clearFilterBtn: 'Padam Penapis',
    tryDeepSearchHint: 'Cuba klik butang di bawah untuk mencari dalam keseluruhan 1,092 halaman.',
    deepSearching: 'Menyemak secara selari merentasi 17 fail bab (1,092 halaman)...',
    deepResultsTitle: 'Keputusan Carian Penuh Kitab',
    deepStatsSummary: (pages, hits) => `${pages} halaman (${hits} padanan)`,
    matchesOnPage: (n) => `${n} padanan`,
    loadMoreResults: (rem) => `Muatkan Lagi (${rem} lagi)`,
    backBtn: '← Kembali',
    openPage: 'Buka Halaman Ini →',
    hal551Label: '★ Rujukan Hal. 551 (Jil. 2, Hlm. 430)',
    loadingChapter: (n) => `Memuatkan Bab ${n}...`,
    errorLoadingBook: 'Ralat Memuatkan Data Kitab',
    errorLoadingHint: 'Sila muat semula halaman atau jalankan pelayan tempatan.',
    errorLoadingChapter: (n) => `Ralat memuatkan Bab ${n}`,
    scanModalTitle: 'Imbasan Halaman Asal — Dar al-Taqwa (2019)',
    scanLoading: 'Memuatkan imbasan halaman asal daripada Internet Archive...',
    scanError: 'Tidak dapat memuatkan imbasan secara terus (mungkin luar talian atau pelayan Archive.org perlahan).',
    scanCompareBtn: 'Banding OCR',
    scanOcrHeader: 'OCR Mentah (Belum Disemak Pruf — Rujuk Imbasan Di Sebelah)',
    footerPortal: 'Portal Utama',
    footerTagline: 'Maktabah Maftoohah (المكتبة المفتوحة) — Inisiatif Pemeliharaan Khazanah Warisan Islam Terbuka & Sifar-Bina.'
  },
  en: {
    brandTitle: 'Back to Maktabah Maftoohah Portal',
    quickHal551Label: 'p. 551',
    quickHal551Title: 'Jump to Ch. 15 — Famous Citation p. 551 (Dar al-Taqwa 2019: Vol. 2 p. 430)',
    themeTitle: 'Toggle Theme (Dark / Light)',
    langTitle: 'Switch Interface Language (MS / EN / AR)',
    heroHeading: "Najm al-Muhtadi wa Rajm al-Mu'tadi",
    heroMetaHtml: "Classical Treatise on Sunni Creed, Ta'wil, Generations of Ash'ari Scholars & Juristic Verdicts (2 Volumes · 16 Chapters · 1,092 Pages).<br>By <strong>Imam Fakhruddin Ibn al-Mu'allim al-Qurashi al-Dimashqi al-Shafi'i</strong> (660–725 AH / 1262–1325 CE).",
    heroBadges: ['2 Complete Volumes', 'Intro + 16 Chapters', '1,092 Digitized Pages', 'Archive.org Page Scans', 'Malay & English Translations'],
    featuredTab: 'Featured Excerpts',
    chaptersTab: '16-Chapter Catalogue',
    readerTab: 'Full Text Reader',
    searchPlaceholder: 'Search chapters, scholars, or Arabic text (diacritic-free)...',
    searchClearTitle: 'Clear Search',
    deepSearch: 'Full-Book Search',
    deepSearchTitle: 'Search across all 1,092 pages in 17 chapter files',
    fontLabel: 'Arabic Size:',
    allVolumes: 'All (2 Volumes)',
    vol1: 'Vol. 1 (Ch. 0–9 · pp. 53–620)',
    vol2: 'Vol. 2 (Ch. 9–16 · pp. 6–542)',
    volShort: 'Vol.',
    volFull: 'Volume',
    pageShort: 'p.',
    pageFull: 'Page',
    pagesCountUnit: 'pp.',
    leafLabel: 'Scan Leaf',
    chapterWord: 'Chapter',
    introWord: 'Introduction',
    openReader: 'Open in Full Reader ↗',
    viewScan: 'View Scan',
    openArchive: 'Open on Archive.org ↗',
    copyCitation: 'Copy Citation',
    copiedToast: 'Citation & link copied!',
    copyFailToast: 'Could not copy to clipboard.',
    prevChapter: '← Previous Chapter',
    nextChapter: 'Next Chapter →',
    prevPages: '← Previous Pages',
    nextPages: 'Next Pages →',
    jumpPageLabel: 'Go to:',
    jumpBtn: 'Go',
    jumpNotFound: 'Page out of printed range (Vol. 1: 53–620, Vol. 2: 6–542).',
    showingPages: 'Showing pages',
    of: 'of',
    ocrBanner: 'Raw OCR Warning: Full-page text below comes from the raw, unproofread Internet Archive hOCR layer (njmmuhtdi — Dar al-Taqwa, 2019) and contains character recognition errors. Click «View Scan» on any page to verify against the original printed image before citing.',
    ocrRawBadge: 'Raw OCR',
    ocrDividerBadge: 'Title / Divider Page',
    dividerNotice: 'This is an ornamental chapter divider/title page or its raw OCR stream is unreadable. Open the original page scan to view it clearly.',
    showRawOcr: 'Show raw OCR text anyway',
    scanVerifiedBadge: '✓ Arabic verified against print scan',
    aiTransBadge: '🤖 AI-assisted translation — pending scholarly review',
    transModeLabel: 'Translation Display:',
    transModeMs: 'Bahasa Melayu',
    transModeEn: 'English',
    transModeBoth: 'Bilingual (MS + EN)',
    transModeAr: 'Arabic Only',
    transHeaderMs: 'Malay Translation (AI-Assisted)',
    transHeaderEn: 'English Translation (AI-Assisted)',
    provenanceHeading: 'Primary Edition, Manuscripts & Text Integrity',
    provAuthorLabel: 'Author:',
    provEditionLabel: 'Primary Print Edition:',
    provManuscriptLabel: 'Reference Manuscripts:',
    provDigitalLabel: 'Open Digital Archive:',
    noResults: 'No Matches Found',
    clearFilterBtn: 'Clear Filter',
    tryDeepSearchHint: 'Click below to search across all 1,092 pages of the book.',
    deepSearching: 'Searching in parallel across 17 chapter files (1,092 pages)...',
    deepResultsTitle: 'Full-Book Search Results',
    deepStatsSummary: (pages, hits) => `${pages} pages (${hits} matches)`,
    matchesOnPage: (n) => `${n} ${n === 1 ? 'match' : 'matches'}`,
    loadMoreResults: (rem) => `Load More (${rem} remaining)`,
    backBtn: '← Back',
    openPage: 'Open This Page →',
    hal551Label: '★ Key Citation p. 551 (Vol. 2, p. 430)',
    loadingChapter: (n) => `Loading Chapter ${n}...`,
    errorLoadingBook: 'Error Loading Book Data',
    errorLoadingHint: 'Please reload the page or run the local server.',
    errorLoadingChapter: (n) => `Error loading Chapter ${n}`,
    scanModalTitle: 'Original Printed Page Scan — Dar al-Taqwa (2019)',
    scanLoading: 'Loading original page scan from Internet Archive...',
    scanError: 'Could not load the scan image directly (you may be offline or Archive.org is slow).',
    scanCompareBtn: 'Compare OCR',
    scanOcrHeader: 'Raw OCR (Unproofread — Verify Against Scan)',
    footerPortal: 'Main Portal',
    footerTagline: 'Maktabah Maftoohah (المكتبة المفتوحة) — Open-Heritage, Zero-Build Islamic Digital Library Initiative.'
  },
  ar: {
    brandTitle: 'العودة إلى بوابة المكتبة المفتوحة',
    quickHal551Label: 'ص ٥٥١',
    quickHal551Title: 'الانتقال إلى الباب ١٥ — الإحالة الشهيرة ص ٥٥١ (طبعة دار التقوى ٢٠١٩: ج٢ ص ٤٣٠)',
    themeTitle: 'تبديل المظهر (داكن / فاتح)',
    langTitle: 'تبديل لغة الواجهة (MS / EN / AR)',
    heroHeading: 'نجم المهتدي ورجم المعتدي',
    heroMetaHtml: 'كتاب جليل في العقيدة وعلم الكلام والتأويل وطبقات أهل السنة وفتاوى التنزيه (مجلدان · ١٦ باباً · ١٠٩٢ صفحة).<br>تأليف <strong>الإمام فخر الدين ابن المعلم القرشي الدمشقي الشافعي</strong> (٦٦٠–٧٢٥ هـ).',
    heroBadges: ['مجلدان كاملان', 'المقدمة + ١٦ باباً', '١٠٩٢ صفحة رقمية', 'مصورات دار التقوى', 'ترجمة ملايوية وإنجليزية'],
    featuredTab: 'مختارات محققة',
    chaptersTab: 'فهرس الأبواب (١٦)',
    readerTab: 'قارئ النص الكامل',
    searchPlaceholder: 'ابحث في عناوين الأبواب أو الأعلام أو النص العربي (دون تشكيل)...',
    searchClearTitle: 'مسح البحث',
    deepSearch: 'بحث شامل في الكتاب',
    deepSearchTitle: 'البحث في جميع صفحات الكتاب (١٠٩٢ صفحة)',
    fontLabel: 'حجم الخط:',
    allVolumes: 'الكل (مجلدان)',
    vol1: 'الجزء الأول (٠–٩ · ص ٥٣–٦٢٠)',
    vol2: 'الجزء الثاني (٩–١٦ · ص ٦–٥٤٢)',
    volShort: 'ج',
    volFull: 'الجزء',
    pageShort: 'ص',
    pageFull: 'صفحة',
    pagesCountUnit: 'صفحة',
    leafLabel: 'ورقة المصورة',
    chapterWord: 'الباب',
    introWord: 'المقدمة',
    openReader: 'افتح في القارئ الكامل ↗',
    viewScan: 'عرض المصورة',
    openArchive: 'فتح في Archive.org ↗',
    copyCitation: 'نسخ الإحالة',
    copiedToast: 'تم نسخ الإحالة والرابط!',
    copyFailToast: 'تعذر النسخ إلى الحافظة.',
    prevChapter: '← الباب السابق',
    nextChapter: 'الباب التالي →',
    prevPages: '← الصفحات السابقة',
    nextPages: 'الصفحات التالية →',
    jumpPageLabel: 'انتقل إلى:',
    jumpBtn: 'انتقال',
    jumpNotFound: 'رقم الصفحة خارج النطاق المطبوع (ج١: ٥٣–٦٢٠، ج٢: ٦–٥٤٢).',
    showingPages: 'عرض الصفحات',
    of: 'من',
    ocrBanner: 'تنبيه التعرف الضوئي الخام (OCR): نص الصفحات الكامل أدناه مستخرج آلياً من طبقة hOCR غير المصحَّحة لطبعة دار التقوى (٢٠١٩) على أرشيف الإنترنت (njmmuhtdi) ويحتوي على أخطاء آلية. يُرجى الضغط على «عرض المصورة» للتحقق من صورة الصفحة المطبوعة قبل النقل.',
    ocrRawBadge: 'OCR خام',
    ocrDividerBadge: 'صفحة فاصل / عنوان',
    dividerNotice: 'هذه صفحة عنوان/فاصل باب مزخرفة أو تعذّرت قراءة نصها آلياً. يرجى فتح مصورة الصفحة الأصلية.',
    showRawOcr: 'إظهار نص OCR الخام',
    scanVerifiedBadge: '✓ نص عربي مقابل على المصورة',
    aiTransBadge: '🤖 ترجمة بمساعدة الذكاء الاصطناعي — بانتظار المراجعة العلمية',
    transModeLabel: 'عرض الترجمة:',
    transModeMs: 'Bahasa Melayu',
    transModeEn: 'English',
    transModeBoth: 'ملايوي + إنجليزي',
    transModeAr: 'العربية فقط',
    transHeaderMs: 'الترجمة الملايوية (بمساعدة AI)',
    transHeaderEn: 'الترجمة الإنجليزية (بمساعدة AI)',
    provenanceHeading: 'توثيق الطبعة والمخطوطات وأمانة النص',
    provAuthorLabel: 'المؤلف:',
    provEditionLabel: 'الطبعة المعتمدة:',
    provManuscriptLabel: 'المخطوطات المرجعية:',
    provDigitalLabel: 'الأرشيف الرقمي المفتوح:',
    noResults: 'لا توجد نتائج مطابقة',
    clearFilterBtn: 'مسح التصفية',
    tryDeepSearchHint: 'اضغط على الزر أدناه للبحث في جميع صفحات الكتاب (١٠٩٢ صفحة).',
    deepSearching: 'جارٍ البحث المتوازي في جميع أبواب الكتاب (١٠٩٢ صفحة)...',
    deepResultsTitle: 'نتائج البحث الشامل في الكتاب',
    deepStatsSummary: (pages, hits) => `${pages} صفحة (${hits} موضع)`,
    matchesOnPage: (n) => `${n} موضع`,
    loadMoreResults: (rem) => `عرض المزيد (${rem} متبقية)`,
    backBtn: '→ رجوع',
    openPage: 'افتح هذه الصفحة ←',
    hal551Label: '★ الإحالة الشهيرة ص ٥٥١ (ج٢ ص ٤٣٠)',
    loadingChapter: (n) => `جارٍ تحميل الباب ${n}...`,
    errorLoadingBook: 'خطأ في تحميل بيانات الكتاب',
    errorLoadingHint: 'يرجى إعادة تحميل الصفحة أو تشغيل الخادم المحلي.',
    errorLoadingChapter: (n) => `خطأ في تحميل الباب ${n}`,
    scanModalTitle: 'مصورة الصفحة الأصلية — طبعة دار التقوى (٢٠١٩)',
    scanLoading: 'جارٍ تحميل مصورة الصفحة الأصلية من أرشيف الإنترنت...',
    scanError: 'تعذر تحميل صورة الصفحة مباشرةً (قد تكون غير متصل بالإنترنت أو الخادم بطيء).',
    scanCompareBtn: 'مقارنة OCR',
    scanOcrHeader: 'نص OCR الخام (غير مصحَّح — راجع المصورة)',
    footerPortal: 'البوابة الرئيسية',
    footerTagline: 'المكتبة المفتوحة (Maktabah Maftoohah) — مبادرة مفتوحة لحفظ التراث الإسلامي دون بناء.'
  }
};

class NajmReader {
  constructor() {
    this.collection = null;
    this.searchIndex = null;
    this.chapterCache = new Map();
    this.normCache = new Map(); // key: `${chapterNum}:${vol}:${page}` -> {norm, map}
    this.currentLang = 'ms';
    this.translationDisplay = 'auto'; // 'auto' | 'ms' | 'en' | 'both' | 'ar'
    this.currentView = 'featured'; // 'featured' | 'chapters' | 'reader' | 'search'
    this.currentVolume = 0; // 0 = all, 1, 2
    this.currentChapter = 15;
    this.targetVol = null;
    this.targetPage = null;
    this.readerSliceStart = 0;
    this.pagesPerSlice = 12;
    this.searchQuery = '';
    this.deepSearchResults = null;
    this.deepSearchTotalHits = 0;
    this.deepSearchVisibleCount = 30;
    this.arabicFontSize = 1.55;

    // Scan viewer state
    this.scanState = {
      open: false,
      chapter: null,
      volume: null,
      page: null,
      leaf: null,
      text: '',
      zoom: 100,
      compareOcr: false,
      lastFocused: null
    };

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
    this.quickHal551Label = document.getElementById('quickHal551Label');
    this.brandLink = document.getElementById('brandLink');
    this.heroHeading = document.getElementById('heroHeading');
    this.heroMeta = document.getElementById('heroMeta');
    this.heroBadges = document.getElementById('heroBadges');
    this.footerPortalLink = document.getElementById('footerPortalLink');
    this.footerTagline = document.getElementById('footerTagline');
    this.viewFeaturedBtn = document.getElementById('viewFeaturedBtn');
    this.viewChaptersBtn = document.getElementById('viewChaptersBtn');
    this.viewReaderBtn = document.getElementById('viewReaderBtn');
    this.fontDecBtn = document.getElementById('fontDecBtn');
    this.fontResetBtn = document.getElementById('fontResetBtn');
    this.fontIncBtn = document.getElementById('fontIncBtn');
    this.fontLabel = document.getElementById('fontLabel');

    // Scan modal elements
    this.scanModal = document.getElementById('scanModal');
    this.scanModalBackdrop = document.getElementById('scanModalBackdrop');
    this.scanModalTitle = document.getElementById('scanModalTitle');
    this.scanModalMeta = document.getElementById('scanModalMeta');
    this.scanModalBody = document.getElementById('scanModalBody');
    this.scanImageEl = document.getElementById('scanImageEl');
    this.scanLoading = document.getElementById('scanLoading');
    this.scanError = document.getElementById('scanError');
    this.scanOcrPane = document.getElementById('scanOcrPane');
    this.scanOcrHeader = document.getElementById('scanOcrHeader');
    this.scanOcrText = document.getElementById('scanOcrText');
    this.scanArchiveLink = document.getElementById('scanArchiveLink');
    this.scanCloseBtn = document.getElementById('scanCloseBtn');
    this.scanPrevBtn = document.getElementById('scanPrevBtn');
    this.scanNextBtn = document.getElementById('scanNextBtn');
    this.scanZoomOutBtn = document.getElementById('scanZoomOutBtn');
    this.scanZoomResetBtn = document.getElementById('scanZoomResetBtn');
    this.scanZoomInBtn = document.getElementById('scanZoomInBtn');
    this.scanCompareBtn = document.getElementById('scanCompareBtn');

    this.toastEl = document.createElement('div');
    this.toastEl.className = 'toast';
    this.toastEl.setAttribute('role', 'status');
    this.toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(this.toastEl);
  }

  t(key) {
    const dict = UI_STRINGS[this.currentLang] || UI_STRINGS.ms;
    return dict[key] !== undefined ? dict[key] : (UI_STRINGS.ms[key] !== undefined ? UI_STRINGS.ms[key] : key);
  }

  effectiveTranslationMode() {
    if (this.translationDisplay !== 'auto') return this.translationDisplay;
    if (this.currentLang === 'en') return 'en';
    if (this.currentLang === 'ar') return 'both';
    return 'ms';
  }

  async init() {
    this.parseUrlAndHash();
    this.setupTheme();
    this.setupEventListeners();
    this.setupScanModalEvents();
    this.registerServiceWorker();
    this.applyUiLanguage();

    try {
      const [colResp, idxResp] = await Promise.all([
        fetch('./data/collection.json'),
        fetch('./data/search-index.json').catch(() => null)
      ]);
      if (!colResp.ok) throw new Error(`HTTP ${colResp.status}`);
      this.collection = await colResp.json();
      if (idxResp && idxResp.ok) {
        this.searchIndex = await idxResp.json();
      }
      this.renderProvenance();
      this.renderChapterStrip();
      await this.render();
    } catch (err) {
      console.error('Error loading Najm al-Muhtadi collection:', err);
      this.contentView.innerHTML = `
        <div class="empty-state">
          <h3>${escapeHtml(this.t('errorLoadingBook'))}</h3>
          <p>${escapeHtml(this.t('errorLoadingHint'))}</p>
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
      this.translationDisplay = 'auto';
      this.applyUiLanguage();
      this.updateUrlParams();
      this.renderChapterStrip();
      this.renderProvenance();
      this.render();
    });

    this.quickHal551Btn?.addEventListener('click', () => {
      this.openChapterAtPage(15, 2, 430);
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

    const debouncedSearchFilter = debounce(() => {
      if (this.currentView !== 'search') {
        this.updateUrlParams();
        this.render();
      }
    }, 220);

    this.searchInput?.addEventListener('input', (e) => {
      this.searchQuery = e.target.value.trim();
      if (this.searchClear) this.searchClear.style.display = this.searchQuery ? 'block' : 'none';
      debouncedSearchFilter();
    });

    this.searchInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && this.searchQuery) {
        this.runDeepSearch();
      }
    });

    this.searchClear?.addEventListener('click', () => {
      this.searchQuery = '';
      this.deepSearchResults = null;
      this.deepSearchTotalHits = 0;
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

  setupScanModalEvents() {
    const close = () => this.closeScanViewer();
    this.scanCloseBtn?.addEventListener('click', close);
    this.scanModalBackdrop?.addEventListener('click', close);

    document.addEventListener('keydown', (e) => {
      if (!this.scanState.open) return;
      if (e.key === 'Escape') {
        close();
      } else if (e.key === 'ArrowLeft') {
        this.stepScanPage(this.currentLang === 'ar' ? 1 : -1);
      } else if (e.key === 'ArrowRight') {
        this.stepScanPage(this.currentLang === 'ar' ? -1 : 1);
      }
    });

    this.scanPrevBtn?.addEventListener('click', () => this.stepScanPage(-1));
    this.scanNextBtn?.addEventListener('click', () => this.stepScanPage(1));
    this.scanZoomInBtn?.addEventListener('click', () => this.setScanZoom(this.scanState.zoom + 20));
    this.scanZoomOutBtn?.addEventListener('click', () => this.setScanZoom(this.scanState.zoom - 20));
    this.scanZoomResetBtn?.addEventListener('click', () => this.setScanZoom(100));
    this.scanCompareBtn?.addEventListener('click', () => {
      this.scanState.compareOcr = !this.scanState.compareOcr;
      this.renderScanModalBody();
    });
  }

  applyUiLanguage() {
    // Update document lang & direction dynamically
    document.documentElement.lang = this.currentLang;
    document.documentElement.dir = this.currentLang === 'ar' ? 'rtl' : 'ltr';

    if (this.langToggle) {
      this.langToggle.textContent = this.currentLang.toUpperCase();
      this.langToggle.title = this.t('langTitle');
    }
    if (this.themeToggle) this.themeToggle.title = this.t('themeTitle');
    if (this.brandLink) this.brandLink.title = this.t('brandTitle');
    if (this.quickHal551Btn) this.quickHal551Btn.title = this.t('quickHal551Title');
    if (this.quickHal551Label) this.quickHal551Label.textContent = this.t('quickHal551Label');

    if (this.heroHeading) this.heroHeading.textContent = this.t('heroHeading');
    if (this.heroMeta) this.heroMeta.innerHTML = this.t('heroMetaHtml');
    if (this.heroBadges) {
      this.heroBadges.innerHTML = this.t('heroBadges')
        .map(b => `<span class="badge-tag">${escapeHtml(b)}</span>`)
        .join('');
    }

    this.setBtnLabel(this.viewFeaturedBtn, this.t('featuredTab'));
    this.setBtnLabel(this.viewChaptersBtn, this.t('chaptersTab'));
    this.setBtnLabel(this.viewReaderBtn, this.t('readerTab'));
    this.setBtnLabel(this.deepSearchBtn, this.t('deepSearch'));
    if (this.deepSearchBtn) this.deepSearchBtn.title = this.t('deepSearchTitle');

    if (this.searchInput) this.searchInput.placeholder = this.t('searchPlaceholder');
    if (this.searchClear) {
      this.searchClear.title = this.t('searchClearTitle');
      this.searchClear.setAttribute('aria-label', this.t('searchClearTitle'));
    }
    if (this.fontLabel) this.fontLabel.textContent = this.t('fontLabel');
    if (this.footerPortalLink) this.footerPortalLink.textContent = this.t('footerPortal');
    if (this.footerTagline) this.footerTagline.textContent = this.t('footerTagline');
    if (this.scanCompareBtn) this.scanCompareBtn.textContent = this.t('scanCompareBtn');
    if (this.scanOcrHeader) this.scanOcrHeader.textContent = this.t('scanOcrHeader');
  }

  setBtnLabel(btn, text) {
    if (!btn) return;
    const span = btn.querySelector('.btn-label');
    if (span) span.textContent = text;
    else btn.textContent = text;
  }

  applyFontSize() {
    document.documentElement.style.setProperty('--arabic-size', `${this.arabicFontSize.toFixed(2)}rem`);
    localStorage.setItem('najm_arabic_size', this.arabicFontSize.toString());
  }

  showToast(message) {
    this.toastEl.textContent = message;
    this.toastEl.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.toastEl.classList.remove('show'), 2400);
  }

  async copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        this.showToast(this.t('copiedToast'));
        return;
      }
    } catch {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      this.showToast(this.t('copiedToast'));
    } catch {
      this.showToast(this.t('copyFailToast'));
    }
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

  getNormalizedPage(chapterNum, pageObj) {
    const key = `${chapterNum}:${pageObj.volume}:${pageObj.page}`;
    let cached = this.normCache.get(key);
    if (!cached) {
      cached = normalizeWithMap(pageObj.text);
      this.normCache.set(key, cached);
    }
    return cached;
  }

  formatPageRef(vol, page) {
    if (this.currentLang === 'ar') return `${this.t('volFull')} ${vol} — ${this.t('pageFull')} ${page}`;
    return `${this.t('volFull')} ${vol} · ${this.t('pageFull')} ${page}`;
  }

  formatChapterRange(pr) {
    const vs = this.t('volShort');
    const ps = this.t('pageShort');
    if (pr.start_volume === pr.end_volume) {
      return `${vs} ${pr.start_volume}, ${ps} ${pr.start_page}–${pr.end_page}`;
    }
    return `${vs} ${pr.start_volume} ${ps} ${pr.start_page} – ${vs} ${pr.end_volume} ${ps} ${pr.end_page}`;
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

  async jumpToGlobalPage(vol, page) {
    if (!this.collection) return;
    const targetCh = findChapterForPage(this.collection.chapters, vol, page);
    if (targetCh === null) {
      this.showToast(this.t('jumpNotFound'));
      return;
    }
    await this.openChapterAtPage(targetCh, vol, page);
  }

  async openScanViewer({ chapter, volume, page, leaf, text = '' }) {
    this.scanState.lastFocused = document.activeElement;
    this.scanState.open = true;
    this.scanState.chapter = chapter;
    this.scanState.volume = Number(volume);
    this.scanState.page = Number(page);
    this.scanState.leaf = Number(leaf);
    this.scanState.text = text;
    this.scanState.zoom = 100;

    // If text was not provided (e.g. from Featured Passages), try fetching chapter page text for OCR compare
    if (!text && chapter != null) {
      this.loadChapter(chapter).then((chData) => {
        const match = (chData.pages || []).find(p => p.volume === Number(volume) && p.leaf === Number(leaf));
        if (match && this.scanState.open && this.scanState.leaf === Number(leaf)) {
          this.scanState.text = match.text;
          if (this.scanOcrText) this.scanOcrText.textContent = match.text;
        }
      }).catch(() => {});
    }

    if (this.scanModal) {
      this.scanModal.hidden = false;
      document.body.style.overflow = 'hidden';
    }
    this.renderScanModalBody();
    this.scanCloseBtn?.focus();
  }

  closeScanViewer() {
    this.scanState.open = false;
    if (this.scanModal) this.scanModal.hidden = true;
    document.body.style.overflow = '';
    if (this.scanState.lastFocused && typeof this.scanState.lastFocused.focus === 'function') {
      this.scanState.lastFocused.focus();
    }
  }

  setScanZoom(val) {
    this.scanState.zoom = Math.max(60, Math.min(220, val));
    if (this.scanZoomResetBtn) this.scanZoomResetBtn.textContent = `${this.scanState.zoom}%`;
    if (this.scanImageEl) {
      this.scanImageEl.style.width = `${this.scanState.zoom}%`;
      this.scanImageEl.style.maxWidth = this.scanState.zoom > 100 ? 'none' : '100%';
    }
  }

  async stepScanPage(delta) {
    const chNum = this.scanState.chapter;
    if (chNum == null) return;
    try {
      const chData = await this.loadChapter(chNum);
      const pages = chData.pages || [];
      const idx = pages.findIndex(p => p.volume === this.scanState.volume && p.leaf === this.scanState.leaf);
      if (idx === -1) return;
      const next = pages[idx + delta];
      if (!next) return;
      this.scanState.volume = next.volume;
      this.scanState.page = next.page;
      this.scanState.leaf = next.leaf;
      this.scanState.text = next.text || '';
      this.renderScanModalBody();
    } catch {
      // Ignore step errors
    }
  }

  renderScanModalBody() {
    const { volume, page, leaf, chapter, text, compareOcr, zoom } = this.scanState;
    const urls = scanUrls(volume, leaf);

    if (this.scanModalTitle) {
      this.scanModalTitle.textContent = `${this.t('scanModalTitle')} — ${this.formatPageRef(volume, page)}`;
    }
    if (this.scanModalMeta) {
      const chMeta = this.collection?.chapters?.find(c => c.number === chapter);
      const chTitle = chMeta
        ? (this.currentLang === 'ar' ? chMeta.title_ar : (this.currentLang === 'en' ? chMeta.title_en : chMeta.title_ms))
        : `${this.t('chapterWord')} ${chapter}`;
      this.scanModalMeta.textContent = `${chTitle} · ${this.t('leafLabel')} #${leaf} (nmrm${volume}_${String(leaf).padStart(4, '0')}.jp2)`;
    }
    if (this.scanArchiveLink) {
      this.scanArchiveLink.href = urls.viewer;
      this.scanArchiveLink.textContent = this.t('openArchive');
    }
    if (this.scanCompareBtn) {
      this.scanCompareBtn.classList.toggle('active', compareOcr);
      this.scanCompareBtn.textContent = this.t('scanCompareBtn');
    }
    if (this.scanModalBody) {
      this.scanModalBody.classList.toggle('compare-active', compareOcr);
    }
    if (this.scanOcrPane) {
      this.scanOcrPane.hidden = !compareOcr;
    }
    if (this.scanOcrText) {
      this.scanOcrText.textContent = text || '';
    }
    if (this.scanZoomResetBtn) {
      this.scanZoomResetBtn.textContent = `${zoom}%`;
    }

    // Load scan image with IIIF primary -> Archive.org download fallback -> clear error link
    if (this.scanLoading) {
      this.scanLoading.hidden = false;
      this.scanLoading.textContent = this.t('scanLoading');
    }
    if (this.scanError) this.scanError.hidden = true;
    if (this.scanImageEl) {
      this.scanImageEl.hidden = true;
      this.scanImageEl.alt = `${this.t('scanModalTitle')} (${this.formatPageRef(volume, page)})`;
      this.scanImageEl.dataset.triedFallback = '0';
      this.scanImageEl.style.width = `${zoom}%`;
      this.scanImageEl.style.maxWidth = zoom > 100 ? 'none' : '100%';

      this.scanImageEl.onload = () => {
        if (this.scanLoading) this.scanLoading.hidden = true;
        if (this.scanError) this.scanError.hidden = true;
        this.scanImageEl.hidden = false;
      };
      this.scanImageEl.onerror = () => {
        if (this.scanImageEl.dataset.triedFallback === '0') {
          this.scanImageEl.dataset.triedFallback = '1';
          this.scanImageEl.src = urls.imageFallback;
          return;
        }
        if (this.scanLoading) this.scanLoading.hidden = true;
        this.scanImageEl.hidden = true;
        if (this.scanError) {
          this.scanError.hidden = false;
          this.scanError.innerHTML = `
            <p>${escapeHtml(this.t('scanError'))}</p>
            <p style="margin-top:0.75rem;">
              <a href="${escapeHtml(urls.viewer)}" target="_blank" rel="noopener noreferrer">${escapeHtml(this.t('openArchive'))}</a>
            </p>
          `;
        }
      };
      this.scanImageEl.src = urls.image;
    }
  }

  updateViewButtons() {
    const map = [
      [this.viewFeaturedBtn, this.currentView === 'featured'],
      [this.viewChaptersBtn, this.currentView === 'chapters'],
      [this.viewReaderBtn, this.currentView === 'reader']
    ];
    for (const [btn, active] of map) {
      if (!btn) continue;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    }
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
          ${escapeHtml(v.label)}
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

    const chips = this.collection.chapters.map(ch => {
      const label = ch.number === 0
        ? this.t('introWord')
        : (this.currentLang === 'ar' ? `الباب ${ch.number}` : (this.currentLang === 'en' ? `Ch. ${ch.number}` : `Bab ${ch.number}`));
      const isActive = this.currentView === 'reader' && this.currentChapter === ch.number;
      return `<button class="chip-btn ${isActive ? 'active' : ''}" data-bab="${ch.number}">${escapeHtml(label)}</button>`;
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
    const tMode = this.effectiveTranslationMode();

    const filtered = passages.filter(p => {
      if (!normQ) return true;
      const hay = normalizeArabic([
        p.title_ar, p.title_ms, p.title_en, p.arabic,
        p.translation_ms, p.translation_en, p.ms_citation, p.ms_citation_en,
        p.provenance_note_ms, p.provenance_note_en
      ].join(' '));
      return hay.includes(normQ);
    });

    const modeBarHtml = `
      <div class="translation-mode-bar">
        <span class="translation-mode-label">${escapeHtml(this.t('transModeLabel'))}</span>
        <div class="translation-mode-pills">
          <button type="button" class="chip-btn ${tMode === 'ms' ? 'active' : ''}" data-tmode="ms">${escapeHtml(this.t('transModeMs'))}</button>
          <button type="button" class="chip-btn ${tMode === 'en' ? 'active' : ''}" data-tmode="en">${escapeHtml(this.t('transModeEn'))}</button>
          <button type="button" class="chip-btn ${tMode === 'both' ? 'active' : ''}" data-tmode="both">${escapeHtml(this.t('transModeBoth'))}</button>
          <button type="button" class="chip-btn ${tMode === 'ar' ? 'active' : ''}" data-tmode="ar">${escapeHtml(this.t('transModeAr'))}</button>
        </div>
      </div>
    `;

    if (filtered.length === 0) {
      this.contentView.innerHTML = `
        ${modeBarHtml}
        <div class="empty-state">
          <h3>${escapeHtml(this.t('noResults'))}</h3>
          <p>"${escapeHtml(this.searchQuery)}" — ${escapeHtml(this.t('tryDeepSearchHint'))}</p>
          <button class="btn-primary" id="triggerDeepSearchBtn" style="margin-top:1rem;"><span aria-hidden="true">🔎</span> ${escapeHtml(this.t('deepSearch'))}</button>
        </div>
      `;
      this.bindTranslationModeBar();
      document.getElementById('triggerDeepSearchBtn')?.addEventListener('click', () => this.runDeepSearch());
      return;
    }

    const html = filtered.map((p, idx) => {
      const titleTrans = this.currentLang === 'en' ? p.title_en : p.title_ms;
      const badge = this.currentLang === 'ar'
        ? (p.id === 'hal-551-nas-shafii' ? this.t('hal551Label') : `${this.formatPageRef(p.volume, p.print_page)}`)
        : (this.currentLang === 'en' ? p.badge_en : p.badge_ms);
      const citationTag = this.currentLang === 'ar'
        ? `طبعة دار التقوى (٢٠١٩): ج${p.volume} ص ${p.print_page}`
        : (this.currentLang === 'en' ? (p.ms_citation_en || p.ms_citation) : p.ms_citation);
      const provNote = this.currentLang === 'ar'
        ? `مقابل مباشرةً على مصورة طبعة دار التقوى (٢٠١٩) — ${this.formatPageRef(p.volume, p.print_page)} (${this.t('leafLabel')} #${p.leaf ?? Math.max(0, p.print_page - 1)}).`
        : (this.currentLang === 'en' ? p.provenance_note_en : p.provenance_note_ms);
      const isHighlight = idx === 0;
      const leaf = p.leaf != null ? p.leaf : Math.max(0, p.print_page - 1);

      const arHtml = normQ ? highlightHtml(p.arabic, this.searchQuery) : escapeHtml(p.arabic);
      const msHtml = normQ ? highlightHtml(p.translation_ms, this.searchQuery) : escapeHtml(p.translation_ms);
      const enHtml = normQ ? highlightHtml(p.translation_en, this.searchQuery) : escapeHtml(p.translation_en);

      const showMs = tMode === 'ms' || tMode === 'both';
      const showEn = tMode === 'en' || tMode === 'both';

      const translationsHtml = `
        ${showMs ? `
          <div class="translation-box" lang="ms" dir="ltr">
            <div class="translation-box-header">
              <span>${escapeHtml(this.t('transHeaderMs'))}</span>
              <span class="ai-badge">${escapeHtml(this.t('aiTransBadge'))}</span>
            </div>
            <div>${msHtml}</div>
          </div>
        ` : ''}
        ${showEn ? `
          <div class="translation-box en-box" lang="en" dir="ltr">
            <div class="translation-box-header">
              <span>${escapeHtml(this.t('transHeaderEn'))}</span>
              <span class="ai-badge">${escapeHtml(this.t('aiTransBadge'))}</span>
            </div>
            <div>${enHtml}</div>
          </div>
        ` : ''}
      `;

      return `
        <article class="passage-card ${isHighlight ? 'highlight-card' : ''}" id="${escapeHtml(p.id)}">
          <div class="passage-top">
            <span class="citation-badge">${escapeHtml(badge)}</span>
            <span class="theme-tag">${escapeHtml(citationTag)}</span>
          </div>
          <div class="passage-badges-row">
            ${p.verification_status === 'scan_verified' ? `<span class="verified-badge">${escapeHtml(this.t('scanVerifiedBadge'))}</span>` : ''}
          </div>
          <h3 class="passage-title-ar" lang="ar" dir="rtl">${escapeHtml(p.title_ar)}</h3>
          ${this.currentLang !== 'ar' ? `<h4 class="passage-title">${escapeHtml(titleTrans)}</h4>` : ''}
          <div class="arabic-matn" lang="ar" dir="rtl">${arHtml}</div>
          ${translationsHtml}
          <div class="passage-footer">
            <span><span aria-hidden="true">📌</span> ${escapeHtml(provNote)}</span>
            <div class="passage-actions">
              <button type="button" class="btn-accent open-scan-btn" data-bab="${p.chapter}" data-vol="${p.volume}" data-page="${p.print_page}" data-leaf="${leaf}">
                <span aria-hidden="true">📷</span> ${escapeHtml(this.t('viewScan'))}
              </button>
              <button type="button" class="btn-pill copy-cite-btn" data-id="${escapeHtml(p.id)}">
                <span aria-hidden="true">📋</span> ${escapeHtml(this.t('copyCitation'))}
              </button>
              <button type="button" class="btn-primary open-passage-btn" data-bab="${p.chapter}" data-vol="${p.volume}" data-page="${p.print_page}">
                ${escapeHtml(this.t('openReader'))}
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    this.contentView.innerHTML = `${modeBarHtml}<div class="featured-grid">${html}</div>`;
    this.bindTranslationModeBar();

    this.contentView.querySelectorAll('.open-scan-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.openScanViewer({
          chapter: parseInt(btn.getAttribute('data-bab'), 10),
          volume: parseInt(btn.getAttribute('data-vol'), 10),
          page: parseInt(btn.getAttribute('data-page'), 10),
          leaf: parseInt(btn.getAttribute('data-leaf'), 10)
        });
      });
    });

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
        const badgeText = this.currentLang === 'en' ? p.badge_en : p.badge_ms;
        const citText = this.currentLang === 'en' ? (p.ms_citation_en || p.ms_citation) : p.ms_citation;
        const citeText = `Imam Fakhruddin Ibn al-Mu'allim al-Qurashi, Najm al-Muhtadi wa Rajm al-Mu'tadi — ${badgeText} (${citText}) — ${shareUrl}`;
        this.copyText(citeText);
      });
    });
  }

  bindTranslationModeBar() {
    this.contentView.querySelectorAll('[data-tmode]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.translationDisplay = btn.getAttribute('data-tmode');
        this.renderFeaturedView();
      });
    });
  }

  renderChaptersView() {
    const vols = this.collection.volumes || [];
    const chapters = this.collection.chapters || [];
    const indexByChapter = new Map(
      (this.searchIndex?.chapters || []).map(entry => [entry.chapter, entry])
    );
    const normQ = normalizeArabic(this.searchQuery);

    const volCards = vols.map(v => `
      <div class="volume-overview-card">
        <span class="chapter-num-pill">${escapeHtml(`${this.t('volFull')} ${v.volume} · ${this.t('pageShort')} ${v.pages_range}`)}</span>
        <h3 lang="ar" dir="rtl">${escapeHtml(v.title_ar)}</h3>
        ${this.currentLang !== 'ar' ? `<h4>${escapeHtml(this.currentLang === 'en' ? v.title_en : v.title_ms)}</h4>` : ''}
        <p>${escapeHtml(this.currentLang === 'en' ? v.summary_en : v.summary_ms)}</p>
      </div>
    `).join('');

    const filtered = chapters.filter(ch => {
      if (this.currentVolume > 0 && !ch.volumes.includes(this.currentVolume)) return false;
      if (!normQ) return true;
      const idxEntry = indexByChapter.get(ch.number);
      const hay = normalizeArabic([
        ch.title_ar, ch.title_ms, ch.title_en, ch.summary_ms, ch.summary_en,
        (ch.themes || []).join(' '),
        idxEntry?.preview_ar || ''
      ].join(' '));
      return hay.includes(normQ);
    });

    if (filtered.length === 0) {
      this.contentView.innerHTML = `
        <div class="volumes-banner">${volCards}</div>
        <div class="empty-state">
          <h3>${escapeHtml(this.t('noResults'))}</h3>
          <p><bdi>"${escapeHtml(this.searchQuery)}"</bdi> — ${escapeHtml(this.t('tryDeepSearchHint'))}</p>
          <div style="display:flex; justify-content:center; gap:0.5rem; flex-wrap:wrap; margin-top:1rem;">
            <button type="button" class="btn-primary" id="triggerDeepSearchBtn"><span aria-hidden="true">🔎</span> ${escapeHtml(this.t('deepSearch'))}</button>
            <button type="button" class="btn-pill" id="clearChapterFilterBtn">${escapeHtml(this.t('clearFilterBtn'))}</button>
          </div>
        </div>
      `;
      document.getElementById('triggerDeepSearchBtn')?.addEventListener('click', () => this.runDeepSearch());
      document.getElementById('clearChapterFilterBtn')?.addEventListener('click', () => this.searchClear?.click());
      return;
    }

    const chCards = filtered.map(ch => {
      const rangeStr = this.formatChapterRange(ch.page_range);
      const numLabel = ch.number === 0
        ? this.t('introWord')
        : `${this.t('chapterWord')} ${ch.number}`;
      const titleTrans = this.currentLang === 'en' ? ch.title_en : ch.title_ms;
      const summary = this.currentLang === 'en' ? ch.summary_en : ch.summary_ms;

      return `
        <div class="chapter-card" data-bab="${ch.number}" role="button" tabindex="0" aria-label="${escapeHtml(`${numLabel}: ${titleTrans}`)}">
          <div class="chapter-card-meta">
            <span class="chapter-num-pill">${escapeHtml(numLabel)}</span>
            <span>${escapeHtml(`${rangeStr} (${ch.total_pages} ${this.t('pagesCountUnit')})`)}</span>
          </div>
          <h3 class="chapter-card-ar" lang="ar" dir="rtl">${escapeHtml(ch.title_ar)}</h3>
          ${this.currentLang !== 'ar' ? `<h4 class="chapter-card-title">${escapeHtml(titleTrans)}</h4>` : ''}
          <p class="chapter-card-summary">${escapeHtml(summary)}</p>
          <div class="themes-row">
            ${(ch.themes || []).map(tag => `<span class="theme-tag">${escapeHtml(tag)}</span>`).join('')}
          </div>
        </div>
      `;
    }).join('');

    this.contentView.innerHTML = `
      <div class="volumes-banner">${volCards}</div>
      <div class="chapters-grid">${chCards}</div>
    `;

    this.contentView.querySelectorAll('.chapter-card').forEach(card => {
      const openCard = () => {
        const bab = parseInt(card.getAttribute('data-bab'), 10);
        this.openChapterAtPage(bab, null, null);
      };
      card.addEventListener('click', openCard);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openCard();
        }
      });
    });
  }

  async renderReaderView() {
    this.contentView.innerHTML = `<p class="loading-state">${escapeHtml(this.t('loadingChapter')(this.currentChapter))}</p>`;
    try {
      const chData = await this.loadChapter(this.currentChapter);
      const allPages = chData.pages || [];
      const normQ = normalizeArabic(this.searchQuery);

      const visiblePages = normQ
        ? allPages.filter(p => this.getNormalizedPage(this.currentChapter, p).norm.includes(normQ))
        : allPages;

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
        const title = this.currentLang === 'ar'
          ? c.title_ar
          : (this.currentLang === 'en' ? c.title_en : c.title_ms);
        const lbl = `${String(c.number).padStart(2, '0')} — ${title}`;
        return `<option value="${c.number}" ${c.number === this.currentChapter ? 'selected' : ''}>${escapeHtml(lbl)}</option>`;
      }).join('');

      const titleTrans = this.currentLang === 'en' ? chData.title_en : chData.title_ms;
      const summary = this.currentLang === 'en' ? chData.summary_en : chData.summary_ms;
      const defaultJumpVol = this.targetVol || chData.page_range.start_volume || 1;

      const pagesHtml = pageSlice.length === 0
        ? `<div class="empty-state"><h3>${escapeHtml(this.t('noResults'))}</h3><p>"${escapeHtml(this.searchQuery)}"</p></div>`
        : pageSlice.map(p => {
            const isTarget = this.targetPage && p.page === this.targetPage && (!this.targetVol || p.volume === this.targetVol);
            const isHal551 = p.volume === 2 && p.page === 430;
            const isDivider = p.page_type === 'title_or_divider';
            const leaf = p.leaf != null ? p.leaf : Math.max(0, p.page - 1);
            const formattedText = normQ
              ? highlightHtml(p.text, this.searchQuery)
              : escapeHtml(p.text);

            const bodyHtml = isDivider
              ? `
                <div class="page-divider-notice">
                  <p>${escapeHtml(this.t('dividerNotice'))}</p>
                  <button type="button" class="btn-accent open-scan-btn" data-vol="${p.volume}" data-page="${p.page}" data-leaf="${leaf}">
                    <span aria-hidden="true">📷</span> ${escapeHtml(this.t('viewScan'))}
                  </button>
                  <details class="raw-ocr-details">
                    <summary>${escapeHtml(this.t('showRawOcr'))}</summary>
                    <div class="page-arabic-body" lang="ar" dir="rtl">${formattedText}</div>
                  </details>
                </div>
              `
              : `<div class="page-arabic-body" lang="ar" dir="rtl">${formattedText}</div>`;

            return `
              <article class="page-card ${isTarget ? 'target-page' : ''}" id="page-v${p.volume}-p${p.page}">
                <div class="page-card-header">
                  <div style="display:flex; gap:0.45rem; flex-wrap:wrap; align-items:center;">
                    <span class="page-badge">${escapeHtml(this.formatPageRef(p.volume, p.page))}</span>
                    <span class="ocr-status-pill">${escapeHtml(isDivider ? this.t('ocrDividerBadge') : this.t('ocrRawBadge'))}</span>
                    ${isHal551 ? `<span class="citation-badge">${escapeHtml(this.t('hal551Label'))}</span>` : ''}
                  </div>
                  <div class="page-card-actions">
                    <button type="button" class="btn-accent open-scan-btn" data-vol="${p.volume}" data-page="${p.page}" data-leaf="${leaf}">
                      <span aria-hidden="true">📷</span> ${escapeHtml(this.t('viewScan'))}
                    </button>
                    <button type="button" class="btn-pill copy-page-link" data-vol="${p.volume}" data-page="${p.page}">
                      <span aria-hidden="true">🔗</span> ${escapeHtml(this.t('copyCitation'))}
                    </button>
                  </div>
                </div>
                ${bodyHtml}
              </article>
            `;
          }).join('');

      const totalSlices = Math.ceil(visiblePages.length / this.pagesPerSlice);
      const currentSliceIndex = Math.floor(this.readerSliceStart / this.pagesPerSlice) + 1;

      const paginationHtml = totalSlices > 1 ? `
        <div class="pagination-bar">
          <button type="button" class="btn-pill" id="prevSliceBtn" ${this.readerSliceStart === 0 ? 'disabled' : ''}>${escapeHtml(this.t('prevPages'))}</button>
          <span style="font-size:0.85rem; color:var(--text-muted); font-weight:600;">
            ${escapeHtml(this.t('showingPages'))} ${this.readerSliceStart + 1}–${sliceEnd} ${escapeHtml(this.t('of'))} ${visiblePages.length} (${currentSliceIndex}/${totalSlices})
          </span>
          <button type="button" class="btn-pill" id="nextSliceBtn" ${sliceEnd >= visiblePages.length ? 'disabled' : ''}>${escapeHtml(this.t('nextPages'))}</button>
        </div>
      ` : '';

      this.contentView.innerHTML = `
        <div class="reader-toolbar">
          <div class="reader-header-top">
            <div>
              <h2 class="passage-title-ar" lang="ar" dir="rtl">${escapeHtml(chData.title_ar)}</h2>
              ${this.currentLang !== 'ar' ? `<h3 class="passage-title" style="margin-bottom:0.35rem;">${escapeHtml(titleTrans)}</h3>` : ''}
              <p style="font-size:0.88rem; color:var(--text-secondary);">${escapeHtml(summary)}</p>
            </div>
          </div>

          <div class="reader-nav-controls">
            <select id="chapterSelect" class="select-input" aria-label="${escapeHtml(this.t('chapterWord'))}">${optionsHtml}</select>
            <button type="button" class="btn-pill" id="prevChapterBtn" ${this.currentChapter <= 0 ? 'disabled' : ''}>${escapeHtml(this.t('prevChapter'))}</button>
            <button type="button" class="btn-pill" id="nextChapterBtn" ${this.currentChapter >= 16 ? 'disabled' : ''}>${escapeHtml(this.t('nextChapter'))}</button>
            <div class="page-jump-group">
              <label for="jumpVolSelect">${escapeHtml(this.t('jumpPageLabel'))}</label>
              <select id="jumpVolSelect" class="select-input" aria-label="${escapeHtml(this.t('volFull'))}">
                <option value="1" ${defaultJumpVol === 1 ? 'selected' : ''}>${escapeHtml(`${this.t('volShort')} 1`)}</option>
                <option value="2" ${defaultJumpVol === 2 ? 'selected' : ''}>${escapeHtml(`${this.t('volShort')} 2`)}</option>
              </select>
              <input type="number" id="jumpPageInput" class="page-jump-input" min="1" max="620" placeholder="${chData.page_range.start_page}" value="${this.targetPage || ''}" aria-label="${escapeHtml(this.t('pageFull'))}">
              <button type="button" class="btn-pill" id="jumpPageBtn">${escapeHtml(this.t('jumpBtn'))}</button>
            </div>
          </div>

          <div class="ocr-notice"><span aria-hidden="true">⚠️</span> ${escapeHtml(this.t('ocrBanner'))}</div>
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

      const triggerJump = () => {
        const volVal = parseInt(document.getElementById('jumpVolSelect')?.value, 10) || 1;
        const pageVal = parseInt(document.getElementById('jumpPageInput')?.value, 10);
        if (!isNaN(pageVal) && pageVal > 0) {
          this.jumpToGlobalPage(volVal, pageVal);
        }
      };
      document.getElementById('jumpPageBtn')?.addEventListener('click', triggerJump);
      document.getElementById('jumpPageInput')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') triggerJump();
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

      this.contentView.querySelectorAll('.open-scan-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const v = parseInt(btn.getAttribute('data-vol'), 10);
          const pg = parseInt(btn.getAttribute('data-page'), 10);
          const lf = parseInt(btn.getAttribute('data-leaf'), 10);
          const pageObj = allPages.find(item => item.volume === v && item.leaf === lf);
          this.openScanViewer({
            chapter: this.currentChapter,
            volume: v,
            page: pg,
            leaf: lf,
            text: pageObj?.text || ''
          });
        });
      });

      this.contentView.querySelectorAll('.copy-page-link').forEach(btn => {
        btn.addEventListener('click', () => {
          const v = btn.getAttribute('data-vol');
          const p = btn.getAttribute('data-page');
          const url = `${window.location.origin}${window.location.pathname}?view=reader&bab=${this.currentChapter}&vol=${v}&page=${p}`;
          const cite = `Najm al-Muhtadi wa Rajm al-Mu'tadi (Ibn al-Mu'allim al-Qurashi, Dar al-Taqwa 2019), ${this.t('chapterWord')} ${this.currentChapter}, ${this.t('volShort')} ${v}, ${this.t('pageShort')} ${p} — ${url}`;
          this.copyText(cite);
        });
      });

      if (this.targetPage) {
        const targetEl = this.contentView.querySelector('.page-card.target-page');
        if (targetEl) {
          setTimeout(() => targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120);
        }
      }
    } catch (err) {
      console.error(err);
      this.contentView.innerHTML = `<div class="empty-state"><h3>${escapeHtml(this.t('errorLoadingChapter')(this.currentChapter))}</h3></div>`;
    }
  }

  async runDeepSearch() {
    const q = this.searchQuery.trim();
    if (!q || !this.collection) return;

    this.currentView = 'search';
    this.deepSearchVisibleCount = 30;
    this.updateViewButtons();
    this.contentView.innerHTML = `<p class="loading-state">${escapeHtml(this.t('deepSearching'))}</p>`;

    // Load all 17 chapters in parallel
    const chapterEntries = await Promise.all(
      this.collection.chapters.map(async (ch) => {
        try {
          const chData = await this.loadChapter(ch.number);
          return { ch, chData };
        } catch (e) {
          console.warn('Search skip chapter', ch.number, e);
          return null;
        }
      })
    );

    const textMatches = [];
    const dividerMatches = [];
    let totalHits = 0;

    for (const entry of chapterEntries) {
      if (!entry) continue;
      const { ch, chData } = entry;
      for (const p of (chData.pages || [])) {
        const pre = this.getNormalizedPage(ch.number, p);
        const ranges = findMatchRanges(p.text, q, pre);
        if (ranges.length > 0) {
          totalHits += ranges.length;
          const snip = buildSnippet(p.text, q, 110, pre);
          const item = {
            chapter: ch.number,
            chapterTitleMs: ch.title_ms,
            chapterTitleEn: ch.title_en,
            chapterTitleAr: ch.title_ar,
            volume: p.volume,
            page: p.page,
            leaf: p.leaf,
            matchCount: ranges.length,
            snippet: snip.snippet,
            prefix: snip.prefix,
            suffix: snip.suffix
          };
          if (p.page_type === 'title_or_divider') dividerMatches.push(item);
          else textMatches.push(item);
        }
      }
    }

    this.deepSearchResults = [...textMatches, ...dividerMatches];
    this.deepSearchTotalHits = totalHits;
    this.renderDeepSearchView();
  }

  renderDeepSearchView() {
    const results = this.deepSearchResults || [];
    if (results.length === 0) {
      this.contentView.innerHTML = `
        <div class="empty-state">
          <h3>${escapeHtml(this.t('noResults'))}</h3>
          <p>"${escapeHtml(this.searchQuery)}"</p>
          <button type="button" class="btn-pill" id="backFromSearchBtn" style="margin-top:1rem;">${escapeHtml(this.t('backBtn'))}</button>
        </div>
      `;
      document.getElementById('backFromSearchBtn')?.addEventListener('click', () => {
        this.currentView = 'featured';
        this.renderChapterStrip();
        this.render();
      });
      return;
    }

    const visible = results.slice(0, this.deepSearchVisibleCount);
    const remaining = results.length - visible.length;

    const itemsHtml = visible.map(r => {
      const chTitle = this.currentLang === 'ar'
        ? r.chapterTitleAr
        : (this.currentLang === 'en' ? r.chapterTitleEn : r.chapterTitleMs);
      const badge = `${this.t('chapterWord')} ${r.chapter} · ${this.t('volShort')} ${r.volume}, ${this.t('pageShort')} ${r.page}`;
      const highlighted = highlightHtml(r.snippet, this.searchQuery);
      return `
        <div class="search-result-card" data-bab="${r.chapter}" data-vol="${r.volume}" data-page="${r.page}" role="button" tabindex="0">
          <div class="passage-top" style="margin-bottom:0.35rem;">
            <div style="display:flex; gap:0.4rem; align-items:center; flex-wrap:wrap;">
              <span class="page-badge">${escapeHtml(badge)}</span>
              <span class="ocr-status-pill">${escapeHtml(this.t('matchesOnPage')(r.matchCount))}</span>
            </div>
            <span style="font-size:0.82rem; color:var(--primary); font-weight:700;">${escapeHtml(this.t('openPage'))}</span>
          </div>
          <div style="font-size:0.88rem; font-weight:600; color:var(--text-secondary);">${escapeHtml(chTitle)}</div>
          <div class="search-snippet" lang="ar" dir="rtl">${r.prefix ? '…' : ''}${highlighted}${r.suffix ? '…' : ''}</div>
        </div>
      `;
    }).join('');

    const loadMoreHtml = remaining > 0 ? `
      <div class="pagination-bar">
        <button type="button" class="btn-primary" id="loadMoreSearchBtn">${escapeHtml(this.t('loadMoreResults')(remaining))}</button>
      </div>
    ` : '';

    this.contentView.innerHTML = `
      <div style="margin-bottom:1rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
        <h3>${escapeHtml(this.t('deepResultsTitle'))}: <bdi>"${escapeHtml(this.searchQuery)}"</bdi> — ${escapeHtml(this.t('deepStatsSummary')(results.length, this.deepSearchTotalHits))}</h3>
        <button type="button" class="btn-pill" id="backFromSearchBtn">${escapeHtml(this.t('backBtn'))}</button>
      </div>
      <div class="search-results-list">${itemsHtml}</div>
      ${loadMoreHtml}
    `;

    document.getElementById('backFromSearchBtn')?.addEventListener('click', () => {
      this.currentView = 'featured';
      this.renderChapterStrip();
      this.render();
    });

    document.getElementById('loadMoreSearchBtn')?.addEventListener('click', () => {
      this.deepSearchVisibleCount += 30;
      this.renderDeepSearchView();
    });

    this.contentView.querySelectorAll('.search-result-card').forEach(card => {
      const openResult = () => {
        const bab = parseInt(card.getAttribute('data-bab'), 10);
        const vol = parseInt(card.getAttribute('data-vol'), 10);
        const page = parseInt(card.getAttribute('data-page'), 10);
        this.openChapterAtPage(bab, vol, page);
      };
      card.addEventListener('click', openResult);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openResult();
        }
      });
    });
  }

  renderProvenance() {
    if (!this.provenanceCard || !this.collection) return;
    const prov = this.collection.provenance;
    const author = this.collection.author;
    const note = this.currentLang === 'ar'
      ? (prov.text_integrity_note_ar || prov.text_integrity_note_ms)
      : (this.currentLang === 'en' ? prov.text_integrity_note_en : prov.text_integrity_note_ms);
    const authorName = this.currentLang === 'en'
      ? author.name_en
      : (this.currentLang === 'ar' ? author.name_ar : author.name_ms);
    const authorDates = this.currentLang === 'en'
      ? '660–725 AH (1262–1325 CE)'
      : (this.currentLang === 'ar' ? '٦٦٠–٧٢٥ هـ (١٢٦٢–١٣٢٥ م)' : author.dates);

    this.provenanceCard.innerHTML = `
      <h3><span aria-hidden="true">📜</span> ${escapeHtml(this.t('provenanceHeading'))}</h3>
      <p><strong>${escapeHtml(this.t('provAuthorLabel'))}</strong> ${escapeHtml(authorName)} (${escapeHtml(authorDates)})</p>
      <ul>
        <li><strong>${escapeHtml(this.t('provEditionLabel'))}</strong> ${escapeHtml(prov.primary_edition)}</li>
        <li><strong>${escapeHtml(this.t('provManuscriptLabel'))}</strong> ${prov.manuscripts.map(m => escapeHtml(m)).join(' · ')}</li>
        <li><strong>${escapeHtml(this.t('provDigitalLabel'))}</strong> ${escapeHtml(prov.digital_source)}</li>
      </ul>
      <p style="font-size:0.84rem; color:var(--text-muted);">${escapeHtml(note)}</p>
    `;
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
