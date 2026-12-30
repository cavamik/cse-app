import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Navbar } from './components/Navbar';
import { Dashboard } from './components/Dashboard';
import { ModalCantiere } from './components/ModalCantiere';
import { ModalSopralluogo } from './components/ModalSopralluogo';
import { SopralluoghiView } from './components/SopralluoghiView';
import { ImpreseView } from './components/ImpreseView';
import { VerbalePdfModal } from './components/VerbalePdfModal';
import { ModalImpostazioniStudio } from './components/ModalImpostazioniStudio';
import { LoginPage } from './components/auth/LoginPage';
import { useAuth } from './context/AuthContext';
import type { Cantiere, Sopralluogo, Impresa, DashboardStats, NavTab, PendingSopralluogo, TipoVerbale } from './types';
import { supabase } from './lib/supabaseClient';
import { 
  getCachedData, 
  setCachedData, 
  getPendingSopralluoghi, 
  removePendingSopralluogo, 
  syncPendingSopralluoghi, 
  extractStoragePath,
  OFFLINE_KEYS 
} from './lib/offlineStore';
import { SS_REOPEN_COOLORS_KEY } from './lib/themePalettes';

export const App: React.FC = () => {
  const { session, user, loading: authLoading, isPasswordRecovery, signOut } = useAuth();

  // Tab attiva
  const [activeTab, setActiveTab] = useState<NavTab>('cantieri');
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const [isModalCantiereOpen, setIsModalCantiereOpen] = useState<boolean>(false);
  const [cantiereToEdit, setCantiereToEdit] = useState<Cantiere | null>(null);
  const [isModalSopralluogoOpen, setIsModalSopralluogoOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SS_REOPEN_COOLORS_KEY) === 'settings_aspetto';
    } catch {
      return false;
    }
  });
  const [studioInfo, setStudioInfo] = useState<{ studio?: string; professionista?: string }>({});

  const [sopralluogoToEdit, setSopralluogoToEdit] = useState<Sopralluogo | null>(null);
  const [initialTipoVerbale, setInitialTipoVerbale] = useState<TipoVerbale>('CSE');
  const [sopralluogoForPdf, setSopralluogoForPdf] = useState<Sopralluogo | null>(null);
  const [selectedCantiereId, setSelectedCantiereId] = useState<string | null>(null);

  const [stats, setStats] = useState<DashboardStats>({
    cantieriAttivi: 0,
    sopralluoghiMese: 0,
    prescrizioniAperte: 0,
  });

  const [cantieri, setCantieri] = useState<Cantiere[]>([]);
  const [sopralluoghi, setSopralluoghi] = useState<Sopralluogo[]>([]);
  const [imprese, setImprese] = useState<Impresa[]>([]);

  // Ref per evitare sync concorrenti e cicli tra callback
  const syncingRef = useRef(false);
  const fetchDataRef = useRef<() => Promise<void>>(async () => {});
  // Tracciamento dei blob URL attivi creati dai file salvati in IndexedDB
  const pendingBlobUrlsRef = useRef<string[]>([]);

  const revokePendingBlobUrls = () => {
    pendingBlobUrlsRef.current.forEach(url => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignora se già deallocato
      }
    });
    pendingBlobUrlsRef.current = [];
  };

  useEffect(() => {
    return () => {
      revokePendingBlobUrls();
    };
  }, []);

  // Mappa gli elementi della coda IndexedDB in oggetti Sopralluogo rigenerando i blob URL locali
  const mapPendingToSopralluogo = (pendingList: PendingSopralluogo[]): Sopralluogo[] => {
    revokePendingBlobUrls();

    return pendingList.map(p => {
      // Mappa delle nuove URL locali generate per ciascun rilievo
      const localUrlsByRilievo: Record<string, string[]> = {};
      if (Array.isArray(p.pendingFotos)) {
        for (const foto of p.pendingFotos) {
          if (foto.fileBlob instanceof Blob) {
            try {
              const freshBlobUrl = URL.createObjectURL(foto.fileBlob);
              pendingBlobUrlsRef.current.push(freshBlobUrl);
              if (!localUrlsByRilievo[foto.rilievoId]) {
                localUrlsByRilievo[foto.rilievoId] = [];
              }
              localUrlsByRilievo[foto.rilievoId].push(freshBlobUrl);
            } catch (err) {
              console.warn('[App] Errore creazione blob URL per foto offline:', err);
            }
          }
        }
      }

      const rilieviConBlob = (p.payload.rilievi || []).map(r => {
        const freshUrls = localUrlsByRilievo[r.id] || [];
        // Filtriamo eventuali vecchi blob URL scaduti rimasti salvati
        const validUrls = (r.foto_urls || []).filter(u => !u.startsWith('blob:'));
        return {
          ...r,
          foto_urls: [...validUrls, ...freshUrls],
        };
      });

      return {
        id: p.tempId,
        temp_id: p.tempId,
        cantiere_id: p.cantiere_id,
        tipo_verbale: p.payload.tipo_verbale || 'CSE',
        data: p.payload.data || new Date().toISOString().split('T')[0],
        ora: p.payload.ora || '09:00',
        lavorazioni_in_corso: p.payload.lavorazioni_in_corso || '',
        fasi_lavoro: p.payload.fasi_lavoro || [],
        imprese_presenti: p.payload.imprese_presenti || [],
        imprese_dettaglio: p.payload.imprese_dettaglio || [],
        presenze: p.payload.presenze || {},
        dispositivi_apprestamenti: p.payload.dispositivi_apprestamenti || [],
        argomenti_discussi: p.payload.argomenti_discussi || '',
        rilievi: rilieviConBlob,
        prescrizioni_lista: p.payload.prescrizioni_lista || [],
        sospensione_lavori: p.payload.sospensione_lavori || false,
        motivo_sospensione: p.payload.motivo_sospensione || '',
        condizioni_meteo: p.payload.condizioni_meteo || null,
        ordini_servizio: p.payload.ordini_servizio || null,
        operai_totali: p.payload.operai_totali ?? null,
        note_tecniche: p.payload.note_tecniche || null,
        is_pending: true,
        pending_status: p.status,
        pending_error: p.errorMessage,
      };
    });
  };

  // Carica i dati locali da IndexedDB (cache + pending)
  const loadLocalData = useCallback(async () => {
    try {
      const [cachedCantieri, cachedImprese, cachedSopr, pendingList, cachedSettings] = await Promise.all([
        getCachedData<Cantiere[]>(OFFLINE_KEYS.CANTIERI),
        getCachedData<Impresa[]>(OFFLINE_KEYS.IMPRESE),
        getCachedData<Sopralluogo[]>(OFFLINE_KEYS.SOPRALLUOGHI),
        getPendingSopralluoghi(),
        getCachedData<any>(OFFLINE_KEYS.IMPOSTAZIONI_STUDIO),
      ]);

      if (cachedCantieri && cachedCantieri.length > 0) {
        setCantieri(cachedCantieri);
      }
      if (cachedImprese && cachedImprese.length > 0) {
        setImprese(cachedImprese);
      }
      if (cachedSettings) {
        const prof = [cachedSettings.titolo_professionale, cachedSettings.nome, cachedSettings.cognome].filter(Boolean).join(' ');
        setStudioInfo({ studio: cachedSettings.nome_studio || '', professionista: prof });
      }

      setPendingCount(pendingList.length);
      const pendingMapped = mapPendingToSopralluogo(pendingList);

      const allSopralluoghi = [...pendingMapped, ...(cachedSopr || [])];
      setSopralluoghi(allSopralluoghi);

      const cantieriValidi = cachedCantieri || [];
      const totalePrescrizioni = allSopralluoghi.reduce(
        (acc, s) => acc + (s.prescrizioni_lista?.length || 0), 0
      );

      setStats({
        cantieriAttivi: cantieriValidi.filter(c => c.stato === 'in_corso').length,
        sopralluoghiMese: allSopralluoghi.length,
        prescrizioniAperte: totalePrescrizioni,
      });
    } catch (e) {
      console.warn('[App] Errore lettura cache IndexedDB:', e);
    }
  }, []);

  // Motore di sincronizzazione
  const triggerSync = useCallback(async () => {
    if (syncingRef.current || !navigator.onLine) return;
    syncingRef.current = true;
    setIsSyncing(true);

    try {
      const res = await syncPendingSopralluoghi(supabase);
      if (res.success > 0) {
        // Ricarica dati remoti
        await fetchDataRef.current();
      }
    } catch (err) {
      console.error('[App] Errore sincronizzazione automatica:', err);
    } finally {
      syncingRef.current = false;
      setIsSyncing(false);
      const remaining = await getPendingSopralluoghi();
      setPendingCount(remaining.length);
    }
  }, []);

  // Fetch principale con sincronizzazione e caching
  const fetchData = useCallback(async () => {
    // 1. Inizializza istantaneamente da IndexedDB
    await loadLocalData();

    // 2. Se siamo offline, ci fermiamo qui
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsConnected(false);
      return;
    }

    try {
      // 1. Cantieri
      const { data: cData, error: cErr } = await supabase
        .from('cantieri')
        .select('*')
        .order('created_at', { ascending: false });

      if (cErr) throw cErr;

      setIsConnected(true);

      const mappedCantieri: Cantiere[] = (cData || []).map((item: any) => ({
        id: item.id,
        nome: item.denominazione || item.codice,
        sigla: item.sigla || '',
        indirizzo: item.indirizzo || 'Non specificato',
        committente: item.committente || 'N.D.',
        direttore_lavori: item.direttore_lavori || '',
        progettista: item.progettista || '',
        cse: item.cse || 'arch. Cavalleri Michele',
        imprese_ids: Array.isArray(item.imprese_ids) ? item.imprese_ids : undefined,
        stato: item.status === 'sospeso' ? 'sospeso' : item.status === 'completato' ? 'completato' : 'in_corso',
        created_at: item.created_at,
      }));
      setCantieri(mappedCantieri);
      await setCachedData(OFFLINE_KEYS.CANTIERI, mappedCantieri);

      // 2. Sopralluoghi
      const { data: sData, error: sErr } = await supabase
        .from('sopralluoghi')
        .select('*')
        .order('data', { ascending: false })
        .order('ora', { ascending: false });

      if (sErr) throw sErr;

      const mappedSopralluoghi: Sopralluogo[] = (sData || []).map((item: any) => ({
        id: item.id,
        cantiere_id: item.cantiere_id,
        tipo_verbale: item.tipo_verbale || 'CSE',
        data: item.data || new Date().toISOString().split('T')[0],
        ora: item.ora || '09:00',
        lavorazioni_in_corso: item.lavorazioni_in_corso || '',
        fasi_lavoro: item.fasi_lavoro || [],
        imprese_presenti: item.imprese_presenti || [],
        imprese_dettaglio: item.imprese_dettaglio || [],
        presenze: item.presenze || {},
        dispositivi_apprestamenti: item.dispositivi_apprestamenti || [],
        argomenti_discussi: item.argomenti_discussi || '',
        rilievi: item.rilievi || [],
        prescrizioni_lista: item.prescrizioni_lista || [],
        sospensione_lavori: item.sospensione_lavori || false,
        motivo_sospensione: item.motivo_sospensione || '',
        condizioni_meteo: item.condizioni_meteo || null,
        ordini_servizio: item.ordini_servizio || null,
        operai_totali: item.operai_totali ?? null,
        note_tecniche: item.note_tecniche || null,
      }));

      await setCachedData(OFFLINE_KEYS.SOPRALLUOGHI, mappedSopralluoghi);

      // Includi i verbali pending in cima alla lista
      const pendingList = await getPendingSopralluoghi();
      setPendingCount(pendingList.length);
      const pendingMapped = mapPendingToSopralluogo(pendingList);

      const allSopralluoghi = [...pendingMapped, ...mappedSopralluoghi];
      setSopralluoghi(allSopralluoghi);

      // 3. Imprese
      const { data: iData, error: iErr } = await supabase
        .from('imprese')
        .select('*')
        .order('ragione_sociale', { ascending: true });

      if (iErr) throw iErr;

      const mappedImprese: Impresa[] = (iData || []).map((item: any) => ({
        id: item.id,
        cantiere_id: item.cantiere_id,
        ragione_sociale: item.ragione_sociale,
        tipo: item.tipo || (item.ruolo === 'lavoratore_autonomo' ? 'lavoratore_autonomo' : 'impresa'),
        email: item.email || '',
        p_iva: item.p_iva || '',
        referente: item.referente_nome || item.referente || '',
        telefono: item.telefono || '',
        ruolo: item.ruolo || 'esecutrice',
      }));
      setImprese(mappedImprese);
      await setCachedData(OFFLINE_KEYS.IMPRESE, mappedImprese);

      // 4. Cache Impostazioni Studio
      const { data: stData } = await supabase
        .from('impostazioni_studio')
        .select('*')
        .eq('id', 'principale')
        .maybeSingle();

      if (stData) {
        const cachedSt = await getCachedData<any>(OFFLINE_KEYS.IMPOSTAZIONI_STUDIO);
        const mergedSt = {
          ...cachedSt,
          ...stData,
          logo_secondario_url: stData.logo_secondario_url ?? cachedSt?.logo_secondario_url ?? (typeof localStorage !== 'undefined' ? localStorage.getItem('cantierhub_logo_secondario_url') : null),
          spazio_dopo_logo_secondario_mm: stData.spazio_dopo_logo_secondario_mm ?? cachedSt?.spazio_dopo_logo_secondario_mm ?? (typeof localStorage !== 'undefined' && localStorage.getItem('cantierhub_spazio_dopo_logo_secondario_mm') ? Number(localStorage.getItem('cantierhub_spazio_dopo_logo_secondario_mm')) : null),
        };
        await setCachedData(OFFLINE_KEYS.IMPOSTAZIONI_STUDIO, mergedSt);
        const prof = [mergedSt.titolo_professionale, mergedSt.nome, mergedSt.cognome].filter(Boolean).join(' ');
        setStudioInfo({ studio: mergedSt.nome_studio || '', professionista: prof });
      }

      // Calcolo metriche
      const totalePrescrizioni = allSopralluoghi.reduce(
        (acc, s) => acc + (s.prescrizioni_lista?.length || 0), 0
      );

      setStats({
        cantieriAttivi: mappedCantieri.filter(c => c.stato === 'in_corso').length,
        sopralluoghiMese: allSopralluoghi.length,
        prescrizioniAperte: totalePrescrizioni,
      });

      // Se ci sono elementi pending e abbiamo linea, avvia la sincronizzazione automatica
      if (pendingList.length > 0 && !syncingRef.current) {
        triggerSync();
      }

    } catch (err) {
      console.error('[App] Errore connessione Supabase, utilizzo dati offline:', err);
      setIsConnected(false);
    }
  }, [loadLocalData, triggerSync]);

  useEffect(() => {
    fetchDataRef.current = fetchData;
  }, [fetchData]);

  // Listener eventi di rete window 'online' e 'offline' (solo con sessione autenticata)
  useEffect(() => {
    if (!session) return;

    fetchData();

    const handleOnline = () => {
      setIsOnline(true);
      fetchData();
    };

    const handleOffline = () => {
      setIsOnline(false);
      setIsConnected(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [session, fetchData]);

  const handleLogout = async () => {
    setIsModalCantiereOpen(false);
    setCantiereToEdit(null);
    setIsModalSopralluogoOpen(false);
    setSopralluogoToEdit(null);
    setSopralluogoForPdf(null);
    setIsSettingsModalOpen(false);
    setSelectedCantiereId(null);
    setActiveTab('cantieri');
    setCantieri([]);
    setSopralluoghi([]);
    setImprese([]);
    setIsConnected(false);
    await signOut();
  };

  const handleDeleteSopralluogo = async (id: string) => {
    if (!window.confirm('Eliminare questo verbale di sopralluogo e tutte le relative fotografie?')) return;

    // Se è un verbale pending in coda locale
    if (id.startsWith('pending_')) {
      await removePendingSopralluogo(id);
      await loadLocalData();
      return;
    }

    if (navigator.onLine) {
      // 1. Individua il verbale per estrarre tutti i file fotografici salvati nel bucket
      const verbale = sopralluoghi.find(s => s.id === id);
      const pathsToDelete: string[] = [];

      if (verbale?.rilievi) {
        for (const r of verbale.rilievi) {
          for (const url of (r.foto_urls || [])) {
            const storagePath = extractStoragePath(url, 'foto-sopralluoghi');
            if (storagePath) pathsToDelete.push(storagePath);
          }
        }
      }

      // 2. Rimuovi fisicamente i file dal bucket Supabase Storage
      if (pathsToDelete.length > 0) {
        try {
          console.log('[App] Eliminazione file da Storage foto-sopralluoghi:', pathsToDelete);
          const { error: remErr } = await supabase.storage
            .from('foto-sopralluoghi')
            .remove(pathsToDelete);
          if (remErr) {
            console.warn('[App] Avviso eliminazione foto da storage:', remErr.message);
          }
        } catch (storageErr) {
          console.warn('[App] Errore cancellazione file da storage:', storageErr);
        }
      }

      // 3. Elimina il record dal database
      const { error: dbErr } = await supabase.from('sopralluoghi').delete().eq('id', id);
      if (dbErr) {
        alert('Errore eliminazione verbale: ' + dbErr.message);
        return;
      }

      fetchData();
    } else {
      alert('Non è possibile eliminare verbali già sincronizzati nel cloud mentre sei offline.');
    }
  };

  const handleDeleteImpresa = async (id: string) => {
    if (!window.confirm("Eliminare quest'impresa dall'archivio?")) return;
    if (navigator.onLine) {
      await supabase.from('imprese').delete().eq('id', id);
      fetchData();
    } else {
      alert('Non è possibile eliminare anagrafiche imprese mentre sei offline.');
    }
  };

  const handleOpenSopralluoghiCantiere = (cantiereId: string) => {
    setSelectedCantiereId(cantiereId);
    setActiveTab('sopralluoghi');
  };

  const handleDuplicateAs = (source: Sopralluogo, targetTipo: TipoVerbale) => {
    const draftSopralluogo: Sopralluogo = {
      id: '', // Bozza: id vuoto per creare un NUOVO record distinto
      cantiere_id: source.cantiere_id,
      tipo_verbale: targetTipo,
      data: source.data,
      ora: source.ora,
      lavorazioni_in_corso: source.lavorazioni_in_corso,
      fasi_lavoro: source.fasi_lavoro ? JSON.parse(JSON.stringify(source.fasi_lavoro)) : [],
      imprese_presenti: source.imprese_presenti ? [...source.imprese_presenti] : [],
      imprese_dettaglio: source.imprese_dettaglio ? JSON.parse(JSON.stringify(source.imprese_dettaglio)) : [],
      presenze: source.presenze ? JSON.parse(JSON.stringify(source.presenze)) : undefined,
      dispositivi_apprestamenti: [],
      argomenti_discussi: '',
      rilievi: [{ id: crypto.randomUUID(), descrizione: '', foto_urls: [] }],
      prescrizioni_lista: [],
      sospensione_lavori: false,
      motivo_sospensione: null,
      condizioni_meteo: targetTipo === 'DL' ? (source.condizioni_meteo || 'Sereno - Cantiere regolarmente operativo') : null,
      ordini_servizio: null,
      operai_totali: targetTipo === 'DL' ? (source.operai_totali ?? undefined) : null,
      note_tecniche: null,
    };

    setInitialTipoVerbale(targetTipo);
    setSopralluogoToEdit(draftSopralluogo);
    setIsModalSopralluogoOpen(true);
  };

  // 1. Schermata di caricamento verifica sessione
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100">
        <div className="flex flex-col items-center gap-4 p-8 rounded-2xl bg-slate-900/60 border border-slate-800/80 backdrop-blur shadow-2xl">
          <img
            src="/cantierhub-app-icon.svg"
            alt="CantierHub"
            className="w-14 h-14 rounded-2xl shadow-lg animate-pulse bg-[#0D2235]"
          />
          <div className="text-center">
            <p className="text-sm font-bold tracking-wide text-slate-100">
              cantier<span className="text-[#E66E22]">HUB</span>
            </p>
            <p className="text-xs text-slate-400 mt-0.5">Verifica sessione di sicurezza…</p>
          </div>
        </div>
      </div>
    );
  }

  // 2. Schermata di impostazione nuova password (da link email Supabase)
  if (isPasswordRecovery) {
    return <LoginPage recoveryMode />;
  }

  // 3. Schermata di login
  if (!session) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white transition-colors duration-200">
      <Navbar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (tab !== 'sopralluoghi') setSelectedCantiereId(null);
          setActiveTab(tab);
        }}
        isConnected={isConnected}
        isOnline={isOnline}
        pendingCount={pendingCount}
        isSyncing={isSyncing}
        onSync={triggerSync}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
        userEmail={user?.email}
        onSignOut={handleLogout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* 1. Scheda Cantieri Attivi (ordinata per ultimo sopralluogo) */}
        {activeTab === 'cantieri' && (
          <Dashboard
            stats={stats}
            cantieri={cantieri}
            sopralluoghi={sopralluoghi}
            onNewCantiere={() => {
              setCantiereToEdit(null);
              setIsModalCantiereOpen(true);
            }}
            onEditCantiere={(cantiere) => {
              setCantiereToEdit(cantiere);
              setIsModalCantiereOpen(true);
            }}
            onSelectCantiere={handleOpenSopralluoghiCantiere}
          />
        )}

        {/* 2. Scheda Sopralluoghi */}
        {activeTab === 'sopralluoghi' && (
          <SopralluoghiView
            sopralluoghi={sopralluoghi}
            cantieri={cantieri}
            selectedCantiereId={selectedCantiereId}
            pendingCount={pendingCount}
            isOnline={isOnline}
            isSyncing={isSyncing}
            onSync={triggerSync}
            onSelectCantiereFilter={(id) => setSelectedCantiereId(id)}
            onNewSopralluogo={() => {
              setInitialTipoVerbale('CSE');
              setSopralluogoToEdit(null);
              setIsModalSopralluogoOpen(true);
            }}
            onEditSopralluogo={(sopr) => {
              setInitialTipoVerbale(sopr.tipo_verbale || 'CSE');
              setSopralluogoToEdit(sopr);
              setIsModalSopralluogoOpen(true);
            }}
            onPrintSopralluogo={(sopr) => {
              setSopralluogoForPdf(sopr);
            }}
            onDeleteSopralluogo={handleDeleteSopralluogo}
            onDuplicateAs={handleDuplicateAs}
          />
        )}

        {/* 3. Scheda Imprese */}
        {activeTab === 'imprese' && (
          <ImpreseView
            imprese={imprese}
            cantieri={cantieri}
            sopralluoghi={sopralluoghi}
            onOpenSopralluoghiCantiere={handleOpenSopralluoghiCantiere}
            onEditSopralluogo={(sopr) => {
              setInitialTipoVerbale(sopr.tipo_verbale || 'CSE');
              setSopralluogoToEdit(sopr);
              setIsModalSopralluogoOpen(true);
            }}
            onPrintSopralluogo={(sopr) => {
              setSopralluogoForPdf(sopr);
            }}
            onDeleteImpresa={handleDeleteImpresa}
            onRefresh={fetchData}
          />
        )}
      </main>

      {/* Modale Cantiere (Nuovo / Modifica) */}
      <ModalCantiere
        isOpen={isModalCantiereOpen}
        onClose={() => {
          setIsModalCantiereOpen(false);
          setCantiereToEdit(null);
        }}
        onSuccess={fetchData}
        cantiereToEdit={cantiereToEdit}
      />

      {/* Modale Sopralluogo */}
      <ModalSopralluogo
        isOpen={isModalSopralluogoOpen}
        onClose={() => {
          setIsModalSopralluogoOpen(false);
          setSopralluogoToEdit(null);
        }}
        cantieri={cantieri}
        imprese={imprese}
        sopralluoghi={sopralluoghi}
        initialCantiereId={selectedCantiereId || undefined}
        initialTipoVerbale={initialTipoVerbale}
        sopralluogoToEdit={sopralluogoToEdit}
        onSuccess={fetchData}
      />

      {/* Modale PDF con Esportazione Diretta */}
      {sopralluogoForPdf && (
        <VerbalePdfModal
          isOpen={Boolean(sopralluogoForPdf)}
          onClose={() => setSopralluogoForPdf(null)}
          sopralluogo={sopralluogoForPdf}
          cantiere={cantieri.find(c => c.id === sopralluogoForPdf.cantiere_id)}
          onOpenSettings={() => setIsSettingsModalOpen(true)}
        />
      )}

      {/* Modale Impostazioni Studio & Cloud */}
      <ModalImpostazioniStudio
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        onSuccess={fetchData}
      />

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 py-4 text-center text-xs text-slate-500 dark:text-slate-400 mt-12 print:hidden">
        CantierHub &bull; {studioInfo.professionista || studioInfo.studio || 'Studio Tecnico Professionale'} &bull; Hub di Gestione Cantiere (CSE &bull; DL &bull; Rilievi) &bull; Offline-First Engine
      </footer>
    </div>
  );
};

export default App;
