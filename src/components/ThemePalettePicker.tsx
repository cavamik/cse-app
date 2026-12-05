import React, { useEffect, useRef, useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import {
  PALETTE_PRESETS,
  COOLORS_QUICK_PRESETS,
  DEFAULT_CUSTOM_PALETTE,
  SS_REOPEN_COOLORS_KEY,
  parseCoolorsInput,
  rotateFiveColors,
  type FiveColorPalette,
  type PaletteId,
} from '../lib/themePalettes';
import {
  Palette,
  Check,
  SlidersHorizontal,
  RotateCcw,
  Sparkles,
  RefreshCw,
  Sun,
  Moon,
  ExternalLink,
  ClipboardPaste,
} from 'lucide-react';

interface ThemePalettePickerProps {
  mode: 'popover' | 'panel';
}

const ROLE_FIELDS: { key: keyof FiveColorPalette; label: string; hint: string }[] = [
  { key: 'pageBg', label: '1. Sfondo Pagina', hint: 'Es. #DEDBD2 (Dust Grey)' },
  { key: 'cardBg', label: '2. Sfondo Card & Header', hint: 'Es. #F7E1D7 (Powder Petal)' },
  { key: 'accent', label: '3. Accento Morbido', hint: 'Es. #B0C4B1 (Ash Grey / Salvia)' },
  { key: 'highlight', label: '4. Evidenza Pastello', hint: 'Es. #EDAFB8 (Cherry Blossom)' },
  { key: 'ink', label: '5. Testi & Bottoni Scuro', hint: 'Es. #4A5759 (Iron Grey)' },
];

export const ThemePalettePicker: React.FC<ThemePalettePickerProps> = ({ mode }) => {
  const { paletteId, customPalette, isDarkMode, setThemeMode, setPaletteId, setCustomPalette } =
    useTheme();

  const [open, setOpen] = useState<boolean>(() => {
    if (mode !== 'popover') return false;
    try {
      if (sessionStorage.getItem(SS_REOPEN_COOLORS_KEY) === 'popover') {
        sessionStorage.removeItem(SS_REOPEN_COOLORS_KEY);
        return true;
      }
    } catch {}
    return false;
  });
  const [coolorsUrl, setCoolorsUrl] = useState('');
  const [coolorsError, setCoolorsError] = useState<string | null>(null);
  const [coolorsSuccess, setCoolorsSuccess] = useState<string | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || mode !== 'popover') return;
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open, mode]);

  const updateCustom = (patch: Partial<FiveColorPalette>) => {
    setCustomPalette({ ...customPalette, ...patch });
  };

  const getFiveColors = (id: PaletteId): FiveColorPalette => {
    if (id === 'personalizzata') return customPalette;
    const preset = PALETTE_PRESETS.find((p) => p.id === id);
    return preset?.colors || PALETTE_PRESETS[0].colors;
  };

  const applyCoolorsText = (rawText: string) => {
    const parsed = parseCoolorsInput(rawText);
    if (!parsed) {
      setCoolorsSuccess(null);
      setCoolorsError(
        'Incolla un link coolors.co (es. coolors.co/palette/264653-2a9d8f-e9c46a-f4a261-e76f51) o 5 codici HEX.',
      );
      return false;
    }
    setCoolorsError(null);
    setCustomPalette(parsed);
    setCoolorsUrl('');
    setCoolorsSuccess('Palette importata e applicata!');
    window.setTimeout(() => setCoolorsSuccess(null), 2500);
    return true;
  };

  const handleImportCoolors = () => {
    applyCoolorsText(coolorsUrl);
  };

  const handlePasteFromClipboard = async () => {
    setCoolorsError(null);
    try {
      if (!navigator.clipboard || !navigator.clipboard.readText) {
        setCoolorsError('Appunti non accessibili in automatico: tieni premuto nel campo qui sopra e scegli Incolla.');
        return;
      }
      const clipText = await navigator.clipboard.readText();
      if (!clipText || !clipText.trim()) {
        setCoolorsError('Gli appunti sono vuoti. Copia prima l\'indirizzo della palette su Coolors.co.');
        return;
      }
      setCoolorsUrl(clipText.trim());
      applyCoolorsText(clipText.trim());
    } catch {
      setCoolorsError('Permesso appunti negato dal browser: incolla manualmente il link nel campo e premi Applica.');
    }
  };

  const handleOpenCoolorsSite = () => {
    // Salva un promemoria in sessionStorage così se il telefono ricarica la scheda al rientro si riapre subito qui
    try {
      sessionStorage.setItem(
        SS_REOPEN_COOLORS_KEY,
        mode === 'popover' ? 'popover' : 'settings_aspetto',
      );
    } catch {}
  };

  const renderPaletteGrid = () => (
    <div className="space-y-4">
      {/* Selettore Modalità Chiaro / Scuro nel pannello esteso */}
      {mode === 'panel' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
          <div>
            <span className="text-xs font-bold text-slate-900 dark:text-white block">
              Modalità Interfaccia
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Scegli tra tema Chiaro pastello (ideale anche all'aperto) o tema Scuro armonizzato
            </span>
          </div>
          <div className="inline-flex rounded-xl p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setThemeMode('light')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                !isDarkMode
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Chiaro</span>
            </button>
            <button
              type="button"
              onClick={() => setThemeMode('dark')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                isDarkMode
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Scuro</span>
            </button>
          </div>
        </div>
      )}

      {/* Griglia 3 Palette Preset + 1 Personalizzata */}
      <div
        className={`grid gap-2.5 ${
          mode === 'panel' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {PALETTE_PRESETS.map((p) => {
          const active = paletteId === p.id;
          const c = getFiveColors(p.id);
          const stripeColors = [c.highlight, c.cardBg, c.pageBg, c.accent, c.ink];
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setPaletteId(p.id)}
              className={`text-left rounded-xl border overflow-hidden transition cursor-pointer flex flex-col justify-between ${
                active
                  ? 'border-blue-600 ring-2 ring-blue-600/25 shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
              } bg-slate-50 dark:bg-slate-950/60`}
            >
              {/* Barra a 5 fasce stile Coolors.co */}
              <div className="flex w-full h-7">
                {stripeColors.map((hex, i) => (
                  <div key={i} className="flex-1 h-full" style={{ backgroundColor: hex }} />
                ))}
              </div>

              <div className="p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    {p.id === 'personalizzata' && (
                      <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    )}
                    {p.nome}
                  </span>
                  {active && (
                    <span className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {p.descrizione}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Editor live della 4ª Palette Personalizzata (5 colori + Importa link Coolors.co) */}
      {paletteId === 'personalizzata' && (
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              Personalizza i 5 Colori (stile Coolors)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCustomPalette(rotateFiveColors(customPalette))}
                className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500 flex items-center gap-1 cursor-pointer"
                title="Scambia i ruoli tra sfondo, card e accenti"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Scambia ruoli</span>
              </button>
              <button
                type="button"
                onClick={() => setCustomPalette(DEFAULT_CUSTOM_PALETTE)}
                className="text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Importa direttamente da Coolors.co */}
          <div className="space-y-2">
            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-blue-600 dark:text-blue-400" />
              Incolla un link da coolors.co (o 5 codici HEX):
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={coolorsUrl}
                onChange={(e) => {
                  setCoolorsUrl(e.target.value);
                  setCoolorsError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleImportCoolors();
                  }
                }}
                placeholder="https://coolors.co/palette/edafb8-f7e1d7-dedbd2-b0c4b1-4a5759"
                className="flex-1 min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
              />
              <button
                type="button"
                onClick={handleImportCoolors}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition cursor-pointer shrink-0"
              >
                Applica
              </button>
            </div>

            {/* Pulsanti rapidi sotto il campo: Apri Coolors.co (Trending) in nuova scheda + Incolla e applica */}
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <a
                href="https://coolors.co/palettes/trending"
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleOpenCoolorsSite}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-blue-600 text-blue-700 dark:text-blue-300 hover:text-white border border-blue-600/35 text-[11px] font-bold transition shadow-xs"
                title="Apre le palette Trending su Coolors.co in una nuova scheda senza chiudere CantierHub"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span>Scegli su Coolors.co (Trending)</span>
              </a>

              <button
                type="button"
                onClick={handlePasteFromClipboard}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold transition cursor-pointer"
                title="Incolla automaticamente il link copiato da Coolors.co e applica i colori"
              >
                <ClipboardPaste className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>Incolla e applica</span>
              </button>
            </div>

            <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-snug">
              Si apre in una nuova scheda: scegli una palette su Coolors, copia il link della pagina, torna qui e tocca <strong>Incolla e applica</strong>.
            </p>

            {coolorsError && <p className="text-[11px] text-rose-600 dark:text-rose-400">{coolorsError}</p>}
            {coolorsSuccess && <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">{coolorsSuccess}</p>}
          </div>

          {/* Preset rapidi Coolors */}
          <div className="flex flex-wrap gap-1.5">
            {COOLORS_QUICK_PRESETS.map((qp) => (
              <button
                key={qp.nome}
                type="button"
                onClick={() => setCustomPalette(qp.colors)}
                className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10.5px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 text-slate-700 dark:text-slate-200 transition cursor-pointer"
              >
                <span className="flex overflow-hidden rounded-full border border-black/15">
                  <span className="w-2.5 h-3" style={{ backgroundColor: qp.colors.pageBg }} />
                  <span className="w-2.5 h-3" style={{ backgroundColor: qp.colors.cardBg }} />
                  <span className="w-2.5 h-3" style={{ backgroundColor: qp.colors.accent }} />
                  <span className="w-2.5 h-3" style={{ backgroundColor: qp.colors.ink }} />
                </span>
                <span>{qp.nome}</span>
              </button>
            ))}
          </div>

          {/* I 5 Color Picker individuali */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            {ROLE_FIELDS.map((field) => (
              <div
                key={field.key}
                className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              >
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 block truncate">
                    {field.label}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 uppercase">
                    {customPalette[field.key]}
                  </span>
                </div>
                <input
                  type="color"
                  value={customPalette[field.key]}
                  onChange={(e) => updateCustom({ [field.key]: e.target.value.toUpperCase() })}
                  className="w-9 h-7 rounded-md border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent shrink-0"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  if (mode === 'panel') {
    return renderPaletteGrid();
  }

  // Modalità Popover compatto nella Navbar
  const activeColors = getFiveColors(paletteId);
  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="Scegli Palette 5 Colori (Coolors)"
        className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg border bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer shadow-xs"
      >
        <Palette className="w-4 h-4 text-blue-600 dark:text-blue-400" />
        <span className="flex overflow-hidden rounded-full border border-black/15">
          <span className="w-2 h-3" style={{ backgroundColor: activeColors.pageBg }} />
          <span className="w-2 h-3" style={{ backgroundColor: activeColors.cardBg }} />
          <span className="w-2 h-3" style={{ backgroundColor: activeColors.accent }} />
          <span className="w-2 h-3" style={{ backgroundColor: activeColors.ink }} />
        </span>
      </button>

      {open && (
        <>
          {/* Sfondo oscurato cliccabile su mobile per chiudere comodamente */}
          <div
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px] z-[59] sm:hidden"
            aria-hidden="true"
          />

          <div className="fixed inset-x-3 top-[4.5rem] max-h-[calc(100dvh-5.5rem)] sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-[400px] sm:max-h-[82vh] overflow-y-auto overscroll-contain p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl z-[60]">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="min-w-0 pr-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="truncate">Palette 5 Colori</span>
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Cambia sfondo, card e accenti · supporta link coolors.co
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-sm text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer px-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                aria-label="Chiudi selettore palette"
              >
                ✕
              </button>
            </div>
            {renderPaletteGrid()}
          </div>
        </>
      )}
    </div>
  );
};

export default ThemePalettePicker;
