import type { Cantiere, Sopralluogo } from '../types';

export interface CloudPathInfo {
  rootFolder: string;
  cantiereFolder: string;
  verbaliFolder: string;
  ruoloFolder: 'CSE' | 'DL' | 'Rilievi';
  filename: string;
  fullDisplayPath: string;
}

export interface CloudUploadResult {
  success: boolean;
  provider: 'google_drive' | 'dropbox';
  filename: string;
  cloudPath: string;
  webViewLink?: string;
  error?: string;
}

/**
 * Rimuove caratteri vietati nei file system e cloud storage
 */
export function sanitizeCloudName(name: string): string {
  if (!name) return 'Senza_Nome';
  return name
    .trim()
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, '_');
}

/**
 * Calcola la struttura cartelle e il nome del file secondo le specifiche:
 * CantierHUB / {ANNO}_{nome Cantiere} / verbali / {CSE|DL|Rilievi} / {AAAAMMDD}_{sigla}_Verbale.pdf
 */
export function buildCloudPathInfo(
  cantiere: Cantiere,
  sopralluogo: Sopralluogo,
  customRootFolder = 'CantierHUB'
): CloudPathInfo {
  const root = sanitizeCloudName(customRootFolder || 'CantierHUB');

  // Estrai anno e data aaaammgg
  const rawDate = sopralluogo.data || new Date().toISOString().split('T')[0];
  const parts = rawDate.split('-'); // [AAAA, MM, GG]
  const year = parts[0] || new Date().getFullYear().toString();
  const aaaammgg = parts.length === 3 ? `${parts[0]}${parts[1]}${parts[2]}` : rawDate.replace(/[^0-9]/g, '');

  // Cartella Cantiere: es. "2026_Condominio Belvedere"
  const cantiereSanitized = sanitizeCloudName(cantiere.nome);
  const cantiereFolder = `${year}_${cantiereSanitized}`;

  // Sottocartella Ruolo: CSE, DL o Rilievi
  let ruoloFolder: 'CSE' | 'DL' | 'Rilievi' = 'CSE';
  if (sopralluogo.tipo_verbale === 'DL') {
    ruoloFolder = 'DL';
  } else if (sopralluogo.tipo_verbale === 'RILIEVO') {
    ruoloFolder = 'Rilievi';
  }

  // Nome abbreviato / Sigla
  const siglaPart = cantiere.sigla?.trim()
    ? sanitizeCloudName(cantiere.sigla)
    : cantiereSanitized;

  // Nome automatico: aaaammgg_sigla_Verbale.pdf
  const filename = `${aaaammgg}_${siglaPart}_Verbale.pdf`;
  const fullDisplayPath = `Applicazioni/${root}/${cantiereFolder}/verbali/${ruoloFolder}/${filename}`;

  return {
    rootFolder: root,
    cantiereFolder,
    verbaliFolder: 'verbali',
    ruoloFolder,
    filename,
    fullDisplayPath
  };
}

/* ==========================================================================
   GOOGLE DRIVE SERVICE
   ========================================================================== */

declare global {
  interface Window {
    google?: any;
    gapi?: any;
  }
}

export const DEFAULT_GOOGLE_CLIENT_ID = '555169004015-q1ujd8snq8sl0mgrioouaovcl02f0j6k.apps.googleusercontent.com';

export class GoogleDriveService {
  private static tokenClient: any = null;

  /**
   * Carica la libreria ufficiale Google Identity Services nel DOM
   */
  public static async loadGisScript(): Promise<void> {
    if (window.google?.accounts?.oauth2) return;

    return new Promise((resolve, reject) => {
      const existing = document.getElementById('google-gis-script');
      if (existing) {
        existing.addEventListener('load', () => resolve());
        existing.addEventListener('error', (e) => reject(e));
        return;
      }

      const script = document.createElement('script');
      script.id = 'google-gis-script';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = (err) => reject(new Error('Impossibile caricare Google Identity Services: ' + err));
      document.body.appendChild(script);
    });
  }

