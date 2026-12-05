import React from 'react';
import {
  Building2,
  Plus,
  MapPin,
  UserCheck,
  ArrowRight,
  FolderOpen,
  CalendarClock,
  Edit3,
} from 'lucide-react';
import type { Cantiere, DashboardStats, Sopralluogo } from '../types';

interface DashboardProps {
  stats: DashboardStats;
  cantieri: Cantiere[];
  sopralluoghi?: Sopralluogo[];
  onNewCantiere: () => void;
  onEditCantiere?: (cantiere: Cantiere) => void;
  onSelectCantiere: (cantiereId: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  stats: _stats,
  cantieri,
  sopralluoghi = [],
  onNewCantiere,
  onEditCantiere,
  onSelectCantiere,
}) => {
  // Trova la data/ora dell'ultimo sopralluogo per ciascun cantiere
  const getLastSopralluogoInfo = (cantiereId: string) => {
    const list = sopralluoghi.filter((s) => s.cantiere_id === cantiereId);
    if (list.length === 0) return { timestamp: 0, label: 'Nessun sopralluogo' };

    const latest = list.reduce((prev, curr) => {
      const prevTime = new Date(`${prev.data}T${prev.ora || '00:00'}`).getTime();
      const currTime = new Date(`${curr.data}T${curr.ora || '00:00'}`).getTime();
      return currTime > prevTime ? curr : prev;
    });

    const timestamp = new Date(`${latest.data}T${latest.ora || '00:00'}`).getTime();
    return {
      timestamp,
      label: `Ultimo controllo: ${latest.data}${latest.ora ? ` ore ${latest.ora}` : ''}`,
    };
  };

  // Filtra e ordina i cantieri attivi: prima quelli con il sopralluogo più recente
  const cantieriAttiviOrdinati = cantieri
    .filter((c) => c.stato === 'in_corso')
    .sort((a, b) => {
      const timeA = getLastSopralluogoInfo(a.id).timestamp;
      const timeB = getLastSopralluogoInfo(b.id).timestamp;
      return timeB - timeA; // Decrescente (più recente in alto)
    });

  return (
    <div className="space-y-6 pb-12">
      {/* Header Vista */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex flex-wrap items-center gap-3">
            <Building2 className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            <span>Cantieri Attivi</span>
            <span className="text-sm font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
              {cantieriAttiviOrdinati.length} in lavorazione
            </span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Ordinati automaticamente per data dell'ultimo sopralluogo effettuato
          </p>
        </div>

        <button
          type="button"
          onClick={onNewCantiere}
          className="inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-md transition cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Nuovo Cantiere</span>
        </button>
      </div>

      {/* Elenco Cantieri Attivi */}
      {cantieriAttiviOrdinati.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3 shadow-xs">
          <Building2 className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-200">
            Nessun cantiere attivo al momento
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Crea un nuovo cantiere con lo stato "In Corso" per iniziare a registrare i sopralluoghi.
          </p>
          <button
            type="button"
            onClick={onNewCantiere}
            className="mt-2 px-4 py-2 bg-blue-600 text-white font-bold text-xs rounded-lg hover:bg-blue-500 transition cursor-pointer"
          >
            Crea Primo Cantiere
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cantieriAttiviOrdinati.map((cantiere) => {
            const lastInspection = getLastSopralluogoInfo(cantiere.id);

            return (
              <div
                key={cantiere.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-blue-600/40 dark:hover:border-slate-700 transition flex flex-col justify-between space-y-4 shadow-sm"
              >
                <div className="space-y-2.5">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white transition">
                        {cantiere.nome}
                      </h3>
                      {cantiere.sigla && (
                        <span className="inline-block text-[10px] font-mono text-amber-700 dark:text-amber-300 bg-amber-500/15 border border-amber-500/25 px-1.5 py-0.5 rounded mt-1 font-semibold">
                          Sigla: {cantiere.sigla}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {onEditCantiere && (
                        <button
                          type="button"
                          onClick={() => onEditCantiere(cantiere)}
                          title="Modifica anagrafica cantiere e sigla"
                          className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg cursor-pointer transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 mr-1.5" />
                        In Corso
                      </span>
                    </div>
                  </div>

                  {/* Badge data ultimo sopralluogo */}
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
                    <CalendarClock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>{lastInspection.label}</span>
                  </div>

                  <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400 pt-1">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="truncate">{cantiere.indirizzo || 'Indirizzo non specificato'}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>
                        Committente:{' '}
                        <strong className="text-slate-800 dark:text-slate-200 font-semibold">
                          {cantiere.committente || 'N.D.'}
                        </strong>
                      </span>
                    </p>
                  </div>
                </div>

                {/* Pulsante Apri Cartella Sopralluoghi */}
                <button
                  type="button"
                  onClick={() => onSelectCantiere(cantiere.id)}
                  className="w-full inline-flex items-center justify-center space-x-2 py-2.5 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 hover:bg-blue-600 text-slate-800 dark:text-slate-200 hover:text-white text-xs font-bold transition border border-slate-200 dark:border-slate-800 hover:border-blue-600 cursor-pointer group"
                >
                  <FolderOpen className="w-4 h-4 text-blue-600 dark:text-blue-400 group-hover:text-white" />
                  <span>Apri Cartella Sopralluoghi</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
