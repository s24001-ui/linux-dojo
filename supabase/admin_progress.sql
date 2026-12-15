-- 管理者ページのエラー修復・シナリオ進捗
-- 管理者判定用の is_teacher() が作成済みであること。
create or replace function admin_student_practice_overview()
returns table (
  user_id integer,
  cleared_repairs integer,
  total_repairs integer,
  cleared_scenarios integer,
  total_scenarios integer
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not coalesce(is_teacher(), false) then
    raise exception 'not_authorized';
  end if;

  return query
  select
    u.id::integer,
    coalesce(progress.cleared_repairs, 0)::integer,
    totals.total_repairs,
    coalesce(progress.cleared_scenarios, 0)::integer,
    totals.total_scenarios
  from users u
  cross join lateral (
    select
      (count(*) filter (where q.question_type = 'repair'))::integer as total_repairs,
      (count(*) filter (where q.question_type = 'scenario'))::integer as total_scenarios
    from questions q
    where q.question_type in ('repair', 'scenario')
      and (q.created_by is null or q.created_by = u.id)
  ) totals
  left join lateral (
    select
      (count(distinct q.id) filter (where q.question_type = 'repair'))::integer as cleared_repairs,
      (count(distinct q.id) filter (where q.question_type = 'scenario'))::integer as cleared_scenarios
    from answer_logs a
    join questions q on q.id = a.question_id
    where a.user_id = u.id
      and a.is_correct
      and q.question_type in ('repair', 'scenario')
      and (q.created_by is null or q.created_by = u.id)
  ) progress on true
  order by u.id;
end;
$$;

revoke all on function admin_student_practice_overview() from public;
revoke all on function admin_student_practice_overview() from anon;
grant execute on function admin_student_practice_overview() to authenticated;
