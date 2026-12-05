import React, { useState, useEffect } from 'react';
import { 
  X, 
  Settings, 
  Building2, 
  Image as ImageIcon, 
  Sliders, 
  Cloud, 
  Upload, 
  Trash2, 
  Loader2, 
  Save, 
  CheckCircle,
  MoveVertical,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  LogOut,
  FolderTree,
  Palette
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { getCachedData, setCachedData, OFFLINE_KEYS, type ImpostazioniStudioCache } from '../lib/offlineStore';
import { GoogleDriveService, DropboxService, DEFAULT_GOOGLE_CLIENT_ID } from '../services/cloudStorage';
import { useTheme } from '../context/ThemeContext';
import { ThemePalettePicker } from './ThemePalettePicker';
import { SS_REOPEN_COOLORS_KEY } from '../lib/themePalettes';

interface ModalImpostazioniStudioProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

type TabKey = 'anagrafica' | 'aspetto' | 'loghi' | 'timbro' | 'cloud';

export const ModalImpostazioniStudio: React.FC<ModalImpostazioniStudioProps> = ({
  isOpen,
  onClose,
  onSuccess
}) => {
  const { themeMode, paletteId, customPalette } = useTheme();
  const [activeTab, setActiveTab] = useState<TabKey>(() => {
    try {
      if (sessionStorage.getItem(SS_REOPEN_COOLORS_KEY) === 'settings_aspetto') {
        sessionStorage.removeItem(SS_REOPEN_COOLORS_KEY);
        return 'aspetto';
      }
    } catch {}
    return 'anagrafica';
  });
  const [saving, setSaving] = useState(false);
  const [uploadingLogo1, setUploadingLogo1] = useState(false);
  const [uploadingLogo2, setUploadingLogo2] = useState(false);
  const [uploadingTimbro, setUploadingTimbro] = useState(false);
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  // 1. Dati Anagrafici Studio / Professionista
  const [nomeStudio, setNomeStudio] = useState('');
  const [titoloProfessionale, setTitoloProfessionale] = useState('arch.');
  const [nome, setNome] = useState('Michele');
  const [cognome, setCognome] = useState('Cavalleri');
  const [codiceFiscale, setCodiceFiscale] = useState('');
  const [partitaIva, setPartitaIva] = useState('');
  const [emailStudio, setEmailStudio] = useState('');
  const [indirizzoStudio, setIndirizzoStudio] = useState('');
  const [telefonoStudio, setTelefonoStudio] = useState('');

  // 2. Loghi & Spaziature
  const [logoStudio, setLogoStudio] = useState<string | null>(null);
  const [spazioDopoLogoMm, setSpazioDopoLogoMm] = useState<number>(15);
  const [logoSecondarioUrl, setLogoSecondarioUrl] = useState<string | null>(null);
  const [spazioDopoLogoSecondarioMm, setSpazioDopoLogoSecondarioMm] = useState<number>(10);

  // 3. Timbro & Margini PDF
  const [timbroFirma, setTimbroFirma] = useState<string | null>(null);
  const [timbroHeightCm, setTimbroHeightCm] = useState<number>(4.0);
  const [timbroMarginMm, setTimbroMarginMm] = useState<number>(-8);
  const [marginTopMm, setMarginTopMm] = useState<number>(10);
  const [marginBottomMm, setMarginBottomMm] = useState<number>(15);
  const [marginLateralMm, setMarginLateralMm] = useState<number>(10);
  const [fotoHeightCm, setFotoHeightCm] = useState<number>(5.0);

  // 4. Cloud Storage
  const [cloudProvider, setCloudProvider] = useState<'google_drive' | 'dropbox' | null>('google_drive');
  const [cloudFolder, setCloudFolder] = useState<string>('CantierHUB');
  const [googleClientId, setGoogleClientId] = useState<string>(DEFAULT_GOOGLE_CLIENT_ID);
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(null);
  const [googleUserEmail, setGoogleUserEmail] = useState<string | null>(null);
  const [dropboxAccessToken, setDropboxAccessToken] = useState<string>('');
  const [dropboxUserEmail, setDropboxUserEmail] = useState<string | null>(null);

  const [connectingGoogle, setConnectingGoogle] = useState(false);
  const [connectingDropbox, setConnectingDropbox] = useState(false);
  const [cloudStatusMsg, setCloudStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const applyValues = (d: Partial<ImpostazioniStudioCache>) => {
    if (d.nome_studio !== undefined) setNomeStudio(d.nome_studio || '');
    if (d.titolo_professionale !== undefined) setTitoloProfessionale(d.titolo_professionale || 'arch.');
    if (d.nome !== undefined) setNome(d.nome || '');
    if (d.cognome !== undefined) setCognome(d.cognome || '');
    if (d.codice_fiscale !== undefined) setCodiceFiscale(d.codice_fiscale || '');
    if (d.partita_iva !== undefined) setPartitaIva(d.partita_iva || '');
    if (d.email !== undefined) setEmailStudio(d.email || '');
    if (d.indirizzo_studio !== undefined) setIndirizzoStudio(d.indirizzo_studio || '');
    if (d.telefono !== undefined) setTelefonoStudio(d.telefono || '');

    if (d.logo_url) setLogoStudio(d.logo_url);
    if (d.spazio_dopo_logo_mm !== undefined && d.spazio_dopo_logo_mm !== null) setSpazioDopoLogoMm(Number(d.spazio_dopo_logo_mm));
    if (d.logo_secondario_url) setLogoSecondarioUrl(d.logo_secondario_url);
    if (d.spazio_dopo_logo_secondario_mm !== undefined && d.spazio_dopo_logo_secondario_mm !== null) setSpazioDopoLogoSecondarioMm(Number(d.spazio_dopo_logo_secondario_mm));

    if (d.timbro_url) setTimbroFirma(d.timbro_url);
    if (d.timbro_height_cm !== undefined && d.timbro_height_cm !== null) setTimbroHeightCm(Number(d.timbro_height_cm));
    if (d.timbro_margin_mm !== undefined && d.timbro_margin_mm !== null) setTimbroMarginMm(Number(d.timbro_margin_mm));

    if (d.margin_top_mm !== undefined && d.margin_top_mm !== null) setMarginTopMm(Number(d.margin_top_mm));
    if (d.margin_bottom_mm !== undefined && d.margin_bottom_mm !== null) setMarginBottomMm(Number(d.margin_bottom_mm));
    if (d.margin_lateral_mm !== undefined && d.margin_lateral_mm !== null) setMarginLateralMm(Number(d.margin_lateral_mm));
    if (d.foto_height_cm !== undefined && d.foto_height_cm !== null) setFotoHeightCm(Number(d.foto_height_cm));

    if (d.cloud_provider !== undefined) setCloudProvider(d.cloud_provider || 'google_drive');
    if (d.cloud_folder !== undefined) setCloudFolder(d.cloud_folder || 'CantierHUB');
    if (d.google_client_id !== undefined) setGoogleClientId(d.google_client_id || DEFAULT_GOOGLE_CLIENT_ID);
    if (d.google_access_token) setGoogleAccessToken(d.google_access_token);
    if (d.google_user_email) setGoogleUserEmail(d.google_user_email);
    if (d.dropbox_access_token) setDropboxAccessToken(d.dropbox_access_token);
    if (d.dropbox_user_email) setDropboxUserEmail(d.dropbox_user_email);
  };

  // Caricamento impostazioni iniziali
  useEffect(() => {
    if (!isOpen) return;

    const loadSettings = async () => {
      // 1. Carica prima da cache IndexedDB / localStorage
      const cached = await getCachedData<ImpostazioniStudioCache>(OFFLINE_KEYS.IMPOSTAZIONI_STUDIO);
      if (cached) {
        applyValues(cached);
      }

      // 2. Se online, carica da Supabase per assicurare sincronizzazione cloud
      if (typeof navigator !== 'undefined' && navigator.onLine) {
        try {
          const { data, error } = await supabase
            .from('impostazioni_studio')
            .select('*')
            .eq('id', 'principale')
            .maybeSingle();

          if (!error && data) {
            const merged = { ...cached, ...data };
            applyValues(merged);
            await setCachedData(OFFLINE_KEYS.IMPOSTAZIONI_STUDIO, merged);
          }
        } catch (err) {
          console.warn('Errore recupero impostazioni studio:', err);
        }
      }
    };

    loadSettings();
  }, [isOpen]);

  // Upload Logo 1 (Principale)
  const handleUploadLogo1 = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingLogo1(true);
    try {
      const ext = file.name.split('.').pop() || 'svg';
      const path = `studio/logo_studio_${Date.now()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from('foto-sopralluoghi')
        .upload(path, file, { contentType: file.type || 'image/svg+xml', upsert: true });

      if (upErr) throw upErr;

      const { data } = supabase.storage.from('foto-sopralluoghi').getPublicUrl(path);
      setLogoStudio(data.publicUrl);
    } catch (err: any) {
      alert('Errore caricamento logo 1: ' + err.message);
    } finally {
      setUploadingLogo1(false);
    }
  };

  // Upload Logo 2 (Pagine successive)
  const handleUploadLogo2 = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingLogo2(true);
    try {
      const ext = file.name.split('.').pop() || 'svg';
      const path = `studio/logo_secondario_${Date.now()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from('foto-sopralluoghi')
        .upload(path, file, { contentType: file.type || 'image/svg+xml', upsert: true });

      if (upErr) throw upErr;

      const { data } = supabase.storage.from('foto-sopralluoghi').getPublicUrl(path);
      setLogoSecondarioUrl(data.publicUrl);
    } catch (err: any) {
      alert('Errore caricamento logo 2: ' + err.message);
    } finally {
      setUploadingLogo2(false);
    }
  };

  // Upload Timbro
  const handleUploadTimbro = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingTimbro(true);
    try {
      const path = `studio/timbro_firma_${Date.now()}.png`;

      const { error: upErr } = await supabase.storage
        .from('foto-sopralluoghi')
        .upload(path, file, { contentType: 'image/png', upsert: true });

      if (upErr) throw upErr;

      const { data } = supabase.storage.from('foto-sopralluoghi').getPublicUrl(path);
      setTimbroFirma(data.publicUrl);
    } catch (err: any) {
      alert('Errore caricamento timbro: ' + err.message);
    } finally {
      setUploadingTimbro(false);
    }
  };

  // Connessione Google Drive
  const handleConnectGoogle = async () => {
    const effectiveClientId = googleClientId.trim() || DEFAULT_GOOGLE_CLIENT_ID;
    setConnectingGoogle(true);
    setCloudStatusMsg(null);
    try {
      const token = await GoogleDriveService.requestToken(effectiveClientId);
      const email = await GoogleDriveService.getUserEmail(token);
      setGoogleAccessToken(token);
      setGoogleUserEmail(email);
      setGoogleClientId(effectiveClientId);
      setCloudStatusMsg({ type: 'success', text: `Google Drive collegato con successo come: ${email}` });
    } catch (err: any) {
      setCloudStatusMsg({ type: 'error', text: err.message || 'Errore durante la connessione a Google Drive.' });
    } finally {
      setConnectingGoogle(false);
    }
  };

  const handleDisconnectGoogle = () => {
    setGoogleAccessToken(null);
    setGoogleUserEmail(null);
    setCloudStatusMsg({ type: 'success', text: 'Google Drive scollegato.' });
  };

  // Connessione Dropbox
  const handleConnectDropbox = async () => {
    setConnectingDropbox(true);
    setCloudStatusMsg(null);
    try {
      const res = await DropboxService.requestAuth();
      setDropboxAccessToken(res.token);
      setDropboxUserEmail(res.email || res.name);
      setCloudStatusMsg({ type: 'success', text: `Dropbox collegato con successo: ${res.name} (${res.email})` });
    } catch (err: any) {
      setCloudStatusMsg({ type: 'error', text: err.message || 'Errore durante la connessione a Dropbox.' });
    } finally {
      setConnectingDropbox(false);
    }
  };

  const handleDisconnectDropbox = () => {
    setDropboxAccessToken('');
    setDropboxUserEmail(null);
    setCloudStatusMsg({ type: 'success', text: 'Dropbox scollegato.' });
  };

  // Salvataggio globale delle impostazioni dello studio
  const handleSave = async () => {
    setSaving(true);
    const updatedSettings: ImpostazioniStudioCache = {
      id: 'principale',
      nome_studio: nomeStudio.trim() || null,
      titolo_professionale: titoloProfessionale.trim() || null,
      nome: nome.trim() || null,
      cognome: cognome.trim() || null,
      codice_fiscale: codiceFiscale.trim() || null,
      partita_iva: partitaIva.trim() || null,
      email: emailStudio.trim() || null,
      indirizzo_studio: indirizzoStudio.trim() || null,
      telefono: telefonoStudio.trim() || null,

      logo_url: logoStudio,
      spazio_dopo_logo_mm: spazioDopoLogoMm,
      logo_secondario_url: logoSecondarioUrl,
      spazio_dopo_logo_secondario_mm: spazioDopoLogoSecondarioMm,

      timbro_url: timbroFirma,
      timbro_height_cm: timbroHeightCm,
      timbro_margin_mm: timbroMarginMm,

      margin_top_mm: marginTopMm,
      margin_bottom_mm: marginBottomMm,
      margin_lateral_mm: marginLateralMm,
      foto_height_cm: fotoHeightCm,

      cloud_provider: cloudProvider,
      cloud_folder: cloudFolder.trim() || 'CantierHUB',
      google_client_id: googleClientId.trim() || null,
      google_access_token: googleAccessToken,
      google_user_email: googleUserEmail,
      dropbox_access_token: dropboxAccessToken.trim() || null,
      dropbox_user_email: dropboxUserEmail,
      theme_mode: themeMode,
      theme_palette: paletteId,
      theme_custom_palette: customPalette,
      updated_at: new Date().toISOString()
    };

    // 1. Salva subito in localStorage e IndexedDB
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('cantierhub_impostazioni_studio', JSON.stringify(updatedSettings));
        if (logoStudio) localStorage.setItem('cantierhub_logo_url', logoStudio);
        if (logoSecondarioUrl) localStorage.setItem('cantierhub_logo_secondario_url', logoSecondarioUrl);
      }
      await setCachedData(OFFLINE_KEYS.IMPOSTAZIONI_STUDIO, updatedSettings);
    } catch (localErr) {
      console.warn('Errore salvataggio cache locale:', localErr);
    }

    // 2. Salva su Supabase (esclude le preferenze tema/palette che restano locali per singolo dispositivo)
    try {
      const {
        theme_mode: _tm,
        theme_palette: _tp,
        theme_custom_palette: _tcp,
        ...remotePayload
      } = updatedSettings;
      const { error } = await supabase.from('impostazioni_studio').upsert(remotePayload);
      if (error) {
        console.warn('Avviso sincronizzazione Supabase (colonne remote da allineare):', error.message);
      }
    } catch (cloudErr) {
      console.warn('Errore rete Supabase:', cloudErr);
    } finally {
      setSaving(false);
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 2500);
      if (onSuccess) onSuccess();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-[10000] overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl my-auto text-xs flex flex-col max-h-[92vh]">
        
        {/* Header Modale */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50/80 dark:bg-slate-950/60 shrink-0">
          <div className="flex items-center gap-2.5 text-blue-600 dark:text-blue-400">
            <div className="p-2 bg-blue-600/12 border border-blue-600/25 rounded-xl">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Impostazioni Studio & Personalizzazione</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Dati anagrafici, palette colori, intestazioni PDF, timbro e archivio Cloud</p>
            </div>
          </div>
          <button 
            type="button" 
            onClick={onClose} 
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab di Navigazione Interna */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 px-3 pt-2 gap-1.5 shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('anagrafica')}
            className={`px-3 py-2 rounded-t-lg font-semibold flex items-center gap-1.5 transition cursor-pointer text-xs border-b-2 whitespace-nowrap ${
              activeTab === 'anagrafica'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-900/80'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Dati Studio</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('aspetto')}
            className={`px-3 py-2 rounded-t-lg font-semibold flex items-center gap-1.5 transition cursor-pointer text-xs border-b-2 whitespace-nowrap ${
              activeTab === 'aspetto'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-900/80'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Aspetto & Colori</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('loghi')}
            className={`px-3 py-2 rounded-t-lg font-semibold flex items-center gap-1.5 transition cursor-pointer text-xs border-b-2 whitespace-nowrap ${
              activeTab === 'loghi'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-900/80'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Intestazioni & Loghi</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('timbro')}
            className={`px-3 py-2 rounded-t-lg font-semibold flex items-center gap-1.5 transition cursor-pointer text-xs border-b-2 whitespace-nowrap ${
              activeTab === 'timbro'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-900/80'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Timbro & Margini</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('cloud')}
            className={`px-3 py-2 rounded-t-lg font-semibold flex items-center gap-1.5 transition cursor-pointer text-xs border-b-2 whitespace-nowrap ${
              activeTab === 'cloud'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-900/80'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>Cloud Storage</span>
          </button>
        </div>

        {/* Contenuto Tab */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          
          {/* TAB 1: DATI ANAGRAFICI STUDIO */}
          {activeTab === 'anagrafica' && (
            <div className="space-y-3.5">
              <div className="p-3 bg-blue-600/10 border border-blue-600/20 rounded-xl text-slate-700 dark:text-slate-300">
                <span className="font-bold text-blue-700 dark:text-blue-400 block mb-0.5 text-xs">Personalizzazione Professionale</span>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  I dati inseriti identificano il professionista e lo studio. Verranno utilizzati per personalizzare l'applicazione e gli atti ufficiali.
                </p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Denominazione Studio Professionale</label>
                <input
                  type="text"
                  placeholder="es. Studio Tecnico Architettura & Ingegneria"
                  value={nomeStudio}
                  onChange={(e) => setNomeStudio(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">Titolo Professionale</label>
                  <select
                    value={titoloProfessionale}
                    onChange={(e) => setTitoloProfessionale(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 text-slate-900 dark:text-white"
                  >
                    <option value="arch.">arch.</option>
                    <option value="ing.">ing.</option>
                    <option value="geom.">geom.</option>
                    <option value="per. ind.">per. ind.</option>
                    <option value="dott. arch.">dott. arch.</option>
                    <option value="dott. ing.">dott. ing.</option>
                    <option value="tecnico">tecnico</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">Nome</label>
                  <input
                    type="text"
                    placeholder="Nome"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">Cognome</label>
                  <input
                    type="text"
                    placeholder="Cognome"
                    value={cognome}
                    onChange={(e) => setCognome(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">Codice Fiscale</label>
                  <input
                    type="text"
                    placeholder="es. CVLMHL..."
                    value={codiceFiscale}
                    onChange={(e) => setCodiceFiscale(e.target.value.toUpperCase())}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">Partita IVA</label>
                  <input
                    type="text"
                    placeholder="es. 01234567890"
                    value={partitaIva}
                    onChange={(e) => setPartitaIva(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">Email Ufficiale / PEC</label>
                  <input
                    type="email"
                    placeholder="studio@dominio.it"
                    value={emailStudio}
                    onChange={(e) => setEmailStudio(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">Telefono / Cellulare</label>
                  <input
                    type="text"
                    placeholder="+39 333 ..."
                    value={telefonoStudio}
                    onChange={(e) => setTelefonoStudio(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1">Indirizzo Sede Studio</label>
                <input
                  type="text"
                  placeholder="es. Via Garibaldi 10, 20100 Milano"
                  value={indirizzoStudio}
                  onChange={(e) => setIndirizzoStudio(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          )}

          {/* TAB 2: ASPETTO & PALETTE COLORI (5 COLORI COOLORS + CHIARO/SCURO) */}
          {activeTab === 'aspetto' && (
            <div className="space-y-4">
              <div className="p-3 bg-blue-600/10 border border-blue-600/20 rounded-xl text-slate-700 dark:text-slate-300">
                <span className="font-bold text-blue-700 dark:text-blue-400 block mb-0.5 text-xs">
                  Tema Grafico &amp; Palette 5 Colori (Stile Coolors.co)
                </span>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  Personalizza l'aspetto di CantierHub scegliendo tra le 3 palette coordinate a ProformAPP oppure creando la tua palette a 5 colori. I verbali A4 in stampa/PDF restano sempre su fondo bianco puro.
                </p>
              </div>
              <ThemePalettePicker mode="panel" />
            </div>
          )}

          {/* TAB 3: LOGHI & INTESTAZIONI PDF */}
          {activeTab === 'loghi' && (
            <div className="space-y-5">
              
              {/* LOGO 1: PRIMA PAGINA */}
              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white text-xs flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-400 font-bold flex items-center justify-center text-[10px]">1</span>
                      <span>Logo Principale (Pagina 1)</span>
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Intestazione completa visualizzata sul primo foglio del verbale</p>
                  </div>
                  <label className="px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold rounded-lg border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 cursor-pointer transition text-xs shrink-0">
                    {uploadingLogo1 ? <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600 dark:text-amber-400" /> : <Upload className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />}
                    <span>{logoStudio ? 'Sostituisci' : 'Carica File'}</span>
                    <input 
                      type="file" 
                      accept=".svg,image/svg+xml,image/png,image/jpeg,image/webp" 
                      onChange={handleUploadLogo1}
                      disabled={uploadingLogo1}
                      className="hidden" 
                    />
                  </label>
                </div>

                {logoStudio ? (
                  <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800/80">
                    <div className="p-3 bg-[#ffffff] rounded-lg flex items-center justify-center max-h-24 overflow-hidden border border-slate-300 relative group">
                      <img src={logoStudio} alt="Logo 1 Preview" className="max-h-20 max-w-full object-contain" />
                      <button
                        type="button"
                        onClick={() => setLogoStudio(null)}
                        className="absolute top-2 right-2 p-1.5 bg-rose-600/90 hover:bg-rose-600 text-white rounded-md transition shadow cursor-pointer opacity-0 group-hover:opacity-100"
                        title="Rimuovi logo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
                      <span className="text-slate-600 dark:text-slate-400 text-xs font-semibold">Spazio dopo il Logo 1:</span>
                      <input
                        type="number"
                        min="0"
                        max="50"
                        value={spazioDopoLogoMm}
                        onChange={(e) => setSpazioDopoLogoMm(Math.max(0, parseInt(e.target.value, 10) || 0))}
                        className="w-14 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-center text-slate-900 dark:text-white font-mono text-xs"
                      />
                      <span className="text-slate-500 font-mono text-xs">mm</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-500 italic text-[11px]">Nessun logo caricato per la prima pagina.</p>
                )}
              </div>

              {/* LOGO 2: PAGINE SUCCESSIVE */}
              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white text-xs flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-700 dark:text-blue-400 font-bold flex items-center justify-center text-[10px]">2</span>
                      <span>Logo Secondario (Pagine successive &gt; 1)</span>
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Intestazione alleggerita visualizzata dal foglio 2 in poi</p>
                  </div>
                  <label className="px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold rounded-lg border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 cursor-pointer transition text-xs shrink-0">
                    {uploadingLogo2 ? <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 dark:text-blue-400" /> : <Upload className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />}
                    <span>{logoSecondarioUrl ? 'Sostituisci' : 'Carica File'}</span>
                    <input 
                      type="file" 
                      accept=".svg,image/svg+xml,image/png,image/jpeg,image/webp" 
                      onChange={handleUploadLogo2}
                      disabled={uploadingLogo2}
                      className="hidden" 
                    />
                  </label>
                </div>

                {logoSecondarioUrl ? (
                  <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800/80">
                    <div className="p-3 bg-[#ffffff] rounded-lg flex items-center justify-center max-h-24 overflow-hidden border border-slate-300 relative group">
                      <img src={logoSecondarioUrl} alt="Logo 2 Preview" className="max-h-20 max-w-full object-contain" />
                      <button
                        type="button"
                        onClick={() => setLogoSecondarioUrl(null)}
                        className="absolute top-2 right-2 p-1.5 bg-rose-600/90 hover:bg-rose-600 text-white rounded-md transition shadow cursor-pointer opacity-0 group-hover:opacity-100"
                        title="Rimuovi logo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
                      <span className="text-slate-600 dark:text-slate-400 text-xs font-semibold">Spazio dopo il Logo 2:</span>
                      <input
                        type="number"
                        min="0"
                        max="50"
                        value={spazioDopoLogoSecondarioMm}
                        onChange={(e) => setSpazioDopoLogoSecondarioMm(Math.max(0, parseInt(e.target.value, 10) || 0))}
                        className="w-14 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-center text-slate-900 dark:text-white font-mono text-xs"
                      />
                      <span className="text-slate-500 font-mono text-xs">mm</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-500 italic text-[11px]">Nessun logo secondario impostato (le pagine successive partiranno senza fascia intestazione).</p>
                )}
              </div>

            </div>
          )}

          {/* TAB 4: TIMBRO & MARGINI PDF */}
          {activeTab === 'timbro' && (
            <div className="space-y-5">
              
              {/* TIMBRO & FIRMA */}
              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white text-xs">Timbro Professionale e Firma Digitale</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Immagine PNG con sfondo trasparente per la chiusura del verbale</p>
                  </div>
                  <label className="px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold rounded-lg border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 cursor-pointer transition text-xs shrink-0">
                    {uploadingTimbro ? <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600 dark:text-emerald-400" /> : <Upload className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
                    <span>{timbroFirma ? 'Sostituisci Timbro' : 'Carica PNG'}</span>
                    <input 
                      type="file" 
                      accept="image/png,image/webp" 
                      onChange={handleUploadTimbro}
                      disabled={uploadingTimbro}
                      className="hidden" 
                    />
                  </label>
                </div>

                {timbroFirma ? (
                  <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800/80">
                    <div className="p-3 bg-[#ffffff] rounded-lg flex items-center justify-center max-h-28 overflow-hidden border border-slate-300 relative group">
                      <img src={timbroFirma} alt="Timbro Preview" style={{ height: `${timbroHeightCm}cm` }} className="max-w-full object-contain" />
                      <button
                        type="button"
                        onClick={() => setTimbroFirma(null)}
                        className="absolute top-2 right-2 p-1.5 bg-rose-600/90 hover:bg-rose-600 text-white rounded-md transition shadow cursor-pointer opacity-0 group-hover:opacity-100"
                        title="Rimuovi timbro"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-slate-700 dark:text-slate-300 pt-1">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-600 dark:text-slate-400 text-xs">Altezza Timbro:</span>
                        <select
                          value={timbroHeightCm}
                          onChange={(e) => setTimbroHeightCm(parseFloat(e.target.value))}
                          className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold text-xs px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700"
                        >
                          <option value="3">3 cm</option>
                          <option value="4">4 cm</option>
                          <option value="5">5 cm</option>
                          <option value="6">6 cm</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        <MoveVertical className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        <span className="text-slate-600 dark:text-slate-400 text-xs">Offset Firma:</span>
                        <input
                          type="range"
                          min="-25"
                          max="15"
                          step="1"
                          value={timbroMarginMm}
                          onChange={(e) => setTimbroMarginMm(parseInt(e.target.value, 10))}
                          className="w-16 accent-blue-600 cursor-pointer"
                        />
                        <span className="font-mono text-slate-900 dark:text-white text-xs">{timbroMarginMm} mm</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-500 italic text-[11px]">Nessun timbro caricato (verrà stampata la sola riga per firma manuale).</p>
                )}
              </div>

              {/* MARGINI PREDEFINITI A4 */}
              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <h4 className="font-bold text-slate-900 dark:text-white text-xs">Margini Predefiniti Fogli A4 (in mm)</h4>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 mb-1">Superiore</label>
                    <input
                      type="number"
                      min="0"
                      max="30"
                      value={marginTopMm}
                      onChange={(e) => setMarginTopMm(Math.max(0, parseInt(e.target.value, 10) || 0))}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-center text-slate-900 dark:text-white font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 mb-1">Inferiore</label>
                    <input
                      type="number"
                      min="0"
                      max="35"
                      value={marginBottomMm}
                      onChange={(e) => setMarginBottomMm(Math.max(0, parseInt(e.target.value, 10) || 0))}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-center text-slate-900 dark:text-white font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 mb-1">Laterali</label>
                    <input
                      type="number"
                      min="0"
                      max="30"
                      value={marginLateralMm}
                      onChange={(e) => setMarginLateralMm(Math.max(0, parseInt(e.target.value, 10) || 0))}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-center text-slate-900 dark:text-white font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-slate-200 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-400 text-xs">Altezza foto nei rilievi fotografici:</span>
                  <select
                    value={fotoHeightCm}
                    onChange={(e) => setFotoHeightCm(parseFloat(e.target.value))}
                    className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold text-xs px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700"
                  >
                    <option value="4">4 cm</option>
                    <option value="5">5 cm</option>
                    <option value="6">6 cm</option>
                  </select>
                </div>
              </div>

            </div>
          )}

          {/* TAB 5: ARCHIVIAZIONE CLOUD (DRIVE / DROPBOX) */}
          {activeTab === 'cloud' && (
            <div className="space-y-4">
              {/* Notifica di stato Cloud */}
              {cloudStatusMsg && (
                <div
                  className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                    cloudStatusMsg.type === 'success'
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                      : 'bg-rose-500/15 border-rose-500/30 text-rose-800 dark:text-rose-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {cloudStatusMsg.type === 'success' ? (
                      <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    )}
                    <span>{cloudStatusMsg.text}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCloudStatusMsg(null)}
                    className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white ml-2 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Box Introduttivo */}
              <div className="p-3.5 bg-blue-600/10 border border-blue-600/20 rounded-xl text-slate-700 dark:text-slate-300">
                <span className="font-bold text-blue-700 dark:text-blue-400 block mb-0.5 text-xs">
                  Sincronizzazione Diretta Cloud dei Verbali
                </span>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  I verbali emessi verranno archiviati in formato PDF nel tuo spazio Cloud personale,
                  organizzati per anno, cantiere e ruolo, con controllo automatico di sovrascrittura.
                </p>
              </div>

              {/* Scelta Provider */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5 text-xs">Piattaforma Cloud Preferita</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setCloudProvider('google_drive')}
                    className={`p-3 rounded-xl border flex items-center gap-2.5 transition cursor-pointer text-left ${
                      cloudProvider === 'google_drive'
                        ? 'border-blue-600 bg-blue-600/10 text-slate-900 dark:text-white shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-blue-500/20 border border-blue-500/30 flex items-center justify-center font-bold text-blue-700 dark:text-blue-400">
                      G
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold block text-xs">Google Drive</span>
                        {googleAccessToken && (
                          <span className="w-2 h-2 rounded-full bg-emerald-500" title="Collegato" />
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500">Workspace / Gmail</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCloudProvider('dropbox')}
                    className={`p-3 rounded-xl border flex items-center gap-2.5 transition cursor-pointer text-left ${
                      cloudProvider === 'dropbox'
                        ? 'border-blue-600 bg-blue-600/10 text-slate-900 dark:text-white shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center font-bold text-indigo-700 dark:text-indigo-400">
                      D
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold block text-xs">Dropbox</span>
                        {dropboxUserEmail && (
                          <span className="w-2 h-2 rounded-full bg-emerald-500" title="Collegato" />
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500">Cartella app dedicata</span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Cartella Radice */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1 text-xs">Nome Cartella Principale</label>
                <input
                  type="text"
                  placeholder="es. CantierHUB"
                  value={cloudFolder}
                  onChange={(e) => setCloudFolder(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:border-blue-600"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Cartella radice del tuo cloud in cui verranno create automaticamente le sottocartelle dei cantieri.
                </span>
              </div>

              {/* SEZIONE SPECIFICA GOOGLE DRIVE */}
              {cloudProvider === 'google_drive' && (
                <div className="p-3.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white text-xs flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400" />
                      Integrazione Google Drive (API Gratuita)
                    </span>
                    {googleAccessToken ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 text-[10px] font-bold flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" /> Connesso
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/25 text-[10px] font-bold">
                        Non connesso
                      </span>
                    )}
                  </div>

                  {googleAccessToken ? (
                    <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 text-[11px] block">Account collegato:</span>
                        <span className="font-bold text-slate-900 dark:text-white text-xs">{googleUserEmail || 'Account Google'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleConnectGoogle}
                          disabled={connectingGoogle}
                          className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition"
                          title="Rinnova autorizzazione"
                        >
                          <RefreshCw className={`w-3 h-3 ${connectingGoogle ? 'animate-spin' : ''}`} />
                          <span>Rinnova</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDisconnectGoogle}
                          className="px-2.5 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-400 border border-rose-500/30 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition"
                        >
                          <LogOut className="w-3 h-3" />
                          <span>Scollega</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 text-center space-y-3">
                      <div className="max-w-sm mx-auto space-y-1">
                        <p className="text-slate-900 dark:text-white font-semibold text-xs">Collega il tuo account Google Drive</p>
                        <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">
                          Consenti a CantierHub di archiviare automaticamente i verbali PDF nella tua cartella Drive personale.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={handleConnectGoogle}
                        disabled={connectingGoogle}
                        className="w-full sm:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs inline-flex items-center justify-center gap-2 cursor-pointer transition shadow-md"
                      >
                        {connectingGoogle ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <div className="w-4 h-4 rounded bg-[#ffffff] text-blue-600 font-bold flex items-center justify-center text-[10px]">G</div>
                        )}
                        <span>Accedi con Google</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* SEZIONE SPECIFICA DROPBOX */}
              {cloudProvider === 'dropbox' && (
                <div className="p-3.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white text-xs flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                      Integrazione Dropbox (API Gratuita)
                    </span>
                    {dropboxUserEmail ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 text-[10px] font-bold flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" /> Connesso
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/25 text-[10px] font-bold">
                        Non connesso
                      </span>
                    )}
                  </div>

                  {dropboxUserEmail ? (
                    <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 text-[11px] block">Account collegato:</span>
                        <span className="font-bold text-slate-900 dark:text-white text-xs">{dropboxUserEmail}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleDisconnectDropbox}
                          className="px-2.5 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-400 border border-rose-500/30 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition"
                        >
                          <LogOut className="w-3 h-3" />
                          <span>Scollega</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 text-center space-y-3">
                      <div className="max-w-sm mx-auto space-y-1">
                        <p className="text-slate-900 dark:text-white font-semibold text-xs">Collega il tuo account Dropbox</p>
                        <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">
                          Consenti a CantierHub di archiviare automaticamente i verbali PDF nella cartella App dedicata del tuo Dropbox.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={handleConnectDropbox}
                        disabled={connectingDropbox}
                        className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs inline-flex items-center justify-center gap-2 cursor-pointer transition shadow-md"
                      >
                        {connectingDropbox ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <div className="w-4 h-4 rounded bg-[#ffffff] text-indigo-600 font-bold flex items-center justify-center text-[10px]">D</div>
                        )}
                        <span>Collega con Dropbox</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* ANTEPRIMA ALBERO CARTELLE */}
              <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="font-bold text-slate-700 dark:text-slate-300 text-xs flex items-center gap-1.5 mb-2">
                  <FolderTree className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  Anteprima Struttura Automatica dei File:
                </span>
                <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900/80 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800/80 space-y-0.5">
                  <div className="text-amber-700 dark:text-amber-400 font-bold">📁 Applicazioni</div>
                  <div className="pl-3 text-amber-600 dark:text-amber-300 font-semibold">└── 📁 {cloudFolder || 'CantierHUB'}</div>
                  <div className="pl-6 text-slate-800 dark:text-slate-300">└── 📁 [ANNO]_[NomeCantiere] (es. 2026_Condominio Belvedere)</div>
                  <div className="pl-9 text-slate-500 dark:text-slate-400">└── 📁 verbali</div>
                  <div className="pl-12 text-amber-700 dark:text-amber-400">├── 📁 CSE (creata al primo verbale CSE)</div>
                  <div className="pl-12 text-indigo-700 dark:text-indigo-400">├── 📁 DL (creata al primo verbale DL)</div>
                  <div className="pl-12 text-emerald-700 dark:text-emerald-400">└── 📁 Rilievi (creata al primo rilievo)</div>
                  <div className="pl-15 text-slate-900 dark:text-slate-200">└── 📄 [AAAAMMDD]_[SIGLA]_Verbale.pdf</div>
                </div>
              </div>

            </div>
          )}

        </div>

        {/* Footer con azione di Salvataggio */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50/80 dark:bg-slate-950/80 shrink-0">
          <div>
            {showSuccessToast && (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-bold text-xs animate-in fade-in">
                <CheckCircle className="w-4 h-4" />
                <span>Impostazioni salvate con successo!</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl transition cursor-pointer"
            >
              Chiudi
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Salva Impostazioni</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ModalImpostazioniStudio;
