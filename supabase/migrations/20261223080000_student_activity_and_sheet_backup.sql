-- Student backup for the Google Sheet: sign-ups, sign-ins and lesson progress.

-- 1) Append-only log. No foreign key, so a line stays even if the account is removed.
create table if not exists public.student_activity (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  email text,
  kind text not null check (kind in ('signed up', 'signed in', 'lesson started', 'lesson completed', 'lesson unmarked')),
  lesson_id text,
  at timestamptz not null default now()
);
create index if not exists student_activity_user on public.student_activity (user_id, kind);
alter table public.student_activity enable row level security;
revoke all on public.student_activity from public, anon, authenticated;

-- Logging must never block a sign-in or a saved lesson, so a failure here is only a warning.
create or replace function public.student_log_auth() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.student_activity (user_id, email, kind, at) values (new.id, new.email, 'signed up', coalesce(new.created_at, now()));
  end if;
  if new.last_sign_in_at is not null and (tg_op = 'INSERT' or new.last_sign_in_at is distinct from old.last_sign_in_at) then
    insert into public.student_activity (user_id, email, kind, at) values (new.id, new.email, 'signed in', new.last_sign_in_at);
  end if;
  return null;
exception when others then
  raise warning 'student_log_auth: %', sqlerrm;
  return null;
end $$;

create or replace function public.student_log_lesson() returns trigger
language plpgsql security definer set search_path to '' as $$
declare r record; k text := tg_argv[0];
begin
  if tg_op = 'DELETE' then r := old; else r := new; end if;
  insert into public.student_activity (user_id, email, kind, lesson_id)
  values (r.user_id, (select u.email from auth.users u where u.id = r.user_id), k, r.lesson_id);
  return null;
exception when others then
  raise warning 'student_log_lesson: %', sqlerrm;
  return null;
end $$;
revoke all on function public.student_log_auth(), public.student_log_lesson() from public, anon, authenticated;

create or replace trigger student_log_auth after insert or update of last_sign_in_at on auth.users
  for each row execute function public.student_log_auth();
create or replace trigger student_log_started after insert on public.lesson_watch
  for each row execute function public.student_log_lesson('lesson started');
create or replace trigger student_log_completed after insert on public.lesson_progress
  for each row execute function public.student_log_lesson('lesson completed');
create or replace trigger student_log_unmarked after delete on public.lesson_progress
  for each row execute function public.student_log_lesson('lesson unmarked');

-- History we already have, once.
insert into public.student_activity (user_id, email, kind, lesson_id, at)
select * from (
  select u.id, u.email::text, 'signed up', null::text, u.created_at from auth.users u
  union all select u.id, u.email::text, 'signed in', null, u.last_sign_in_at from auth.users u where u.last_sign_in_at is not null
  union all select p.user_id, u.email::text, 'lesson completed', p.lesson_id, p.completed_at from public.lesson_progress p join auth.users u on u.id = p.user_id
) h where not exists (select 1 from public.student_activity) order by 5;

-- 2) Watch progress only moves forward, even with two tabs or devices open.
create or replace function public.lesson_watch_forward() returns trigger
language plpgsql set search_path to '' as $$
begin
  new.percent := greatest(old.percent, new.percent);
  return new;
end $$;
revoke all on function public.lesson_watch_forward() from public, anon, authenticated;
create or replace trigger lesson_watch_forward before update on public.lesson_watch
  for each row execute function public.lesson_watch_forward();
revoke delete, truncate on public.lesson_watch from anon, authenticated;
revoke truncate on public.lesson_progress from anon, authenticated;

