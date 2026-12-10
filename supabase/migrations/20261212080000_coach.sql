-- ASCEND · H : Coach IA. Le coach propose, l'utilisateur décide.
-- Une analyse par jour au plus (coût maîtrisé) ; chaque proposition reste
-- sans effet tant que l'utilisateur ne l'accepte pas.

create table public.coach_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  analysis_date date not null,
  status text not null default 'pending' check (status in ('pending', 'ready')),
  summary text check (char_length(summary) <= 1500),
  domains text[] not null default '{}',
  model text check (char_length(model) <= 60),
  created_at timestamptz not null default now(),
  unique (user_id, analysis_date),
  check (status = 'pending' or summary is not null)
);

create table public.coach_recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  analysis_id uuid not null references public.coach_analyses (id) on delete cascade,
  domain_code text not null references public.domains (code),
  title text not null check (char_length(title) between 1 and 120),
  rationale text not null check (char_length(rationale) between 1 and 600),
  kind text not null check (kind in ('habit', 'action')),
  item_title text not null check (char_length(item_title) between 1 and 120),
  weekdays smallint[] check (weekdays <@ '{0,1,2,3,4,5,6}'::smallint[] and cardinality(weekdays) between 1 and 7),
  due_in_days smallint check (due_in_days between 0 and 30),
  status text not null default 'proposed' check (status in ('proposed', 'accepted', 'dismissed')),
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  check ((kind = 'habit') = (weekdays is not null)),
  check ((kind = 'action') = (due_in_days is not null)),
  check ((status = 'proposed') = (decided_at is null))
);

create index coach_recommendations_analysis on public.coach_recommendations (analysis_id);

create trigger coach_recommendations_analysis_owner before insert or update on public.coach_recommendations
  for each row execute function public.assert_same_owner('coach_analyses', 'analysis_id');

alter table public.coach_analyses enable row level security;
alter table public.coach_recommendations enable row level security;
create policy "coach_analyses: propriétaire uniquement" on public.coach_analyses
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "coach_recommendations: propriétaire uniquement" on public.coach_recommendations
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Une proposition décidée ne revient pas en arrière, et son contenu ne change pas.
create or replace function public.prevent_recommendation_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status <> 'proposed' then
    raise exception 'Cette proposition a déjà été traitée.';
  end if;
  if (new.title, new.rationale, new.kind, new.item_title, new.weekdays, new.due_in_days, new.domain_code, new.analysis_id)
     is distinct from
     (old.title, old.rationale, old.kind, old.item_title, old.weekdays, old.due_in_days, old.domain_code, old.analysis_id) then
    raise exception 'Le contenu d''une proposition ne se modifie pas.';
  end if;
  return new;
end;
$$;

create trigger coach_recommendations_locked before update on public.coach_recommendations
  for each row execute function public.prevent_recommendation_change();

-- Accepter une proposition crée l'habitude ou l'action correspondante, en une seule transaction.
create or replace function public.accept_coach_recommendation(p_id uuid, p_today date)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  r public.coach_recommendations;
begin
  if p_today is null or abs(p_today - current_date) > 1 then
    raise exception 'Date du jour invalide.';
  end if;
  select * into r from public.coach_recommendations
    where id = p_id and status = 'proposed'
    for update;
  if not found then
    raise exception 'Proposition introuvable ou déjà traitée.';
  end if;
  if r.kind = 'habit' then
    insert into public.habits (user_id, domain_code, title, weekdays)
      values (r.user_id, r.domain_code, r.item_title, r.weekdays);
  else
    insert into public.actions (user_id, domain_code, title, planned_on)
      values (r.user_id, r.domain_code, r.item_title, p_today + r.due_in_days);
  end if;
  update public.coach_recommendations set status = 'accepted', decided_at = now() where id = p_id;
end;
$$;

revoke execute on function public.accept_coach_recommendation(uuid, date) from public, anon;
grant execute on function public.accept_coach_recommendation(uuid, date) to authenticated;

grant select, insert, update, delete on public.coach_analyses to authenticated;
grant select, insert on public.coach_recommendations to authenticated;
grant update (status, decided_at) on public.coach_recommendations to authenticated;
grant select, insert, update, delete on public.coach_analyses, public.coach_recommendations to service_role;
