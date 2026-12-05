export type PaletteId = 'earthy_tones' | 'nordic_mist' | 'salvia_sabbia' | 'personalizzata';
export type ThemeMode = 'light' | 'dark';

/**
 * Struttura a 5 colori stile Coolors.co:
 * ogni colore ha un ruolo preciso nell'interfaccia (sfondo pagina, sfondo card, accento, evidenza, scuro/testi).
 */
export interface FiveColorPalette {
  /** 1. Sfondo principale della pagina (es. #DEDBD2) */
  pageBg: string;
  /** 2. Sfondo delle card, form e intestazione (es. #F7E1D7) */
  cardBg: string;
  /** 3. Colore accento morbido (es. #B0C4B1 salvia) */
  accent: string;
  /** 4. Colore evidenza / secondario pastello (es. #EDAFB8 rosa cipria) */
  highlight: string;
  /** 5. Colore scuro per testi, titoli e pulsanti primari (es. #4A5759 grigio ferro) */
  ink: string;
}

export type CustomPaletteConfig = FiveColorPalette;

export interface PaletteMeta {
  id: PaletteId;
  nome: string;
  descrizione: string;
  colors: FiveColorPalette;
}

export const PALETTE_PRESETS: PaletteMeta[] = [
  {
    id: 'earthy_tones',
    nome: 'Earthy Tones',
    descrizione: 'Pietra calda, cipria crema, salvia e grigio ferro (Coolors)',
    colors: {
      pageBg: '#DEDBD2',
      cardBg: '#F7E1D7',
      accent: '#B0C4B1',
      highlight: '#EDAFB8',
      ink: '#4A5759',
    },
  },
  {
    id: 'nordic_mist',
    nome: 'Nordic Mist',
    descrizione: 'Nebbia azzurra, perla ghiaccio, pervinca e ardesia scuro',
    colors: {
      pageBg: '#DCE4EE',
      cardBg: '#F3F7FB',
      accent: '#9BB4CC',
      highlight: '#C9C5E0',
      ink: '#344659',
    },
  },
  {
    id: 'salvia_sabbia',
    nome: 'Salvia & Sabbia',
    descrizione: 'Lino salvia, avorio caldo, eucalipto, argilla e bosco scuro',
    colors: {
      pageBg: '#DCE3DA',
      cardBg: '#F5F4EE',
      accent: '#9AB5A2',
      highlight: '#DFC5B0',
      ink: '#35483F',
    },
  },
  {
    id: 'personalizzata',
    nome: 'Personalizzata (Coolors)',
    descrizione: 'Imposta i 5 colori o incolla direttamente un link da coolors.co',
    colors: {
      pageBg: '#E3DDD5',
      cardBg: '#F8F2EC',
      accent: '#A9B8C2',
      highlight: '#DFB6AD',
      ink: '#454A52',
    },
  },
];

export const DEFAULT_CUSTOM_PALETTE: CustomPaletteConfig = {
  ...PALETTE_PRESETS[3].colors,
};

export const COOLORS_QUICK_PRESETS: { nome: string; colors: FiveColorPalette }[] = [
  {
    nome: 'Earthy Tones',
    colors: {
      pageBg: '#DEDBD2',
      cardBg: '#F7E1D7',
      accent: '#B0C4B1',
      highlight: '#EDAFB8',
      ink: '#4A5759',
    },
  },
  {
    nome: 'Caffè & Latte',
    colors: {
      pageBg: '#E3D5CA',
      cardBg: '#F5EBE0',
      accent: '#D5BDAF',
      highlight: '#D6CCC2',
      ink: '#4E4138',
    },
  },
  {
    nome: 'Lavanda & Crema',
    colors: {
      pageBg: '#E2DFE8',
      cardBg: '#F6F4FA',
      accent: '#B8B0CC',
      highlight: '#E4C1C9',
      ink: '#433D52',
    },
  },
  {
    nome: 'Oliva & Travertino',
    colors: {
      pageBg: '#E4E2D5',
      cardBg: '#F7F5EE',
      accent: '#B5BE9F',
      highlight: '#DFC6A6',
      ink: '#424739',
    },
  },
];

// ─── Utility colore (Hex <-> RGB <-> HSL & Luminanza) ────────────────────────