-- 3) Lesson names for the sheet. Update this row when new lessons are published.
insert into public.studio_settings (key, value) values ('course_lessons', $json$[{"id":"introduction","title":"Introduction","module":1},{"id":"menus-settings","title":"Instagram Menus and Settings","module":2},{"id":"security","title":"Instagram Security","module":3},{"id":"first-1000","title":"Starting from Zero to Your First 1,000 Followers","module":4},{"id":"edits-app","title":"Edits App","module":5},{"id":"golden-triangle","title":"The Golden Triangle of Instagram","module":6},{"id":"algorithm","title":"Understanding the Instagram Algorithm","module":7},{"id":"page-subject-identification","title":"Page Subject Identification","module":8},{"id":"interaction-rules","title":"Interaction Rules","module":8},{"id":"following-explore-architecture","title":"Following and Explore Architecture","module":8},{"id":"interaction-techniques","title":"Interaction Techniques","module":8},{"id":"health-score","title":"Health Score","module":9},{"id":"bounce-rate","title":"Bounce Rate","module":9},{"id":"bloggers-username","title":"Username for Bloggers","module":10},{"id":"bloggers-profile-picture","title":"Profile Picture for Bloggers","module":10},{"id":"bloggers-the-name-field","title":"The Name Field for Bloggers","module":10},{"id":"bloggers-bio","title":"Bio for Bloggers","module":10},{"id":"bloggers-highlights","title":"Highlights for Bloggers","module":10},{"id":"bloggers-post-covers","title":"Post Covers for Bloggers","module":10},{"id":"online-shops-username-name","title":"Username and Name for Online Shops","module":10},{"id":"online-shops-profile-picture","title":"Profile Picture for Online Shops","module":10},{"id":"online-shops-bio","title":"Bio for Online Shops","module":10},{"id":"online-shops-highlights","title":"Highlights for Online Shops","module":10},{"id":"online-shops-post-covers","title":"Post Covers for Online Shops","module":10},{"id":"service-businesses-username-name","title":"Username and Name for Service Businesses","module":10},{"id":"service-businesses-profile-picture","title":"Profile Picture for Service Businesses","module":10},{"id":"service-businesses-bio","title":"Bio for Service Businesses","module":10},{"id":"service-businesses-highlights","title":"Highlights for Service Businesses","module":10},{"id":"service-businesses-post-covers","title":"Post Covers for Service Businesses","module":10},{"id":"educational-username-name","title":"Username and Name for Educational Pages","module":10},{"id":"educational-profile-picture","title":"Profile Picture for Educational Pages","module":10},{"id":"educational-bio","title":"Bio for Educational Pages","module":10},{"id":"educational-highlights","title":"Highlights for Educational Pages","module":10},{"id":"educational-post-covers","title":"Post Covers for Educational Pages","module":10},{"id":"art-creative-username-name","title":"Username and Name for Artists & Creatives","module":10},{"id":"art-creative-profile-picture","title":"Profile Picture for Artists & Creatives","module":10},{"id":"art-creative-bio","title":"Bio for Artists & Creatives","module":10},{"id":"art-creative-highlights","title":"Highlights for Artists & Creatives","module":10},{"id":"art-creative-post-covers","title":"Post Covers for Artists & Creatives","module":10},{"id":"comedy-entertainment-username-name","title":"Username and Name for Comedy Creators","module":10},{"id":"comedy-entertainment-profile-picture","title":"Profile Picture for Comedy Creators","module":10},{"id":"comedy-entertainment-bio","title":"Bio for Comedy Creators","module":10},{"id":"comedy-entertainment-highlights","title":"Highlights for Comedy Creators","module":10},{"id":"comedy-entertainment-post-covers","title":"Post Covers for Comedy Creators","module":10},{"id":"facts-information-username-name","title":"Username and Name for Facts Pages","module":10},{"id":"facts-information-profile-picture","title":"Profile Picture for Facts Pages","module":10},{"id":"facts-information-bio","title":"Bio for Facts Pages","module":10},{"id":"facts-information-highlights","title":"Highlights for Facts Pages","module":10},{"id":"facts-information-post-covers","title":"Post Covers for Facts Pages","module":10},{"id":"explore-path","title":"Explore Path","module":11},{"id":"algorithmic-average","title":"Algorithmic Average","module":11},{"id":"content-must-serve-a-purpose","title":"Content Must Serve a Purpose","module":12},{"id":"niche-content","title":"Niche Content","module":12},{"id":"odd-content","title":"Odd Content","module":12},{"id":"content-must-be-entertaining","title":"Content Must Be Entertaining","module":12},{"id":"how-instagram-evaluates-a-post","title":"How Instagram Evaluates a Post","module":12},{"id":"building-your-content-strategy","title":"Building Your Content Strategy","module":12},{"id":"choosing-the-right-content-strategy-for-your-page","title":"Choosing the Right Content Strategy for Your Page","module":12}]$json$::jsonb)
on conflict (key) do update set value = excluded.value;

