import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  UserPlus,
  LogIn,
  CheckCircle2,
  Briefcase,
  KeyRound,
  ArrowLeft,
  HardHat,
} from 'lucide-react';

function getFriendlyErrorMessage(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials') || lower.includes('invalid_grant')) {
    return 'Credenziali non valide. Verifica email e password inserite.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Indirizzo email non ancora confermato. Controlla la tua casella di posta per confermare la registrazione.';
  }
  if (lower.includes('user already registered') || lower.includes('already exists')) {
    return "Un account con questo indirizzo email esiste già. Prova ad effettuare l'accesso.";
  }
  if (lower.includes('signups not allowed') || lower.includes('signup is disabled')) {
    return "La creazione di nuovi account è disabilitata dall'amministratore. Accedi con un account autorizzato.";
  }
  if (lower.includes('new password should be different') || lower.includes('same password')) {
    return 'La nuova password deve essere diversa da quella attuale.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Troppi tentativi falliti. Attendi qualche minuto prima di riprovare.';
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Errore di connessione al server. Controlla la connessione internet.';
  }
  return message;
}

interface LoginPageProps {
  recoveryMode?: boolean;
}

export const LoginPage: React.FC<LoginPageProps> = ({ recoveryMode = false }) => {
  const { signIn, signUp, sendPasswordReset, updatePassword, clearPasswordRecovery } = useAuth();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'recovery'>(
    recoveryMode ? 'recovery' : 'login',
  );

  const [studioName, setStudioName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleModeSwitch = (newMode: 'login' | 'register' | 'forgot') => {
    setMode(newMode);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (mode === 'forgot') {
      if (!email.trim()) {
        setErrorMessage('Inserisci il tuo indirizzo email per ricevere il link di recupero.');
        return;
      }
      setIsSubmitting(true);
      try {
        const { error } = await sendPasswordReset(email);
        if (error) {
          setErrorMessage(getFriendlyErrorMessage(error.message));
        } else {
          setSuccessMessage(
            'Email di recupero inviata! Controlla la tua casella di posta (anche Spam) e clicca sul link per impostare una nuova password.',
          );
        }
      } catch (err: unknown) {
        const errObj = err as Error;
        setErrorMessage(getFriendlyErrorMessage(errObj?.message || 'Errore imprevisto.'));
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (mode === 'recovery') {
      if (password.length < 6) {
        setErrorMessage('La nuova password deve contenere almeno 6 caratteri.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Le due password non corrispondono.');
        return;
      }
      setIsSubmitting(true);
      try {
        const { error } = await updatePassword(password);
        if (error) {
          setErrorMessage(getFriendlyErrorMessage(error.message));
        } else {
          setSuccessMessage('Password aggiornata con successo!');
        }
      } catch (err: unknown) {
        const errObj = err as Error;
        setErrorMessage(getFriendlyErrorMessage(errObj?.message || 'Errore imprevisto.'));
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!email.trim() || !password) {
      setErrorMessage("Inserisci sia l'indirizzo email che la password.");
      return;
    }

    if (mode === 'register') {
      if (password.length < 6) {
        setErrorMessage('La password deve contenere almeno 6 caratteri.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Le due password non corrispondono.');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      if (mode === 'login') {
        const { error } = await signIn(email, password);
        if (error) {
          setErrorMessage(getFriendlyErrorMessage(error.message));
        }
      } else {
        const { error, needsEmailConfirmation } = await signUp(
          email,
          password,
          studioName.trim() || undefined,
        );
        if (error) {
          setErrorMessage(getFriendlyErrorMessage(error.message));
        } else if (needsEmailConfirmation) {
          setSuccessMessage(
            'Account creato con successo! Ti abbiamo inviato una mail di conferma. Clicca sul link ricevuto per accedere.',
          );
        }
      }
    } catch (err: unknown) {
      const errObj = err as Error;
      setErrorMessage(
        getFriendlyErrorMessage(errObj?.message || 'Si è verificato un errore imprevisto.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center py-10 px-4 sm:px-6 lg:px-8 relative overflow-hidden font-sans selection:bg-cyan-500/30">
      {/* Elementi di luce ambientali coordinati con blu navy CantierHub */}
      <div className="absolute top-1/4 -left-20 w-80 h-80 bg-[#1f3a52]/40 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-indigo-950/40 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Brand Header CantierHub */}
        <div className="text-center mb-6">
          <img
            src="/cantierhub-app-icon.svg"
            alt="CantierHub"
            className="mx-auto h-16 w-16 rounded-2xl shadow-xl shadow-black/40 mb-3.5 bg-[#0D2235]"
          />
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            cantier<span className="text-[#E66E22]">HUB</span>
          </h1>
          <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-slate-400 mt-1">
            DL &bull; CSE &bull; RILIEVI
          </p>
        </div>

        {/* Card Scura Glassmorphism stile ProformAPP */}
        <div className="bg-slate-900/90 backdrop-blur-xl py-7 px-6 sm:px-8 shadow-2xl shadow-black/50 rounded-3xl border border-slate-800">
          {/* Intestazione / Selettore Modalità */}
          {mode === 'forgot' ? (
            <div className="mb-5">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <KeyRound className="w-5 h-5 text-cyan-400" />
                <span>Recupero Password</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Inserisci l&apos;email del tuo account: ti invieremo un link per impostare una nuova password.
              </p>
            </div>
          ) : mode === 'recovery' ? (
            <div className="mb-5">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <KeyRound className="w-5 h-5 text-emerald-400" />
                <span>Imposta Nuova Password</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Scegli la nuova password per il tuo account CantierHub.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 p-1 bg-slate-950/80 rounded-xl border border-slate-800/80 mb-6">
              <button
                type="button"
                onClick={() => handleModeSwitch('login')}
                className={`flex items-center justify-center gap-1.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[#1f3a52] text-white shadow-sm border border-cyan-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Accedi</span>
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('register')}
                className={`flex items-center justify-center gap-1.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[#1f3a52] text-white shadow-sm border border-cyan-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Crea nuovo account</span>
              </button>
            </div>
          )}

          {/* Feedback Errore / Successo */}
          {errorMessage && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 mt-0.5 shrink-0" />
              <div className="text-xs sm:text-sm text-rose-300 font-medium leading-relaxed">
                {errorMessage}
              </div>
            </div>
          )}

          {successMessage && (
            <div className="mb-5 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
              <div className="text-xs sm:text-sm text-emerald-300 font-medium leading-relaxed">
                {successMessage}
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="studioName"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5"
                >
                  Nome Studio o Professionista
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Briefcase className="w-4 h-4" />
                  </div>
                  <input
                    id="studioName"
                    name="studioName"
                    type="text"
                    value={studioName}
                    onChange={(e) => setStudioName(e.target.value)}
                    placeholder="es. Studio Tecnico Rossi o Arch. Mario Bianchi"
                    className="block w-full pl-10 pr-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all"
                  />
                </div>
              </div>
            )}

            {mode !== 'recovery' && (
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5"
                >
                  Indirizzo Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    autoFocus
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nome@tuodominio.it"
                    className="block w-full pl-10 pr-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all"
                  />
                </div>
              </div>
            )}

            {mode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="password"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
                  >
                    {mode === 'recovery' ? 'Nuova Password' : 'Password'}
                  </label>
                  {mode === 'login' ? (
                    <button
                      type="button"
                      onClick={() => handleModeSwitch('forgot')}
                      className="text-[11px] font-medium text-cyan-400 hover:text-cyan-300 underline cursor-pointer"
                    >
                      Password dimenticata?
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-400">Min. 6 caratteri</span>
                  )}
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="block w-full pl-10 pr-10 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300 cursor-pointer"
                    title={showPassword ? 'Nascondi password' : 'Mostra password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {(mode === 'register' || mode === 'recovery') && (
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5"
                >
                  Conferma Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="block w-full pl-10 pr-10 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300 cursor-pointer"
                    title={showConfirmPassword ? 'Nascondi password' : 'Mostra password'}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'register' && (
              <div className="p-3 bg-cyan-950/20 rounded-xl border border-cyan-800/30 flex items-start gap-2.5 text-xs text-cyan-200/90 leading-relaxed">
                <HardHat className="w-4 h-4 text-cyan-400 mt-0.5 shrink-0" />
                <span>
                  <strong>Accesso Protetto allo Studio:</strong> cantieri, verbali CSE/DL, rilievi fotografici e dati dello studio sono protetti da autenticazione Supabase e Row Level Security.
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-[#1f3a52] hover:bg-[#162c3f] active:bg-[#112231] border border-cyan-500/30 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 shadow-lg shadow-black/40 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer mt-2"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>
                    {mode === 'login'
                      ? 'Accesso in corso…'
                      : mode === 'forgot'
                        ? 'Invio email…'
                        : mode === 'recovery'
                          ? 'Salvataggio password…'
                          : 'Creazione account…'}
                  </span>
                </>
              ) : mode === 'login' ? (
                <>
                  <span>Accedi allo Studio</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : mode === 'forgot' ? (
                <>
                  <span>Invia link di recupero</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : mode === 'recovery' ? (
                <>
                  <span>Salva Nuova Password</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  <span>Crea Account e Inizia</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Switch rapido in basso */}
          <div className="mt-4 text-center">
            {mode === 'login' ? (
              <button
                type="button"
                onClick={() => handleModeSwitch('register')}
                className="text-xs text-slate-400 hover:text-cyan-400 transition cursor-pointer"
              >
                Primo accesso? <span className="underline font-semibold text-cyan-300">Crea un nuovo account</span>
              </button>
            ) : mode === 'forgot' ? (
              <button
                type="button"
                onClick={() => handleModeSwitch('login')}
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-cyan-400 transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Torna al login</span>
              </button>
            ) : mode === 'recovery' ? (
              <button
                type="button"
                onClick={() => clearPasswordRecovery()}
                className="text-xs text-slate-400 hover:text-cyan-400 transition cursor-pointer"
              >
                Annulla e continua
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleModeSwitch('login')}
                className="text-xs text-slate-400 hover:text-cyan-400 transition cursor-pointer"
              >
                Hai già un account? <span className="underline font-semibold text-cyan-300">Accedi qui</span>
              </button>
            )}
          </div>
        </div>

        {/* Footer info sicuro CantierHub */}
        <p className="mt-6 text-center text-xs text-slate-500 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-cyan-500" />
          <span>Accesso sicuro e crittografato &bull; CantierHub</span>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
