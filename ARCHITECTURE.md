# Architettura del Sistema — CantierHub

**CantierHub** è l'hub gestionale di cantiere multi-ruolo progettato per professionisti tecnici (Architetti, Ingegneri, Geometri) che operano come **Coordinatori per la Sicurezza in fase di Esecuzione (CSE)** ai sensi del D.Lgs. 81/2008, **Direttori dei Lavori (DL)** o **Tecnici Incaricati di Rilievi e Perizie**.

L'applicazione adotta un'architettura **Offline-First** ed è installabile come **PWA** su smartphone e PC, consentendo la piena operatività sul campo anche in assenza di connettività mobile, con sincronizzazione automatica bidirezionale al ritorno della rete.

---

## 1. Stack Tecnologico

* **Frontend:** React 19, TypeScript, Vite 8
* **Styling & Temi:** Tailwind CSS v4, Lucide React, sistema **5-Color Theme Palettes** (Chiaro/Scuro, locale per dispositivo in `localStorage`)
* **PWA & Offline-First:** Service Worker Network-First (`public/sw.js`), Web App Manifest (`public/manifest.webmanifest`) con icone standard + maskable Android + Apple Touch Icon, cache e coda binaria IndexedDB (`idb-keyval`)
* **Autenticazione & Sicurezza:** Supabase Auth (Email/Password, sessione persistente offline-friendly, recupero password via email) + **Row Level Security (RLS)** attiva su tutte le tabelle (`supabase/enable_rls_security.sql`)
* **Backend & Storage Cloud:** Supabase (PostgreSQL relazionale e Object Storage bucket `foto-sopralluoghi`)
* **Archiviazione Cloud:** Connettore diretto Google Drive API (GIS OAuth2) & Dropbox API (`src/services/cloudStorage.ts`)
* **Compressione & Export PDF:** Canvas Pipeline WebP progressiva (~100 KB, `utils/imageCompressor.ts`) + export PDF A4 client-side (`jspdf` + `html2canvas-pro`)
* **Linter, Type Checking & Deploy:** Oxlint, TypeScript Compiler (`tsc`), deploy automatico su **Vercel** da GitHub (`main`)

---

## 2. Ruoli e Tipologie di Atto (`TipoVerbale`)

L'applicazione supporta tre tipologie di atto formale tramite il tipo `TipoVerbale = 'CSE' | 'DL' | 'RILIEVO'`:

1. **CSE (Coordinamento Sicurezza — D.Lgs. 81/08):**
   * Verifica apprestamenti e dispositivi di sicurezza collettivi (ponteggi, scavi, quadri elettrici, DPI).
   * Lavorazioni in corso e interferenze tra imprese.
   * Prescrizioni di sicurezza con impresa destinataria e data di scadenza.
   * Sospensione immediata delle lavorazioni per pericolo grave e imminente (Art. 92 c.1 lett. f).
2. **DL (Direzione Lavori):**
   * Condizioni meteo e stato di operatività del cantiere.
   * Monitoraggio maestranze e operai presenti (per singola impresa e totale di cantiere).
   * Verifica avanzamento opere e **Ordini di Servizio (OdS)**.
3. **RILIEVO (Fascicolo Fotografico & Stato di Fatto):**
   * Premesse e note tecniche generali del sopralluogo peritale o di rilievo.
   * Campi dedicati per ciascun rilievo: **Ambiente / Posizione** e **Quote / Misure / Note Tecniche**.

### Funzione "Duplica come..." (DL <-> CSE)
Genera con un click un verbale speculare (da DL a CSE o viceversa) mantenendo cantiere, data, ora, imprese presenti e lavorazioni in corso, azzerando le note legali specifiche di ruolo.

---

## 3. Mappa dei Componenti Attivi

