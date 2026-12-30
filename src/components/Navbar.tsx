import React from 'react';
import {
  Building2,
  ClipboardCheck,
  Users,
  Wifi,
  WifiOff,
  RefreshCw,
  CloudUpload,
  Settings,
  LogOut,
} from 'lucide-react';
import type { NavTab } from '../types';

interface NavbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  isConnected: boolean;
  isOnline?: boolean;
  pendingCount?: number;
  isSyncing?: boolean;
  onSync?: () => void;
  onOpenSettings?: () => void;
  userEmail?: string;
  onSignOut?: () => void;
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
  userEmail,
  onSignOut,
}) => {
  // 3 schede principali sempre accessibili a 1 tocco (sia su PC che su Mobile)
  const navItems: { id: NavTab; label: string; shortLabel: string; icon: React.ReactNode }[] = [
    { id: 'cantieri', label: 'Cantieri Attivi', shortLabel: 'Cantieri', icon: <Building2 className="w-4 h-4" /> },
    { id: 'sopralluoghi', label: 'Sopralluoghi', shortLabel: 'Sopralluoghi', icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'imprese', label: 'Imprese', shortLabel: 'Imprese', icon: <Users className="w-4 h-4" /> },
  ];

  return (
    <header className="sticky top-0 z-50 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2">
          {/* Logo Brand CantierHub */}
          <div
            className="flex items-center space-x-2.5 sm:space-x-3 cursor-pointer select-none min-w-0"
            onClick={() => onSelectTab('cantieri')}
          >
            <img
              src="/cantierhub-app-icon.svg"
              alt="CantierHub"
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl shadow-xs ring-1 ring-black/15 dark:ring-white/15 shrink-0 bg-[#0D2235]"
            />
            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <span className="text-lg sm:text-xl font-extrabold tracking-tight truncate leading-none">
                  <span className="text-[#13314A] dark:text-white">cantier</span>
                  <span className="text-[#E66E22]">HUB</span>
                </span>
                <span className="hidden sm:inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                  Hub Multi-Ruolo
                </span>
              </div>
              <p className="text-[11px] font-semibold tracking-wider text-slate-500 dark:text-slate-400 hidden sm:block mt-0.5">
                DL • CSE • RILIEVI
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
                  type="button"
                  onClick={() => onSelectTab(item.id)}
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

          {/* Stato connessione & Impostazioni Studio (include Aspetto & Colori) */}
          <div className="flex items-center space-x-2 shrink-0">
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
                  <WifiOff className="w-3.5 h-3.5 ml-0.5 hidden sm:inline" />
                  <span className="hidden sm:inline">Offline</span>
                </>
              ) : isConnected ? (
                <>
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600 dark:bg-emerald-400"></span>
                  </span>
                  <Wifi className="w-3.5 h-3.5 ml-0.5 hidden sm:inline" />
                  <span className="hidden sm:inline">Online</span>
                </>
              ) : (
                <>
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  <WifiOff className="w-3.5 h-3.5 ml-0.5 hidden sm:inline" />
                  <span className="hidden sm:inline">Offline DB</span>
                </>
              )}
            </div>

            {/* Pulsante Impostazioni Studio (Dati, Aspetto & Colori, Loghi, Timbro, Cloud) */}
            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 border border-slate-200 dark:border-slate-700 transition cursor-pointer flex items-center justify-center shrink-0"
                title="Impostazioni Studio, Aspetto & Colori, Loghi e Cloud"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}

            {/* Email utente connesso (solo desktop ampio) */}
            {userEmail && (
              <div
                className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300"
                title={userEmail}
              >
                <span className="font-mono max-w-[140px] truncate">{userEmail}</span>
              </div>
            )}

            {/* Pulsante Esci / Logout */}
            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="flex items-center justify-center gap-1.5 p-2 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-slate-800/80 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-slate-700 dark:text-slate-200 hover:text-rose-700 dark:hover:text-rose-300 border border-slate-200 dark:border-slate-700 hover:border-rose-300 dark:hover:border-rose-800/60 transition cursor-pointer shrink-0"
                title="Esci dall'applicazione"
              >
                <LogOut className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
                <span className="hidden sm:inline">Esci</span>
              </button>
            )}
          </div>
        </div>

        {/* Barra Navigazione Mobile sempre visibile (3 schede a 1 tocco, zero menu nascosti) */}
        <nav className="grid grid-cols-3 gap-1.5 pb-2.5 md:hidden">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-semibold transition cursor-pointer border ${
                  isActive
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-950/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
