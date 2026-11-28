create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false)
$$;

create or replace function public.is_blocked_pair(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  )
$$;

create or replace function public.is_request_owner(p_request uuid, p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.help_requests r where r.id = p_request and r.requester_id = p_user)
$$;

create or replace function public.is_request_helper(p_request uuid, p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.matches m where m.request_id = p_request and m.helper_id = p_user)
$$;

create or replace function public.shares_match(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.matches m join public.help_requests r on r.id = m.request_id
    where (m.helper_id = a and r.requester_id = b) or (m.helper_id = b and r.requester_id = a)
  )
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_name text := btrim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
begin
  if char_length(v_name) < 2 then v_name := 'New member'; end if;
  insert into public.profiles (id, display_name, avatar_hue)
  values (new.id, left(v_name, 40), floor(random() * 360)::smallint);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.limit_open_requests()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.help_requests
      where requester_id = new.requester_id and status in ('open','matched')) >= 10 then
    raise exception 'You already have 10 open requests. Close or complete one before posting another.'
      using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger help_requests_limit before insert on public.help_requests
  for each row execute function public.limit_open_requests();

create or replace function public.limit_offers()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.help_offers where helper_id = new.helper_id) >= 20 then
    raise exception 'You can list up to 20 offers.' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger help_offers_limit before insert on public.help_offers
  for each row execute function public.limit_offers();

revoke all on all tables in schema public from anon, authenticated;

grant select on public.community_groups, public.skills to anon, authenticated;

grant select on public.profiles to authenticated;
grant update (display_name, bio, avatar_hue, intent, interests, availability, formats,
              community_group_id, visibility, show_history, onboarded)
  on public.profiles to authenticated;

grant select, insert, delete on public.user_skills to authenticated;

grant select on public.help_requests to authenticated;
grant insert (requester_id, title, description, category, skills_needed, tags, formats,
              availability, urgency, community_group_id, ai_assisted)
  on public.help_requests to authenticated;
grant update (title, description, category, skills_needed, tags, formats, availability,
              urgency, community_group_id)
  on public.help_requests to authenticated;

grant select, delete on public.help_offers to authenticated;
grant insert (helper_id, title, description, category, skills, formats, availability,
              max_hours_per_week, community_group_id)
  on public.help_offers to authenticated;
grant update (title, description, category, skills, formats, availability,
              max_hours_per_week, community_group_id, active)
  on public.help_offers to authenticated;

grant select on public.matches, public.help_interactions, public.kindness_connections,
                public.feedback, public.reports to authenticated;

grant select, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

grant select, insert, delete on public.blocks to authenticated;

alter table public.community_groups enable row level security;
alter table public.skills enable row level security;
alter table public.profiles enable row level security;
alter table public.user_skills enable row level security;
alter table public.help_requests enable row level security;
alter table public.help_offers enable row level security;
alter table public.matches enable row level security;
alter table public.help_interactions enable row level security;
alter table public.kindness_connections enable row level security;
alter table public.feedback enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.blocks enable row level security;

create policy catalog_read on public.community_groups for select to anon, authenticated using (true);
create policy catalog_read on public.skills for select to anon, authenticated using (true);

create policy profiles_select on public.profiles for select to authenticated using (
  id = (select auth.uid())
  or public.is_admin()
  or (
    not public.is_blocked_pair((select auth.uid()), id)
    and (visibility = 'community' or public.shares_match((select auth.uid()), id))
  )
);
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy user_skills_select on public.user_skills for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = user_id));
create policy user_skills_insert on public.user_skills for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy user_skills_delete on public.user_skills for delete to authenticated
  using (user_id = (select auth.uid()));

create policy help_requests_select on public.help_requests for select to authenticated using (
  requester_id = (select auth.uid())
  or public.is_admin()
  or public.is_request_helper(id, (select auth.uid()))
  or (moderation_status = 'visible' and not public.is_blocked_pair((select auth.uid()), requester_id))
);
create policy help_requests_insert on public.help_requests for insert to authenticated
  with check (requester_id = (select auth.uid()));
create policy help_requests_update on public.help_requests for update to authenticated
  using (requester_id = (select auth.uid()) and status in ('open','matched') and moderation_status <> 'removed')
  with check (requester_id = (select auth.uid()));

create policy help_offers_select on public.help_offers for select to authenticated using (
  helper_id = (select auth.uid())
  or public.is_admin()
  or (moderation_status = 'visible' and not public.is_blocked_pair((select auth.uid()), helper_id))
);
create policy help_offers_insert on public.help_offers for insert to authenticated
  with check (helper_id = (select auth.uid()));
create policy help_offers_update on public.help_offers for update to authenticated
  using (helper_id = (select auth.uid()) and moderation_status <> 'removed')
  with check (helper_id = (select auth.uid()));
create policy help_offers_delete on public.help_offers for delete to authenticated
  using (helper_id = (select auth.uid()));

create policy matches_select on public.matches for select to authenticated using (
  helper_id = (select auth.uid())
  or public.is_request_owner(request_id, (select auth.uid()))
  or public.is_admin()
);

create policy help_interactions_select on public.help_interactions for select to authenticated using (
  requester_id = (select auth.uid()) or helper_id = (select auth.uid()) or public.is_admin()
);

create policy kindness_connections_select on public.kindness_connections for select to authenticated using (true);

create policy feedback_select on public.feedback for select to authenticated using (
  author_id = (select auth.uid()) or recipient_id = (select auth.uid()) or public.is_admin()
);

create policy notifications_select on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy notifications_delete on public.notifications for delete to authenticated
  using (user_id = (select auth.uid()));

create policy reports_select on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()) or public.is_admin());

create policy blocks_select on public.blocks for select to authenticated
  using (blocker_id = (select auth.uid()));
create policy blocks_insert on public.blocks for insert to authenticated
  with check (blocker_id = (select auth.uid()));
create policy blocks_delete on public.blocks for delete to authenticated
  using (blocker_id = (select auth.uid()));

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.limit_open_requests() from public, anon, authenticated;
revoke execute on function public.limit_offers() from public, anon, authenticated;
revoke execute on function public.shares_match(uuid, uuid) from anon;
revoke execute on function public.is_blocked_pair(uuid, uuid) from anon;
revoke execute on function public.is_request_owner(uuid, uuid) from anon;
revoke execute on function public.is_request_helper(uuid, uuid) from anon;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;
