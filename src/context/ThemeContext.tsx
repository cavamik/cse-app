import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  applyThemePalette,
  loadSavedCustomPalette,
  loadSavedPaletteId,
  loadSavedThemeMode,
  type CustomPaletteConfig,
  type PaletteId,
  type ThemeMode,
} from '../lib/themePalettes';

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
  // Preferenze locali per dispositivo (PC e smartphone restano indipendenti)
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => loadSavedThemeMode());
  const [paletteId, setPaletteIdState] = useState<PaletteId>(() => loadSavedPaletteId());
  const [customPalette, setCustomPaletteState] = useState<CustomPaletteConfig>(() =>
    loadSavedCustomPalette(),
  );

  const isDarkMode = themeMode === 'dark';

  // Applica subito le variabili CSS e salva in localStorage ogni volta che cambia tema o palette
  useEffect(() => {
    applyThemePalette(paletteId, customPalette, isDarkMode);
  }, [paletteId, customPalette, isDarkMode]);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
  }, []);

  const toggleThemeMode = useCallback(() => {
    setThemeModeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setPaletteId = useCallback((id: PaletteId) => {
    setPaletteIdState(id);
  }, []);

  const setCustomPalette = useCallback((palette: CustomPaletteConfig) => {
    setCustomPaletteState(palette);
    setPaletteIdState('personalizzata');
  }, []);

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
