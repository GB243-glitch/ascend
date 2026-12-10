-- ASCEND · G3 : revues de la semaine, du mois, du trimestre et de l'année.
-- Même principe que la revue du soir : écriture atomique puis verrouillage.

create or replace function public.period_bounds_valid(p_period text, p_start date, p_end date)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case p_period
    when 'week' then extract(isodow from p_start) = 1 and p_end = p_start + 6
    when 'month' then p_start = date_trunc('month', p_start)::date
      and p_end = (date_trunc('month', p_start) + interval '1 month' - interval '1 day')::date
    when 'quarter' then p_start = date_trunc('quarter', p_start)::date
      and p_end = (date_trunc('quarter', p_start) + interval '3 months' - interval '1 day')::date
    when 'year' then p_start = date_trunc('year', p_start)::date
      and p_end = (date_trunc('year', p_start) + interval '1 year' - interval '1 day')::date
    else false
  end;
$$;

create or replace function public.submit_period_review(
  p_period text, p_start date, p_end date, p_ratings jsonb, p_answers jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_review uuid;
begin
  if v_user is null then
    raise exception 'Connexion requise.';
  end if;
  if p_period not in ('week', 'month', 'quarter', 'year') or not public.period_bounds_valid(p_period, p_start, p_end) then
    raise exception 'Période de revue invalide.';
  end if;
  -- La période en cours ou la précédente : on ne fait pas le bilan d'une période à venir.
  if p_start > current_date + 1 or p_end < current_date - 400 then
    raise exception 'Période de revue invalide.';
  end if;
  if jsonb_typeof(p_ratings) is distinct from 'object' or (select count(*) from jsonb_object_keys(p_ratings)) = 0 then
    raise exception 'Notez au moins un domaine.';
  end if;
  if p_answers is not null and jsonb_typeof(p_answers) <> 'object' then
    raise exception 'Réponses invalides.';
  end if;

  insert into public.reviews (user_id, period, period_start, period_end)
  values (v_user, p_period, p_start, p_end)
  on conflict (user_id, period, period_start) do update set updated_at = now()
  returning id into v_review;

  delete from public.domain_ratings where review_id = v_review;
  delete from public.review_answers where review_id = v_review;

  insert into public.domain_ratings (user_id, review_id, domain_code, rating)
  select v_user, v_review, r.key, (r.value)::smallint
  from jsonb_each_text(p_ratings) as r;

  insert into public.review_answers (user_id, review_id, question_key, answer)
  select v_user, v_review, a.key, btrim(a.value)
  from jsonb_each_text(coalesce(p_answers, '{}'::jsonb)) as a
  where btrim(coalesce(a.value, '')) <> '';

  update public.reviews
  set status = 'submitted', submitted_at = now()
  where id = v_review;

  return v_review;
end;
$$;

revoke execute on function public.period_bounds_valid(text, date, date) from public, anon;
grant execute on function public.period_bounds_valid(text, date, date) to authenticated;
revoke execute on function public.submit_period_review(text, date, date, jsonb, jsonb) from public, anon;
grant execute on function public.submit_period_review(text, date, date, jsonb, jsonb) to authenticated;
