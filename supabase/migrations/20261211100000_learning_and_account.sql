-- ASCEND · G4 : suivi du Learning Center et suppression de compte.

create table public.learning_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- Identifiant de la fiche, défini dans le code de l'application.
  item_slug text not null check (item_slug ~ '^[a-z0-9-]{1,80}$'),
  completed_at timestamptz not null default now(),
  unique (user_id, item_slug)
);

alter table public.learning_progress enable row level security;
create policy "learning_progress: propriétaire uniquement" on public.learning_progress
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, delete on public.learning_progress to authenticated;
grant select, insert, update, delete on public.learning_progress to service_role;

-- Suppression du compte par son titulaire. Toutes les tables de l'utilisateur
-- référencent auth.users avec on delete cascade : tout part avec le compte.
-- security definer car le rôle authenticated n'a aucun droit sur auth.users ;
-- la fonction ne supprime que la ligne de l'appelant.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'Connexion requise.';
  end if;
  delete from auth.users where id = v_user;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
