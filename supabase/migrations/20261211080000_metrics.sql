-- ASCEND · G2 : mesures suivies par domaine (poids, sommeil, pages lues, épargne…).
-- Modèle commun aux cinq domaines : une définition de mesure et ses relevés datés.

create table public.metrics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  domain_code text not null references public.domains (code),
  name text not null check (char_length(name) between 1 and 80),
  unit text check (char_length(unit) <= 24),
  -- Sens souhaité : 'up' plus c'est haut mieux c'est, 'down' l'inverse, 'neutral' sans jugement.
  direction text not null default 'up' check (direction in ('up', 'down', 'neutral')),
  target_value numeric,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index metrics_user_domain_idx on public.metrics (user_id, domain_code);

create table public.metric_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  metric_id uuid not null references public.metrics (id) on delete cascade,
  recorded_on date not null,
  value numeric not null check (value > -1e12 and value < 1e12),
  note text check (char_length(note) <= 280),
  created_at timestamptz not null default now(),
  -- Un relevé par jour et par mesure : saisir à nouveau le même jour le remplace.
  unique (metric_id, recorded_on)
);
create index metric_entries_user_idx on public.metric_entries (user_id);

create trigger metrics_updated_at before update on public.metrics
  for each row execute function public.set_updated_at();

create trigger metric_entries_metric_owner before insert or update on public.metric_entries
  for each row execute function public.assert_same_owner('metrics', 'metric_id');

alter table public.metrics enable row level security;
alter table public.metric_entries enable row level security;

create policy "metrics: propriétaire uniquement" on public.metrics
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "metric_entries: propriétaire uniquement" on public.metric_entries
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.metrics, public.metric_entries to authenticated;
grant select, insert, update, delete on public.metrics, public.metric_entries to service_role;
