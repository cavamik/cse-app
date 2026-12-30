-- ============================================================
-- Sicurezza Row Level Security (RLS) — CantierHub
-- Progetto Supabase: wojpcgtdndoxuqowpryd
--
-- COSA FA QUESTO SCRIPT:
-- 1. Abilita RLS sulle 4 tabelle pubbliche (risolve rls_disabled_in_public).
-- 2. Blocca completamente l'accesso anonimo (ruolo `anon`).
-- 3. Consente lettura/scrittura SOLO agli utenti autenticati con Login
--    (ruolo `authenticated`).
-- 4. Protegge anche upload/modifica/cancellazione nel bucket Storage
--    `foto-sopralluoghi` solo agli utenti autenticati.
--
-- IMPORTANTE:
-- Esegui questo script DOPO aver verificato che la schermata di Login
-- di CantierHub sia online e di aver creato il tuo utente.
-- ============================================================

-- ── 1. Abilita RLS sulle tabelle ─────────────────────────────
alter table if exists public.cantieri            enable row level security;
alter table if exists public.sopralluoghi        enable row level security;
alter table if exists public.imprese             enable row level security;
alter table if exists public.impostazioni_studio enable row level security;

-- ── 2. Rimuove eventuali policy precedenti (idempotente) ─────
drop policy if exists "authenticated_all_cantieri"            on public.cantieri;
drop policy if exists "authenticated_all_sopralluoghi"        on public.sopralluoghi;
drop policy if exists "authenticated_all_imprese"             on public.imprese;
drop policy if exists "authenticated_all_impostazioni_studio" on public.impostazioni_studio;

-- Rimuove eventuali vecchie policy permissive anon se presenti
drop policy if exists "Enable read access for all users"      on public.cantieri;
drop policy if exists "Enable insert for all users"           on public.cantieri;
drop policy if exists "Enable update for all users"           on public.cantieri;
drop policy if exists "Enable delete for all users"           on public.cantieri;
drop policy if exists "allow_all_anon"                        on public.cantieri;
drop policy if exists "allow_all_anon"                        on public.sopralluoghi;
drop policy if exists "allow_all_anon"                        on public.imprese;
drop policy if exists "allow_all_anon"                        on public.impostazioni_studio;

-- ── 3. Policy SOLO utenti autenticati (`authenticated`) ──────
create policy "authenticated_all_cantieri"
  on public.cantieri
  for all
  to authenticated
  using (true)
  with check (true);

create policy "authenticated_all_sopralluoghi"
  on public.sopralluoghi
  for all
  to authenticated
  using (true)
  with check (true);

create policy "authenticated_all_imprese"
  on public.imprese
  for all
  to authenticated
  using (true)
  with check (true);

create policy "authenticated_all_impostazioni_studio"
  on public.impostazioni_studio
  for all
  to authenticated
  using (true)
  with check (true);

-- ── 4. Sicurezza Storage bucket `foto-sopralluoghi` ──────────
-- Lettura immagini tramite URL pubblico mantenuta per anteprime/PDF,
-- mentre caricamento, modifica ed eliminazione file sono consentiti
-- SOLO agli utenti autenticati.
drop policy if exists "foto_sopralluoghi_public_read"  on storage.objects;
drop policy if exists "foto_sopralluoghi_auth_insert"  on storage.objects;
drop policy if exists "foto_sopralluoghi_auth_update"  on storage.objects;
drop policy if exists "foto_sopralluoghi_auth_delete"  on storage.objects;

create policy "foto_sopralluoghi_public_read"
  on storage.objects
  for select
  to public
  using (bucket_id = 'foto-sopralluoghi');

create policy "foto_sopralluoghi_auth_insert"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'foto-sopralluoghi');

create policy "foto_sopralluoghi_auth_update"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'foto-sopralluoghi')
  with check (bucket_id = 'foto-sopralluoghi');

create policy "foto_sopralluoghi_auth_delete"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'foto-sopralluoghi');
