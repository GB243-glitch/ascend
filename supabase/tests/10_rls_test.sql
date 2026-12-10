-- RLS and integrity checks. Each check raises on failure; psql runs with
-- ON_ERROR_STOP so the first failure stops the run with a clear message.

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test');

do $$ begin
  assert (select count(*) from public.profiles) = 2, 'profil créé à l''inscription';
  assert (select count(*) from public.user_settings) = 2, 'réglages créés à l''inscription';
end $$;

-- Un utilisateur connecté peut lire et modifier son profil (droits de table accordés).
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
update public.profiles set display_name = 'Awa', timezone = 'Africa/Lagos', onboarded_at = now();
do $$ begin
  assert (select display_name from public.profiles) = 'Awa', 'A modifie son profil';
end $$;
reset role;

-- User A creates data.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);

insert into public.goals (id, user_id, domain_code, horizon, title)
values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'physical', 'quarter', 'Courir 10 km');
insert into public.habits (id, user_id, domain_code, goal_id, title)
values ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'physical', '10000000-0000-0000-0000-000000000001', '8 000 pas');
insert into public.habit_logs (user_id, habit_id, logged_on)
values ('00000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-000000000001', '2026-12-10');
insert into public.reviews (id, user_id, period, period_start, period_end)
values ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'day', '2026-12-10', '2026-12-10');
insert into public.domain_ratings (user_id, review_id, domain_code, rating)
values ('00000000-0000-0000-0000-00000000000a', '30000000-0000-0000-0000-000000000001', 'physical', 7);

do $$ begin
  assert (select count(*) from public.goals) = 1, 'A voit son objectif';
  assert (select count(*) from public.domains) = 5, 'domaines lisibles';
end $$;

-- A cannot write a row owned by B.
do $$ begin
  begin
    insert into public.goals (user_id, domain_code, horizon, title)
    values ('00000000-0000-0000-0000-00000000000b', 'physical', 'month', 'Intrus');
    raise exception 'ÉCHEC : A a écrit une ligne pour B';
  exception when insufficient_privilege then null;
  end;
end $$;

-- A cannot create a profile directly.
do $$ begin
  begin
    insert into public.profiles (user_id) values ('00000000-0000-0000-0000-00000000000a');
    raise exception 'ÉCHEC : insertion directe de profil acceptée';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Submitting a review locks it and its ratings.
update public.reviews set status = 'submitted', submitted_at = now()
where id = '30000000-0000-0000-0000-000000000001';
do $$ begin
  begin
    update public.domain_ratings set rating = 10;
    raise exception 'ÉCHEC : note modifiée après soumission';
  exception when raise_exception then
    if sqlerrm like 'ÉCHEC%' then raise; end if;
  end;
  begin
    update public.reviews set status = 'draft', submitted_at = null;
    raise exception 'ÉCHEC : revue rouverte';
  exception when raise_exception then
    if sqlerrm like 'ÉCHEC%' then raise; end if;
  end;
end $$;

-- User B sees nothing of A and cannot attach to A's data.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
do $$ begin
  assert (select count(*) from public.goals) = 0, 'B ne voit pas les objectifs de A';
  assert (select count(*) from public.habit_logs) = 0, 'B ne voit pas les saisies de A';
  assert (select count(*) from public.profiles) = 1, 'B ne voit que son profil';
end $$;

do $$ begin
  begin
    insert into public.habits (user_id, domain_code, goal_id, title)
    values ('00000000-0000-0000-0000-00000000000b', 'physical', '10000000-0000-0000-0000-000000000001', 'Détournement');
    raise exception 'ÉCHEC : B a rattaché une habitude à l''objectif de A';
  exception when raise_exception then
    if sqlerrm like 'ÉCHEC%' then raise; end if;
  end;
end $$;

update public.goals set title = 'Piraté';
reset role;
do $$ begin
  assert (select title from public.goals where id = '10000000-0000-0000-0000-000000000001') = 'Courir 10 km', 'B n''a pas modifié A';
end $$;

-- Anonymous visitors see nothing.
set role anon;
select set_config('request.jwt.claim.sub', '', false);
do $$ begin
  begin
    perform count(*) from public.goals;
    raise exception 'ÉCHEC : un visiteur anonyme lit la table des objectifs';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
select 'Tous les tests RLS sont passés' as resultat;