  /**
   * Avvia il flusso OAuth Google per ottenere l'Access Token
   */
  public static async requestToken(clientId?: string): Promise<string> {
    const finalClientId = (clientId?.trim()) || DEFAULT_GOOGLE_CLIENT_ID;
    await this.loadGisScript();

    return new Promise((resolve, reject) => {
      try {
        this.tokenClient = window.google.accounts.oauth2.initTokenClient({
          client_id: finalClientId,
          scope: 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email',
          prompt: 'consent',
          callback: (response: any) => {
            if (response.error) {
              reject(new Error(response.error_description || response.error));
              return;
            }
            if (!response.access_token) {
              reject(new Error('Nessun token di accesso restituito da Google.'));
              return;
            }
            resolve(response.access_token);
          }
        });

        this.tokenClient.requestAccessToken();
      } catch (err: any) {
        reject(new Error('Errore durante l\'inizializzazione di Google Sign-In: ' + err.message));
      }
    });
  }

  /**
   * Recupera l'email dell'account Google collegato
   */
  public static async getUserEmail(accessToken: string): Promise<string> {
    const res = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    if (!res.ok) throw new Error('Token Google non valido o scaduto.');
    const data = await res.json();
    return data.email || 'Account Google';
  }

  /**
   * Cerca una cartella per nome e genitore; se non esiste la crea
   */
  public static async findOrCreateFolder(
    folderName: string,
    parentId?: string,
    accessToken?: string
  ): Promise<string> {
    if (!accessToken) throw new Error('Token Google Drive mancante.');

    const query = parentId
      ? `mimeType = 'application/vnd.google-apps.folder' and name = '${folderName}' and '${parentId}' in parents and trashed = false`
      : `mimeType = 'application/vnd.google-apps.folder' and name = '${folderName}' and 'root' in parents and trashed = false`;

    const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name)`;
    const searchRes = await fetch(searchUrl, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    if (!searchRes.ok) {
      const err = await searchRes.text();
      throw new Error(`Errore ricerca cartella "${folderName}": ${err}`);
    }

    const searchData = await searchRes.json();
    if (searchData.files && searchData.files.length > 0) {
      return searchData.files[0].id;
    }

    // Se non esiste, crea la cartella
    const metadata: any = {
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder'
    };
    if (parentId) metadata.parents = [parentId];

    const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(metadata)
    });

    if (!createRes.ok) {
      const err = await createRes.text();
      throw new Error(`Errore creazione cartella "${folderName}": ${err}`);
    }

    const createData = await createRes.json();
    return createData.id;
  }

  /**
   * Verifica se un file con lo stesso nome esiste già nella cartella
   */
  public static async checkFileExists(
    filename: string,
    folderId: string,
    accessToken: string
  ): Promise<string | null> {
    const query = `name = '${filename}' and '${folderId}' in parents and trashed = false`;
    const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name,webViewLink)`;
    const res = await fetch(searchUrl, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    if (!res.ok) return null;
    const data = await res.json();
    if (data.files && data.files.length > 0) {
      return data.files[0].id;
    }
    return null;
  }

