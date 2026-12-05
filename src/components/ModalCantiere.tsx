import React, { useState, useEffect } from 'react';
import { X, Building2, Plus, Loader2, UserCheck, Edit3 } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import type { Cantiere, StatoCantiere } from '../types';
import { getCachedData, setCachedData, OFFLINE_KEYS } from '../lib/offlineStore';

interface ModalCantiereProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  cantiereToEdit?: Cantiere | null;
}

export const ModalCantiere: React.FC<ModalCantiereProps> = ({ 
  isOpen, 
  onClose, 
  onSuccess,
  cantiereToEdit 
}) => {
  const [loading, setLoading] = useState(false);
  const [denominazione, setDenominazione] = useState('');
  const [sigla, setSigla] = useState('');
  const [indirizzo, setIndirizzo] = useState('');
  const [committente, setCommittente] = useState('');
  const [direttoreLavori, setDirettoreLavori] = useState('');
  const [progettista, setProgettista] = useState('');
  const [cse, setCse] = useState('arch. Cavalleri Michele');
  const [status, setStatus] = useState<StatoCantiere>('in_corso');

  useEffect(() => {
    if (cantiereToEdit) {
      setDenominazione(cantiereToEdit.nome || '');
      setSigla(cantiereToEdit.sigla || '');
      setIndirizzo(cantiereToEdit.indirizzo || '');
      setCommittente(cantiereToEdit.committente || '');
      setDirettoreLavori(cantiereToEdit.direttore_lavori || '');
      setProgettista(cantiereToEdit.progettista || '');
      setCse(cantiereToEdit.cse || 'arch. Cavalleri Michele');
      setStatus(cantiereToEdit.stato || 'in_corso');
    } else {
      setDenominazione('');
      setSigla('');
      setIndirizzo('');
      setCommittente('');
      setDirettoreLavori('');
      setProgettista('');
      setCse('arch. Cavalleri Michele');
      setStatus('in_corso');
    }
  }, [cantiereToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!denominazione.trim()) {
      alert('Inserisci la denominazione del cantiere');
      return;
    }

    setLoading(true);
    const cleanSigla = sigla.trim();

    try {
      if (cantiereToEdit) {
        // MODIFICA CANTIERE ESISTENTE
        const payload: Record<string, any> = {
          denominazione: denominazione.trim(),
          sigla: cleanSigla || null,
          indirizzo: indirizzo.trim() || 'Non specificato',
          committente: committente.trim() || 'N.D.',
          direttore_lavori: direttoreLavori.trim() || '',
          progettista: progettista.trim() || '',
          cse: cse.trim() || 'arch. Cavalleri Michele',
          status: status,
        };

        const { error: upErr } = await supabase
          .from('cantieri')
          .update(payload)
          .eq('id', cantiereToEdit.id);

        if (upErr && upErr.message.includes('sigla')) {
          // Se la colonna sigla non esiste ancora nel DB remoto, salva senza bloccare
          delete payload.sigla;
          await supabase.from('cantieri').update(payload).eq('id', cantiereToEdit.id);
        } else if (upErr) {
          throw upErr;
        }

        // Aggiorna cache locale IndexedDB
        const cachedCantieri = (await getCachedData<Cantiere[]>(OFFLINE_KEYS.CANTIERI)) || [];
        const updated = cachedCantieri.map(c => 
          c.id === cantiereToEdit.id 
            ? { ...c, ...payload, nome: payload.denominazione, sigla: cleanSigla } 
            : c
        );
        await setCachedData(OFFLINE_KEYS.CANTIERI, updated);
      } else {
        // CREAZIONE NUOVO CANTIERE
        const codiceGenerato = `CANT-${Math.floor(1000 + Math.random() * 9000)}`;
        const payload: Record<string, any> = {
          codice: codiceGenerato,
          denominazione: denominazione.trim(),
          sigla: cleanSigla || null,
          indirizzo: indirizzo.trim() || 'Non specificato',
          committente: committente.trim() || 'N.D.',
          direttore_lavori: direttoreLavori.trim() || '',
          progettista: progettista.trim() || '',
          cse: cse.trim() || 'arch. Cavalleri Michele',
          status: status,
          imprese_ids: [],
        };

        const { error: insErr } = await supabase.from('cantieri').insert([payload]);
        if (insErr && insErr.message.includes('sigla')) {
          delete payload.sigla;
          await supabase.from('cantieri').insert([payload]);
        } else if (insErr) {
          throw insErr;
        }
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      alert('Errore salvataggio cantiere: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl my-auto text-xs">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50/80 dark:bg-slate-800/40">
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
            {cantiereToEdit ? <Edit3 className="w-5 h-5" /> : <Building2 className="w-5 h-5" />}
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              {cantiereToEdit ? `Modifica Cantiere (${cantiereToEdit.nome})` : 'Anagrafica Nuovo Cantiere (D.Lgs. 81/08)'}
            </h3>
          </div>
          <button type="button" onClick={onClose} className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Denominazione Cantiere *</label>
            <input
              type="text"
              required
              placeholder="es. Ristrutturazione Scuola Manzoni"
              value={denominazione}
              onChange={(e) => setDenominazione(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center justify-between">
              <span>Sigla / Nome Breve (per archivio e verbali)</span>
              <span className="text-[10px] text-slate-500 font-normal">Opzionale</span>
            </label>
            <input
              type="text"
              placeholder="es. Betulle (senza spazi, max 15 caratteri)"
              value={sigla}
              onChange={(e) => setSigla(e.target.value.replace(/\s+/g, '_'))}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2 text-slate-900 dark:text-white font-mono focus:outline-none focus:border-blue-600"
            />
            <span className="text-[10px] text-slate-500 mt-0.5 block">
              Utilizzata per cartelle e file (es. 20261128_{sigla || 'Cantiere'}_Verbale_CSE.pdf)
            </span>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Indirizzo Cantiere</label>
            <input
              type="text"
              placeholder="es. Via Roma 12, Milano"
              value={indirizzo}
              onChange={(e) => setIndirizzo(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
            />
          </div>

          {/* FIGURE DI CANTIERE MEMORIZZATE NELL'ARCHIVIO CANTIERE */}
          <div className="p-3 bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2.5">
            <span className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block text-[11px] flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              Figure di Riferimento del Cantiere
            </span>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-0.5">Committente / Stazione Appaltante</label>
              <input
                type="text"
                placeholder="es. Immobiliare Futura S.p.A. o Mario Rossi"
                value={committente}
                onChange={(e) => setCommittente(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded p-1.5 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-0.5">Direttore Lavori (DL)</label>
                <input
                  type="text"
                  placeholder="Nome e cognome DL"
                  value={direttoreLavori}
                  onChange={(e) => setDirettoreLavori(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded p-1.5 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-0.5">Progettista</label>
                <input
                  type="text"
                  placeholder="Nome e cognome Progettista"
                  value={progettista}
                  onChange={(e) => setProgettista(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded p-1.5 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-0.5">Coordinatore Sicurezza (CSE)</label>
              <input
                type="text"
                value={cse}
                onChange={(e) => setCse(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded p-1.5 text-amber-700 dark:text-amber-400 font-semibold focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Stato Operativo</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as StatoCantiere)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
            >
              <option value="in_corso">In Corso (Attivo)</option>
              <option value="sospeso">Sospeso</option>
              <option value="completato">Completato</option>
            </select>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-3 py-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer">
              Annulla
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg transition flex items-center gap-1.5 cursor-pointer"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : cantiereToEdit ? <Edit3 className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{cantiereToEdit ? 'Aggiorna Cantiere' : 'Salva Cantiere'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ModalCantiere;