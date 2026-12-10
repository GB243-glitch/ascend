-- Coach IA : une analyse par jour, propositions isolées et validées par l'utilisateur.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c1', 'c1@example.test'),
  ('00000000-0000-0000-0000-0000000000c2', 'c2@example.test');

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);

insert into public.coach_analyses (id, user_id, analysis_date, status, summary)
  values ('00000000-0000-0000-0000-00000000a001', '00000000-0000-0000-0000-0000000000c1', current_date, 'ready', 'Bonne semaine.');

-- Une seule analyse par jour.
do $$ begin
  begin
    insert into public.coach_analyses (user_id, analysis_date) values ('00000000-0000-0000-0000-0000000000c1', current_date);
    raise exception 'ÉCHEC : deuxième analyse du jour acceptée';
  exception when unique_violation then null;
  end;
end $$;

insert into public.coach_recommendations (id, user_id, analysis_id, domain_code, title, rationale, kind, item_title, weekdays) values
  ('00000000-0000-0000-0000-00000000b001', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000a001',
   'physical', 'Bouger un peu', 'Vos notes physiques baissent.', 'habit', 'Marcher 10 minutes', '{1,3,5}');
insert into public.coach_recommendations (id, user_id, analysis_id, domain_code, title, rationale, kind, item_title, due_in_days) values
  ('00000000-0000-0000-0000-00000000b002', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000a001',
   'financial', 'Faire le point', 'Aucune mesure financière.', 'action', 'Lister mes dépenses fixes', 2),
  ('00000000-0000-0000-0000-00000000b003', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000a001',
   'relational', 'Appeler un proche', 'Note relationnelle en baisse.', 'action', 'Appeler un ami', 0);

-- Une habitude sans jours est refusée.
do $$ begin
  begin
    insert into public.coach_recommendations (user_id, analysis_id, domain_code, title, rationale, kind, item_title)
      values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000a001', 'physical', 'x', 'y', 'habit', 'z');
    raise exception 'ÉCHEC : habitude sans jours acceptée';
  exception when check_violation then null;
  end;
end $$;

-- Rien n'est créé tant que l'utilisateur n'accepte pas.
do $$ begin
  assert (select count(*) from public.habits) = 0, 'aucune habitude avant validation';
end $$;

select public.accept_coach_recommendation('00000000-0000-0000-0000-00000000b001', current_date);
select public.accept_coach_recommendation('00000000-0000-0000-0000-00000000b002', current_date);
update public.coach_recommendations set status = 'dismissed', decided_at = now() where id = '00000000-0000-0000-0000-00000000b003';

do $$ begin
  assert (select count(*) from public.habits where title = 'Marcher 10 minutes' and weekdays = '{1,3,5}') = 1, 'habitude créée';
  assert (select planned_on from public.actions where title = 'Lister mes dépenses fixes') = current_date + 2, 'action planifiée';
  assert (select count(*) from public.actions where title = 'Appeler un ami') = 0, 'proposition ignorée sans effet';
  assert (select status from public.coach_recommendations where id = '00000000-0000-0000-0000-00000000b003') = 'dismissed', 'ignorée';
end $$;

-- Une proposition traitée ne s'accepte pas deux fois et ne se rouvre pas.
do $$ begin
  begin
    perform public.accept_coach_recommendation('00000000-0000-0000-0000-00000000b001', current_date);
    raise exception 'ÉCHEC : double acceptation';
  exception when raise_exception then
    if sqlerrm like 'ÉCHEC%' then raise; end if;
  end;
  begin
    update public.coach_recommendations set status = 'proposed', decided_at = null where id = '00000000-0000-0000-0000-00000000b003';
    raise exception 'ÉCHEC : proposition rouverte';
  exception when raise_exception then
    if sqlerrm like 'ÉCHEC%' then raise; end if;
  end;
  begin
    update public.coach_recommendations set title = 'autre' where id = '00000000-0000-0000-0000-00000000b002';
    raise exception 'ÉCHEC : contenu modifié';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Un autre utilisateur ne voit rien et ne peut rien accepter.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c2', false);
do $$ begin
  assert (select count(*) from public.coach_analyses) = 0, 'C2 ne voit pas les analyses de C1';
  assert (select count(*) from public.coach_recommendations) = 0, 'C2 ne voit pas les propositions de C1';
  begin
    insert into public.coach_recommendations (user_id, analysis_id, domain_code, title, rationale, kind, item_title, due_in_days)
      values ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000a001', 'physical', 'x', 'y', 'action', 'z', 1);
    raise exception 'ÉCHEC : proposition rattachée à l''analyse d''un autre';
  exception when raise_exception then
    if sqlerrm like 'ÉCHEC%' then raise; end if;
  end;
  begin
    perform public.accept_coach_recommendation('00000000-0000-0000-0000-00000000b003', current_date);
    raise exception 'ÉCHEC : acceptation par un autre utilisateur';
  exception when raise_exception then
    if sqlerrm like 'ÉCHEC%' then raise; end if;
  end;
end $$;

reset role;
select 'Tests du Coach IA passés' as resultat;
