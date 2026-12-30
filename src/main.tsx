import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import {
  applyThemePalette,
  loadSavedCustomPalette,
  loadSavedPaletteId,
  loadSavedThemeMode,
} from './lib/themePalettes.ts';

// Applica la palette e la modalità (Chiaro di default) prima del primo render per evitare flash di colori
const initialIsDark = loadSavedThemeMode() === 'dark';
applyThemePalette(loadSavedPaletteId(), loadSavedCustomPalette(), initialIsDark);

// Registra il Service Worker per rendere CantierHub installabile come PWA su smartphone e PC
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.warn('[PWA] Registrazione Service Worker non riuscita:', err);
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>,
);
