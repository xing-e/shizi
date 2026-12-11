(() => {
  'use strict';

  /* ==========================================================
     Constants & helpers
     ========================================================== */

  const KEYS = {
    excerpts: 'shizi.excerpts.v1',
    theme: 'shizi.theme.v1',
    draft: 'shizi.draft.v1',
    reader: 'shizi.reader.v1',
    tip: 'shizi.tip.v1',
    palette: 'shizi.palette.v1',
    fontSize: 'shizi.fontsize.v1'
  };

  const DAY = 86400000;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
  }

  function str(value, max = 200) {
    return typeof value === 'string' ? value.trim().slice(0, max) : '';
  }

  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function uid() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return `e-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function safeGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function safeSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch (error) {
      return false;
    }
  }

  function safeRemove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (error) {
      /* ignore */
    }
  }

  function parseJSON(raw, fallback) {
    if (!raw) return fallback;
    try {
      return JSON.parse(String(raw).replace(/^\ufeff/, ''));
    } catch (error) {
      return fallback;
    }
  }

  function pad(value) {
    return String(value).padStart(2, '0');
  }

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function dateKey(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function relTime(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    const diff = Math.round((startOfDay(new Date()) - startOfDay(date)) / DAY);
    if (diff <= 0) return '今天';
    if (diff === 1) return '昨天';
    if (diff < 7) return `${diff} 天前`;
    if (date.getFullYear() === new Date().getFullYear()) {
      return `${date.getMonth() + 1} 月 ${date.getDate()} 日`;
    }
    return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日`;
  }

  function fullDate(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function monthKey(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '未注明日期';
    return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月`;
  }

  function normalizeTags(input) {
    const values = Array.isArray(input)
      ? input
      : String(input == null ? '' : input).split(/[,，、;；]+/);
    const seen = new Set();
    const result = [];
    for (const value of values) {
      const tag = String(value == null ? '' : value).trim().replace(/^#+/, '').slice(0, 20);
      if (!tag || seen.has(tag)) continue;
      seen.add(tag);
      result.push(tag);
      if (result.length >= 8) break;
    }
    return result;
  }

  function excerptWords(text) {
    return String(text || '').replace(/\s/g, '').length;
  }

  /* ==========================================================
     Palettes & reading size
     ========================================================== */

  const DEFAULT_LIGHT = {
    paper: '#f6f1e7',
    paper2: '#fdfaf3',
    paper3: '#efe8da',
    ink: '#29241d',
    ink2: '#4d463b',
    muted: '#776d5f',
    faint: '#8f8373',
    line: '#e5dccb',
    lineStrong: '#d5c8b2',
    accent: '#b04a2f',
    accentDeep: '#923a23',
    accentSoft: '#f3e2d9',
    accentInk: '#fff8ef',
    gold: '#9c7946'
  };

  const DEFAULT_DARK = {
    paper: '#171512',
    paper2: '#201d19',
    paper3: '#2a2620',
    ink: '#ece4d5',
    ink2: '#c4baaa',
    muted: '#a99e8d',
    faint: '#8a7f70',
    line: '#342f28',
    lineStrong: '#484138',
    accent: '#d97a5c',
    accentDeep: '#e89478',
    accentSoft: '#3a2821',
    accentInk: '#1d1511',
    gold: '#c3a06b'
  };

  const PALETTES = [
    { id: 'cinnabar', name: '宣纸朱砂', light: DEFAULT_LIGHT, dark: DEFAULT_DARK },
    {
      id: 'celadon',
      name: '青瓷',
      light: { paper: '#eef2ec', accent: '#3f6f63', ink: '#24302b', gold: '#8a7a52' },
      dark: { paper: '#101614', accent: '#7fb3a5', ink: '#e4ece6', gold: '#b7a67a' }
    },
    {
      id: 'indigo',
      name: '靛青',
      light: { paper: '#eef0f5', accent: '#3f5f8f', ink: '#232a38', gold: '#8d7b52' },
      dark: { paper: '#10131a', accent: '#8fa9d6', ink: '#e5e9f2', gold: '#b8a67a' }
    },
    {
      id: 'apricot',
      name: '杏子',
      light: { paper: '#f8efe4', accent: '#a55f33', ink: '#33271e', gold: '#9b7644' },
      dark: { paper: '#1b1510', accent: '#e0a06f', ink: '#f2e6d8', gold: '#c9a06e' }
    },
    {
      id: 'plum',
      name: '紫檀',
      light: { paper: '#f5ecef', accent: '#7a4b5e', ink: '#2f2429', gold: '#97764f' },
      dark: { paper: '#181214', accent: '#c58fa3', ink: '#efe2e6', gold: '#c2a178' }
    },
    {
      id: 'pine',
      name: '松烟',
      light: { paper: '#eef0e9', accent: '#5f6b57', ink: '#242820', gold: '#8d7a4e' },
      dark: { paper: '#12140f', accent: '#a8b79a', ink: '#e8ecdf', gold: '#b9a878' }
    },
    {
      id: 'tide',
      name: '海盐',
      light: { paper: '#edf3f4', accent: '#2f6f86', ink: '#203036', gold: '#8e7a50' },
      dark: { paper: '#0f171a', accent: '#7fc0d2', ink: '#e2eef1', gold: '#b8a77a' }
    }
  ];

  function normalizeHex(value) {
    const raw = String(value == null ? '' : value).trim();
    if (/^#[0-9a-f]{6}$/i.test(raw)) return raw.toLowerCase();
    if (/^#[0-9a-f]{3}$/i.test(raw)) {
      return `#${raw.slice(1).split('').map((char) => char + char).join('').toLowerCase()}`;
    }
    return null;
  }

  function hexToRgb(hex) {
    const value = normalizeHex(hex) || '#000000';
    return {
      r: parseInt(value.slice(1, 3), 16),
      g: parseInt(value.slice(3, 5), 16),
      b: parseInt(value.slice(5, 7), 16)
    };
  }

  function rgbToHex(r, g, b) {
    const clamp = (value) => Math.max(0, Math.min(255, Math.round(value)));
    return `#${[r, g, b].map((value) => clamp(value).toString(16).padStart(2, '0')).join('')}`;
  }

  function mix(colorA, colorB, weight) {
    const a = hexToRgb(colorA);
    const b = hexToRgb(colorB);
    const t = Math.max(0, Math.min(1, weight));
    return rgbToHex(
      a.r + (b.r - a.r) * t,
      a.g + (b.g - a.g) * t,
      a.b + (b.b - a.b) * t
    );
  }

  function rgbTriplet(hex) {
    const { r, g, b } = hexToRgb(hex);
    return `${r}, ${g}, ${b}`;
  }

  function alphaColor(hex, alpha) {
    return `rgba(${rgbTriplet(hex)}, ${alpha})`;
  }

  function relativeLuminance(hex) {
    const { r, g, b } = hexToRgb(hex);
    const channels = [r, g, b].map((value) => {
      const channel = value / 255;
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  }

  function contrastRatio(colorA, colorB) {
    const light = Math.max(relativeLuminance(colorA), relativeLuminance(colorB));
    const dark = Math.min(relativeLuminance(colorA), relativeLuminance(colorB));
    return (light + 0.05) / (dark + 0.05);
  }

  function bestInk(background) {
    const cream = contrastRatio(background, '#fff8ef');
    const dark = contrastRatio(background, '#1d1511');
    if (Math.max(cream, dark) >= 4.5) return cream >= dark ? '#fff8ef' : '#1d1511';
    return contrastRatio(background, '#ffffff') >= contrastRatio(background, '#000000') ? '#ffffff' : '#000000';
  }

  function findPalette(id) {
    return PALETTES.find((palette) => palette.id === id) || null;
  }

  function normalizeCoreColors(source, fallback) {
    const value = source && typeof source === 'object' ? source : {};
    return {
      accent: normalizeHex(value.accent) || fallback.accent,
      paper: normalizeHex(value.paper) || fallback.paper,
      ink: normalizeHex(value.ink) || fallback.ink
    };
  }

  function loadPalette() {
    const saved = parseJSON(safeGet(KEYS.palette), null);
    if (saved && saved.mode === 'custom' && saved.colors) {
      return {
        mode: 'custom',
        colors: {
          light: normalizeCoreColors(saved.colors.light, DEFAULT_LIGHT),
          dark: normalizeCoreColors(saved.colors.dark, DEFAULT_DARK)
        }
      };
    }
    if (saved && saved.mode === 'preset' && findPalette(saved.id)) {
      return { mode: 'preset', id: saved.id };
    }
    return { mode: 'preset', id: 'cinnabar' };
  }

  function loadFontSize() {
    const value = parseInt(safeGet(KEYS.fontSize), 10);
    return Number.isFinite(value) && value >= 14 && value <= 22 ? value : 16;
  }

  function currentMode() {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  }

  function getPaletteConfig(mode) {
    if (state.palette.mode === 'preset') {
      const palette = findPalette(state.palette.id) || PALETTES[0];
      return palette[mode] || palette.light;
    }
    const colors = state.palette.colors || {};
    return colors[mode] || colors[mode === 'dark' ? 'light' : 'dark'] || (mode === 'dark' ? DEFAULT_DARK : DEFAULT_LIGHT);
  }

  function deriveCounterpart(core, targetMode) {
    const targetDark = targetMode === 'dark';
    return {
      paper: targetDark ? mix(core.paper, '#000000', 0.88) : mix(core.paper, '#ffffff', 0.88),
      ink: targetDark ? mix(core.ink, '#ffffff', 0.85) : mix(core.ink, '#000000', 0.82),
      accent: targetDark ? mix(core.accent, '#ffffff', 0.22) : mix(core.accent, '#000000', 0.18)
    };
  }

  function readableAccent(accent, background, isDark) {
    let amount = 0.18;
    let candidate = isDark ? mix(accent, '#ffffff', amount) : mix(accent, '#000000', amount);
    while (contrastRatio(candidate, background) < 4.5 && amount < 0.8) {
      amount += 0.12;
      candidate = isDark ? mix(accent, '#ffffff', amount) : mix(accent, '#000000', amount);
    }
    return candidate;
  }

  function buildPaletteVars(config, mode) {
    const isDark = mode === 'dark';
    const paper = normalizeHex(config.paper) || (isDark ? DEFAULT_DARK.paper : DEFAULT_LIGHT.paper);
    const ink = normalizeHex(config.ink) || (isDark ? DEFAULT_DARK.ink : DEFAULT_LIGHT.ink);
    const accent = normalizeHex(config.accent) || (isDark ? DEFAULT_DARK.accent : DEFAULT_LIGHT.accent);
    const gold = normalizeHex(config.gold) || (isDark ? mix(accent, '#e6c99a', 0.55) : mix(accent, '#b08d57', 0.55));

    const paper2 = config.paper2 || (isDark ? mix(paper, '#ffffff', 0.055) : mix(paper, '#ffffff', 0.62));
    const paper3 = config.paper3 || (isDark ? mix(paper, '#ffffff', 0.09) : mix(paper, ink, 0.05));
    const ink2 = config.ink2 || mix(ink, paper, 0.18);
    const muted = config.muted || mix(ink, paper, isDark ? 0.30 : 0.32);
    const faint = config.faint || mix(ink, paper, isDark ? 0.44 : 0.50);
    const line = config.line || mix(ink, paper, isDark ? 0.12 : 0.08);
    const lineStrong = config.lineStrong || mix(ink, paper, isDark ? 0.24 : 0.18);
    const accentDeep = config.accentDeep || readableAccent(accent, paper2, isDark);
    const accentSoft = config.accentSoft || (isDark ? mix(accent, paper, 0.80) : mix(accent, paper2, 0.88));
    const accentInk = config.accentInk || bestInk(accent);
    const shadowRgb = isDark ? '0, 0, 0' : rgbTriplet(mix(ink, '#000000', 0.35));
    const overlayRgb = isDark ? '0, 0, 0' : rgbTriplet(mix(ink, '#000000', 0.35));
    const tooltipBg = mix(accent, isDark ? '#0d0b09' : '#1b1712', 0.86);
    const featureBase = isDark ? '#0f0c09' : '#241c15';
    const featureBase2 = isDark ? '#1a1510' : '#33271d';
    const featureBase3 = isDark ? '#15110d' : '#2a2119';

    return {
      '--paper': paper,
      '--paper-2': paper2,
      '--paper-3': paper3,
      '--ink': ink,
      '--ink-2': ink2,
      '--muted': muted,
      '--faint': faint,
      '--line': line,
      '--line-strong': lineStrong,
      '--accent': accent,
      '--accent-deep': accentDeep,
      '--accent-soft': accentSoft,
      '--accent-ink': accentInk,
      '--gold': gold,
      '--green': isDark ? '#94a37d' : '#6f7d5a',
      '--accent-rgb': rgbTriplet(accent),
      '--gold-rgb': rgbTriplet(gold),
      '--overlay-rgb': overlayRgb,
      '--shadow-rgb': shadowRgb,
      '--tooltip-bg': tooltipBg,
      '--tooltip-ink': '#f8f1e4',
      '--tooltip-action': mix(gold, '#ffffff', 0.30),
      '--feature-bg': mix(accent, featureBase, 0.82),
      '--feature-bg-2': mix(accent, featureBase2, 0.78),
      '--feature-bg-3': mix(accent, featureBase3, 0.80),
      '--feature-ink': '#f5ecdd',
      '--feature-ink-2': '#f7efe2',
      '--feature-gold': mix(gold, '#ffffff', 0.35),
      '--feature-action': mix(gold, '#ffffff', 0.45),
      '--topbar': alphaColor(paper, 0.84)
    };
  }

  function applyPalette() {
    const mode = currentMode();
    const vars = buildPaletteVars(getPaletteConfig(mode), mode);
    const root = document.documentElement;
    Object.keys(vars).forEach((key) => root.style.setProperty(key, vars[key]));
    root.style.colorScheme = mode;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.setAttribute('content', vars['--paper']);
    if (dom.appearanceLayer && !dom.appearanceLayer.hidden) renderAppearance();
  }

  function savePalette() {
    if (!safeSet(KEYS.palette, JSON.stringify(state.palette))) {
      toast('配色设置未能保存，可能超出浏览器存储上限。', { icon: 'i-x' });
    }
  }

  function syncFontUI() {
    if (!dom.fontRange) return;
    const size = state.fontSize;
    dom.fontRange.value = String(size);
    dom.fontRange.setAttribute('aria-valuetext', `${size} px`);
    dom.fontSizeNote.textContent = `${size} px`;
    dom.fontSizeVal.textContent = String(size);
    dom.fontMinus.disabled = size <= 14;
    dom.fontPlus.disabled = size >= 22;
    dom.fontDown.disabled = size <= 14;
    dom.fontUp.disabled = size >= 22;
  }

  function setFontSize(size, persist = true) {
    const next = Math.min(22, Math.max(14, Math.round(Number(size) || 16)));
    state.fontSize = next;
    document.documentElement.style.setProperty('--reading-size', `${next}px`);
    if (persist) safeSet(KEYS.fontSize, String(next));
    syncFontUI();
  }

  /* ==========================================================
     Seed data
     ========================================================== */

  function createSeed() {
    const now = Date.now();
    const seeds = [
      {
        text: '洗手的时候，日子从水盆里过去；吃饭的时候，日子从饭碗里过去；默默时，便从凝然的双眼前过去。',
        source: '匆匆',
        author: '朱自清',
        tags: ['散文', '时间'],
        note: '时间从不声张，却把答案都写在了日常里。',
        favorite: true,
        ago: 1
      },
      {
        text: '如果你来访我，我不在，请和我门外的花坐一会儿，它们很温暖，我注视它们很多很多日子了。',
        source: '人间草木',
        author: '汪曾祺',
        tags: ['生活', '温柔'],
        note: '',
        favorite: false,
        ago: 3
      },
      {
        text: '在隆冬，我终于知道，我身上有一个不可战胜的夏天。',
        source: '夏天集',
        author: '加缪',
        tags: ['力量', '加缪'],
        note: '每次觉得撑不下去的时候，都会想起这一句。',
        favorite: true,
        ago: 8
      },
      {
        text: '真正重要的东西，用眼睛是看不见的。',
        source: '小王子',
        author: '圣埃克苏佩里',
        tags: ['经典', '爱'],
        note: '',
        favorite: false,
        ago: 15
      },
      {
        text: '莫听穿林打叶声，何妨吟啸且徐行。竹杖芒鞋轻胜马，谁怕？一蓑烟雨任平生。',
        source: '定风波',
        author: '苏轼',
        tags: ['诗词', '旷达'],
        note: '下雨天读，尤其好。',
        favorite: true,
        ago: 24
      },
      {
        text: '但是太阳，它每时每刻都是夕阳也都是旭日。当它熄灭着走下山去收尽苍凉残照之际，正是它在另一面燃烧着爬上山巅布散烈烈朝辉之时。',
        source: '我与地坛',
        author: '史铁生',
        tags: ['生命', '散文'],
        note: '',
        favorite: false,
        ago: 40
      }
    ];

    return seeds.map(({ ago, ...item }) => {
      const created = new Date(now - ago * DAY).toISOString();
      return {
        id: uid(),
        text: item.text,
        source: item.source,
        author: item.author,
        page: '',
        tags: item.tags,
        note: item.note,
        favorite: item.favorite,
        createdAt: created,
        updatedAt: created
      };
    });
  }

  function normalizeExcerpt(raw, keepId = true) {
    if (!raw || typeof raw !== 'object') return null;
    const text = str(raw.text, 8000);
    if (!text) return null;
    const created = new Date(raw.createdAt);
    const updated = new Date(raw.updatedAt);
    const createdAt = Number.isNaN(created.getTime()) ? new Date().toISOString() : created.toISOString();
    return {
      id: keepId && typeof raw.id === 'string' && raw.id ? raw.id : uid(),
      text,
      source: str(raw.source, 160),
      author: str(raw.author, 80),
      page: str(raw.page, 80),
      tags: normalizeTags(raw.tags),
      note: str(raw.note, 2000),
      favorite: raw.favorite === true || raw.favorite === 'true' || raw.favorite === 1,
      createdAt,
      updatedAt: Number.isNaN(updated.getTime()) ? createdAt : updated.toISOString()
    };
  }

  function loadExcerpts() {
    const raw = safeGet(KEYS.excerpts);
    if (raw === null) {
      const seeds = createSeed();
      safeSet(KEYS.excerpts, JSON.stringify(seeds));
      return seeds;
    }
    const parsed = parseJSON(raw, null);
    if (!Array.isArray(parsed)) {
      const seeds = createSeed();
      safeSet(KEYS.excerpts, JSON.stringify(seeds));
      return seeds;
    }
    return parsed.map((item) => normalizeExcerpt(item)).filter(Boolean);
  }

  /* ==========================================================
     State & DOM
     ========================================================== */

  const state = {
    excerpts: loadExcerpts(),
    view: 'capture',
    query: '',
    filter: 'all',
    tag: null,
    showAllTags: false,
    sort: 'newest',
    editingId: null,
    spotlightId: null,
    dailyId: null,
    lastFocused: null,
    pendingSelection: '',
    editingTag: null,
    palette: loadPalette(),
    fontSize: loadFontSize()
  };

  const dom = {
    sidebar: $('#sidebar'),
    sidebarClose: $('#sidebarClose'),
    drawerScrim: $('#drawerScrim'),
    menuBtn: $('#menuBtn'),
    nav: $('#nav'),
    libCount: $('#libCount'),
    tagList: $('#tagList'),
    allTagsBtn: $('#allTagsBtn'),
    tagManageBtn: $('#tagManageBtn'),
    tagLayer: $('#tagLayer'),
    tagClose: $('#tagClose'),
    tagManageList: $('#tagManageList'),
    themeToggle: $('#themeToggle'),
    themeLabel: $('#themeLabel'),
    appearanceBtn: $('#appearanceBtn'),
    appearanceLayer: $('#appearanceLayer'),
    appearanceClose: $('#appearanceClose'),
    paletteGrid: $('#paletteGrid'),
    paletteModeNote: $('#paletteModeNote'),
    customPaletteSection: $('#customPaletteSection'),
    customAccent: $('#customAccent'),
    customPaper: $('#customPaper'),
    customInk: $('#customInk'),
    customAccentHex: $('#customAccentHex'),
    customPaperHex: $('#customPaperHex'),
    customInkHex: $('#customInkHex'),
    palettePreview: $('#palettePreview'),
    paletteReset: $('#paletteReset'),
    paletteApply: $('#paletteApply'),
    fontRange: $('#fontRange'),
    fontMinus: $('#fontMinus'),
    fontPlus: $('#fontPlus'),
    fontSizeNote: $('#fontSizeNote'),
    fontPreview: $('#fontPreview'),
    fontDown: $('#fontDown'),
    fontUp: $('#fontUp'),
    fontSizeVal: $('#fontSizeVal'),
    exportBtn: $('#exportBtn'),
    exportMenu: $('#exportMenu'),
    importBtn: $('#importBtn'),
    importFile: $('#importFile'),

    pageTitle: $('#pageTitle'),
    pageSub: $('#pageSub'),
    searchInput: $('#searchInput'),
    searchClear: $('#searchClear'),
    newBtn: $('#newBtn'),
    topbar: $('.topbar'),

    reader: $('#reader'),
    readerTitle: $('#readerTitle'),
    readerStats: $('#readerStats'),
    readerImportBtn: $('#readerImportBtn'),
    readerFile: $('#readerFile'),
    sampleBtn: $('#sampleBtn'),
    clearReaderBtn: $('#clearReaderBtn'),
    copyReaderBtn: $('#copyReaderBtn'),
    welcomeTip: $('#welcomeTip'),
    dismissTip: $('#dismissTip'),

    quickForm: $('#quickForm'),
    qText: $('#qText'),
    qSource: $('#qSource'),
    qAuthor: $('#qAuthor'),
    qTags: $('#qTags'),
    qNote: $('#qNote'),
    qFav: $('#qFav'),
    qReset: $('#qReset'),
    qCounter: $('#qCounter'),
    draftState: $('#draftState'),
    tagSuggestions: $('#tagSuggestions'),
    recentList: $('#recentList'),

    filterChips: $('#filterChips'),
    sortSelect: $('#sortSelect'),
    resultCount: $('#resultCount'),
    randomBtn: $('#randomBtn'),
    activeTagBar: $('#activeTagBar'),
    libraryGrid: $('#libraryGrid'),
    libraryEmpty: $('#libraryEmpty'),
    emptyTitle: $('#emptyTitle'),
    emptyText: $('#emptyText'),
    emptyCta: $('#emptyCta'),

    statGrid: $('#statGrid'),
    tagChart: $('#tagChart'),
    sourceChart: $('#sourceChart'),
    heatmap: $('#heatmap'),
    dailyQuote: $('#dailyQuote'),
    dailyMeta: $('#dailyMeta'),
    dailyOpen: $('#dailyOpen'),
    shuffleQuote: $('#shuffleQuote'),

    selectionToolbar: $('#selectionToolbar'),
    selExcerpt: $('#selExcerpt'),
    selCopy: $('#selCopy'),

    modalLayer: $('#modalLayer'),
    modal: $('.modal'),
    modalTitle: $('#modalTitle'),
    modalSub: $('#modalSub'),
    modalClose: $('#modalClose'),
    modalCancel: $('#modalCancel'),
    modalForm: $('#modalForm'),
    mId: $('#mId'),
    mText: $('#mText'),
    mSource: $('#mSource'),
    mAuthor: $('#mAuthor'),
    mPage: $('#mPage'),
    mTags: $('#mTags'),
    mNote: $('#mNote'),
    mFav: $('#mFav'),
    mCounter: $('#mCounter'),

    spotlightLayer: $('#spotlightLayer'),
    spotClose: $('#spotClose'),
    spotText: $('#spotText'),
    spotMeta: $('#spotMeta'),
    spotNote: $('#spotNote'),
    spotTags: $('#spotTags'),
    spotCopy: $('#spotCopy'),
    spotSaveImage: $('#spotSaveImage'),
    spotEdit: $('#spotEdit'),

    toasts: $('#toasts')
  };

  const VIEW_META = {
    capture: { title: '工作台', sub: '把打动你的句子，留下来。' },
    library: { title: '摘录库', sub: '按主题、出处或心情，重新遇见它们。' },
    stats: { title: '统计', sub: '看看你一路读过的痕迹。' }
  };

  /* ==========================================================
     Toast
     ========================================================== */

  function toast(message, options = {}) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#${options.icon || 'i-check'}"/></svg><span></span>`;
    el.querySelector('span').textContent = message;

    let timer = null;
    const remove = () => {
      if (!el.isConnected) return;
      window.clearTimeout(timer);
      el.classList.add('is-out');
      window.setTimeout(() => el.remove(), 240);
    };

    if (options.actionLabel) {
      const action = document.createElement('button');
      action.type = 'button';
      action.textContent = options.actionLabel;
      action.addEventListener('click', () => {
        remove();
        if (typeof options.onAction === 'function') options.onAction();
      });
      el.appendChild(action);
    }

    dom.toasts.appendChild(el);
    timer = window.setTimeout(remove, options.duration || 3800);
  }

  /* ==========================================================
     Theme
     ========================================================== */

  function applyTheme(theme, persist = true) {
    const next = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    if (persist) safeSet(KEYS.theme, next);
    dom.themeLabel.textContent = next === 'dark' ? '日间模式' : '夜读模式';
    dom.themeToggle.setAttribute('aria-label', next === 'dark' ? '切换到日间模式' : '切换到夜读模式');
    applyPalette();
  }

  function initTheme() {
    const saved = safeGet(KEYS.theme);
    const media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    if (saved === 'dark' || saved === 'light') {
      applyTheme(saved);
    } else {
      applyTheme(media && media.matches ? 'dark' : 'light', false);
      if (media) {
        const onChange = (event) => {
          if (!safeGet(KEYS.theme)) applyTheme(event.matches ? 'dark' : 'light', false);
        };
        if (typeof media.addEventListener === 'function') media.addEventListener('change', onChange);
        else if (typeof media.addListener === 'function') media.addListener(onChange);
      }
    }
  }

  /* ==========================================================
     Appearance
     ========================================================== */

  function updateHexLabels() {
    const accent = normalizeHex(dom.customAccent.value) || '#000000';
    const paper = normalizeHex(dom.customPaper.value) || '#ffffff';
    const ink = normalizeHex(dom.customInk.value) || '#000000';
    dom.customAccentHex.textContent = accent.toUpperCase();
    dom.customPaperHex.textContent = paper.toUpperCase();
    dom.customInkHex.textContent = ink.toUpperCase();
  }

  function updatePalettePreview() {
    const mode = currentMode();
    const paper = normalizeHex(dom.customPaper.value) || (mode === 'dark' ? DEFAULT_DARK.paper : DEFAULT_LIGHT.paper);
    const ink = normalizeHex(dom.customInk.value) || (mode === 'dark' ? DEFAULT_DARK.ink : DEFAULT_LIGHT.ink);
    const accent = normalizeHex(dom.customAccent.value) || (mode === 'dark' ? DEFAULT_DARK.accent : DEFAULT_LIGHT.accent);
    const style = dom.palettePreview.style;
    style.setProperty('--preview-paper', paper);
    style.setProperty('--preview-ink', ink);
    style.setProperty('--preview-accent', accent);
    style.setProperty('--preview-accent-ink', bestInk(accent));
    style.setProperty('--preview-soft', mix(accent, paper, mode === 'dark' ? 0.80 : 0.88));
    style.setProperty('--preview-line', mix(ink, paper, mode === 'dark' ? 0.12 : 0.08));
  }

  function renderAppearance() {
    if (!dom.paletteGrid) return;
    const mode = currentMode();
    const isCustom = state.palette.mode === 'custom';
    const selectedId = state.palette.mode === 'preset' ? state.palette.id : '';
    const config = getPaletteConfig(mode);

    dom.paletteGrid.innerHTML = PALETTES.map((palette) => {
      const colors = palette[mode] || palette.light;
      const paper = normalizeHex(colors.paper) || DEFAULT_LIGHT.paper;
      const accent = normalizeHex(colors.accent) || DEFAULT_LIGHT.accent;
      const ink = normalizeHex(colors.ink) || DEFAULT_LIGHT.ink;
      const selected = palette.id === selectedId;
      return `
        <button class="palette-card${selected ? ' is-selected' : ''}" type="button" data-palette="${palette.id}" aria-pressed="${selected}">
          <span class="palette-swatches" aria-hidden="true">
            <i style="background:${paper}"></i><i style="background:${accent}"></i><i style="background:${ink}"></i>
          </span>
          <span class="palette-name">${esc(palette.name)}</span>
          <span class="palette-check" aria-hidden="true"><svg class="icon"><use href="#i-check"/></svg></span>
        </button>`;
    }).join('');

    const accent = normalizeHex(config.accent) || (mode === 'dark' ? DEFAULT_DARK.accent : DEFAULT_LIGHT.accent);
    const paper = normalizeHex(config.paper) || (mode === 'dark' ? DEFAULT_DARK.paper : DEFAULT_LIGHT.paper);
    const ink = normalizeHex(config.ink) || (mode === 'dark' ? DEFAULT_DARK.ink : DEFAULT_LIGHT.ink);

    dom.customAccent.value = accent;
    dom.customPaper.value = paper;
    dom.customInk.value = ink;
    dom.customPaletteSection.classList.toggle('is-custom', isCustom);
    dom.paletteModeNote.textContent = `当前：${mode === 'dark' ? '深色' : '浅色'}模式${isCustom ? ' · 自定义' : ''}`;

    updateHexLabels();
    syncFontUI();
    updatePalettePreview();
  }

  function openAppearance() {
    hideSelectionToolbar();
    closeDrawer();
    closeExportMenu();
    state.lastFocused = document.activeElement;
    renderAppearance();
    dom.appearanceLayer.hidden = false;
    lockScroll();
    window.setTimeout(() => dom.appearanceClose.focus(), 40);
  }

  function closeAppearance() {
    if (dom.appearanceLayer.hidden) return;
    dom.appearanceLayer.hidden = true;
    unlockScroll();
    if (window.innerWidth <= 1040 && (!state.lastFocused || state.lastFocused === document.body || dom.sidebar.contains(state.lastFocused))) {
      dom.menuBtn.focus({ preventScroll: true });
    } else if (state.lastFocused && state.lastFocused.isConnected) {
      state.lastFocused.focus({ preventScroll: true });
    }
  }

  function applyPalettePreset(id) {
    const palette = findPalette(id);
    if (!palette) return;
    state.palette = { mode: 'preset', id };
    savePalette();
    applyPalette();
    const selected = dom.paletteGrid.querySelector('.palette-card.is-selected');
    if (selected) selected.focus({ preventScroll: true });
    toast(`已切换为「${palette.name}」。`);
  }

  function applyCustomPalette() {
    const accent = normalizeHex(dom.customAccent.value);
    const paper = normalizeHex(dom.customPaper.value);
    const ink = normalizeHex(dom.customInk.value);
    if (!accent || !paper || !ink) {
      toast('颜色格式不正确，请重新选择。', { icon: 'i-x' });
      return;
    }

    const mode = currentMode();
    const core = { accent, paper, ink };
    const colors = state.palette.mode === 'custom' ? { ...state.palette.colors } : {};
    colors[mode] = core;
    const otherMode = mode === 'dark' ? 'light' : 'dark';
    if (!colors[otherMode]) colors[otherMode] = deriveCounterpart(core, otherMode);

    state.palette = { mode: 'custom', colors };
    savePalette();
    applyPalette();
    toast(contrastRatio(ink, paper) < 4.5
      ? '已应用自定义配色，但文字与底色对比度偏低。'
      : '已应用自定义配色。');
  }

  function resetPalette() {
    state.palette = { mode: 'preset', id: 'cinnabar' };
    savePalette();
    applyPalette();
    toast('已恢复默认配色。');
  }

  /* ==========================================================
     Data persistence
     ========================================================== */

  function saveExcerpts() {
    const ok = safeSet(KEYS.excerpts, JSON.stringify(state.excerpts));
    if (!ok) toast('本地存储空间不足，最近的修改可能没有保存。', { icon: 'i-x', duration: 6000 });
  }

  function findExcerpt(id) {
    return state.excerpts.find((item) => item.id === id) || null;
  }

  /* ==========================================================
     Render: sidebar, tags, recent
     ========================================================== */

  function tagCounts() {
    const map = new Map();
    for (const item of state.excerpts) {
      for (const tag of item.tags) {
        map.set(tag, (map.get(tag) || 0) + 1);
      }
    }
    return map;
  }

  function renderTags() {
    const counts = tagCounts();
    const sorted = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'));
    let tags = state.showAllTags ? sorted : sorted.slice(0, 8);

    if (state.tag && !tags.some(([tag]) => tag === state.tag)) {
      tags = tags.concat([[state.tag, counts.get(state.tag) || 0]]);
    }

    dom.allTagsBtn.hidden = sorted.length <= 8;
    dom.allTagsBtn.textContent = state.showAllTags ? '收起' : '全部';
    dom.allTagsBtn.title = state.showAllTags ? '只显示常用标签' : '显示全部标签';
    dom.allTagsBtn.setAttribute('aria-expanded', String(state.showAllTags));

    if (!tags.length) {
      dom.tagList.innerHTML = '<p class="tag-empty">摘录时添加标签，这里会自动汇总。</p>';
      return;
    }

    dom.tagList.innerHTML = tags
      .map(([tag, count]) => `
        <button class="tag-pill${state.tag === tag ? ' is-active' : ''}" type="button" data-tag="${esc(tag)}" title="筛选 #${esc(tag)}">
          <span>#${esc(tag)}</span><span class="tag-num">${count}</span>
        </button>`)
      .join('');
  }

  function renderDatalist() {
    const tags = Array.from(tagCounts().keys()).sort((a, b) => a.localeCompare(b, 'zh-CN'));
    dom.tagSuggestions.innerHTML = tags.map((tag) => `<option value="${esc(tag)}"></option>`).join('');
  }

  function renderRecent() {
    const recent = [...state.excerpts]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 3);

    if (!recent.length) {
      dom.recentList.innerHTML = '<div class="recent-empty">还没有摘录，从上面开始吧。</div>';
      return;
    }

    dom.recentList.innerHTML = recent
      .map((item) => `
        <button class="recent-item" type="button" data-recent="${esc(item.id)}">
          <span class="recent-text">${esc(item.text)}</span>
          <span class="recent-meta">
            <span>${esc(item.author ? `${item.author} · ` : '')}${esc(item.source || '未注明出处')}</span>
            <time>${esc(relTime(item.createdAt))}</time>
          </span>
        </button>`)
      .join('');
  }

  function renderSidebar() {
    dom.libCount.textContent = String(state.excerpts.length);
    renderTags();
    renderDatalist();
    renderRecent();
  }

  /* ==========================================================
     Tag manager
     ========================================================== */

  function renderTagManager() {
    const entries = Array.from(tagCounts().entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'));

    if (state.editingTag && !entries.some(([tag]) => tag === state.editingTag)) {
      state.editingTag = null;
    }

    if (!entries.length) {
      dom.tagManageList.innerHTML = '<div class="tag-manage-empty">还没有标签。摘录时添加标签，这里就可以统一管理。</div>';
      return;
    }

    dom.tagManageList.innerHTML = entries.map(([tag, count]) => {
      if (state.editingTag === tag) {
        return `
          <div class="tag-row is-editing" data-tag="${esc(tag)}">
            <input class="tag-edit-input" id="tagEditInput" type="text" maxlength="20" value="${esc(tag)}" aria-label="重命名标签">
            <span class="tag-row-count">${count} 条</span>
            <div class="tag-row-actions">
              <button type="button" data-action="save">保存</button>
              <button type="button" data-action="cancel">取消</button>
            </div>
          </div>`;
      }
      return `
        <div class="tag-row" data-tag="${esc(tag)}">
          <span class="tag-row-name">#${esc(tag)}</span>
          <span class="tag-row-count">${count} 条</span>
          <div class="tag-row-actions">
            <button type="button" data-action="rename">重命名</button>
            <button type="button" data-action="delete">删除</button>
          </div>
        </div>`;
    }).join('');

    if (state.editingTag) {
      const input = $('#tagEditInput');
      if (input) {
        input.focus();
        input.select();
      }
    }
  }

  function openTagManager() {
    hideSelectionToolbar();
    closeDrawer();
    closeExportMenu();
    state.lastFocused = document.activeElement;
    state.editingTag = null;
    renderTagManager();
    dom.tagLayer.hidden = false;
    lockScroll();
    window.setTimeout(() => dom.tagClose.focus(), 40);
  }

  function closeTagManager() {
    if (dom.tagLayer.hidden) return;
    dom.tagLayer.hidden = true;
    state.editingTag = null;
    unlockScroll();
    if (window.innerWidth <= 1040 && (!state.lastFocused || state.lastFocused === document.body || dom.sidebar.contains(state.lastFocused))) {
      dom.menuBtn.focus({ preventScroll: true });
    } else if (state.lastFocused && state.lastFocused.isConnected) {
      state.lastFocused.focus({ preventScroll: true });
    }
  }

  function startTagEdit(tag) {
    state.editingTag = tag;
    renderTagManager();
  }

  function cancelTagEdit() {
    state.editingTag = null;
    renderTagManager();
  }

  function renameTag(oldTag, rawValue) {
    const nextTag = normalizeTags(rawValue)[0];
    if (!nextTag) {
      toast('标签名不能为空。', { icon: 'i-tag' });
      return;
    }
    if (nextTag === oldTag) {
      cancelTagEdit();
      return;
    }

    const now = new Date().toISOString();
    let changed = 0;
    let merged = false;
    for (const item of state.excerpts) {
      if (!item.tags.includes(oldTag)) continue;
      if (item.tags.includes(nextTag)) merged = true;
      item.tags = item.tags
        .map((tag) => (tag === oldTag ? nextTag : tag))
        .filter((tag, index, list) => list.indexOf(tag) === index)
        .slice(0, 8);
      item.updatedAt = now;
      changed += 1;
    }

    if (!changed) {
      cancelTagEdit();
      return;
    }

    if (state.tag === oldTag) state.tag = nextTag;
    state.editingTag = null;
    saveExcerpts();
    renderSidebar();
    if (state.view === 'library') renderLibrary();
    if (state.view === 'stats') renderStats();
    renderTagManager();
    toast(merged ? `已合并到 #${nextTag}。` : `已重命名为 #${nextTag}。`);
  }

  function deleteTag(tag) {
    const affected = state.excerpts
      .filter((item) => item.tags.includes(tag))
      .map((item) => ({ id: item.id, tags: item.tags.slice() }));

    if (!affected.length) {
      renderTagManager();
      return;
    }

    const now = new Date().toISOString();
    for (const item of state.excerpts) {
      if (!item.tags.includes(tag)) continue;
      item.tags = item.tags.filter((value) => value !== tag);
      item.updatedAt = now;
    }

    if (state.tag === tag) state.tag = null;
    state.editingTag = null;
    saveExcerpts();
    renderSidebar();
    if (state.view === 'library') renderLibrary();
    if (state.view === 'stats') renderStats();
    renderTagManager();

    toast(`已删除标签 #${tag}。`, {
      actionLabel: '撤销',
      duration: 6500,
      onAction: () => {
        for (const snapshot of affected) {
          const item = findExcerpt(snapshot.id);
          if (!item) continue;
          item.tags = snapshot.tags.slice();
          item.updatedAt = new Date().toISOString();
        }
        saveExcerpts();
        renderSidebar();
        if (state.view === 'library') renderLibrary();
        if (state.view === 'stats') renderStats();
        renderTagManager();
        toast('已恢复标签。');
      }
    });
  }

  function saveTagEdit() {
    if (!state.editingTag) return;
    const input = $('#tagEditInput');
    if (!input) return;
    renameTag(state.editingTag, input.value);
  }

  /* ==========================================================
     Render: library
     ========================================================== */

  function filteredExcerpts() {
    const terms = state.query.toLowerCase().split(/\s+/).filter(Boolean);
    let list = state.excerpts.filter((item) => {
      if (state.filter === 'fav' && !item.favorite) return false;
      if (state.filter === 'note' && !item.note) return false;
      if (state.tag && !item.tags.includes(state.tag)) return false;
      if (!terms.length) return true;
      const haystack = [item.text, item.source, item.author, item.note, item.tags.join(' ')]
        .join(' ')
        .toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });

    if (state.sort === 'oldest') {
      list = list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    } else if (state.sort === 'source') {
      list = list.sort((a, b) => {
        const bySource = (a.source || '未注明出处').localeCompare(b.source || '未注明出处', 'zh-CN');
        return bySource || new Date(b.createdAt) - new Date(a.createdAt);
      });
    } else {
      list = list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    return list;
  }

  function highlight(text) {
    const safe = esc(text);
    const terms = state.query.split(/\s+/).filter(Boolean);
    if (!terms.length) return safe;
    const pattern = terms.map((term) => escapeRegExp(esc(term))).join('|');
    try {
      return safe.replace(new RegExp(`(${pattern})`, 'gi'), '<mark>$1</mark>');
    } catch (error) {
      return safe;
    }
  }

  function cardHTML(item) {
    const tags = item.tags
      .map((tag) => `<button class="tag-chip" type="button" data-tag="${esc(tag)}">#${highlight(tag)}</button>`)
      .join('');

    const source = item.source
      ? `<span class="src-title">${highlight(item.source)}</span>`
      : '<span class="src-none">未注明出处</span>';
    const author = item.author ? `<span class="src-author">${highlight(item.author)}</span>` : '';

    return `
      <article class="excerpt-card" data-id="${esc(item.id)}">
        <div class="card-top">
          <button class="fav-btn${item.favorite ? ' is-fav' : ''}" type="button" data-action="fav" aria-pressed="${item.favorite}" aria-label="${item.favorite ? '取消收藏' : '收藏'}">
            <svg class="icon" aria-hidden="true"><use href="#i-star"/></svg>
          </button>
          <div class="card-actions">
            <button type="button" data-action="copy" title="复制引用" aria-label="复制引用">
              <svg class="icon" aria-hidden="true"><use href="#i-copy"/></svg>
            </button>
            <button type="button" data-action="edit" title="编辑" aria-label="编辑">
              <svg class="icon" aria-hidden="true"><use href="#i-pen"/></svg>
            </button>
            <button type="button" data-action="delete" title="删除" aria-label="删除">
              <svg class="icon" aria-hidden="true"><use href="#i-trash"/></svg>
            </button>
          </div>
        </div>
        <blockquote>${highlight(item.text)}</blockquote>
        ${item.note ? `<p class="excerpt-note">${highlight(item.note)}</p>` : ''}
        <div class="card-tags">${tags}</div>
        <footer class="card-foot">
          <div class="card-source">${source}${author}</div>
          <time datetime="${esc(item.createdAt)}" title="${esc(fullDate(item.createdAt))}">${esc(relTime(item.createdAt))}</time>
        </footer>
      </article>`;
  }

  function renderActiveTag() {
    if (!state.tag) {
      dom.activeTagBar.hidden = true;
      dom.activeTagBar.innerHTML = '';
      return;
    }
    dom.activeTagBar.hidden = false;
    dom.activeTagBar.innerHTML = `
      <span>正在查看标签 <strong>#${esc(state.tag)}</strong></span>
      <button type="button" id="clearTagBtn" aria-label="清除标签筛选"><svg class="icon" aria-hidden="true"><use href="#i-x"/></svg></button>`;
  }

  function syncFilterChips() {
    $$('.chip', dom.filterChips).forEach((chip) => {
      chip.classList.toggle('is-active', chip.dataset.filter === state.filter);
    });
  }

  function renderLibrary() {
    const list = filteredExcerpts();
    renderActiveTag();
    syncFilterChips();

    dom.resultCount.textContent = state.query || state.tag || state.filter !== 'all'
      ? `找到 ${list.length} 条`
      : `共 ${list.length} 条`;

    if (!list.length) {
      dom.libraryGrid.innerHTML = '';
      dom.libraryEmpty.hidden = false;
      const hasAny = state.excerpts.length > 0;
      dom.emptyTitle.textContent = hasAny ? '没有找到匹配的摘录' : '还没有摘录';
      dom.emptyText.textContent = hasAny
        ? '换一个关键词，或清除筛选条件再看看。'
        : '去工作台粘贴一篇文章，选中第一句打动你的话。';
      dom.emptyCta.textContent = hasAny ? '清除筛选' : '开始摘录';
      dom.emptyCta.dataset.mode = hasAny ? 'clear' : 'capture';
      return;
    }

    dom.libraryEmpty.hidden = true;

    const groups = new Map();
    for (const item of list) {
      const key = state.sort === 'source'
        ? (item.source || '未注明出处')
        : monthKey(item.createdAt);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    }

    let html = '';
    for (const [key, items] of groups) {
      html += `
        <div class="group-head">
          <h3>${esc(key)}</h3>
          <span class="line"></span>
          <span class="group-count">${items.length} 条</span>
        </div>`;
      html += items.map(cardHTML).join('');
    }
    dom.libraryGrid.innerHTML = html;
  }

  /* ==========================================================
     Render: stats
     ========================================================== */

  function renderStats() {
    const total = state.excerpts.length;
    const words = state.excerpts.reduce((sum, item) => sum + excerptWords(item.text), 0);
    const sources = new Set(state.excerpts.map((item) => item.source).filter(Boolean));
    const authors = new Set(state.excerpts.map((item) => item.author).filter(Boolean));
    const tags = tagCounts();
    const favorites = state.excerpts.filter((item) => item.favorite).length;
    const thisMonth = state.excerpts.filter((item) => {
      const date = new Date(item.createdAt);
      const now = new Date();
      return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
    }).length;

    dom.statGrid.innerHTML = `
      <div class="stat-card card">
        <span class="stat-label"><svg class="icon" aria-hidden="true"><use href="#i-pen"/></svg>摘录总数</span>
        <div class="stat-value">${total}<small>条</small></div>
        <div class="stat-sub">本月 +${thisMonth}</div>
      </div>
      <div class="stat-card card">
        <span class="stat-label"><svg class="icon" aria-hidden="true"><use href="#i-quote"/></svg>累计字数</span>
        <div class="stat-value">${words.toLocaleString('zh-CN')}<small>字</small></div>
        <div class="stat-sub">约 ${Math.ceil(words / 400)} 分钟读完</div>
      </div>
      <div class="stat-card card">
        <span class="stat-label"><svg class="icon" aria-hidden="true"><use href="#i-book"/></svg>涉及出处</span>
        <div class="stat-value">${sources.size}<small>处</small></div>
        <div class="stat-sub">${authors.size} 位作者</div>
      </div>
      <div class="stat-card card">
        <span class="stat-label"><svg class="icon" aria-hidden="true"><use href="#i-star"/></svg>标签 / 收藏</span>
        <div class="stat-value">${tags.size}<small>个</small></div>
        <div class="stat-sub">收藏 ${favorites} 条</div>
      </div>`;

    renderBarChart(dom.tagChart, Array.from(tags.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
      .slice(0, 7)
      .map(([tag, count]) => ({ label: `#${tag}`, count })), '还没有标签，摘录时添加试试。');

    const sourceMap = new Map();
    for (const item of state.excerpts) {
      const key = item.source || '未注明出处';
      sourceMap.set(key, (sourceMap.get(key) || 0) + 1);
    }
    renderBarChart(dom.sourceChart, Array.from(sourceMap.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
      .slice(0, 6)
      .map(([source, count]) => ({ label: source, count })), '摘录会按出处自动汇总。');

    renderHeatmap();

    let daily = state.dailyId ? findExcerpt(state.dailyId) : null;
    if (!daily && total) {
      daily = state.excerpts[Math.floor(Math.random() * total)];
    }
    state.dailyId = daily ? daily.id : null;
    showDaily(daily);
  }

  function renderBarChart(container, rows, emptyText) {
    if (!rows.length) {
      container.innerHTML = `<div class="chart-empty">${esc(emptyText)}</div>`;
      return;
    }
    const max = Math.max(...rows.map((row) => row.count), 1);
    container.innerHTML = rows
      .map((row) => {
        const width = Math.max(6, Math.round((row.count / max) * 100));
        return `
          <div class="bar-row">
            <div class="bar-label"><span>${esc(row.label)}</span><span>${row.count} 条</span></div>
            <div class="bar-track"><div class="bar-fill" style="--w:${width}%"></div></div>
          </div>`;
      })
      .join('');
  }

  function renderHeatmap() {
    if (!state.excerpts.length) {
      dom.heatmap.innerHTML = '<div class="chart-empty">留下第一条摘录后，这里会长出你的阅读足迹。</div>';
      return;
    }

    const counts = new Map();
    for (const item of state.excerpts) {
      const key = dateKey(new Date(item.createdAt));
      counts.set(key, (counts.get(key) || 0) + 1);
    }

    const today = new Date();
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
    const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 83, 12);
    const max = Math.max(...counts.values(), 1);

    let html = '<div class="heatmap">';
    for (let week = 0; week < 12; week += 1) {
      html += '<div class="heat-col">';
      for (let day = 0; day < 7; day += 1) {
        const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + week * 7 + day, 12);
        const key = dateKey(date);
        const count = counts.get(key) || 0;
        const level = count ? Math.max(1, Math.ceil((count / max) * 4)) : 0;
        html += `<div class="heat-cell${level ? ` l${level}` : ''}" title="${date.getMonth() + 1} 月 ${date.getDate()} 日 · ${count} 条" aria-label="${date.getMonth() + 1} 月 ${date.getDate()} 日，${count} 条摘录"></div>`;
      }
      html += '</div>';
    }
    html += '</div>';

    const activeDays = Array.from(counts.keys()).filter((key) => {
      const date = new Date(`${key}T12:00:00`);
      return date >= start && date <= end;
    }).length;

    html += `
      <div class="heat-foot">
        <span>${start.getMonth() + 1} 月 ${start.getDate()} 日 — 今天</span>
        <span>${activeDays} 天有摘录</span>
      </div>`;

    dom.heatmap.innerHTML = html;
  }

  function showDaily(item) {
    if (!item) {
      dom.dailyQuote.textContent = '还没有可重温的句子。';
      dom.dailyMeta.textContent = '去留下第一段摘录吧';
      dom.dailyOpen.hidden = true;
      dom.dailyOpen.dataset.id = '';
      return;
    }
    dom.dailyQuote.textContent = `“${item.text}”`;
    const meta = [];
    if (item.author) meta.push(item.author);
    if (item.source) meta.push(`《${item.source}》`);
    dom.dailyMeta.textContent = meta.length ? `—— ${meta.join(' ')}` : '—— 未注明出处';
    dom.dailyOpen.hidden = false;
    dom.dailyOpen.dataset.id = item.id;
  }

  /* ==========================================================
     Navigation & search
     ========================================================== */

  function go(view, options = {}) {
    if (!VIEW_META[view]) return;
    state.view = view;

    $$('.view').forEach((section) => {
      section.hidden = section.id !== `view-${view}`;
    });
    $$('.nav-item', dom.nav).forEach((button) => {
      button.classList.toggle('is-active', button.dataset.view === view);
    });

    dom.pageTitle.textContent = VIEW_META[view].title;
    dom.pageSub.textContent = VIEW_META[view].sub;
    document.title = `拾字 · ${VIEW_META[view].title}`;
    closeDrawer();

    if (!options.keepScroll) window.scrollTo({ top: 0, behavior: 'smooth' });

    if (view === 'library') renderLibrary();
    if (view === 'stats') renderStats();

    if (options.focusSearch) {
      window.setTimeout(() => {
        dom.searchInput.focus();
        dom.searchInput.select();
      }, 30);
    }
  }

  function updateSearchClear() {
    dom.searchClear.hidden = !state.query;
  }

  function clearFilters() {
    state.query = '';
    state.tag = null;
    state.filter = 'all';
    dom.searchInput.value = '';
    updateSearchClear();
    renderTags();
    renderLibrary();
  }

  /* ==========================================================
     Quick form & draft
     ========================================================== */

  function updateQuickCounter() {
    dom.qCounter.textContent = `${dom.qText.value.length} 字`;
  }

  function draftPayload() {
    return {
      text: dom.qText.value,
      source: dom.qSource.value,
      author: dom.qAuthor.value,
      tags: dom.qTags.value,
      note: dom.qNote.value,
      favorite: dom.qFav.checked
    };
  }

  function hasDraftContent(draft) {
    return Boolean(draft && (draft.text || draft.source || draft.author || draft.tags || draft.note || draft.favorite));
  }

  function saveDraft() {
    const payload = draftPayload();
    if (!hasDraftContent(payload)) {
      safeRemove(KEYS.draft);
      dom.draftState.textContent = '';
      dom.draftState.classList.remove('is-saved');
      return;
    }
    const ok = safeSet(KEYS.draft, JSON.stringify({ ...payload, savedAt: Date.now() }));
    dom.draftState.textContent = ok ? '草稿已保存' : '草稿保存失败';
    dom.draftState.classList.toggle('is-saved', ok);
  }

  let draftTimer = null;
  function scheduleDraft() {
    window.clearTimeout(draftTimer);
    dom.draftState.textContent = '正在保存…';
    dom.draftState.classList.remove('is-saved');
    draftTimer = window.setTimeout(saveDraft, 550);
  }

  function restoreDraft() {
    const draft = parseJSON(safeGet(KEYS.draft), null);
    if (!hasDraftContent(draft)) return;
    dom.qText.value = draft.text || '';
    dom.qSource.value = draft.source || '';
    dom.qAuthor.value = draft.author || '';
    dom.qTags.value = draft.tags || '';
    dom.qNote.value = draft.note || '';
    dom.qFav.checked = Boolean(draft.favorite);
    updateQuickCounter();
    dom.draftState.textContent = '已恢复上次草稿';
    dom.draftState.classList.add('is-saved');
  }

  function resetQuickForm() {
    dom.quickForm.reset();
    dom.qText.value = '';
    dom.qSource.value = '';
    dom.qAuthor.value = '';
    dom.qTags.value = '';
    dom.qNote.value = '';
    dom.qFav.checked = false;
    updateQuickCounter();
    dom.draftState.textContent = '';
    dom.draftState.classList.remove('is-saved');
    safeRemove(KEYS.draft);
    window.clearTimeout(draftTimer);
  }

  function flashQuickForm() {
    dom.quickForm.classList.remove('is-flash');
    // Force a reflow so the animation can restart.
    void dom.quickForm.offsetWidth;
    dom.quickForm.classList.add('is-flash');
    window.setTimeout(() => dom.quickForm.classList.remove('is-flash'), 800);
  }

  function submitQuickForm() {
    const text = dom.qText.value.trim().slice(0, 8000);
    if (!text) {
      toast('先写下一段想留住的文字。', { icon: 'i-pen' });
      dom.qText.focus();
      return;
    }

    const now = new Date().toISOString();
    const item = {
      id: uid(),
      text,
      source: str(dom.qSource.value, 160),
      author: str(dom.qAuthor.value, 80),
      page: '',
      tags: normalizeTags(dom.qTags.value),
      note: str(dom.qNote.value, 2000),
      favorite: dom.qFav.checked,
      createdAt: now,
      updatedAt: now
    };

    state.excerpts.unshift(item);
    saveExcerpts();
    resetQuickForm();
    renderSidebar();
    if (state.view === 'library') renderLibrary();
    if (state.view === 'stats') renderStats();
    toast('已收进摘录库。', {
      actionLabel: '查看',
      onAction: () => {
        clearFilters();
        go('library');
      }
    });
  }

  /* ==========================================================
     Reader
     ========================================================== */

  function updateReaderStats() {
    const text = dom.reader.innerText || '';
    const count = excerptWords(text);
    dom.reader.classList.toggle('is-empty', !text.trim());
    dom.readerStats.textContent = `${count} 字 · 约 ${count ? Math.max(1, Math.ceil(count / 400)) : 0} 分钟`;
  }

  let readerTimer = null;
  function saveReader() {
    safeSet(KEYS.reader, JSON.stringify({
      html: dom.reader.innerHTML,
      title: dom.readerTitle.value
    }));
  }

  function scheduleReaderSave() {
    window.clearTimeout(readerTimer);
    readerTimer = window.setTimeout(saveReader, 550);
  }

  function restoreReader() {
    const saved = parseJSON(safeGet(KEYS.reader), null);
    if (saved && typeof saved.html === 'string') {
      dom.reader.innerHTML = saved.html;
      dom.readerTitle.value = typeof saved.title === 'string' ? saved.title : '';
    }
    updateReaderStats();
  }

  function loadSample() {
    const previousHTML = dom.reader.innerHTML;
    const previousTitle = dom.readerTitle.value;
    const paragraphs = [
      '燕子去了，有再来的时候；杨柳枯了，有再青的时候；桃花谢了，有再开的时候。但是，聪明的，你告诉我，我们的日子为什么一去不复返呢？——是有人偷了他们罢：那是谁？又藏在何处呢？是他们自己逃走了罢：现在又到了哪里呢？',
      '我不知道他们给了我多少日子；但我的手确乎是渐渐空虚了。在默默里算着，八千多日子已经从我手中溜去；像针尖上一滴水滴在大海里，我的日子滴在时间的流里，没有声音，也没有影子。我不禁头涔涔而泪潸潸了。',
      '去的尽管去了，来的尽管来着；去来的中间，又怎样地匆匆呢？早上我起来的时候，小屋里射进两三方斜斜的太阳。太阳他有脚啊，轻轻悄悄地挪移了；我也茫茫然跟着旋转。于是——洗手的时候，日子从水盆里过去；吃饭的时候，日子从饭碗里过去；默默时，便从凝然的双眼前过去。'
    ];
    dom.reader.innerHTML = paragraphs.map((paragraph) => `<p>${esc(paragraph)}</p>`).join('');
    dom.readerTitle.value = '匆匆';
    updateReaderStats();
    saveReader();
    dom.reader.focus();
    toast('已载入朱自清《匆匆》，试着选中一段。', {
      icon: 'i-book',
      duration: 5200,
      actionLabel: '撤销',
      onAction: () => {
        dom.reader.innerHTML = previousHTML;
        dom.readerTitle.value = previousTitle;
        updateReaderStats();
        saveReader();
      }
    });
  }

  function importReaderFile(file) {
    if (!file) return;
    const name = file.name.replace(/\.[^.]+$/, '').slice(0, 80) || '未命名';
    const fileReader = new FileReader();
    fileReader.onload = () => {
      const text = String(fileReader.result || '').replace(/\r\n?/g, '\n').trim();
      if (!text) {
        toast('这个文件里没有可导入的文字。', { icon: 'i-x' });
        return;
      }
      if (text.length > 200000) {
        toast('文本过长，请先截取需要阅读的部分。', { icon: 'i-x', duration: 5200 });
        return;
      }

      const previousHTML = dom.reader.innerHTML;
      const previousTitle = dom.readerTitle.value;
      const paragraphs = text.split(/\n{2,}/).map((paragraph) => paragraph.trim()).filter(Boolean);
      dom.reader.innerHTML = paragraphs
        .map((paragraph) => `<p>${esc(paragraph).replace(/\n/g, '<br>')}</p>`)
        .join('');
      dom.readerTitle.value = name;
      updateReaderStats();
      saveReader();
      dom.reader.focus();
      toast(`已导入《${name}》。`, {
        icon: 'i-upload',
        duration: 5200,
        actionLabel: '撤销',
        onAction: () => {
          dom.reader.innerHTML = previousHTML;
          dom.readerTitle.value = previousTitle;
          updateReaderStats();
          saveReader();
        }
      });
    };
    fileReader.onerror = () => toast('读取文件失败，请换一个文件试试。', { icon: 'i-x' });
    fileReader.readAsText(file, 'utf-8');
  }

  function clearReader() {
    if (!dom.reader.innerText.trim() && !dom.readerTitle.value.trim()) return;
    const previousHTML = dom.reader.innerHTML;
    const previousTitle = dom.readerTitle.value;
    dom.reader.innerHTML = '';
    dom.readerTitle.value = '';
    updateReaderStats();
    saveReader();
    toast('阅读区已清空。', {
      actionLabel: '撤销',
      duration: 6000,
      onAction: () => {
        dom.reader.innerHTML = previousHTML;
        dom.readerTitle.value = previousTitle;
        updateReaderStats();
        saveReader();
      }
    });
  }

  /* ==========================================================
     Selection toolbar
     ========================================================== */

  function hideSelectionToolbar() {
    dom.selectionToolbar.hidden = true;
    state.pendingSelection = '';
  }

  function handleSelection() {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
      hideSelectionToolbar();
      return;
    }

    const text = selection.toString().trim();
    if (text.length < 2) {
      hideSelectionToolbar();
      return;
    }

    const range = selection.getRangeAt(0);
    if (!dom.reader.contains(range.commonAncestorContainer)) {
      hideSelectionToolbar();
      return;
    }

    const rect = range.getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) {
      hideSelectionToolbar();
      return;
    }

    state.pendingSelection = text;
    const below = rect.top < 64;
    dom.selectionToolbar.classList.toggle('is-below', below);
    dom.selectionToolbar.hidden = false;

    const half = Math.min(90, window.innerWidth / 2 - 12);
    const center = Math.min(Math.max(rect.left + rect.width / 2, half), window.innerWidth - half);
    dom.selectionToolbar.style.left = `${center}px`;
    dom.selectionToolbar.style.top = `${below ? rect.bottom : rect.top}px`;
  }

  function fillQuickFromSelection() {
    const text = state.pendingSelection;
    if (!text) return;

    dom.qText.value = text.slice(0, 8000);
    dom.qSource.value = dom.readerTitle.value.trim();
    updateQuickCounter();
    saveDraft();
    dom.draftState.textContent = '已填入选段';
    dom.draftState.classList.add('is-saved');
    flashQuickForm();

    hideSelectionToolbar();
    if (window.getSelection) window.getSelection().removeAllRanges();

    if (window.innerWidth <= 1040) {
      dom.quickForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  /* ==========================================================
     Modal
     ========================================================== */

  function openModal(item = null, prefill = null) {
    hideSelectionToolbar();
    closeDrawer();
    closeExportMenu();
    state.editingId = item ? item.id : null;
    state.lastFocused = document.activeElement;

    dom.modalTitle.textContent = item ? '编辑摘录' : '新建摘录';
    dom.modalSub.textContent = item ? '修改这段文字，或补上它的来处。' : '把此刻的触动，好好收起来。';

    const data = item || prefill || {};
    dom.mId.value = item ? item.id : '';
    dom.mText.value = data.text || '';
    dom.mSource.value = data.source || '';
    dom.mAuthor.value = data.author || '';
    dom.mPage.value = data.page || '';
    dom.mTags.value = Array.isArray(data.tags) ? data.tags.join(', ') : (data.tags || '');
    dom.mNote.value = data.note || '';
    dom.mFav.checked = Boolean(data.favorite);
    dom.mCounter.textContent = `${dom.mText.value.length} 字`;

    dom.modalLayer.hidden = false;
    lockScroll();
    window.setTimeout(() => {
      dom.mText.focus();
      dom.mText.setSelectionRange(dom.mText.value.length, dom.mText.value.length);
    }, 40);
  }

  function closeModal() {
    if (dom.modalLayer.hidden) return;
    dom.modalLayer.hidden = true;
    state.editingId = null;
    unlockScroll();
    if (state.lastFocused && state.lastFocused.isConnected) {
      state.lastFocused.focus({ preventScroll: true });
    }
  }

  function submitModal() {
    const text = dom.mText.value.trim().slice(0, 8000);
    if (!text) {
      toast('摘录正文不能为空。', { icon: 'i-pen' });
      dom.mText.focus();
      return;
    }

    const now = new Date().toISOString();
    const payload = {
      text,
      source: str(dom.mSource.value, 160),
      author: str(dom.mAuthor.value, 80),
      page: str(dom.mPage.value, 80),
      tags: normalizeTags(dom.mTags.value),
      note: str(dom.mNote.value, 2000),
      favorite: dom.mFav.checked
    };

    if (state.editingId) {
      const item = findExcerpt(state.editingId);
      if (item) {
        Object.assign(item, payload, { updatedAt: now });
        saveExcerpts();
        toast('摘录已更新。');
      }
    } else {
      state.excerpts.unshift({ ...payload, id: uid(), createdAt: now, updatedAt: now });
      saveExcerpts();
      toast('已收进摘录库。');
    }

    closeModal();
    renderSidebar();
    if (state.view === 'library') renderLibrary();
    if (state.view === 'stats') renderStats();
  }

  /* ==========================================================
     Spotlight
     ========================================================== */

  function openSpotlight(id = null) {
    hideSelectionToolbar();
    closeDrawer();
    closeExportMenu();
    let item = id ? findExcerpt(id) : null;
    if (!item) {
      if (!state.excerpts.length) {
        toast('摘录库还是空的，先留下一段文字吧。', { icon: 'i-book' });
        return;
      }
      item = state.excerpts[Math.floor(Math.random() * state.excerpts.length)];
    }

    state.spotlightId = item.id;
    state.lastFocused = document.activeElement;
    dom.spotText.textContent = item.text;
    const meta = [];
    if (item.author) meta.push(item.author);
    if (item.source) meta.push(`《${item.source}》`);
    if (item.page) meta.push(item.page);
    dom.spotMeta.textContent = meta.length ? `—— ${meta.join(' ')}` : '—— 未注明出处';
    dom.spotNote.textContent = item.note || '';
    dom.spotNote.hidden = !item.note;
    dom.spotTags.innerHTML = item.tags.map((tag) => `<span class="tag-chip">#${esc(tag)}</span>`).join('');
    dom.spotlightLayer.hidden = false;
    lockScroll();
    window.setTimeout(() => dom.spotClose.focus(), 40);
  }

  function closeSpotlight() {
    if (dom.spotlightLayer.hidden) return;
    dom.spotlightLayer.hidden = true;
    state.spotlightId = null;
    unlockScroll();
    if (state.lastFocused && state.lastFocused.isConnected) {
      state.lastFocused.focus({ preventScroll: true });
    }
  }

  /* ==========================================================
     Copy & export
     ========================================================== */

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast('已复制到剪贴板。');
      return;
    } catch (error) {
      /* fall through */
    }

    try {
      const helper = document.createElement('textarea');
      helper.value = text;
      helper.setAttribute('readonly', '');
      helper.style.position = 'fixed';
      helper.style.left = '-9999px';
      helper.style.top = '0';
      document.body.appendChild(helper);
      helper.select();
      const ok = document.execCommand('copy');
      helper.remove();
      toast(ok ? '已复制到剪贴板。' : '复制失败，请手动选择文字。', { icon: ok ? 'i-check' : 'i-x' });
    } catch (error) {
      toast('复制失败，请手动选择文字。', { icon: 'i-x' });
    }
  }

  function citationText(item) {
    const lines = [`“${item.text}”`];
    const meta = [];
    if (item.author) meta.push(item.author);
    if (item.source) meta.push(`《${item.source}》`);
    if (item.page) meta.push(item.page);
    if (meta.length) lines.push(`—— ${meta.join(' ')}`);
    if (item.note) lines.push(`批注：${item.note}`);
    return lines.join('\n');
  }

  function canvasRoundRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  function wrapCanvasText(ctx, text, maxWidth) {
    const lines = [];
    for (const paragraph of String(text || '').split('\n')) {
      if (!paragraph.trim()) {
        lines.push('');
        continue;
      }
      let line = '';
      for (const char of Array.from(paragraph)) {
        const candidate = line + char;
        if (line && ctx.measureText(candidate).width > maxWidth) {
          lines.push(line);
          line = char;
        } else {
          line = candidate;
        }
      }
      if (line) lines.push(line);
    }
    return lines;
  }

  function fitCanvasText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let result = text;
    while (result.length > 1 && ctx.measureText(`${result}…`).width > maxWidth) {
      result = result.slice(0, -1);
    }
    return `${result}…`;
  }

  function drawCanvasTags(ctx, tags, x, y, maxWidth, colors, sans) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `500 18px ${sans}`;
    let cursorX = x;
    let cursorY = y;
    for (const tag of tags) {
      const label = `#${tag.length > 12 ? `${tag.slice(0, 12)}…` : tag}`;
      const width = ctx.measureText(label).width + 24;
      if (cursorX + width > x + maxWidth) {
        cursorX = x;
        cursorY += 38;
      }
      canvasRoundRect(ctx, cursorX, cursorY, width, 30, 15);
      ctx.fillStyle = colors.soft;
      ctx.fill();
      ctx.fillStyle = colors.deep;
      ctx.fillText(label, cursorX + 12, cursorY + 16);
      cursorX += width + 8;
    }
    return cursorY + 30;
  }

  function saveShareImage(item) {
    if (!item) return;
    const button = dom.spotSaveImage;
    const originalLabel = button.innerHTML;
    button.disabled = true;
    button.textContent = '生成中…';

    try {
      const rootStyle = getComputedStyle(document.documentElement);
      const readVar = (name) => rootStyle.getPropertyValue(name).trim();
      const colors = {
        paper: readVar('--paper') || '#f6f1e7',
        ink: readVar('--ink') || '#29241d',
        ink2: readVar('--ink-2') || '#4d463b',
        muted: readVar('--muted') || '#776d5f',
        accent: readVar('--accent') || '#b04a2f',
        deep: readVar('--accent-deep') || '#923a23',
        soft: readVar('--accent-soft') || '#f3e2d9',
        accentInk: readVar('--accent-ink') || '#fff8ef',
        line: readVar('--line') || '#e5dccb'
      };
      const serif = readVar('--font-serif') || 'serif';
      const sans = readVar('--font-ui') || 'sans-serif';

      const width = 1080;
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        button.disabled = false;
        button.innerHTML = originalLabel;
        toast('当前浏览器不支持生成图片。', { icon: 'i-x' });
        return;
      }

      let fontSize = 58;
      const charCount = Array.from(item.text).length;
      if (charCount > 60) fontSize = 52;
      if (charCount > 120) fontSize = 46;
      if (charCount > 220) fontSize = 40;
      if (charCount > 360) fontSize = 34;
      const readingSize = parseInt(readVar('--reading-size'), 10) || 16;
      fontSize = Math.round(fontSize * (1 + (readingSize - 16) * 0.035));

      let lines = [];
      let lineHeight = 0;
      let height = 1200;
      for (let attempt = 0; attempt < 8; attempt += 1) {
        ctx.font = `600 ${fontSize}px ${serif}`;
        lines = wrapCanvasText(ctx, item.text, width - 240);
        lineHeight = Math.round(fontSize * 1.75);
        height = Math.max(1200, 280 + lines.length * lineHeight + 360);
        if (height <= 2300 || fontSize <= 30) break;
        fontSize -= 4;
      }

      height = Math.min(height, 2400);
      const maxLines = Math.max(1, Math.floor((height - 640) / lineHeight));
      if (lines.length > maxLines) {
        lines = lines.slice(0, maxLines);
        lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[，。；、,.;]$/, '')}…`;
      }

      canvas.width = width;
      canvas.height = height;
      ctx.textBaseline = 'top';
      ctx.fillStyle = colors.paper;
      ctx.fillRect(0, 0, width, height);

      const glow = ctx.createRadialGradient(width * 0.88, 0, 0, width * 0.88, 0, width * 0.92);
      glow.addColorStop(0, alphaColor(colors.accent, 0.14));
      glow.addColorStop(1, alphaColor(colors.accent, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = colors.line;
      ctx.lineWidth = 2;
      ctx.strokeRect(36, 36, width - 72, height - 72);

      canvasRoundRect(ctx, 110, 90, 58, 58, 14);
      ctx.fillStyle = colors.accent;
      ctx.fill();
      ctx.fillStyle = colors.accentInk;
      ctx.font = `600 32px ${serif}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('拾', 139, 120);

      ctx.textAlign = 'left';
      ctx.fillStyle = colors.ink;
      ctx.font = `600 30px ${sans}`;
      ctx.fillText('拾字', 184, 108);
      ctx.fillStyle = colors.muted;
      ctx.font = `400 16px ${sans}`;
      ctx.fillText('文段摘录', 184, 138);

      const dateLabel = new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
      ctx.textAlign = 'right';
      ctx.fillStyle = colors.muted;
      ctx.font = `400 17px ${sans}`;
      ctx.fillText(dateLabel, width - 110, 118);

      ctx.strokeStyle = colors.line;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(110, 190);
      ctx.lineTo(width - 110, 190);
      ctx.stroke();

      const blockHeight = lines.length * lineHeight;
      const availableHeight = height - 610;
      const textY = 280 + Math.max(0, (availableHeight - blockHeight) / 2);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = alphaColor(colors.accent, 0.14);
      ctx.font = `700 160px ${serif}`;
      ctx.fillText('“', 88, textY - 8);

      ctx.textBaseline = 'top';
      ctx.fillStyle = colors.ink;
      ctx.font = `600 ${fontSize}px ${serif}`;
      let cursorY = textY;
      for (const line of lines) {
        ctx.fillText(line, 120, cursorY);
        cursorY += lineHeight;
      }

      ctx.fillStyle = colors.accent;
      ctx.fillRect(78, textY + 6, 4, Math.max(40, blockHeight - 12));

      ctx.strokeStyle = colors.line;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(110, height - 280);
      ctx.lineTo(width - 110, height - 280);
      ctx.stroke();

      const footerY = height - 220;
      const source = [
        item.author,
        item.source ? `《${item.source}》` : '',
        item.page
      ].filter(Boolean).join(' ');
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = colors.ink2;
      ctx.font = `400 25px ${serif}`;
      ctx.fillText(fitCanvasText(ctx, `—— ${source || '未注明出处'}`, width - 240), 120, footerY);

      if (item.tags.length) {
        drawCanvasTags(ctx, item.tags, 120, footerY + 28, width - 240, colors, sans);
      }

      ctx.fillStyle = colors.muted;
      ctx.font = `400 16px ${sans}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('拾字 · 把打动你的句子留下来', 110, height - 70);
      ctx.textAlign = 'right';
      ctx.fillText('SHIZI', width - 110, height - 70);

      const stamp = `${new Date().getFullYear()}-${pad(new Date().getMonth() + 1)}-${pad(new Date().getDate())}`;
      canvas.toBlob((blob) => {
        button.disabled = false;
        button.innerHTML = originalLabel;
        if (!blob) {
          toast('图片生成失败，请重试。', { icon: 'i-x' });
          return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `拾字卡片-${stamp}.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1200);
        toast('摘录卡片已生成。', { icon: 'i-image' });
      }, 'image/png');
    } catch (error) {
      button.disabled = false;
      button.innerHTML = originalLabel;
      toast('图片生成失败，请重试。', { icon: 'i-x' });
    }
  }

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportMarkdown() {
    const date = new Date();
    const lines = [
      '# 拾字 · 文段摘录',
      '',
      `> 共 ${state.excerpts.length} 条 · 导出于 ${fullDate(date.toISOString())}`,
      '',
      '---',
      ''
    ];

    const items = [...state.excerpts].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    for (const item of items) {
      const title = item.source ? `《${item.source}》` : '未注明出处';
      lines.push(`## ${title}${item.author ? ` · ${item.author}` : ''}`);
      if (item.page) lines.push(`*${item.page}*`);
      lines.push('');
      lines.push(...item.text.split('\n').map((line) => `> ${line}`));
      lines.push('');
      if (item.tags.length) lines.push(item.tags.map((tag) => `\`#${tag}\``).join(' '));
      if (item.note) lines.push('', `批注：${item.note}`);
      lines.push('', `摘录于 ${fullDate(item.createdAt)}`, '', '---', '');
    }

    return lines.join('\n');
  }

  function exportText() {
    const date = new Date();
    const lines = [
      '拾字 · 文段摘录',
      `共 ${state.excerpts.length} 条 · 导出于 ${fullDate(date.toISOString())}`,
      '========================================',
      ''
    ];

    const items = [...state.excerpts].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    for (const item of items) {
      const meta = [];
      if (item.author) meta.push(item.author);
      if (item.source) meta.push(`《${item.source}》`);
      if (item.page) meta.push(item.page);
      lines.push(meta.length ? meta.join(' ') : '未注明出处');
      lines.push(`“${item.text}”`);
      if (item.tags.length) lines.push(`标签：${item.tags.map((tag) => `#${tag}`).join(' ')}`);
      if (item.note) lines.push(`批注：${item.note}`);
      lines.push(`摘录于 ${fullDate(item.createdAt)}`, '');
    }

    return lines.join('\n');
  }

  function exportData(format) {
    if (!state.excerpts.length) {
      toast('还没有可导出的摘录。', { icon: 'i-book' });
      closeExportMenu();
      return;
    }

    const date = new Date();
    const stamp = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    let content = '';
    let filename = '';
    let mime = 'text/plain;charset=utf-8';

    if (format === 'json') {
      content = JSON.stringify({
        app: '拾字',
        version: 1,
        exportedAt: date.toISOString(),
        count: state.excerpts.length,
        excerpts: state.excerpts
      }, null, 2);
      filename = `拾字摘录-${stamp}.json`;
      mime = 'application/json;charset=utf-8';
    } else if (format === 'txt') {
      content = `\ufeff${exportText()}`;
      filename = `拾字摘录-${stamp}.txt`;
    } else {
      content = `\ufeff${exportMarkdown()}`;
      filename = `拾字摘录-${stamp}.md`;
      mime = 'text/markdown;charset=utf-8';
    }

    downloadFile(content, filename, mime);
    closeExportMenu();
    toast(`已导出 ${state.excerpts.length} 条摘录。`, { icon: 'i-download' });
  }

  function openExportMenu() {
    dom.exportMenu.hidden = false;
    dom.exportBtn.setAttribute('aria-expanded', 'true');
  }

  function closeExportMenu() {
    dom.exportMenu.hidden = true;
    dom.exportBtn.setAttribute('aria-expanded', 'false');
  }

  function handleImport(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const data = parseJSON(String(reader.result || ''), null);
      let rawItems = null;
      if (Array.isArray(data)) rawItems = data;
      else if (data && Array.isArray(data.excerpts)) rawItems = data.excerpts;
      else if (data && Array.isArray(data.items)) rawItems = data.items;
      else if (data && typeof data.text === 'string') rawItems = [data];
      if (!Array.isArray(rawItems)) {
        toast('这个文件里没有找到可导入的摘录。', { icon: 'i-x', duration: 5000 });
        return;
      }

      const existingIds = new Set(state.excerpts.map((item) => item.id));
      const existingTexts = new Set(state.excerpts.map((item) => `${item.text}||${item.source}`));
      let imported = 0;
      let skipped = 0;

      for (const raw of rawItems) {
        const item = normalizeExcerpt(raw, false);
        if (!item) {
          skipped += 1;
          continue;
        }
        const key = `${item.text}||${item.source}`;
        if (existingIds.has(item.id) || existingTexts.has(key)) {
          skipped += 1;
          continue;
        }
        existingIds.add(item.id);
        existingTexts.add(key);
        state.excerpts.push(item);
        imported += 1;
      }

      if (!imported) {
        toast(skipped ? `没有新增摘录，${skipped} 条已存在或无效。` : '没有可导入的内容。', { icon: 'i-x' });
        return;
      }

      saveExcerpts();
      renderSidebar();
      clearFilters();
      go('library');
      toast(`已导入 ${imported} 条摘录${skipped ? `，跳过 ${skipped} 条` : ''}。`, { icon: 'i-upload', duration: 5200 });
    };
    reader.onerror = () => toast('读取文件失败，请换一个文件试试。', { icon: 'i-x' });
    reader.readAsText(file, 'utf-8');
  }

  /* ==========================================================
     Scroll lock & drawer
     ========================================================== */

  function lockScroll() {
    document.body.style.overflow = 'hidden';
  }

  function unlockScroll() {
    if (dom.modalLayer.hidden && dom.spotlightLayer.hidden && dom.tagLayer.hidden && dom.appearanceLayer.hidden && !dom.sidebar.classList.contains('is-open')) {
      document.body.style.overflow = '';
    }
  }

  function openDrawer() {
    dom.sidebar.classList.add('is-open');
    dom.drawerScrim.hidden = false;
    lockScroll();
  }

  function closeDrawer() {
    if (!dom.sidebar.classList.contains('is-open')) return;
    dom.sidebar.classList.remove('is-open');
    dom.drawerScrim.hidden = true;
    closeExportMenu();
    unlockScroll();
  }

  /* ==========================================================
     Focus trap
     ========================================================== */

  function trapFocus(event, container) {
    if (event.key !== 'Tab') return;
    const focusable = $$('button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])', container)
      .filter((el) => el.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /* ==========================================================
     Events
     ========================================================== */

  function bindEvents() {
    dom.menuBtn.addEventListener('click', openDrawer);
    dom.sidebarClose.addEventListener('click', closeDrawer);
    dom.drawerScrim.addEventListener('click', closeDrawer);

    dom.nav.addEventListener('click', (event) => {
      const button = event.target.closest('.nav-item');
      if (button) go(button.dataset.view);
    });

    dom.themeToggle.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
    });

    dom.appearanceBtn.addEventListener('click', openAppearance);
    dom.appearanceClose.addEventListener('click', closeAppearance);
    dom.appearanceLayer.addEventListener('click', (event) => {
      if (event.target === dom.appearanceLayer) closeAppearance();
    });
    dom.appearanceLayer.addEventListener('keydown', (event) => trapFocus(event, $('.appearance-modal')));

    dom.paletteGrid.addEventListener('click', (event) => {
      const button = event.target.closest('[data-palette]');
      if (button) applyPalettePreset(button.dataset.palette);
    });

    [dom.customAccent, dom.customPaper, dom.customInk].forEach((input) => {
      input.addEventListener('input', () => {
        updateHexLabels();
        updatePalettePreview();
      });
    });

    dom.paletteApply.addEventListener('click', applyCustomPalette);
    dom.paletteReset.addEventListener('click', resetPalette);

    dom.fontRange.addEventListener('input', () => setFontSize(dom.fontRange.value));
    dom.fontMinus.addEventListener('click', () => setFontSize(state.fontSize - 1));
    dom.fontPlus.addEventListener('click', () => setFontSize(state.fontSize + 1));
    dom.fontDown.addEventListener('click', () => setFontSize(state.fontSize - 1));
    dom.fontUp.addEventListener('click', () => setFontSize(state.fontSize + 1));

    dom.tagManageBtn.addEventListener('click', openTagManager);
    dom.tagClose.addEventListener('click', closeTagManager);
    dom.tagLayer.addEventListener('click', (event) => {
      if (event.target === dom.tagLayer) closeTagManager();
    });
    dom.tagLayer.addEventListener('keydown', (event) => trapFocus(event, $('.tag-modal')));

    dom.tagManageList.addEventListener('click', (event) => {
      const row = event.target.closest('[data-tag]');
      if (!row) return;
      const actionButton = event.target.closest('[data-action]');
      if (!actionButton) return;
      const action = actionButton.dataset.action;
      if (action === 'rename') startTagEdit(row.dataset.tag);
      else if (action === 'delete') deleteTag(row.dataset.tag);
      else if (action === 'save') saveTagEdit();
      else if (action === 'cancel') cancelTagEdit();
    });

    dom.tagManageList.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && state.editingTag) {
        event.preventDefault();
        saveTagEdit();
      } else if (event.key === 'Escape' && state.editingTag) {
        event.preventDefault();
        event.stopPropagation();
        cancelTagEdit();
      }
    });

    dom.allTagsBtn.addEventListener('click', () => {
      state.showAllTags = !state.showAllTags;
      renderTags();
    });

    dom.tagList.addEventListener('click', (event) => {
      const button = event.target.closest('[data-tag]');
      if (!button) return;
      const tag = button.dataset.tag;
      state.tag = state.tag === tag ? null : tag;
      state.filter = 'all';
      renderTags();
      go('library');
    });

    dom.searchInput.addEventListener('input', () => {
      state.query = dom.searchInput.value.trim();
      updateSearchClear();
      if (state.query && state.view !== 'library') {
        go('library', { keepScroll: true });
      } else if (state.view === 'library') {
        renderLibrary();
      }
    });

    dom.searchClear.addEventListener('click', () => {
      dom.searchInput.value = '';
      state.query = '';
      updateSearchClear();
      if (state.view === 'library') renderLibrary();
      dom.searchInput.focus();
    });

    dom.newBtn.addEventListener('click', () => openModal());

    dom.filterChips.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-filter]');
      if (!chip) return;
      state.filter = chip.dataset.filter;
      renderLibrary();
    });

    dom.sortSelect.addEventListener('change', () => {
      state.sort = dom.sortSelect.value;
      renderLibrary();
    });

    dom.randomBtn.addEventListener('click', () => openSpotlight());

    dom.activeTagBar.addEventListener('click', (event) => {
      if (event.target.closest('#clearTagBtn')) {
        state.tag = null;
        renderTags();
        renderLibrary();
      }
    });

    dom.libraryGrid.addEventListener('click', (event) => {
      const tagButton = event.target.closest('[data-tag]');
      if (tagButton) {
        state.tag = tagButton.dataset.tag;
        state.filter = 'all';
        renderTags();
        renderLibrary();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const actionButton = event.target.closest('[data-action]');
      if (!actionButton) return;
      const card = actionButton.closest('[data-id]');
      if (!card) return;
      const item = findExcerpt(card.dataset.id);
      if (!item) return;

      const action = actionButton.dataset.action;
      if (action === 'fav') {
        item.favorite = !item.favorite;
        item.updatedAt = new Date().toISOString();
        saveExcerpts();
        renderLibrary();
        renderSidebar();
      } else if (action === 'copy') {
        copyText(citationText(item));
      } else if (action === 'edit') {
        openModal(item);
      } else if (action === 'delete') {
        deleteExcerpt(item.id);
      }
    });

    dom.libraryEmpty.addEventListener('click', () => {
      if (dom.emptyCta.dataset.mode === 'clear') {
        clearFilters();
      } else {
        go('capture');
        window.setTimeout(() => dom.qText.focus(), 250);
      }
    });

    dom.recentList.addEventListener('click', (event) => {
      const button = event.target.closest('[data-recent]');
      if (button) openSpotlight(button.dataset.recent);
    });

    document.addEventListener('click', (event) => {
      const goto = event.target.closest('[data-goto]');
      if (goto) go(goto.dataset.goto);
    });

    // Reader
    dom.reader.addEventListener('input', () => {
      updateReaderStats();
      scheduleReaderSave();
    });
    dom.readerTitle.addEventListener('input', scheduleReaderSave);
    dom.reader.addEventListener('paste', (event) => {
      event.preventDefault();
      const text = (event.clipboardData || window.clipboardData).getData('text/plain');
      const inserted = document.execCommand('insertText', false, text);
      if (!inserted) {
        const selection = window.getSelection();
        if (selection && selection.rangeCount) {
          const range = selection.getRangeAt(0);
          range.deleteContents();
          const node = document.createTextNode(text);
          range.insertNode(node);
          range.setStartAfter(node);
          range.collapse(true);
          selection.removeAllRanges();
          selection.addRange(range);
        }
      }
    });
    dom.readerImportBtn.addEventListener('click', () => dom.readerFile.click());
    dom.readerFile.addEventListener('change', () => {
      const file = dom.readerFile.files && dom.readerFile.files[0];
      importReaderFile(file);
      dom.readerFile.value = '';
    });
    dom.sampleBtn.addEventListener('click', loadSample);
    dom.clearReaderBtn.addEventListener('click', clearReader);
    dom.copyReaderBtn.addEventListener('click', () => {
      const text = dom.reader.innerText.trim();
      if (text) copyText(text);
      else toast('阅读区还没有内容。', { icon: 'i-book' });
    });

    dom.reader.addEventListener('mouseup', () => {
      window.setTimeout(handleSelection, 0);
    });
    dom.reader.addEventListener('keyup', (event) => {
      if (event.shiftKey || ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) {
        window.setTimeout(handleSelection, 0);
      }
    });
    dom.reader.addEventListener('touchend', () => {
      window.setTimeout(handleSelection, 120);
    });

    let selectionTimer = null;
    document.addEventListener('selectionchange', () => {
      window.clearTimeout(selectionTimer);
      selectionTimer = window.setTimeout(() => {
        const selection = window.getSelection();
        if (document.activeElement === dom.reader && selection && selection.anchorNode && dom.reader.contains(selection.anchorNode)) {
          handleSelection();
        }
      }, 140);
    });

    dom.selectionToolbar.addEventListener('mousedown', (event) => event.preventDefault());
    dom.selExcerpt.addEventListener('click', fillQuickFromSelection);
    dom.selCopy.addEventListener('click', () => {
      if (state.pendingSelection) {
        copyText(state.pendingSelection);
        hideSelectionToolbar();
        if (window.getSelection) window.getSelection().removeAllRanges();
      }
    });

    document.addEventListener('mousedown', (event) => {
      if (!dom.selectionToolbar.contains(event.target) && !dom.reader.contains(event.target)) {
        hideSelectionToolbar();
      }
    });
    window.addEventListener('scroll', hideSelectionToolbar, { passive: true });
    window.addEventListener('resize', hideSelectionToolbar);

    // Welcome tip
    if (safeGet(KEYS.tip) === '1') dom.welcomeTip.hidden = true;
    dom.dismissTip.addEventListener('click', () => {
      dom.welcomeTip.hidden = true;
      safeSet(KEYS.tip, '1');
    });

    // Quick form
    dom.quickForm.addEventListener('submit', (event) => {
      event.preventDefault();
      submitQuickForm();
    });
    dom.quickForm.addEventListener('input', () => {
      updateQuickCounter();
      scheduleDraft();
    });
    dom.qText.addEventListener('input', updateQuickCounter);
    dom.qReset.addEventListener('click', resetQuickForm);
    dom.quickForm.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        submitQuickForm();
      }
    });

    // Modal
    dom.modalClose.addEventListener('click', closeModal);
    dom.modalCancel.addEventListener('click', closeModal);
    dom.modalLayer.addEventListener('click', (event) => {
      if (event.target === dom.modalLayer) closeModal();
    });
    dom.modalForm.addEventListener('submit', (event) => {
      event.preventDefault();
      submitModal();
    });
    dom.mText.addEventListener('input', () => {
      dom.mCounter.textContent = `${dom.mText.value.length} 字`;
    });
    dom.modalForm.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        submitModal();
      }
    });
    dom.modalLayer.addEventListener('keydown', (event) => trapFocus(event, dom.modal));

    // Spotlight
    dom.spotClose.addEventListener('click', closeSpotlight);
    dom.spotlightLayer.addEventListener('click', (event) => {
      if (event.target === dom.spotlightLayer) closeSpotlight();
    });
    dom.spotCopy.addEventListener('click', () => {
      const item = findExcerpt(state.spotlightId);
      if (item) copyText(citationText(item));
    });
    dom.spotSaveImage.addEventListener('click', () => {
      const item = findExcerpt(state.spotlightId);
      if (item) saveShareImage(item);
    });
    dom.spotEdit.addEventListener('click', () => {
      const item = findExcerpt(state.spotlightId);
      closeSpotlight();
      if (item) openModal(item);
    });
    dom.spotlightLayer.addEventListener('keydown', (event) => trapFocus(event, $('.spotlight')));

    // Stats daily card
    dom.dailyOpen.addEventListener('click', () => {
      if (dom.dailyOpen.dataset.id) openSpotlight(dom.dailyOpen.dataset.id);
    });
    dom.shuffleQuote.addEventListener('click', () => {
      if (!state.excerpts.length) {
        toast('还没有可重温的句子。', { icon: 'i-book' });
        return;
      }
      let next = state.excerpts[Math.floor(Math.random() * state.excerpts.length)];
      if (state.excerpts.length > 1 && next.id === state.dailyId) {
        next = state.excerpts[(state.excerpts.indexOf(next) + 1) % state.excerpts.length];
      }
      state.dailyId = next.id;
      showDaily(next);
    });

    // Export / import
    dom.exportBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      if (dom.exportMenu.hidden) openExportMenu();
      else closeExportMenu();
    });
    dom.exportMenu.addEventListener('click', (event) => {
      const button = event.target.closest('[data-export]');
      if (button) exportData(button.dataset.export);
    });
    document.addEventListener('click', (event) => {
      if (!dom.exportMenu.hidden && !event.target.closest('.export-wrap')) closeExportMenu();
    });
    dom.importBtn.addEventListener('click', () => dom.importFile.click());
    dom.importFile.addEventListener('change', () => {
      const file = dom.importFile.files && dom.importFile.files[0];
      handleImport(file);
      dom.importFile.value = '';
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (!dom.exportMenu.hidden) {
          closeExportMenu();
        } else if (!dom.modalLayer.hidden) {
          closeModal();
        } else if (!dom.spotlightLayer.hidden) {
          closeSpotlight();
        } else if (!dom.tagLayer.hidden) {
          closeTagManager();
        } else if (!dom.appearanceLayer.hidden) {
          closeAppearance();
        } else if (dom.sidebar.classList.contains('is-open')) {
          closeDrawer();
        } else {
          hideSelectionToolbar();
        }
        return;
      }

      if (!dom.modalLayer.hidden || !dom.spotlightLayer.hidden || !dom.tagLayer.hidden || !dom.appearanceLayer.hidden) return;
      if (event.isComposing) return;

      const active = document.activeElement;
      const typing = active && (
        active.tagName === 'INPUT' ||
        active.tagName === 'TEXTAREA' ||
        active.tagName === 'SELECT' ||
        active.isContentEditable
      );
      if (typing || event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key === 'n' || event.key === 'N') {
        event.preventDefault();
        openModal();
      } else if (event.key === '/') {
        event.preventDefault();
        if (state.view !== 'library') go('library', { focusSearch: true });
        else {
          dom.searchInput.focus();
          dom.searchInput.select();
        }
      }
    });

    // Delete with undo
    function deleteExcerpt(id) {
      const index = state.excerpts.findIndex((item) => item.id === id);
      if (index < 0) return;
      const [removed] = state.excerpts.splice(index, 1);
      saveExcerpts();
      renderSidebar();
      renderLibrary();
      toast('已删除一条摘录。', {
        actionLabel: '撤销',
        duration: 6500,
        onAction: () => {
          state.excerpts.splice(Math.min(index, state.excerpts.length), 0, removed);
          saveExcerpts();
          renderSidebar();
          if (state.view === 'library') renderLibrary();
          if (state.view === 'stats') renderStats();
          toast('已恢复。');
        }
      });
    }

    // Topbar shadow
    window.addEventListener('scroll', () => {
      dom.topbar.classList.toggle('is-scrolled', window.scrollY > 6);
    }, { passive: true });

    // Responsive drawer cleanup
    window.addEventListener('resize', () => {
      if (window.innerWidth > 1040) closeDrawer();
    });

    // Cross-tab sync
    window.addEventListener('storage', (event) => {
      if (event.key === KEYS.excerpts) {
        state.excerpts = loadExcerpts();
        renderSidebar();
        if (state.view === 'library') renderLibrary();
        if (state.view === 'stats') renderStats();
        if (!dom.tagLayer.hidden) renderTagManager();
      }
      if (event.key === KEYS.theme && (event.newValue === 'dark' || event.newValue === 'light')) {
        applyTheme(event.newValue);
      }
      if (event.key === KEYS.palette) {
        state.palette = loadPalette();
        applyPalette();
      }
      if (event.key === KEYS.fontSize) {
        state.fontSize = loadFontSize();
        setFontSize(state.fontSize, false);
      }
    });
  }

  /* ==========================================================
     Init
     ========================================================== */

  function init() {
    initTheme();
    setFontSize(state.fontSize, false);
    dom.searchInput.value = '';
    updateSearchClear();
    restoreReader();
    restoreDraft();
    updateQuickCounter();
    renderSidebar();
    bindEvents();

    if (state.excerpts.length === 0) {
      // Keep the empty state visible on first load.
      dom.recentList.innerHTML = '<div class="recent-empty">还没有摘录，从上面开始吧。</div>';
    }

    document.title = '拾字 · 工作台';
  }

  init();
})();
