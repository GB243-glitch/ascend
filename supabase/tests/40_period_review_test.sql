-- submit_period_review : bornes de période, verrouillage, isolation.
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000e1', 'e1@example.test');

do $$ begin
  assert public.period_bounds_valid('week', '2026-12-07', '2026-12-13'), 'semaine lundi-dimanche';
  assert not public.period_bounds_valid('week', '2026-12-08', '2026-12-14'), 'semaine qui ne commence pas un lundi';
  assert public.period_bounds_valid('month', '2026-02-01', '2026-02-28'), 'février';
  assert not public.period_bounds_valid('month', '2026-02-01', '2026-02-27'), 'mois tronqué';
  assert public.period_bounds_valid('quarter', '2026-10-01', '2026-12-31'), 'trimestre';
  assert public.period_bounds_valid('year', '2026-01-01', '2026-12-31'), 'année';
  assert not public.period_bounds_valid('day', '2026-12-10', '2026-12-10'), 'jour exclu';
end $$;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false);

select public.submit_period_review(
  'month',
  date_trunc('month', current_date)::date,
  (date_trunc('month', current_date) + interval '1 month' - interval '1 day')::date,
  '{"physical": 6, "financial": 8}'::jsonb,
  '{"wins": "Épargne régulière", "lessons": "", "next": "Courir deux fois par semaine"}'::jsonb
);

do $$ begin
  assert (select count(*) from public.reviews where period = 'month' and status = 'submitted') = 1, 'revue du mois soumise';
  assert (select count(*) from public.review_answers) = 2, 'réponse vide ignorée';
end $$;

do $$ begin
  begin
    perform public.submit_period_review(
      'month', date_trunc('month', current_date)::date,
      (date_trunc('month', current_date) + interval '1 month' - interval '1 day')::date,
      '{"physical": 9}'::jsonb, null);
    raise exception 'ÉCHEC : revue du mois soumise deux fois';
  exception when raise_exception then
    if sqlerrm like 'ÉCHEC%' then raise; end if;
  end;
  begin
    perform public.submit_period_review('week', current_date + 30, current_date + 36, '{"physical": 5}'::jsonb, null);
    raise exception 'ÉCHEC : période future acceptée';
  exception when raise_exception then
    if sqlerrm like 'ÉCHEC%' then raise; end if;
  end;
  begin
    perform public.submit_period_review('day', current_date, current_date, '{"physical": 5}'::jsonb, null);
    raise exception 'ÉCHEC : revue du jour acceptée par la fonction de période';
  exception when raise_exception then
    if sqlerrm like 'ÉCHEC%' then raise; end if;
  end;
end $$;

reset role;
set role anon;
do $$ begin
  begin
    perform public.submit_period_review('year', '2026-01-01', '2026-12-31', '{"physical": 5}'::jsonb, null);
    raise exception 'ÉCHEC : anonyme autorisé';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
select 'Tests des revues de période passés' as resultat;
