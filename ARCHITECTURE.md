# Architettura del Sistema — CantierHub

**CantierHub** è la piattaforma tecnica di cantiere multi-ruolo progettata per professionisti tecnici (Architetti, Ingegneri, Geometri) che operano come **Coordinatori per la Sicurezza in fase di Progettazione (CSP)** e **di Esecuzione (CSE)** ai sensi del D.Lgs. 81/2008, **Direttori dei Lavori (DL)** e **Tecnici Incaricati di Rilievi e Perizie**.

L'applicazione adotta un'architettura **Offline-First** per la piena operatività in cantiere (verbali, foto, consultazione) e un'architettura **Cloud-Native + Drive Vault** per la redazione di **Piani di Sicurezza e Coordinamento (PSC)** completi e scalabili (dall'appartamento all'edificio vincolato fino alle grandi opere).

---

## 1. Stack Tecnologico

### Core Attuale (In Produzione)
* **Frontend:** React 19, TypeScript, Vite 8
* **Styling & Temi:** Tailwind CSS v4, Lucide React, sistema **5-Color Theme Palettes** (Chiaro/Scuro, locale per dispositivo in `localStorage`)
* **PWA & Offline-First:** Service Worker Network-First (`public/sw.js`), Web App Manifest con icone standard + maskable Android + Apple Touch Icon, cache & coda binaria IndexedDB (`idb-keyval`)
* **Autenticazione & Sicurezza:** Supabase Auth (Email/Password, sessione persistente offline-friendly, recupero password via email) + **Row Level Security (RLS)** attiva su tutte le tabelle (`supabase/enable_rls_security.sql`)
* **Backend & Storage:** Supabase (PostgreSQL relazionale + Object Storage bucket `foto-sopralluoghi`)
* **Archiviazione Cloud:** Connettore diretto Google Drive API (GIS OAuth2) & Dropbox API (`src/services/cloudStorage.ts`)
* **Export Verbali:** `jspdf` + `html2canvas-pro` (compressione foto WebP ~100 KB via `utils/imageCompressor.ts`)
* **Qualità & Deploy:** TypeScript Compiler (`tsc`), Oxlint, deploy continuo su **Vercel** da GitHub (`main`) + **Backup Git di sicurezza (`--bare`) su Google Drive** (`D:\Drive\Il mio Drive\Applicazioni\SicurHUB\git-backup\cse-app.git`).

### Estensioni Previste per il Modulo PSC (Roadmap Incrementale)
* **Importazione Planimetrie:** `pdfjs-dist` (rendering PDF multipagina ad alta risoluzione lato browser) + parser `.dxf` lato client con gestione Layer separati
* **Planner 2D ➔ 3D Base:** Editor vettoriale 2D parametrico su canvas/SVG (es. `Konva` / `react-konva` o SVG interattivo) con JSON geometrico condiviso ➔ motore 3D base (`Three.js` / `@react-three/fiber`)
* **Motore AI Contestuale:** Supabase Edge Function verso **Gemini API** (chiave protetta lato server) per analisi del materiale di base (computi, relazioni, planimetrie) e pulizia assistita planimetrie PDF
* **Output Editoriale PSC:** Generazione doppia **PDF vettoriale** (relazione A4 + tavole grafiche A3/A4) e **Word (`.docx`)** tramite `docx` per eventuali rifiniture manuali finali.

---

## 2. Stato Attuale — Modulo Operativo di Cantiere (Attivo)

### 2.1 Ruoli e Tipologie di Atto (`TipoVerbale`)
L'applicazione gestisce tre tipologie di atto formale tramite `TipoVerbale = 'CSE' | 'DL' | 'RILIEVO'`:

1. **CSE (Coordinamento Sicurezza — D.Lgs. 81/08):**
   * Verifica apprestamenti e dispositivi di sicurezza collettivi (ponteggi, scavi, quadri elettrici, DPI).
   * Lavorazioni in corso, interferenze, prescrizioni con impresa destinataria e scadenza.
   * Sospensione immediata lavori per pericolo grave e imminente (Art. 92 c.1 lett. f).
2. **DL (Direzione Lavori):**
   * Condizioni meteo, operatività, maestranze/operai per singola impresa e totale di cantiere.
   * Avanzamento opere e **Ordini di Servizio (OdS)**.
3. **RILIEVO (Fascicolo Fotografico & Stato di Fatto):**
   * Premesse tecniche, ambiente/posizione e misure/quote per singolo rilievo.