-- 4) What the sheet reads. Needs the same secret as the Studio backup. Activity comes in pages after p_after.
create or replace function public.student_backup_export(p_secret text, p_after bigint default 0) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare v_lessons jsonb; v_out jsonb;
begin
  if not public.studio_sheet_ok(p_secret) then raise exception 'Not allowed.'; end if;
  select value into v_lessons from public.studio_settings where key = 'course_lessons';
  v_lessons := coalesce(v_lessons, '[]'::jsonb);
  with course as (
    select l->>'id' as id, l->>'title' as title, (l->>'module')::int as module, i as pos from jsonb_array_elements(v_lessons) with ordinality x(l, i)
  ), work as (
    select coalesce(p.user_id, w.user_id) as user_id, coalesce(p.lesson_id, w.lesson_id) as lesson_id, p.completed_at,
      case when p.lesson_id is not null then 100 else w.percent end as percent, greatest(p.completed_at, w.updated_at) as at
    from (select * from public.lesson_progress where course_slug = 'instagram-growth') p
    full join (select * from public.lesson_watch where course_slug = 'instagram-growth') w on w.user_id = p.user_id and w.lesson_id = p.lesson_id
  ), done as (
    select k.user_id, count(*) filter (where k.completed_at is not null and c.id is not null)::int as completed, count(*) filter (where k.completed_at is null)::int as started, max(k.at) as last_at,
      (array_agg(coalesce(c.title, k.lesson_id) order by k.at desc))[1] as last_lesson
    from work k left join course c on c.id = k.lesson_id group by 1
  ), logins as (
    select a.user_id, count(*)::int as n from public.student_activity a where a.kind = 'signed in' group by 1
  )
  select jsonb_build_object(
    'students', coalesce((select jsonb_agg(jsonb_build_object(
        'email', lower(u.email), 'name', coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name'), 'whatsapp', u.raw_user_meta_data->>'whatsapp_number',
        'signed_up', u.created_at, 'last_login', u.last_sign_in_at, 'logins', coalesce(l.n, 0),
        'completed', coalesce(d.completed, 0), 'in_progress', coalesce(d.started, 0), 'total', jsonb_array_length(v_lessons),
        'pct', case when jsonb_array_length(v_lessons) = 0 then 0 else round(100.0 * coalesce(d.completed, 0) / jsonb_array_length(v_lessons)) end,
        'last_lesson', d.last_lesson, 'last_lesson_at', d.last_at, 'studio_until', s.expires_at) order by u.created_at)
      from auth.users u left join done d on d.user_id = u.id left join logins l on l.user_id = u.id
      left join public.studio_subscriptions s on s.user_id = u.id where u.email is not null), '[]'::jsonb),
    'lessons', coalesce((select jsonb_agg(jsonb_build_object(
        'email', lower(u.email), 'lesson_id', k.lesson_id, 'module', c.module, 'title', coalesce(c.title, k.lesson_id),
        'percent', k.percent, 'completed_at', k.completed_at, 'updated_at', k.at) order by u.created_at, c.pos)
      from work k join auth.users u on u.id = k.user_id left join course c on c.id = k.lesson_id where u.email is not null), '[]'::jsonb),
    'activity', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'at', a.at, 'email', lower(a.email), 'kind', a.kind, 'lesson', coalesce(c.title, a.lesson_id)) order by a.id)
      from (select * from public.student_activity where id > coalesce(p_after, 0) order by id limit 1000) a left join course c on c.id = a.lesson_id), '[]'::jsonb)
  ) into v_out;
  return v_out;
end $$;
revoke all on function public.student_backup_export(text, bigint) from public;
grant execute on function public.student_backup_export(text, bigint) to anon, authenticated;
