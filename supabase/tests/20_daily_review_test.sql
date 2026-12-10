-- submit_daily_review : écriture atomique, verrouillage, isolation.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000c', 'c@example.test');

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);

select public.submit_daily_review(
  current_date,
  '{"physical": 7, "intellectual": 5, "relational": 8, "spiritual": 6, "financial": 4}'::jsonb,
  '{"wins": "Séance de sport faite", "improve": "  ", "tomorrow": "Finir le rapport"}'::jsonb
);

do $$ begin
  assert (select count(*) from public.reviews where status = 'submitted' and period = 'day') = 1, 'revue soumise';
  assert (select count(*) from public.domain_ratings) = 5, 'cinq notes enregistrées';
  assert (select count(*) from public.review_answers) = 2, 'réponses vides ignorées';
  assert (select round(avg(rating), 1) from public.domain_ratings) = 6.0, 'moyenne des notes';
end $$;

-- Une seconde soumission du même jour est refusée.
do $$ begin
  begin
    perform public.submit_daily_review(current_date, '{"physical": 9}'::jsonb, null);
    raise exception 'ÉCHEC : revue soumise deux fois';
  exception when raise_exception then
    if sqlerrm like 'ÉCHEC%' then raise; end if;
  end;
end $$;

-- Note hors bornes, domaine inconnu, date lointaine : refusés sans rien écrire.
do $$ begin
  begin
    perform public.submit_daily_review(current_date - 1, '{"physical": 11}'::jsonb, null);
    raise exception 'ÉCHEC : note 11 acceptée';
  exception when check_violation then null;
  end;
  begin
    perform public.submit_daily_review(current_date - 1, '{"cuisine": 5}'::jsonb, null);
    raise exception 'ÉCHEC : domaine inconnu accepté';
  exception when foreign_key_violation then null;
  end;
  begin
    perform public.submit_daily_review(current_date - 30, '{"physical": 5}'::jsonb, null);
    raise exception 'ÉCHEC : date lointaine acceptée';
  exception when raise_exception then
    if sqlerrm like 'ÉCHEC%' then raise; end if;
  end;
  assert (select count(*) from public.reviews) = 1, 'aucune revue partielle';
end $$;

-- Une entrée de journal par jour.
insert into public.journal_entries (user_id, entry_on, mood, body)
values ('00000000-0000-0000-0000-00000000000c', current_date, 4, 'Bonne journée');
do $$ begin
  begin
    insert into public.journal_entries (user_id, entry_on, body)
    values ('00000000-0000-0000-0000-00000000000c', current_date, 'Doublon');
    raise exception 'ÉCHEC : deux entrées de journal le même jour';
  exception when unique_violation then null;
  end;
end $$;

-- Un visiteur anonyme ne peut pas appeler la fonction.
reset role;
set role anon;
do $$ begin
  begin
    perform public.submit_daily_review(current_date, '{"physical": 5}'::jsonb, null);
    raise exception 'ÉCHEC : anonyme autorisé';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
select 'Tests de la revue du soir passés' as resultat;
