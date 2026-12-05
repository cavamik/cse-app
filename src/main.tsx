import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';
import {
  applyThemePalette,
  loadSavedCustomPalette,
  loadSavedPaletteId,
  loadSavedThemeMode,
} from './lib/themePalettes.ts';

// Applica la palette e la modalità (Chiaro di default) prima del primo render per evitare flash di colori
const initialIsDark = loadSavedThemeMode() === 'dark';
applyThemePalette(loadSavedPaletteId(), loadSavedCustomPalette(), initialIsDark);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StrictMode>,
);
