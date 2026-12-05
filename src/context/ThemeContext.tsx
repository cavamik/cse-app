import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  applyThemePalette,
  loadSavedCustomPalette,
  loadSavedPaletteId,
  loadSavedThemeMode,
  DEFAULT_CUSTOM_PALETTE,
  type CustomPaletteConfig,
  type PaletteId,
  type ThemeMode,
} from '../lib/themePalettes';
import { getCachedData, setCachedData, OFFLINE_KEYS, type ImpostazioniStudioCache } from '../lib/offlineStore';
import { supabase } from '../lib/supabaseClient';

interface ThemeContextValue {
  themeMode: ThemeMode;
  isDarkMode: boolean;
  paletteId: PaletteId;
  customPalette: CustomPaletteConfig;
  setThemeMode: (mode: ThemeMode) => void;
  toggleThemeMode: () => void;
  setPaletteId: (id: PaletteId) => void;
  setCustomPalette: (palette: CustomPaletteConfig) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => loadSavedThemeMode());
  const [paletteId, setPaletteIdState] = useState<PaletteId>(() => loadSavedPaletteId());
  const [customPalette, setCustomPaletteState] = useState<CustomPaletteConfig>(() => loadSavedCustomPalette());
  const syncTimeoutRef = useRef<number | null>(null);

  const isDarkMode = themeMode === 'dark';

  // Applica subito le variabili CSS ogni volta che cambia tema o palette
  useEffect(() => {
    applyThemePalette(paletteId, customPalette, isDarkMode);
  }, [paletteId, customPalette, isDarkMode]);

  // Persiste la scelta in IndexedDB + Supabase (con debounce per il color picker)
  const persistTheme = useCallback(
    (nextMode: ThemeMode, nextPalette: PaletteId, nextCustom: CustomPaletteConfig) => {
      if (syncTimeoutRef.current) {
        window.clearTimeout(syncTimeoutRef.current);
      }
      syncTimeoutRef.current = window.setTimeout(async () => {
        try {
          const cached =
            (await getCachedData<ImpostazioniStudioCache>(OFFLINE_KEYS.IMPOSTAZIONI_STUDIO)) || {
              id: 'principale',
            };
          const updated: ImpostazioniStudioCache = {
            ...cached,
            id: 'principale',
            theme_mode: nextMode,
            theme_palette: nextPalette,
            theme_custom_palette: nextCustom,
            updated_at: new Date().toISOString(),
          };
          await setCachedData(OFFLINE_KEYS.IMPOSTAZIONI_STUDIO, updated);

          if (typeof navigator !== 'undefined' && navigator.onLine) {
            const { error } = await supabase.from('impostazioni_studio').upsert({
              id: 'principale',
              theme_mode: nextMode,
              theme_palette: nextPalette,
              theme_custom_palette: nextCustom,
              updated_at: updated.updated_at,
            });
            if (error) {
              // Tollerante se le colonne remote non sono ancora state create su Supabase
              console.warn('[ThemeContext] Avviso sync cloud tema:', error.message);
            }
          }
        } catch (err) {
          console.warn('[ThemeContext] Errore persistenza tema:', err);
        }
      }, 350);
    },
    [],
  );

  // Al mount carica eventuale preferenza salvata su Supabase/IndexedDB (sync multi-dispositivo)
  useEffect(() => {
    const cancelledRef = { current: false };

    const hydrateFromCloud = async () => {
      try {
        const cached = await getCachedData<ImpostazioniStudioCache>(OFFLINE_KEYS.IMPOSTAZIONI_STUDIO);
        let remoteData: Partial<ImpostazioniStudioCache> | null = null;

        if (typeof navigator !== 'undefined' && navigator.onLine) {
          const { data, error } = await supabase
            .from('impostazioni_studio')
            .select('theme_mode, theme_palette, theme_custom_palette')
            .eq('id', 'principale')
            .maybeSingle();

          if (!error && data) {
            remoteData = data as Partial<ImpostazioniStudioCache>;
          }
        }

        const source = remoteData || cached;
        if (cancelledRef.current || !source) return;

        if (source.theme_mode === 'light' || source.theme_mode === 'dark') {
          setThemeModeState(source.theme_mode);
        }
        if (
          source.theme_palette === 'earthy_tones' ||
          source.theme_palette === 'nordic_mist' ||
          source.theme_palette === 'salvia_sabbia' ||
          source.theme_palette === 'personalizzata'
        ) {
          setPaletteIdState(source.theme_palette);
        }
        if (
          source.theme_custom_palette &&
          source.theme_custom_palette.pageBg &&
          source.theme_custom_palette.cardBg &&
          source.theme_custom_palette.ink
        ) {
          setCustomPaletteState({ ...DEFAULT_CUSTOM_PALETTE, ...source.theme_custom_palette });
        }
      } catch {
        // Mantiene il valore locale già caricato senza errori
      }
    };

    hydrateFromCloud();
    return () => {
      cancelledRef.current = true;
      if (syncTimeoutRef.current) {
        window.clearTimeout(syncTimeoutRef.current);
      }
    };
  }, []);

  const setThemeMode = useCallback(
    (mode: ThemeMode) => {
      setThemeModeState(mode);
      persistTheme(mode, paletteId, customPalette);
    },
    [paletteId, customPalette, persistTheme],
  );

  const toggleThemeMode = useCallback(() => {
    const next: ThemeMode = themeMode === 'dark' ? 'light' : 'dark';
    setThemeModeState(next);
    persistTheme(next, paletteId, customPalette);
  }, [themeMode, paletteId, customPalette, persistTheme]);

  const setPaletteId = useCallback(
    (id: PaletteId) => {
      setPaletteIdState(id);
      persistTheme(themeMode, id, customPalette);
    },
    [themeMode, customPalette, persistTheme],
  );

  const setCustomPalette = useCallback(
    (palette: CustomPaletteConfig) => {
      setCustomPaletteState(palette);
      setPaletteIdState('personalizzata');
      persistTheme(themeMode, 'personalizzata', palette);
    },
    [themeMode, persistTheme],
  );

  return (
    <ThemeContext.Provider
      value={{
        themeMode,
        isDarkMode,
        paletteId,
        customPalette,
        setThemeMode,
        toggleThemeMode,
        setPaletteId,
        setCustomPalette,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme deve essere usato dentro ThemeProvider');
  }
  return ctx;
}
