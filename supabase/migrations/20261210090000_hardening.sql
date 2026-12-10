-- Durcissement après les alertes du conseiller Supabase.

-- handle_new_user n'est appelée que par le déclencheur d'inscription :
-- personne ne doit pouvoir l'exécuter via l'API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Index des clés étrangères utilisées pour les jointures et les suppressions en cascade.
-- Les références à public.domains (5 lignes, jamais supprimées) n'en ont pas besoin.
create index actions_goal_idx on public.actions (goal_id);
create index habits_goal_idx on public.habits (goal_id);
create index goals_annual_plan_idx on public.goals (annual_plan_id);
create index milestones_user_idx on public.milestones (user_id);
create index review_answers_user_idx on public.review_answers (user_id);
create index domain_ratings_user_idx on public.domain_ratings (user_id);