* **Funzione "Duplica come..." (DL <-> CSE):** genera un verbale speculare mantenendo anagrafica, data, imprese e lavorazioni ma azzerando le note legali specifiche di ruolo.

### 2.2 Mappa File Principali (Stato Attuale)
```text
src/
├── main.tsx                           # Bootstrap React, ThemeProvider, AuthProvider, registrazione Service Worker
├── App.tsx                            # Root app: Auth gate, tab principali, motore sync offline, gestione modali
├── index.css                          # Tailwind CSS v4 + protezione fogli A4 (.print-sheet-a4)
├── context/
│   ├── AuthContext.tsx                # Sessione Supabase, signIn/signUp, recupero e reset password
│   └── ThemeContext.tsx               # Gestione locale (per dispositivo) tema Chiaro/Scuro e palette 5 colori
├── components/
│   ├── auth/LoginPage.tsx             # Schermata Login / Registrazione / Recupero Password stile ProformAPP
│   ├── Navbar.tsx                     # Header responsive (3 tab sempre visibili anche su mobile), stato rete, impostazioni, logout
│   ├── Dashboard.tsx                  # Cantieri attivi (ordinati per ultimo sopralluogo) + KPI
│   ├── ModalCantiere.tsx              # Creazione/modifica anagrafica cantiere
│   ├── SopralluoghiView.tsx           # Registro cronologico verbali, filtri ruolo/cantiere, Duplica come...
│   ├── ModalSopralluogo.tsx           # Editor multi-ruolo (Wizard Step / Vista continua), drag&drop/Ctrl+V foto
│   ├── ImpreseView.tsx                # Anagrafica imprese/lavoratori autonomi, associazione cantieri, storico verbali
│   ├── VerbalePdfModal.tsx            # Anteprima A4 WYSIWYG, margini/altezza foto, export PDF e upload Drive/Dropbox
│   ├── ModalImpostazioniStudio.tsx    # Dati studio, Aspetto & Colori, Loghi, Timbro/Firma, Cloud Drive/Dropbox
│   └── ThemePalettePicker.tsx         # 3 preset + Coolors.co (Trending) + Incolla e applica
├── lib/
│   ├── supabaseClient.ts              # Client Supabase
│   ├── offlineStore.ts                # Motore Offline-First IndexedDB + sync atomica a 2 fasi
│   └── themePalettes.ts               # Motore generazione scale colori a 5 swatch
├── services/
│   └── cloudStorage.ts                # Connettore diretto Google Drive API & Dropbox API (con check anti-sovrascrittura)
├── types/index.ts                     # Tipi di dominio
└── utils/
    ├── cantiereImprese.ts             # Associazione cantieri <-> imprese
    ├── imageCompressor.ts             # Compressione WebP progressiva ~100 KB
    └── pdfGenerator.ts                # Generazione PDF Blob client-side (jspdf + html2canvas-pro)

supabase/
└── enable_rls_security.sql            # Script RLS: accesso solo authenticated sulle 4 tabelle + protezione Storage
```

### 2.3 Schema Database Attuale (Supabase PostgreSQL — con RLS attiva)
Tutte le tabelle seguenti hanno **Row Level Security abilitata** con policy riservata al ruolo `authenticated` (accesso `anon` bloccato):
* `public.cantieri`: anagrafica cantieri (`id`, `codice`, `denominazione`, `sigla`, `indirizzo`, `committente`, `direttore_lavori`, `progettista`, `cse`, `imprese_ids`, `status`, `created_at`).
* `public.sopralluoghi`: verbali multi-ruolo (`CSE`/`DL`/`RILIEVO`), rilievi JSONB con foto WebP, prescrizioni, sospensioni, OdS, meteo, operai.
* `public.imprese`: anagrafica imprese e lavoratori autonomi (`ragione_sociale`, `tipo`, `p_iva`, `email`, `referente`, `telefono`, `ruolo`).
* `public.impostazioni_studio`: dati studio, loghi (principale/secondario), timbro/firma, margini PDF, configurazione Cloud (`cloud_provider`, `cloud_folder`). *(Nota: `theme_mode` e `theme_palette` sono intenzionalmente solo locali in `localStorage` per dispositivo.)*
* Storage bucket `foto-sopralluoghi`: lettura pubblica URL per rendering immagini/PDF; `INSERT`/`UPDATE`/`DELETE` consentiti solo ad utenti `authenticated`.

