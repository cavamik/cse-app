import React, { useState } from 'react';
import {
  HardHat,
  Building2,
  ClipboardCheck,
  Users,
  Menu,
  X,
  Wifi,
  WifiOff,
  RefreshCw,
  CloudUpload,
  Settings,
  Sun,
  Moon,
} from 'lucide-react';
import type { NavTab } from '../types';
import { useTheme } from '../context/ThemeContext';
import { ThemePalettePicker } from './ThemePalettePicker';

interface NavbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  isConnected: boolean;
  isOnline?: boolean;
  pendingCount?: number;
  isSyncing?: boolean;
  onSync?: () => void;
  onOpenSettings?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  isConnected,
  isOnline = true,
  pendingCount = 0,
  isSyncing = false,
  onSync,
  onOpenSettings,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isDarkMode, toggleThemeMode } = useTheme();

  // 3 sole schede essenziali
  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'cantieri', label: 'Cantieri Attivi', icon: <Building2 className="w-4 h-4" /> },
    { id: 'sopralluoghi', label: 'Sopralluoghi', icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'imprese', label: 'Imprese', icon: <Users className="w-4 h-4" /> },
  ];

  const handleNavClick = (tab: NavTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo Brand CantierHub */}
          <div
            className="flex items-center space-x-3 cursor-pointer select-none"
            onClick={() => onSelectTab('cantieri')}
          >
            <div className="w-10 h-10 rounded-xl bg-blue-600/12 dark:bg-blue-500/15 border border-blue-600/25 dark:border-blue-400/30 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-inner">
              <HardHat className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                  CantierHub
                </span>
                <span className="hidden sm:inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                  Hub Multi-Ruolo
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                CSE • Direzione Lavori • Rilievi
              </p>
            </div>
          </div>

          {/* Navigazione Desktop (3 voci) */}
          <nav className="hidden md:flex items-center space-x-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white font-bold shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Stato connessione, Palette, Tema & Impostazioni */}
          <div className="flex items-center space-x-2">
            {/* Badge verbali in attesa e pulsante Sync */}
            {pendingCount > 0 && (
              <div className="flex items-center gap-1.5 bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 px-2.5 py-1 rounded-full text-xs font-semibold">
                <CloudUpload className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{pendingCount} da sincronizzare</span>
                <span className="sm:hidden">{pendingCount}</span>
                {isOnline && onSync && (
                  <button
                    type="button"
                    onClick={onSync}
                    disabled={isSyncing}
                    className="ml-1 p-0.5 hover:bg-amber-500/20 rounded cursor-pointer transition disabled:opacity-50"
                    title="Sincronizza ora con Supabase"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                    />
                  </button>
                )}
              </div>
            )}

            {/* Badge Stato Connessione Rete/Cloud */}
            <div
              className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium border ${
                !isOnline
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                  : isConnected
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/25'
              }`}
              title={!isOnline ? 'Offline (Cantiere)' : isConnected ? 'Online (Cloud)' : 'Cloud non raggiungibile'}
            >
              {!isOnline ? (
                <>
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  <WifiOff className="w-3.5 h-3.5 ml-0.5 hidden lg:inline" />
                  <span className="hidden lg:inline">Offline</span>
                </>
              ) : isConnected ? (
                <>
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600 dark:bg-emerald-400"></span>
                  </span>
                  <Wifi className="w-3.5 h-3.5 ml-0.5 hidden lg:inline" />
                  <span className="hidden lg:inline">Online</span>
                </>
              ) : (
                <>
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  <WifiOff className="w-3.5 h-3.5 ml-0.5 hidden lg:inline" />
                  <span className="hidden lg:inline">Offline DB</span>
                </>
              )}
            </div>

            {/* Selettore rapido Palette 5 Colori (Coolors) */}
            <ThemePalettePicker mode="popover" />

            {/* Toggle Chiaro / Scuro */}
            <button
              type="button"
              onClick={toggleThemeMode}
              className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition cursor-pointer flex items-center justify-center shrink-0"
              title={isDarkMode ? 'Passa a tema Chiaro' : 'Passa a tema Scuro'}
            >
              {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-blue-600" />}
            </button>

            {/* Pulsante Impostazioni Studio (Gear Icon) */}
            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 border border-slate-200 dark:border-slate-700 transition cursor-pointer flex items-center justify-center shrink-0"
                title="Impostazioni Studio, Loghi, Aspetto e Cloud"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}

            {/* Toggle Mobile */}
            <div className="flex md:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Menu a comparsa Mobile */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 pt-2 pb-4 space-y-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`flex items-center space-x-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive
                    ? 'bg-blue-600 text-white font-bold'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}

          {onOpenSettings && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenSettings();
              }}
              className="flex items-center space-x-3 w-full px-3 py-2.5 rounded-lg text-sm font-semibold text-blue-600 dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 border-t border-slate-200 dark:border-slate-800 mt-2 pt-2.5"
            >
              <Settings className="w-4 h-4" />
              <span>Impostazioni Studio, Aspetto &amp; Cloud</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;
