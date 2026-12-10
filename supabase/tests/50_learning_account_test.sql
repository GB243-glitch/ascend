-- Learning Center et suppression de compte.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000f1', 'f1@example.test'),
  ('00000000-0000-0000-0000-0000000000f2', 'f2@example.test');

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000f1', false);

insert into public.learning_progress (user_id, item_slug) values ('00000000-0000-0000-0000-0000000000f1', 'regle-des-deux-minutes');
insert into public.goals (user_id, domain_code, horizon, title) values ('00000000-0000-0000-0000-0000000000f1', 'physical', 'month', 'Marcher');

do $$ begin
  begin
    insert into public.learning_progress (user_id, item_slug) values ('00000000-0000-0000-0000-0000000000f1', '../Pas Valide');
    raise exception 'ÉCHEC : identifiant de fiche invalide accepté';
  exception when check_violation then null;
  end;
end $$;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000f2', false);
do $$ begin
  assert (select count(*) from public.learning_progress) = 0, 'F2 ne voit pas les lectures de F1';
end $$;
-- F2 supprime son propre compte : F1 n'est pas touché.
select public.delete_my_account();

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000f1', false);
select public.delete_my_account();

reset role;
do $$ begin
  assert (select count(*) from auth.users where id in ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f2')) = 0, 'comptes supprimés';
  assert (select count(*) from public.learning_progress where user_id = '00000000-0000-0000-0000-0000000000f1') = 0, 'lectures supprimées';
  assert (select count(*) from public.goals where user_id = '00000000-0000-0000-0000-0000000000f1') = 0, 'objectifs supprimés';
  assert (select count(*) from public.profiles where user_id = '00000000-0000-0000-0000-0000000000f1') = 0, 'profil supprimé';
  assert (select count(*) from auth.users) > 0, 'les autres comptes restent';
end $$;

set role anon;
do $$ begin
  begin
    perform public.delete_my_account();
    raise exception 'ÉCHEC : anonyme autorisé';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
select 'Tests Learning Center et suppression de compte passés' as resultat;
