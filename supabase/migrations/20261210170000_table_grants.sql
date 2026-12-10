-- ASCEND · droits explicites sur les tables.
-- Les projets Supabase récents n'accordent plus automatiquement les droits
-- SELECT/INSERT/UPDATE/DELETE aux rôles de l'API sur les nouvelles tables.
-- RLS reste le garde-fou ligne par ligne ; ces droits ouvrent seulement l'accès
-- à la table pour les utilisateurs connectés. Le rôle anon ne reçoit rien.

grant select on public.domains to authenticated;

-- Profil et réglages : créés par le trigger d'inscription, jamais insérés ni supprimés par le client.
grant select, update on public.profiles, public.user_settings to authenticated;

grant select, insert, update, delete on
  public.consents,
  public.life_visions,
  public.annual_plans,
  public.goals,
  public.milestones,
  public.actions,
  public.habits,
  public.habit_logs,
  public.journal_entries,
  public.reviews,
  public.review_answers,
  public.domain_ratings
to authenticated;

grant select, insert, update, delete on all tables in schema public to service_role;