  /**
   * Carica o sovrascrive un file PDF su Google Drive usando multipart upload
   */
  public static async uploadPdf(
    folderId: string,
    filename: string,
    pdfBlob: Blob,
    accessToken: string,
    existingFileId?: string | null
  ): Promise<{ fileId: string; webViewLink?: string }> {
    const boundary = '-------314159265358979323846';
    const delimiter = `\r\n--${boundary}\r\n`;
    const closeDelimiter = `\r\n--${boundary}--`;

    const metadata: any = {
      name: filename,
      mimeType: 'application/pdf'
    };
    if (!existingFileId) {
      metadata.parents = [folderId];
    }

    const metadataPart = delimiter +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      JSON.stringify(metadata);

    const mediaHeader = delimiter +
      'Content-Type: application/pdf\r\n\r\n';

    const pdfArrayBuffer = await pdfBlob.arrayBuffer();

    // Combina le parti nel payload multipart
    const enc = new TextEncoder();
    const part1 = enc.encode(metadataPart);
    const part2 = enc.encode(mediaHeader);
    const part3 = new Uint8Array(pdfArrayBuffer);
    const part4 = enc.encode(closeDelimiter);

    const fullLength = part1.byteLength + part2.byteLength + part3.byteLength + part4.byteLength;
    const merged = new Uint8Array(fullLength);

    let offset = 0;
    merged.set(part1, offset); offset += part1.byteLength;
    merged.set(part2, offset); offset += part2.byteLength;
    merged.set(part3, offset); offset += part3.byteLength;
    merged.set(part4, offset);

    const url = existingFileId
      ? `https://www.googleapis.com/upload/drive/v3/files/${existingFileId}?uploadType=multipart&fields=id,webViewLink`
      : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink';

    const method = existingFileId ? 'PATCH' : 'POST';

    const uploadRes = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`
      },
      body: merged
    });

    if (!uploadRes.ok) {
      const err = await uploadRes.text();
      throw new Error(`Caricamento Google Drive fallito (${uploadRes.status}): ${err}`);
    }

    const resData = await uploadRes.json();
    return {
      fileId: resData.id,
      webViewLink: resData.webViewLink
    };
  }
}

/* ==========================================================================
   DROPBOX SERVICE
   ========================================================================== */

export const DEFAULT_DROPBOX_APP_KEY = 't82cezo4r2qlmfy';

export class DropboxService {
  /**
   * Avvia il flusso OAuth 2 per Dropbox aprendo la finestra di consenso autorizzativo
   */
  public static async requestAuth(appKey?: string): Promise<{ token: string; email: string; name: string }> {
    const finalAppKey = appKey?.trim() || DEFAULT_DROPBOX_APP_KEY;
    // Calcola l'URI registrato su Dropbox console (localhost senza slash, vercel con eventuale slash)
    const currentOrigin = window.location.origin;
    let redirectUri = currentOrigin;
    if (currentOrigin.includes('localhost')) {
      redirectUri = 'http://localhost:5173';
    } else if (currentOrigin.includes('vercel.app')) {
      redirectUri = `${currentOrigin}/`;
    }

    const authUrl = `https://www.dropbox.com/oauth2/authorize?client_id=${encodeURIComponent(finalAppKey)}&response_type=token&redirect_uri=${encodeURIComponent(redirectUri)}`;

    return new Promise((resolve, reject) => {
      const width = 600;
      const height = 700;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;

      const popup = window.open(
        authUrl,
        'dropbox_oauth',
        `width=${width},height=${height},left=${left},top=${top},status=0,toolbar=0,menubar=0`
      );

      if (!popup) {
        // Fallback: se il popup è bloccato (es. su alcuni browser mobile), fa redirect diretto
        window.location.href = authUrl;
        return;
      }

      const checkInterval = setInterval(async () => {
        try {
          if (!popup || popup.closed) {
            clearInterval(checkInterval);
            reject(new Error('Finestra di autorizzazione Dropbox chiusa.'));
            return;
          }

          if (popup.location.href.startsWith(window.location.origin)) {
            const hash = popup.location.hash || '';
            const search = popup.location.search || '';
            popup.close();
            clearInterval(checkInterval);

            const params = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : search);
            const token = params.get('access_token');
            const error = params.get('error_description') || params.get('error');

            if (error) {
              reject(new Error(`Autorizzazione Dropbox rifiutata: ${error}`));
              return;
            }

            if (!token) {
              reject(new Error('Nessun token di accesso ricevuto da Dropbox.'));
              return;
            }

            const accountInfo = await DropboxService.getAccountInfo(token);
            resolve({
              token,
              email: accountInfo.email,
              name: accountInfo.name
            });
          }
        } catch {
          // Cross-origin finché l'utente è su dropbox.com (normale durante l'interazione)
        }
      }, 500);
    });
  }

  /**
   * Verifica la validità del token e restituisce il nome e la mail dell'utente
   */
  public static async getAccountInfo(accessToken: string): Promise<{ name: string; email: string }> {
    const res = await fetch('https://api.dropboxapi.com/2/users/get_current_account', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });

    if (!res.ok) {
      throw new Error('Token Dropbox non valido o scaduto.');
    }

    const data = await res.json();
    return {
      name: data.name?.display_name || 'Account Dropbox',
      email: data.email || ''
    };
  }

  /**
   * Controlla se il file esiste già su Dropbox
   */
  public static async checkFileExists(fullPath: string, accessToken: string): Promise<boolean> {
    const normalizedPath = fullPath.startsWith('/') ? fullPath : `/${fullPath}`;
    try {
      const res = await fetch('https://api.dropboxapi.com/2/files/get_metadata', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          path: normalizedPath,
          include_deleted: false
        })
      });

      if (res.ok) {
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Carica il file PDF su Dropbox con modalità overwrite
   */
  public static async uploadPdf(
    fullPath: string,
    pdfBlob: Blob,
    accessToken: string
  ): Promise<{ path: string }> {
    const normalizedPath = fullPath.startsWith('/') ? fullPath : `/${fullPath}`;

    const res = await fetch('https://content.dropboxapi.com/2/files/upload', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Dropbox-API-Arg': JSON.stringify({
          path: normalizedPath,
          mode: 'overwrite',
          autorename: false,
          mute: false,
          strict_conflict: false
        }),
        'Content-Type': 'application/octet-stream'
      },
      body: pdfBlob
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Caricamento Dropbox fallito (${res.status}): ${err}`);
    }

    const data = await res.json();
    return {
      path: data.path_display || normalizedPath
    };
  }
}

/* ==========================================================================
   ORCHESTRATORE UNIFICATO DI CARICAMENTO CLOUD
   ========================================================================== */

export async function uploadVerbaleToCloud(options: {
  provider: 'google_drive' | 'dropbox';
  cantiere: Cantiere;
  sopralluogo: Sopralluogo;
  pdfBlob: Blob;
  rootFolder?: string;
  googleToken?: string;
  dropboxToken?: string;
  onConfirmOverwrite: (filename: string, fullPath: string, provider: 'google_drive' | 'dropbox') => Promise<boolean>;
}): Promise<CloudUploadResult> {
  const {
    provider,
    cantiere,
    sopralluogo,
    pdfBlob,
    rootFolder = 'CantierHUB',
    googleToken,
    dropboxToken,
    onConfirmOverwrite
  } = options;

  const pathInfo = buildCloudPathInfo(cantiere, sopralluogo, rootFolder);

  // 1. CARICAMENTO SU DROPBOX
  if (provider === 'dropbox') {
    if (!dropboxToken) {
      throw new Error('Nessun token Dropbox configurato. Vai in Impostazioni Studio per collegare il tuo account Dropbox.');
    }

    // In Dropbox "App Folder", il root dell'app corrisponde a /Applicazioni/CantierHub
    const dropboxInternalPath = `/${pathInfo.cantiereFolder}/verbali/${pathInfo.ruoloFolder}/${pathInfo.filename}`;
    const displayFullPath = `/Applicazioni/CantierHub${dropboxInternalPath}`;

    const exists = await DropboxService.checkFileExists(dropboxInternalPath, dropboxToken);

    if (exists) {
      const confirmed = await onConfirmOverwrite(pathInfo.filename, displayFullPath, 'dropbox');
      if (!confirmed) {
        return {
          success: false,
          provider: 'dropbox',
          filename: pathInfo.filename,
          cloudPath: displayFullPath,
          error: 'Caricamento annullato dall\'utente.'
        };
      }
    }

    await DropboxService.uploadPdf(dropboxInternalPath, pdfBlob, dropboxToken);
    return {
      success: true,
      provider: 'dropbox',
      filename: pathInfo.filename,
      cloudPath: displayFullPath
    };
  }

  // 2. CARICAMENTO SU GOOGLE DRIVE
  if (provider === 'google_drive') {
    if (!googleToken) {
      throw new Error('Nessun token Google Drive configurato. Vai in Impostazioni Studio per collegare il tuo account Google.');
    }

    // Trova o crea la gerarchia speculare: Applicazioni -> [CantierHUB] -> Cantiere -> verbali -> Ruolo
    const appsId = await GoogleDriveService.findOrCreateFolder('Applicazioni', undefined, googleToken);
    const rootId = await GoogleDriveService.findOrCreateFolder(pathInfo.rootFolder, appsId, googleToken);
    const cantiereId = await GoogleDriveService.findOrCreateFolder(pathInfo.cantiereFolder, rootId, googleToken);
    const verbaliId = await GoogleDriveService.findOrCreateFolder(pathInfo.verbaliFolder, cantiereId, googleToken);
    const ruoloId = await GoogleDriveService.findOrCreateFolder(pathInfo.ruoloFolder, verbaliId, googleToken);

    // Controlla se il file esiste già
    const existingFileId = await GoogleDriveService.checkFileExists(pathInfo.filename, ruoloId, googleToken);

    if (existingFileId) {
      const confirmed = await onConfirmOverwrite(pathInfo.filename, pathInfo.fullDisplayPath, 'google_drive');
      if (!confirmed) {
        return {
          success: false,
          provider: 'google_drive',
          filename: pathInfo.filename,
          cloudPath: pathInfo.fullDisplayPath,
          error: 'Caricamento annullato dall\'utente.'
        };
      }
    }

    const result = await GoogleDriveService.uploadPdf(ruoloId, pathInfo.filename, pdfBlob, googleToken, existingFileId);
    return {
      success: true,
      provider: 'google_drive',
      filename: pathInfo.filename,
      cloudPath: pathInfo.fullDisplayPath,
      webViewLink: result.webViewLink
    };
  }

  throw new Error(`Provider "${provider}" non supportato.`);
}