---

## 3. Architettura Strategica — Modulo PSC Completo (D.Lgs. 81/08 Allegato XV)

L'evoluzione trasforma CantierHub da gestionale verbali a **suite completa CSP ➔ CSE ➔ Fascicolo dell'Opera**, trasversale a qualsiasi scala d'intervento.

### 3.1 Principio Guida: Profili di Scala + Moduli Attivabili
Per gestire sia la ristrutturazione di un appartamento sia un edificio vincolato o uno stadio senza rigidità né "copia-incolla generico", ogni PSC parte da un **Profilo Opera**:

| Profilo | Scala tipica | Struttura attivata di default |
| :--- | :--- | :--- |
| **`S` – Micro / Civile** | Appartamento, negozio, rifacimento tetto | Capitoli essenziali Allegato XV, 1 area di cantiere, 1 tavola layout, cronoprogramma snello |
| **`M` – Edilizia Ordinaria** | Condominio, palazzina, capannone | Più zone operative, ponteggi/gru, cronoprogramma 5–15 fasi, computo costi sicurezza |
| **`L` – Complesso / Vincolato** | Edificio storico vincolato Soprintendenza, scuola/ospedale in esercizio | Vincoli esterni/strutturali, controllo polveri/vibrazioni, interferenze pubblico/utenti, logistica vincolata |
| **`XL` – Grande Opera / Multi-Lotto** | Stadio, polo industriale, rigenerazione urbana | Suddivisione in **WBS / Lotti / Macro-Aree**, layout multi-fase (4D), viabilità pesante separata, emergenze avanzate |

* **Tag trasversali attivabili (toggle):** `edificio_vincolato`, `attivita_in_esercizio`, `lavori_in_quota_funi`, `scavi_profondi_sottoservizi`, `bonifica_amianto_bob`, `centro_storico_traffico`, `grandi_sollevamenti`. Ogni tag accende esclusivamente i capitoli, le schede rischio e le misure di coordinamento pertinenti.

### 3.2 Architettura UI: Scrivania di Cantiere
* **Livello Globale (Mobile-First):** resta leggero con le 3 schede principali (`Cantieri`, `Sopralluoghi`, `Imprese`) per massima rapidità sul campo.
* **Livello Cantiere ("Scrivania Progettuale" su PC/Tablet):** entrando in un cantiere si apre la workspace dedicata con tab interne:
  1. **Panoramica & Profilo Opera** (dati cantiere, scala `S/M/L/XL`, tag, figure sicurezza, stato avanzamento PSC/verbali)
  2. **Materiale di Base (Google Drive Vault)**
  3. **PSC – Contesto, Fasi, Gantt, Interferenze, Rischi, Costi**
  4. **Layout Cantiere (Planner 2D ➔ Vista 3D base)**
  5. **Verbali (CSE / DL / Rilievi)** *(già integrati e collegati alle fasi del PSC!)*
  6. **Imprese & Verifica POS**

### 3.3 Google Drive Vault (Zero ingombro su disco `C:\` e su Supabase)
Estensione dell'albero cartelle già gestito da `src/services/cloudStorage.ts`:
```text
Applicazioni/CantierHUB/{ANNO}_{NomeCantiere}/
├── 00_Materiale_Base/
│   ├── Planimetrie/          # PDF architettonici, DXF, ortofoto, mappe catastali
│   ├── Foto_Stato_Fatto/     # Foto sopralluogo preliminare CSP
│   ├── Computi_Relazioni/    # Computi metrici, relazioni tecniche, vincoli Soprintendenza
│   └── Altri_Allegati/       # Indagini geologiche, sottoservizi, permessi
├── 01_PSC/
│   ├── Rev_00/               # PSC_Rev00.pdf, PSC_Rev00.docx, Tavole_Layout_A3.pdf
│   └── Rev_01/
├── 02_POS_Imprese/           # POS caricati per impresa + esiti verifica idoneità
└── verbali/                  # Già attivo: CSE / DL / Rilievi
```
* **Archiviazione leggera su Supabase:** i file binari pesanti vivono esclusivamente su Google Drive; PostgreSQL salva solo i metadati (`drive_file_id`, `web_view_link`, categoria, nome, dimensione, stato analisi AI, riassunto estratto).

