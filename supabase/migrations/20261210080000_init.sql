-- ASCEND · schéma initial (socle, planification, évaluation quotidienne)
-- Voir docs/architecture.md, section « Modèle de données ».
-- Règle : chaque table propre à un utilisateur porte user_id et une politique
-- RLS user_id = auth.uid(). Les tables de référence sont en lecture seule.

-- ---------------------------------------------------------------------------
-- Utilitaires
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Référence : les cinq domaines de vie
-- ---------------------------------------------------------------------------
create table public.domains (
  code text primary key check (code in ('physical', 'intellectual', 'relational', 'spiritual', 'financial')),
  label text not null,
  color text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  position smallint not null unique
);

insert into public.domains (code, label, color, position) values
  ('physical', 'Physique', '#38BFA7', 1),
  ('intellectual', 'Intellectuel', '#9278F6', 2),
  ('relational', 'Relationnel', '#EE987D', 3),
  ('spiritual', 'Spirituel', '#78B98A', 4),
  ('financial', 'Financier', '#D5B65F', 5);

alter table public.domains enable row level security;
create policy "domains: lecture pour les utilisateurs connectés"
  on public.domains for select to authenticated using (true);

-- ---------------------------------------------------------------------------
-- Socle : profil, réglages, consentements
-- ---------------------------------------------------------------------------
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  birth_date date,
  timezone text not null default 'Europe/Paris',
  locale text not null default 'fr' check (locale in ('fr', 'en')),
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  theme text not null default 'system' check (theme in ('system', 'dark', 'light')),
  companion_enabled boolean not null default true,
  companion_variant text not null default 'none' check (companion_variant in ('none', 'female', 'male')),
  reduced_motion boolean not null default false,
  morning_ritual_at time not null default '07:30',
  evening_review_at time not null default '21:00',
  weekly_review_day smallint not null default 0 check (weekly_review_day between 0 and 6),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  domain_code text not null references public.domains (code),
  scope text not null check (scope in ('ai_read', 'analytics')),
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  check (revoked_at is null or revoked_at >= granted_at)
);
-- Un seul consentement actif par utilisateur, domaine et portée.
create unique index consents_active_unique
  on public.consents (user_id, domain_code, scope) where revoked_at is null;

-- Création automatique du profil et des réglages à l'inscription.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id) values (new.id);
  insert into public.user_settings (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Planification : vision, objectifs, jalons, actions, habitudes
-- ---------------------------------------------------------------------------
create table public.life_visions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  statement text not null check (char_length(statement) between 1 and 4000),
  core_values text[] not null default '{}',
  version integer not null check (version > 0),
  created_at timestamptz not null default now(),
  unique (user_id, version)
);

create table public.annual_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  year smallint not null check (year between 2000 and 2100),
  theme text check (char_length(theme) <= 120),
  intentions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, year)
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  domain_code text not null references public.domains (code),
  parent_goal_id uuid references public.goals (id) on delete set null,
  annual_plan_id uuid references public.annual_plans (id) on delete set null,
  horizon text not null check (horizon in ('year', 'quarter', 'month')),
  title text not null check (char_length(title) between 1 and 160),
  success_criterion text check (char_length(success_criterion) <= 500),
  target_value numeric,
  target_unit text check (char_length(target_unit) <= 24),
  due_on date,
  status text not null default 'active' check (status in ('active', 'paused', 'completed', 'abandoned')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (parent_goal_id is null or parent_goal_id <> id),
  check ((status = 'completed') = (completed_at is not null))
);
create index goals_user_status_idx on public.goals (user_id, status);
create index goals_parent_idx on public.goals (parent_goal_id);

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  goal_id uuid not null references public.goals (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  due_on date,
  reached_at timestamptz,
  position smallint not null default 0,
  created_at timestamptz not null default now()
);
create index milestones_goal_idx on public.milestones (goal_id);

create table public.actions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  goal_id uuid references public.goals (id) on delete set null,
  domain_code text not null references public.domains (code),
  title text not null check (char_length(title) between 1 and 160),
  planned_on date not null,
  priority smallint not null default 2 check (priority between 1 and 3),
  done_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index actions_user_day_idx on public.actions (user_id, planned_on);

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  domain_code text not null references public.domains (code),
  goal_id uuid references public.goals (id) on delete set null,
  title text not null check (char_length(title) between 1 and 120),
  -- Jours de la semaine (0 = dimanche) où l'habitude est attendue.
  weekdays smallint[] not null default '{0,1,2,3,4,5,6}'
    check (weekdays <@ '{0,1,2,3,4,5,6}'::smallint[] and cardinality(weekdays) between 1 and 7),
  target_value numeric,
  target_unit text check (char_length(target_unit) <= 24),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index habits_user_active_idx on public.habits (user_id, active);

create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  habit_id uuid not null references public.habits (id) on delete cascade,
  logged_on date not null,
  done boolean not null default true,
  value numeric,
  created_at timestamptz not null default now(),
  unique (habit_id, logged_on)
);
create index habit_logs_user_day_idx on public.habit_logs (user_id, logged_on);

