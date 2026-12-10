-- ASCEND · G1 : soumission atomique de la revue du soir.
-- La revue, ses notes par domaine et ses réponses sont écrites en une seule
-- transaction, puis la revue est verrouillée (trigger reviews_locked).
-- security invoker : les politiques RLS de l'appelant s'appliquent.

create or replace function public.submit_daily_review(p_day date, p_ratings jsonb, p_answers jsonb)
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
  -- Une revue du soir porte sur aujourd'hui ou sur un jour très proche
  -- (fuseaux horaires, revue faite après minuit).
  if p_day is null or p_day < current_date - 2 or p_day > current_date + 1 then
    raise exception 'Date de revue invalide.';
  end if;
  if jsonb_typeof(p_ratings) is distinct from 'object' or (select count(*) from jsonb_object_keys(p_ratings)) = 0 then
    raise exception 'Notez au moins un domaine.';
  end if;
  if p_answers is not null and jsonb_typeof(p_answers) <> 'object' then
    raise exception 'Réponses invalides.';
  end if;

  insert into public.reviews (user_id, period, period_start, period_end)
  values (v_user, 'day', p_day, p_day)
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

revoke execute on function public.submit_daily_review(date, jsonb, jsonb) from public, anon;
grant execute on function public.submit_daily_review(date, jsonb, jsonb) to authenticated;

-- Une seule entrée de journal par jour : le journal se complète au fil de la journée.
create unique index journal_entries_user_day_unique on public.journal_entries (user_id, entry_on);
drop index public.journal_entries_user_day_idx;
