-- Mesures : isolation entre utilisateurs, un relevé par jour, rattachement protégé.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000d1', 'd1@example.test'),
  ('00000000-0000-0000-0000-0000000000d2', 'd2@example.test');

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', false);

insert into public.metrics (id, user_id, domain_code, name, unit, direction)
values ('40000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000d1', 'physical', 'Poids', 'kg', 'down');
insert into public.metric_entries (user_id, metric_id, recorded_on, value)
values ('00000000-0000-0000-0000-0000000000d1', '40000000-0000-0000-0000-000000000001', '2026-12-10', 72.4);

-- Un second relevé le même jour remplace le premier (upsert).
insert into public.metric_entries (user_id, metric_id, recorded_on, value)
values ('00000000-0000-0000-0000-0000000000d1', '40000000-0000-0000-0000-000000000001', '2026-12-10', 72.1)
on conflict (metric_id, recorded_on) do update set value = excluded.value;

do $$ begin
  assert (select count(*) from public.metric_entries) = 1, 'un relevé par jour';
  assert (select value from public.metric_entries) = 72.1, 'relevé remplacé';
end $$;

do $$ begin
  begin
    insert into public.metrics (user_id, domain_code, name, direction)
    values ('00000000-0000-0000-0000-0000000000d1', 'physical', 'Bizarre', 'sideways');
    raise exception 'ÉCHEC : sens inconnu accepté';
  exception when check_violation then null;
  end;
end $$;

-- D2 ne voit rien et ne peut pas écrire dans la mesure de D1.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d2', false);
do $$ begin
  assert (select count(*) from public.metrics) = 0, 'D2 ne voit pas les mesures de D1';
  assert (select count(*) from public.metric_entries) = 0, 'D2 ne voit pas les relevés de D1';
  begin
    insert into public.metric_entries (user_id, metric_id, recorded_on, value)
    values ('00000000-0000-0000-0000-0000000000d2', '40000000-0000-0000-0000-000000000001', '2026-12-11', 1);
    raise exception 'ÉCHEC : D2 a écrit dans la mesure de D1';
  exception when raise_exception then
    if sqlerrm like 'ÉCHEC%' then raise; end if;
  end;
end $$;

reset role;
set role anon;
do $$ begin
  begin
    perform count(*) from public.metrics;
    raise exception 'ÉCHEC : anonyme lit les mesures';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
select 'Tests des mesures passés' as resultat;