### 3.4 Motore Ibrido (Regole Allegato XV + AI Contestuale)
* **Parsing Materiale di Base (via Supabase Edge Function ➔ Gemini API):** legge PDF di computi, relazioni e planimetrie/foto caricati in `00_Materiale_Base` e propone in formato JSON strutturato:
  * Elenco **Fasi e Sottofasi (WBS)** coerenti con scala e computo;
  * **Rischi specifici d'area e di lavorazione** + apprestamenti consigliati;
  * Voci preliminari di **Stima Costi della Sicurezza (Allegato XV §4)**.
* **Motore Deterministico Interferenze:** sul Cronoprogramma (Gantt) + Zone, calcola automaticamente ogni sovrapposizione spazio-temporale tra fasi e genera la **Matrice delle Interferenze** con proposta di misura (sfasamento temporale / segregazione fisica / procedura).
* **Logica Human-in-the-Loop:** ogni suggerimento AI è una bozza strutturata approvabile, modificabile o scartabile singolarmente dal CSP.

### 3.5 Planner Layout di Cantiere: 2D su PDF/DXF (+ Pulizia AI) ➔ 3D Base
Progettato con **Modello Dati Parametrico Unico** (`psc_layouts.scene_json`), in modo che il 2D generi automaticamente il 3D base senza ridisegnare nulla:

1. **Importazione Base Planimetrica:**
   * **PDF multipagina** (nativo browser via `pdfjs-dist`): selezione pagina, ritaglio area utile (rimozione cartiglio), **calibrazione scala metrica a 2 punti** (*"distanza nota in metri"*).
   * **CAD `.dxf`** (nativo browser): lettura vettoriale con **pannello Layer** (accendi/spegni `Arredi`, `Quote`, `Testi`, `Retini`, `Muri`) in scala 1:1 reale. *(Per `.dwg`: workflow guidato "Esporta in DXF o stampa PDF", con architettura predisposta a futura conversione automatica.)*
   * **Immagini (`PNG`/`JPG`)/Ortofoto** con calibrazione a 2 punti.
2. **Pulizia Planimetria PDF (Doppia Modalità):**
   * *Pulizia tecnica istantanea:* desaturazione grigio chiaro ("sfondo tecnico"), slider opacità, ritaglio, maschere bianche coprenti rapide.
   * *Pulizia assistita tramite Form AI:* form con preset (`Rimuovi arredi`, `Rimuovi quote e testi`, `Rimuovi retini`, `Mantieni solo struttura e confini`) + istruzioni libere. La base pulita viene sempre salvata come variante affiancata all'originale su Drive, con **slider di sovrapposizione prima/dopo** per verifica geometrica del professionista.
3. **Libreria Parametrica 2D (Drag & Drop + Multi-Fase):**
   * Recinzioni, varchi carrai/pedonali, box uffici/spogliatoi/WC, quadri elettrici, depositi materiali/rifiuti, presidi emergenza (estintori, cassetta PS, punto di raccolta).
   * **Gru a torre / Autogrù** (raggio sbraccio reale in metri + area carico sospeso tratteggiata).
   * **Ponteggi / Scavi / Aree sensibili** (con quota/altezza parametrica).
   * **Flussi di movimentazione** (mezzi pesanti, percorsi pedonali protetti, tiro verticale, carico/scarico) con **legenda automatica**.
   * **Duplicazione Layout per Fase:** *Fase 1 ➔ Fase 2 ➔ Fase N* mantenendo ciò che non cambia.
4. **Estensione 3D Base (Step successivo su stesso `scene_json`):**
   * Rendering assonometrico/orbitale automatico in **Three.js** degli oggetti 2D usando le loro altezze (`height`, `elevation`, `boomRadius`), con volumi edifici estrusi semitrasparenti, ponteggi, gru e flussi 3D.
   * Pulsante **"Scatta vista 3D per Tavola PSC"** ad alta risoluzione per l'inserimento diretto nelle tavole.

### 3.6 Output Editoriale Doppio (PDF Vettoriale + Word `.docx`)
* **PDF Vettoriale (Relazione A4 verticale + Tavole Layout A4 orizzontale / A3):**
  * Copertina moderna con immagine/schema cantiere, dati progetto e tabella revisioni (`Rev.00`, data, redattore, timbro studio).
  * Sommario automatico con numerazione reale delle pagine, intestazione e piè di pagina coordinati con i loghi dello studio.
  * Schede visive pulite: matrice cromatica rischi ($R = P \times D$), pittogrammi DPI/divieti, cronoprogramma Gantt vettoriale, tabella computo costi della sicurezza.
  * Tavole grafiche con cartiglio professionale dello studio + planimetria 2D in scala + vista 3D (quando attiva) + legenda automatica simboli e flussi.