```text
src/
├── main.tsx                           # Bootstrap React, ThemeProvider, AuthProvider, registrazione Service Worker
├── App.tsx                            # Root app: Auth gate, tab attive, motore sync offline, gestione modali
├── index.css                          # Stili globali Tailwind v4 + protezione fogli A4 (.print-sheet-a4)
├── context/
│   ├── AuthContext.tsx                # Sessione Supabase, signIn/signUp, recupero e reset password
│   └── ThemeContext.tsx               # Gestione locale (per dispositivo) tema Chiaro/Scuro e palette 5 colori
├── components/
│   ├── auth/LoginPage.tsx             # Schermata Login / Registrazione / Recupero Password
│   ├── Navbar.tsx                     # Header CantierHub (3 schede sempre visibili su mobile), stato rete, impostazioni, logout
│   ├── Dashboard.tsx                  # Scheda Cantieri Attivi (ordinata per ultimo sopralluogo) con statistiche
│   ├── ModalCantiere.tsx              # Creazione e modifica anagrafica cantiere
│   ├── SopralluoghiView.tsx           # Registro cronologico verbali, filtri cantiere/ruolo, azione "Duplica come..."
│   ├── ModalSopralluogo.tsx           # Editor multi-ruolo (Wizard Step / Vista continua), drag&drop e Ctrl+V foto WebP
│   ├── ImpreseView.tsx                # Anagrafica imprese/lavoratori autonomi, associazione cantieri, storico verbali
│   ├── VerbalePdfModal.tsx            # Anteprima A4 WYSIWYG, margini/altezza foto, export PDF e upload Drive/Dropbox
│   ├── ModalImpostazioniStudio.tsx    # Dati studio, Aspetto & Colori, Loghi, Timbro/Firma, Cloud Drive/Dropbox
│   └── ThemePalettePicker.tsx         # 3 preset + Coolors.co (Trending) + Incolla e applica
├── lib/
│   ├── supabaseClient.ts              # Client Supabase
│   ├── offlineStore.ts                # Motore Offline-First IndexedDB + sync atomica a 2 fasi
│   └── themePalettes.ts               # Motore generazione scale colori a 5 swatch
├── services/
│   └── cloudStorage.ts                # Connettore diretto Google Drive API & Dropbox API (con anti-sovrascrittura)
├── types/
│   └── index.ts                       # Tipi del dominio
└── utils/
    ├── cantiereImprese.ts             # Associazione cantieri <-> imprese e validazione email
    ├── imageCompressor.ts             # Compressione WebP progressiva (~100 KB) con EXIF e fallback JPEG
    └── pdfGenerator.ts                # Generazione PDF Blob client-side (jspdf + html2canvas-pro)

supabase/
└── enable_rls_security.sql            # Script RLS: accesso solo authenticated sulle 4 tabelle + protezione Storage
```

---

## 4. Schema Database Supabase (PostgreSQL — RLS Attiva)

Tutte le tabelle seguenti hanno **Row Level Security abilitata** con policy riservata al ruolo `authenticated` (accesso `anon` bloccato):

* `public.cantieri`: anagrafica cantieri (`id`, `codice`, `denominazione`, `sigla`, `indirizzo`, `committente`, `direttore_lavori`, `progettista`, `cse`, `imprese_ids`, `status`, `created_at`).
* `public.sopralluoghi`: verbali multi-ruolo (`CSE`/`DL`/`RILIEVO`), rilievi JSONB con foto WebP, prescrizioni, sospensioni, OdS, condizioni meteo, operai totali.
* `public.imprese`: anagrafica operatori economici (`ragione_sociale`, `tipo`, `p_iva`, `email`, `referente`, `telefono`, `ruolo`).
* `public.impostazioni_studio`: dati studio, loghi (principale/secondario), timbro/firma, margini PDF, configurazione Cloud (`cloud_provider`, `cloud_folder`). *(Nota: le preferenze tema/palette sono intenzionalmente locali per dispositivo in `localStorage`.)*
* **Storage bucket `foto-sopralluoghi`:** percorsi `sopralluoghi/{cantiere_id}/{timestamp}_{random}.webp`; lettura URL pubblica per anteprime/PDF, `INSERT`/`UPDATE`/`DELETE` consentiti solo ad utenti `authenticated`.

---

## 5. Architettura Offline-First & Sincronizzazione

1. **Cache Istantanea:** all'avvio legge immediatamente da IndexedDB (`idb-keyval`) e aggiorna in background quando online.
2. **Salvataggio Offline:** i verbali salvati senza rete entrano nella coda `pending_sopralluoghi` con i `Blob` WebP compressi.
3. **Sincronizzazione Atomica (2 fasi):** al ritorno della rete carica prima tutte le foto su Supabase Storage, poi inserisce il record in PostgreSQL, infine rimuove l'elemento dalla coda.
4. **Eliminazione a cascata:** la cancellazione di un verbale rimuove fisicamente anche le relative foto dal bucket Storage.

---

## 6. Archiviazione Cloud Automatica (Google Drive & Dropbox)

```text
📁 Applicazioni
└── 📁 CantierHUB (o nome personalizzato)
    └── 📁 {ANNO}_{NomeCantiere}
        └── 📁 verbali
            ├── 📁 CSE
            ├── 📁 DL
            └── 📁 Rilievi
                └── 📄 {AAAAMMDD}_{Sigla}_Verbale.pdf
```

Include controllo anti-sovrascrittura con dialogo di conferma prima dell'upload.