function normalizeHex(hex: string, fallback = '#4A5759'): string {
  const clean = (hex || '').replace(/[^0-9a-fA-F]/g, '');
  if (clean.length === 3) {
    return (
      '#' +
      clean
        .split('')
        .map((c) => c + c)
        .join('')
        .toUpperCase()
    );
  }
  if (clean.length === 6) return '#' + clean.toUpperCase();
  return fallback;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const full = normalizeHex(hex).slice(1);
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  return rgbToHex(
    a.r * (1 - w) + b.r * w,
    a.g * (1 - w) + b.g * w,
    a.b * (1 - w) + b.b * w,
  );
}

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const { r: r255, g: g255, b: b255 } = hexToRgb(hex);
  const r = r255 / 255;
  const g = g255 / 255;
  const b = b255 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function getLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function hslStr(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360;
  const ss = Math.max(4, Math.min(72, Math.round(s)));
  const ll = Math.max(10, Math.min(97, Math.round(l)));
  return `hsl(${hh} ${ss}% ${ll}%)`;
}

type ScaleMap = Record<
  '50' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900' | '950',
  string
>;

function buildToneScale(hex: string, maxSat = 48): ScaleMap {
  const { h, s } = hexToHsl(hex);
  const sat = Math.max(10, Math.min(maxSat, s));
  return {
    '50': hslStr(h, sat * 0.7, 95),
    '100': hslStr(h, sat * 0.78, 89),
    '200': hslStr(h, sat * 0.82, 81),
    '300': hslStr(h, sat * 0.88, 70),
    '400': hslStr(h, sat * 0.92, 58),
    '500': hslStr(h, sat, 45),
    '600': hslStr(h, sat, 36),
    '700': hslStr(h, sat, 30),
    '800': hslStr(h, sat * 0.95, 24),
    '900': hslStr(h, sat * 0.85, 19),
    '950': hslStr(h, sat * 0.8, 13),
  };
}

function setScaleVars(root: HTMLElement, prefix: string, scale: ScaleMap) {
  (Object.keys(scale) as (keyof ScaleMap)[]).forEach((step) => {
    root.style.setProperty(`--color-${prefix}-${step}`, scale[step]);
  });
}

/**
 * Parser per URL Coolors.co (es. "https://coolors.co/edafb8-f7e1d7-dedbd2-b0c4b1-4a5759"
 * o "https://coolors.co/palette/264653-2a9d8f-e9c46a-f4a261-e76f51")
 * oppure sequenza di 5 codici hex. Ordina automaticamente i 5 colori per ruolo.
 */