* **Esportazione Word (`.docx`):**
  * Documento strutturato con stili Word reali (`Titolo 1/2/3`, tabelle formattate, intestazioni/piè di pagina, immagini tavole ad alta risoluzione) per eventuali integrazioni o personalizzazioni finali del professionista.

### 3.7 Schema Dati Previsto su Supabase (Nuove Tabelle `psc_*`, tutte con RLS `authenticated`)
* `public.psc_progetti`: testata PSC collegata a `cantieri.id` (`scala_complessita`, `tags_specificita`, `revisione`, `stato`, `contesto_json`, `emergenze_json`, `figure_json`).
* `public.psc_documenti_base`: catalogo file su Google Drive (`cantiere_id`, `drive_file_id`, `nome`, `categoria`, `mime_type`, `web_view_link`, `ai_summary`, `ai_extracted_json`).
* `public.psc_fasi`: fasi/sottofasi WBS (`psc_id`, `codice_wbs`, `titolo`, `zona`, `data_inizio`, `data_fine`, `imprese_assegnate`, `rischi_json`, `misure_json`, `dpi_json`, `ordine`).
* `public.psc_interferenze`: conflitti spazio-temporali rilevati (`psc_id`, `fase_a_id`, `fase_b_id`, `tipo_interferenza`, `misura_coordinamento`, `stato`).
* `public.psc_costi_sicurezza`: voci analitiche Allegato XV §4 (`psc_id`, `codice_prezzario`, `categoria`, `descrizione`, `um`, `quantita`, `prezzo_unitario`).
* `public.psc_layouts`: tavole grafiche per fase (`psc_id`, `nome_tavola`, `fase_riferimento`, `base_drive_file_id`, `cleaned_drive_file_id`, `scale_px_per_meter`, `scene_json`, `snapshot_2d_url`, `snapshot_3d_url`).

---

## 4. Piano di Implementazione Incrementale (Regola: 1 Step alla volta + Conferma Preventiva)

| Step | Obiettivo | Output tangibile |
| :--- | :--- | :--- |
| **Step 0** *(in corso)* | Fondamenta & Sicurezza | `ARCHITECTURE.md` aggiornato + Backup Git (`--bare`) su Google Drive (`SicurHUB`) |
| **Step 1** | Scrivania Cantiere + Vault Materiale Base su Drive | Nuova workspace per cantiere, selezione profilo `S/M/L/XL` + tag, upload/elenco file in `00_Materiale_Base` su Drive, tabelle SQL `psc_*` su Supabase |
| **Step 2** | Motore PSC Testuale + Gantt + Interferenze + Costi + AI | Editor guidato Allegato XV, assistente AI su materiale Drive (suggerimento fasi/rischi/costi), Gantt interattivo con rilevamento interferenze, computo costi sicurezza |
| **Step 3A** | Planner 2D Aree di Cantiere (PDF / DXF / Pulizia AI) | Import PDF multipagina + DXF con Layer + ritaglio & calibrazione scala + pulizia tecnica/Form AI con verifica sovrapposizione + libreria oggetti cantiere & flussi multi-fase |
| **Step 3B** | Vista 3D Base sincronizzata dal 2D | Rendering 3D assonometrico/orbitale automatico dal `scene_json` 2D + snapshot viste 3D per tavole |
| **Step 4** | Motore Output Editoriale Doppio (PDF Vettoriale + `.docx`) | Esportazione PSC completo A4 + Tavole A3/A4 + `.docx` modificabile + archiviazione revisionata in `01_PSC` su Drive + collegamento al Fascicolo dell'Opera |

---

## 5. Archiviazione Cloud & Backup Git di Sicurezza

* **Verbali operativi (attivo):** `Applicazioni/CantierHUB/{ANNO}_{NomeCantiere}/verbali/{CSE|DL|Rilievi}/{AAAAMMDD}_{Sigla}_Verbale.pdf`
* **Git Remote Principale (`origin`):** `https://github.com/cavamik/cse-app.git` (deploy automatico Vercel su push `main`)
* **Git Remote di Sicurezza (`drive`):** `D:\Drive\Il mio Drive\Applicazioni\SicurHUB\git-backup\cse-app.git` (repository `--bare` sincronizzato nel cloud Google Drive).