-- ---------------------------------------------------------------------------
-- Évaluation : journal, revues, notes par domaine
-- ---------------------------------------------------------------------------
create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  entry_on date not null,
  mood smallint check (mood between 1 and 5),
  gratitude text check (char_length(gratitude) <= 1000),
  body text check (char_length(body) <= 20000),
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index journal_entries_user_day_idx on public.journal_entries (user_id, entry_on);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  period text not null check (period in ('day', 'week', 'month', 'quarter', 'year')),
  period_start date not null,
  period_end date not null,
  status text not null default 'draft' check (status in ('draft', 'submitted')),
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, period, period_start),
  check (period_end >= period_start),
  check ((status = 'submitted') = (submitted_at is not null))
);

create table public.review_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  review_id uuid not null references public.reviews (id) on delete cascade,
  question_key text not null check (char_length(question_key) <= 64),
  domain_code text references public.domains (code),
  answer text check (char_length(answer) <= 5000),
  created_at timestamptz not null default now(),
  unique (review_id, question_key, domain_code)
);

create table public.domain_ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  review_id uuid not null references public.reviews (id) on delete cascade,
  domain_code text not null references public.domains (code),
  rating smallint not null check (rating between 1 and 10),
  comment text check (char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  unique (review_id, domain_code)
);

-- Une revue soumise ne se modifie plus : on garde l'historique intact.
create or replace function public.prevent_submitted_review_change()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  review_status text;
begin
  select status into review_status
  from public.reviews
  where id = coalesce(new.review_id, old.review_id);

  if review_status = 'submitted' then
    raise exception 'Cette revue est soumise et ne peut plus être modifiée.';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger review_answers_locked
  before insert or update or delete on public.review_answers
  for each row execute function public.prevent_submitted_review_change();

create trigger domain_ratings_locked
  before insert or update or delete on public.domain_ratings
  for each row execute function public.prevent_submitted_review_change();

create or replace function public.prevent_review_reopen()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'submitted' then
    raise exception 'Cette revue est soumise et ne peut plus être modifiée.';
  end if;
  return new;
end;
$$;

create trigger reviews_locked
  before update on public.reviews
  for each row execute function public.prevent_review_reopen();

-- ---------------------------------------------------------------------------
-- Cohérence : un enfant appartient au même utilisateur que son parent
-- ---------------------------------------------------------------------------
create or replace function public.assert_same_owner()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  parent_table text := tg_argv[0];
  parent_column text := tg_argv[1];
  parent_id uuid;
  owner uuid;
begin
  parent_id := (to_jsonb(new) ->> parent_column)::uuid;
  if parent_id is null then
    return new;
  end if;
  execute format('select user_id from public.%I where id = $1', parent_table)
    into owner using parent_id;
  if owner is distinct from new.user_id then
    raise exception 'Référence vers une donnée d''un autre utilisateur refusée.';
  end if;
  return new;
end;
$$;

create trigger goals_parent_owner before insert or update on public.goals
  for each row execute function public.assert_same_owner('goals', 'parent_goal_id');
create trigger goals_plan_owner before insert or update on public.goals
  for each row execute function public.assert_same_owner('annual_plans', 'annual_plan_id');
create trigger milestones_goal_owner before insert or update on public.milestones
  for each row execute function public.assert_same_owner('goals', 'goal_id');
create trigger actions_goal_owner before insert or update on public.actions
  for each row execute function public.assert_same_owner('goals', 'goal_id');
create trigger habits_goal_owner before insert or update on public.habits
  for each row execute function public.assert_same_owner('goals', 'goal_id');
create trigger habit_logs_habit_owner before insert or update on public.habit_logs
  for each row execute function public.assert_same_owner('habits', 'habit_id');
create trigger review_answers_review_owner before insert or update on public.review_answers
  for each row execute function public.assert_same_owner('reviews', 'review_id');
create trigger domain_ratings_review_owner before insert or update on public.domain_ratings
  for each row execute function public.assert_same_owner('reviews', 'review_id');

-- ---------------------------------------------------------------------------
-- updated_at automatique
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['profiles', 'user_settings', 'annual_plans', 'goals', 'actions', 'habits', 'journal_entries', 'reviews']
  loop
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.set_updated_at()',
      t || '_updated_at', t
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security : chaque utilisateur ne voit et ne modifie que ses lignes
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'user_settings', 'consents', 'life_visions', 'annual_plans', 'goals',
    'milestones', 'actions', 'habits', 'habit_logs', 'journal_entries', 'reviews',
    'review_answers', 'domain_ratings'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',
      t || ': propriétaire uniquement', t
    );
  end loop;
end;
$$;

-- Le profil et les réglages naissent avec le compte : pas de création ni de
-- suppression directe par le client.
revoke insert, delete on public.profiles, public.user_settings from authenticated, anon;
