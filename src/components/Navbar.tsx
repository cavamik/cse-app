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
  Settings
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
}

export const Navbar: React.FC<NavbarProps> = ({ 
  activeTab, 
  onSelectTab, 
  isConnected,
  isOnline = true,
  pendingCount = 0,
  isSyncing = false,
  onSync,
  onOpenSettings
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
    <header className="sticky top-0 z-50 bg-slate-900 border-b border-slate-800 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo Brand CantierHub */}
          <div 
            className="flex items-center space-x-3 cursor-pointer select-none" 
            onClick={() => onSelectTab('cantieri')}
          >
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500 shadow-inner">
              <HardHat className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-bold text-white tracking-tight">CantierHub</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  Hub Multi-Ruolo
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">CSE • Direzione Lavori • Rilievi</p>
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
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-sm shadow-amber-500/20'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Stato connessione & Sincronizzazione Offline-First */}
          <div className="flex items-center space-x-2.5">
            {/* Badge verbali in attesa e pulsante Sync */}
            {pendingCount > 0 && (
              <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-400 px-2.5 py-1 rounded-full text-xs font-semibold">
                <CloudUpload className="w-3.5 h-3.5 text-amber-400" />
                <span>{pendingCount} da sincronizzare</span>
                {isOnline && onSync && (
                  <button
                    type="button"
                    onClick={onSync}
                    disabled={isSyncing}
                    className="ml-1 p-0.5 hover:bg-amber-500/20 rounded cursor-pointer transition disabled:opacity-50"
                    title="Sincronizza ora con Supabase"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-amber-300' : 'text-amber-400'}`} />
                  </button>
                )}
              </div>
            )}

            {/* Badge Stato Connessione Rete/Cloud */}
            <div 
              className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                !isOnline
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                  : isConnected 
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                    : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
              }`}
            >
              {!isOnline ? (
                <>
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  <WifiOff className="w-3.5 h-3.5 ml-1 hidden sm:inline" />
                  <span className="hidden sm:inline">Offline (Cantiere)</span>
                </>
              ) : isConnected ? (
                <>
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <Wifi className="w-3.5 h-3.5 ml-1 hidden sm:inline" />
                  <span className="hidden sm:inline">Online (Cloud)</span>
                </>
              ) : (
                <>
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  <WifiOff className="w-3.5 h-3.5 ml-1 hidden sm:inline" />
                  <span className="hidden sm:inline">Cloud non raggiungibile</span>
                </>
              )}
            </div>

            {/* Pulsante Impostazioni Studio (Gear Icon) */}
            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-amber-400 border border-slate-700 transition cursor-pointer flex items-center justify-center shrink-0"
                title="Impostazioni Studio, Loghi e Cloud"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}

            {/* Toggle Mobile */}
            <div className="flex md:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* Menu a comparsa Mobile */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-slate-900 border-b border-slate-800 px-4 pt-2 pb-4 space-y-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`flex items-center space-x-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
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
              className="flex items-center space-x-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-amber-400 hover:bg-slate-800 border-t border-slate-800 mt-2 pt-2"
            >
              <Settings className="w-4 h-4" />
              <span>Impostazioni Studio & Cloud</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;