export function parseCoolorsInput(input: string): FiveColorPalette | null {
  let target = (input || '').trim();
  if (/coolors\.co/i.test(target)) {
    // Rimuove eventuali parametri query/hash e prende l'ultimo segmento del path (es. ".../palette/264653-...")
    const withoutQuery = target.split(/[?#]/)[0].replace(/\/+$/, '');
    const lastSeg = withoutQuery.split('/').pop();
    if (lastSeg && /[0-9a-fA-F]{6}/.test(lastSeg)) {
      target = lastSeg;
    }
  }

  const matches = target.match(/(?:^|[^0-9a-fA-F])([0-9a-fA-F]{6})(?=$|[^0-9a-fA-F])/g);
  if (!matches || matches.length < 3) return null;

  const hexes = matches
    .map((m) => '#' + m.replace(/[^0-9a-fA-F]/g, '').toUpperCase())
    .slice(0, 5);

  while (hexes.length < 5) {
    hexes.push(hexes[hexes.length - 1]);
  }

  // Ordina per luminanza crescente: [0]=più scuro (ink), [4]=più chiaro (card), [3]=secondo chiaro (pageBg)
  const byLum = [...hexes].sort((a, b) => getLuminance(a) - getLuminance(b));
  const ink = byLum[0];
  const cardBg = byLum[4];
  const pageBg = byLum[3];
  const accent = byLum[1];
  const highlight = byLum[2];

  return { pageBg, cardBg, accent, highlight, ink };
}

export const SS_REOPEN_COOLORS_KEY = 'cantierhub_reopen_coolors';

/** Ruota i 5 colori per provare combinazioni diverse degli stessi 5 swatch */
export function rotateFiveColors(p: FiveColorPalette): FiveColorPalette {
  return {
    pageBg: p.cardBg,
    cardBg: p.highlight,
    accent: p.pageBg,
    highlight: p.accent,
    ink: p.ink,
  };
}

export const LS_THEME_MODE_KEY = 'cantierhub_theme_mode';
export const LS_PALETTE_KEY = 'cantierhub_theme_palette_v1';
export const LS_CUSTOM_PALETTE_KEY = 'cantierhub_theme_custom_palette_v1';

export function loadSavedThemeMode(): ThemeMode {
  try {
    const raw = localStorage.getItem(LS_THEME_MODE_KEY);
    if (raw === 'dark' || raw === 'light') return raw;
  } catch {}
  return 'light'; // Default Chiaro come richiesto
}

export function loadSavedPaletteId(): PaletteId {
  try {
    const raw = localStorage.getItem(LS_PALETTE_KEY) as PaletteId | null;
    if (
      raw === 'earthy_tones' ||
      raw === 'nordic_mist' ||
      raw === 'salvia_sabbia' ||
      raw === 'personalizzata'
    ) {
      return raw;
    }
  } catch {}
  return 'earthy_tones';
}

export function loadSavedCustomPalette(): CustomPaletteConfig {
  try {
    const raw = localStorage.getItem(LS_CUSTOM_PALETTE_KEY);
    if (!raw) return DEFAULT_CUSTOM_PALETTE;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.pageBg && parsed.cardBg && parsed.ink) {
      return { ...DEFAULT_CUSTOM_PALETTE, ...parsed };
    }
    return DEFAULT_CUSTOM_PALETTE;
  } catch {
    return DEFAULT_CUSTOM_PALETTE;
  }
}

/**
 * Applica la palette a 5 colori direttamente alle superfici, sfondi, card, bottoni e accenti di tutta l'app.
 * I fogli A4 in stampa/anteprima (.print-sheet-a4) restano sempre bianco puro (#ffffff).
 */
export function applyThemePalette(
  paletteId: PaletteId,
  customConfig: CustomPaletteConfig = DEFAULT_CUSTOM_PALETTE,
  isDarkMode: boolean = false,
) {
  const root = document.documentElement;

  if (isDarkMode) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  const preset = PALETTE_PRESETS.find((p) => p.id === paletteId);
  const colors: FiveColorPalette =
    paletteId === 'personalizzata'
      ? { ...DEFAULT_CUSTOM_PALETTE, ...customConfig }
      : preset?.colors || PALETTE_PRESETS[0].colors;

  const pageBg = normalizeHex(colors.pageBg, '#DEDBD2');
  const cardBg = normalizeHex(colors.cardBg, '#F7E1D7');
  const accent = normalizeHex(colors.accent, '#B0C4B1');
  const highlight = normalizeHex(colors.highlight, '#EDAFB8');
  const ink = normalizeHex(colors.ink, '#4A5759');

  // Campi input leggermente più luminosi della card così risaltano tono su tono in modalità chiara
  const inputBgLight = mixHex(cardBg, '#FFFFFF', 0.48);
  const borderLight = mixHex(pageBg, ink, 0.16);
  const borderStrongLight = mixHex(pageBg, ink, 0.28);
  const mutedTextLight = mixHex(ink, pageBg, 0.30);
  const subtleTextLight = mixHex(ink, pageBg, 0.16);

  // Versione scura armonizzata basata sul colore `ink` della palette
  const darkPage = mixHex(ink, '#0E1012', 0.70);
  const darkCard = mixHex(ink, '#14171A', 0.56);
  const darkSurface = mixHex(ink, '#1B1F23', 0.44);
  const darkBorder = mixHex(ink, pageBg, 0.18);

  // Scala neutra (`slate`) costruita direttamente dai 5 colori reali della palette
  const neutralScale: ScaleMap = {
    '50': inputBgLight,
    '100': isDarkMode ? mixHex(pageBg, '#FFFFFF', 0.35) : pageBg,
    '200': isDarkMode ? mixHex(pageBg, '#FFFFFF', 0.15) : borderLight,
    '300': isDarkMode ? mixHex(pageBg, ink, 0.22) : borderStrongLight,
    '400': isDarkMode ? mixHex(pageBg, ink, 0.42) : mutedTextLight,
    '500': isDarkMode ? mixHex(pageBg, ink, 0.55) : subtleTextLight,
    '600': mixHex(ink, '#000000', 0.04),
    '700': isDarkMode ? mixHex(ink, '#1F2428', 0.35) : mixHex(ink, '#000000', 0.12),
    '800': darkBorder,
    '900': isDarkMode ? darkCard : ink,
    '950': darkPage,
  };

  setScaleVars(root, 'slate', neutralScale);

  // Card e Header (`bg-white`) assumono il colore `cardBg` della palette in light mode!
  root.style.setProperty('--color-white', isDarkMode ? '#FFFFFF' : cardBg);
  root.style.setProperty('--app-page-bg', isDarkMode ? darkPage : pageBg);
  root.style.setProperty('--app-card-bg', isDarkMode ? darkCard : cardBg);
  root.style.setProperty('--app-select-bg-dark', darkSurface);
  root.style.setProperty('--app-ink', ink);
  root.style.setProperty('--app-accent', accent);
  root.style.setProperty('--app-highlight', highlight);

  // Primario (`blue`) guidato dal colore `ink` (bottoni primari distinguibili e armonizzati)
  const primaryScale = buildToneScale(ink, 44);
  if (!isDarkMode && getLuminance(ink) < 0.52) {
    primaryScale['600'] = ink;
    primaryScale['500'] = mixHex(ink, accent, 0.24);
    primaryScale['700'] = mixHex(ink, '#000000', 0.16);
  } else if (isDarkMode) {
    // In modalità scura solleva leggermente blue-600/500 così i bottoni primari risaltano bene su darkCard
    const liftedPrimary = mixHex(ink, accent, 0.42);
    primaryScale['600'] = mixHex(liftedPrimary, '#FFFFFF', 0.06);
    primaryScale['500'] = mixHex(liftedPrimary, '#FFFFFF', 0.16);
    primaryScale['400'] = mixHex(accent, '#FFFFFF', 0.18);
  }
  setScaleVars(root, 'blue', primaryScale);

  // Secondario / DL (`indigo`, `violet`): tono blu-ardesia distinto dal primario ma armonizzato con `accent`
  const dlBase = mixHex('#3D6188', accent, 0.35);
  const indigoScale = buildToneScale(dlBase, 46);
  indigoScale['100'] = mixHex(dlBase, '#FFFFFF', 0.80);
  indigoScale['200'] = mixHex(dlBase, '#FFFFFF', 0.62);
  setScaleVars(root, 'indigo', indigoScale);
  setScaleVars(root, 'violet', indigoScale);

  // Ciano: derivato da `ink` + `accent`
  const cyanScale = buildToneScale(mixHex(ink, accent, 0.35), 40);
  setScaleVars(root, 'cyan', cyanScale);

  // Verde / RILIEVI & Online (`emerald`, `teal`): armonizzato con `accent` salvia ma ben distinguibile
  const okBase = getLuminance(accent) > 0.62 ? mixHex(accent, '#2C6B52', 0.52) : mixHex(accent, '#2C6B52', 0.32);
  const okScale = buildToneScale(okBase, 46);
  setScaleVars(root, 'emerald', okScale);
  setScaleVars(root, 'teal', okScale);

  // Ambra / CSE (`amber`): ocra/ambra caldo armonizzato con `highlight` (distinguibile da DL e Rilievi)
  const cseBase = mixHex('#C48724', highlight, 0.22);
  const warnScale = buildToneScale(cseBase, 56);
  setScaleVars(root, 'amber', warnScale);

  // Rosso / Sospensione & Danger (`rose`): armonizzato con `highlight` (terracotta/corallo leggibile)
  const dangerBase =
    getLuminance(highlight) > 0.60 ? mixHex(highlight, '#A63A38', 0.55) : mixHex(highlight, '#A63A38', 0.35);
  const dangerScale = buildToneScale(dangerBase, 52);
  dangerScale['100'] = mixHex(highlight, '#FFFFFF', 0.48);
  dangerScale['200'] = highlight;
  setScaleVars(root, 'rose', dangerScale);

  // Aggiorna anche il meta theme-color del browser mobile
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', isDarkMode ? darkCard : cardBg);
  }

  try {
    localStorage.setItem(LS_THEME_MODE_KEY, isDarkMode ? 'dark' : 'light');
    localStorage.setItem(LS_PALETTE_KEY, paletteId);
    localStorage.setItem(LS_CUSTOM_PALETTE_KEY, JSON.stringify(customConfig));
  } catch {}
}
