create or replace function public._require_user()
returns uuid language plpgsql stable set search_path = '' as $$
declare v uuid := auth.uid();
begin
  if v is null then raise exception 'You need to be signed in.' using errcode = '42501'; end if;
  return v;
end $$;

create or replace function public._display_name(p_user uuid)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select display_name from public.profiles where id = p_user), 'A member')
$$;

create or replace function public._notify(
  p_user uuid, p_type text, p_title text, p_body text, p_link text, p_actor uuid
) returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, type, title, body, link, actor_id)
  values (p_user, p_type, left(p_title, 140), left(coalesce(p_body, ''), 500), p_link, p_actor);
$$;

create or replace function public._refresh_request_status(p_request uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.help_requests r set status = 'open'
  where r.id = p_request and r.status = 'matched'
    and not exists (select 1 from public.matches m
                    where m.request_id = p_request and m.status in ('offered','invited'));
end $$;

create or replace function public._accept_match(p_match uuid, p_actor uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_request_id uuid;
  r public.help_requests;
  m public.matches;
  v_interaction uuid;
  v_other record;
begin
  select request_id into v_request_id from public.matches where id = p_match;
  select * into r from public.help_requests where id = v_request_id for update;
  select * into m from public.matches where id = p_match for update;

  if m.status not in ('offered','invited') then
    raise exception 'This offer is no longer available.' using errcode = 'P0001';
  end if;
  if r.status not in ('open','matched') or r.moderation_status <> 'visible' then
    raise exception 'This request already has a helper or is closed.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.matches where request_id = r.id and status = 'accepted') then
    raise exception 'This request already has an accepted helper.' using errcode = 'P0001';
  end if;
  if public.is_blocked_pair(r.requester_id, m.helper_id) then
    raise exception 'This match is not available.' using errcode = 'P0001';
  end if;

  update public.matches set status = 'accepted' where id = m.id;

  for v_other in
    update public.matches set status = 'closed'
    where request_id = r.id and id <> m.id and status in ('offered','invited')
    returning helper_id
  loop
    perform public._notify(v_other.helper_id, 'request_update', 'A request you offered on was filled',
      format('"%s" now has a helper. Thank you for offering.', r.title), '/requests/' || r.id, r.requester_id);
  end loop;

  insert into public.help_interactions (request_id, match_id, requester_id, helper_id)
  values (r.id, m.id, r.requester_id, m.helper_id)
  returning id into v_interaction;

  update public.help_requests set status = 'accepted' where id = r.id;

  if p_actor = r.requester_id then
    perform public._notify(m.helper_id, 'match_accepted', 'Your offer to help was accepted',
      format('%s accepted your offer on "%s".', public._display_name(r.requester_id), r.title),
      '/requests/' || r.id, r.requester_id);
  else
    perform public._notify(r.requester_id, 'match_accepted', 'Your invitation was accepted',
      format('%s agreed to help with "%s".', public._display_name(m.helper_id), r.title),
      '/requests/' || r.id, m.helper_id);
  end if;

  return v_interaction;
end $$;

create or replace function public.offer_help(
  p_request_id uuid, p_message text default '', p_offer_id uuid default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_user();
  r public.help_requests;
  m public.matches;
  v_id uuid;
begin
  select * into r from public.help_requests where id = p_request_id for update;
  if not found or r.moderation_status <> 'visible' or public.is_blocked_pair(v_uid, r.requester_id) then
    raise exception 'Request not found.' using errcode = 'P0002';
  end if;
  if r.requester_id = v_uid then
    raise exception 'You cannot offer help on your own request.' using errcode = 'P0001';
  end if;
  if r.status not in ('open','matched') then
    raise exception 'This request is no longer accepting offers.' using errcode = 'P0001';
  end if;
  if p_offer_id is not null and not exists (
    select 1 from public.help_offers where id = p_offer_id and helper_id = v_uid) then
    raise exception 'That offer does not belong to you.' using errcode = 'P0001';
  end if;

  select * into m from public.matches where request_id = r.id and helper_id = v_uid for update;
  if found then
    if m.status = 'invited' then
      perform public._accept_match(m.id, v_uid);
      return m.id;
    end if;
    raise exception 'You have already responded to this request.' using errcode = 'P0001';
  end if;

  insert into public.matches (request_id, helper_id, offer_id, initiated_by, status, message)
  values (r.id, v_uid, p_offer_id, 'helper', 'offered', left(coalesce(p_message, ''), 500))
  returning id into v_id;

  if r.status = 'open' then
    update public.help_requests set status = 'matched' where id = r.id;
  end if;

  perform public._notify(r.requester_id, 'match_offered', 'Someone offered to help',
    format('%s offered to help with "%s".', public._display_name(v_uid), r.title),
    '/requests/' || r.id, v_uid);
  return v_id;
end $$;

create or replace function public.invite_helper(
  p_request_id uuid, p_helper_id uuid, p_score numeric default null, p_breakdown jsonb default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_user();
  r public.help_requests;
  v_id uuid;
begin
  select * into r from public.help_requests where id = p_request_id for update;
  if not found or r.requester_id <> v_uid then
    raise exception 'Request not found.' using errcode = 'P0002';
  end if;
  if r.status not in ('open','matched') or r.moderation_status <> 'visible' then
    raise exception 'You can only invite helpers to an open request.' using errcode = 'P0001';
  end if;
  if p_helper_id = v_uid then
    raise exception 'You cannot invite yourself.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.profiles p where p.id = p_helper_id and p.visibility = 'community')
     or public.is_blocked_pair(v_uid, p_helper_id) then
    raise exception 'That person is not available for invitations.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.matches where request_id = r.id and initiated_by = 'requester') >= 10 then
    raise exception 'You can invite up to 10 people per request.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.matches where request_id = r.id and helper_id = p_helper_id) then
    raise exception 'This person is already connected to your request.' using errcode = 'P0001';
  end if;

  insert into public.matches (request_id, helper_id, initiated_by, status, score, score_breakdown)
  values (r.id, p_helper_id, 'requester', 'invited',
          case when p_score between 0 and 100 then p_score end, p_breakdown)
  returning id into v_id;

  if r.status = 'open' then
    update public.help_requests set status = 'matched' where id = r.id;
  end if;

  perform public._notify(p_helper_id, 'match_invited', 'You were invited to help',
    format('%s thinks you could help with "%s".', public._display_name(v_uid), r.title),
    '/requests/' || r.id, v_uid);
  return v_id;
end $$;

create or replace function public.accept_match(p_match_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_user();
  m public.matches;
begin
  select * into m from public.matches where id = p_match_id;
  if not found or not public.is_request_owner(m.request_id, v_uid) then
    raise exception 'Offer not found.' using errcode = 'P0002';
  end if;
  if m.status <> 'offered' then
    raise exception 'This offer is no longer available.' using errcode = 'P0001';
  end if;
  return public._accept_match(m.id, v_uid);
end $$;

create or replace function public.respond_to_invitation(p_match_id uuid, p_accept boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_user();
  m public.matches;
  r public.help_requests;
begin
  select * into m from public.matches where id = p_match_id;
  if not found or m.helper_id <> v_uid then
    raise exception 'Invitation not found.' using errcode = 'P0002';
  end if;
  if m.status <> 'invited' then
    raise exception 'This invitation is no longer open.' using errcode = 'P0001';
  end if;
  if p_accept then
    return public._accept_match(m.id, v_uid);
  end if;

  select * into r from public.help_requests where id = m.request_id for update;
  update public.matches set status = 'declined' where id = m.id and status = 'invited';
  perform public._refresh_request_status(r.id);
  perform public._notify(r.requester_id, 'match_declined', 'An invitation was declined',
    format('%s can''t help with "%s" right now.', public._display_name(v_uid), r.title),
    '/requests/' || r.id, v_uid);
  return null;
end $$;

create or replace function public.decline_match(p_match_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_user();
  m public.matches;
  r public.help_requests;
begin
  select * into m from public.matches where id = p_match_id;
  if not found or not public.is_request_owner(m.request_id, v_uid) then
    raise exception 'Offer not found.' using errcode = 'P0002';
  end if;
  select * into r from public.help_requests where id = m.request_id for update;
  select * into m from public.matches where id = p_match_id for update;
  if m.status <> 'offered' then
    raise exception 'Only pending offers can be declined.' using errcode = 'P0001';
  end if;
  update public.matches set status = 'declined' where id = m.id;
  perform public._refresh_request_status(r.id);
  perform public._notify(m.helper_id, 'match_declined', 'Your offer wasn''t taken up this time',
    format('Thanks for offering to help with "%s". There are other requests you could help with.', r.title),
    '/requests', v_uid);
end $$;

create or replace function public.withdraw_match(p_match_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_user();
  m public.matches;
  r public.help_requests;
  i public.help_interactions;
begin
  select * into m from public.matches where id = p_match_id;
  if not found or m.helper_id <> v_uid then
    raise exception 'Offer not found.' using errcode = 'P0002';
  end if;
  select * into r from public.help_requests where id = m.request_id for update;
  select * into m from public.matches where id = p_match_id for update;

  if m.status in ('offered','invited') then
    update public.matches set status = 'withdrawn' where id = m.id;
    perform public._refresh_request_status(r.id);
  elsif m.status = 'accepted' then
    select * into i from public.help_interactions where match_id = m.id for update;
    if i.status not in ('accepted','in_progress') then
      raise exception 'You can''t withdraw once completion has been requested.' using errcode = 'P0001';
    end if;
    update public.matches set status = 'withdrawn' where id = m.id;
    update public.help_interactions set status = 'cancelled', cancelled_at = now() where id = i.id;
    update public.help_requests set status = 'open' where id = r.id;
  else
    raise exception 'This offer can no longer be withdrawn.' using errcode = 'P0001';
  end if;

  perform public._notify(r.requester_id, 'match_withdrawn', 'A helper stepped back',
    format('%s is no longer able to help with "%s". Your request is open again.',
           public._display_name(v_uid), r.title),
    '/requests/' || r.id, v_uid);
end $$;

create or replace function public.start_interaction(p_interaction_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_user();
  i public.help_interactions;
  r public.help_requests;
begin
  select * into i from public.help_interactions where id = p_interaction_id;
  if not found or v_uid not in (i.requester_id, i.helper_id) then
    raise exception 'Interaction not found.' using errcode = 'P0002';
  end if;
  select * into r from public.help_requests where id = i.request_id for update;
  select * into i from public.help_interactions where id = p_interaction_id for update;
  if i.status <> 'accepted' then
    raise exception 'This help has already started or finished.' using errcode = 'P0001';
  end if;
  update public.help_interactions set status = 'in_progress', started_at = now() where id = i.id;
  update public.help_requests set status = 'in_progress' where id = r.id;
  perform public._notify(case when v_uid = i.helper_id then i.requester_id else i.helper_id end,
    'request_update', 'Help is under way',
    format('"%s" is now marked as in progress.', r.title), '/requests/' || r.id, v_uid);
end $$;

create or replace function public.mark_helper_complete(p_interaction_id uuid, p_hours numeric)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_user();
  i public.help_interactions;
  r public.help_requests;
begin
  select * into i from public.help_interactions where id = p_interaction_id;
  if not found or i.helper_id <> v_uid then
    raise exception 'Only the helper can mark this as done.' using errcode = 'P0002';
  end if;
  if p_hours is null or p_hours < 0.25 or p_hours > 100 then
    raise exception 'Please enter the time spent, between 15 minutes and 100 hours.' using errcode = '22023';
  end if;
  select * into r from public.help_requests where id = i.request_id for update;
  select * into i from public.help_interactions where id = p_interaction_id for update;
  if i.status not in ('accepted','in_progress') then
    raise exception 'This help can''t be marked as done right now.' using errcode = 'P0001';
  end if;
  update public.help_interactions
    set status = 'awaiting_confirmation', hours = round(p_hours, 2), helper_completed_at = now(),
        started_at = coalesce(started_at, now())
    where id = i.id;
  update public.help_requests set status = 'in_progress' where id = r.id;
  perform public._notify(i.requester_id, 'completion_requested', 'Please confirm your help is complete',
    format('%s marked "%s" as done. Confirm to close the loop.', public._display_name(v_uid), r.title),
    '/requests/' || r.id, v_uid);
end $$;

create or replace function public.reopen_interaction(p_interaction_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_user();
  i public.help_interactions;
  r public.help_requests;
begin
  select * into i from public.help_interactions where id = p_interaction_id;
  if not found or i.requester_id <> v_uid then
    raise exception 'Interaction not found.' using errcode = 'P0002';
  end if;
  select * into r from public.help_requests where id = i.request_id for update;
  select * into i from public.help_interactions where id = p_interaction_id for update;
  if i.status <> 'awaiting_confirmation' then
    raise exception 'Nothing to reopen.' using errcode = 'P0001';
  end if;
  update public.help_interactions set status = 'in_progress', helper_completed_at = null where id = i.id;
  perform public._notify(i.helper_id, 'request_update', 'Not quite finished yet',
    format('%s says "%s" still needs a little more help.', public._display_name(v_uid), r.title),
    '/requests/' || r.id, v_uid);
end $$;

create or replace function public.confirm_completion(p_interaction_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_user();
  i public.help_interactions;
  r public.help_requests;
  parent public.kindness_connections;
  root public.kindness_connections;
  v_conn uuid := gen_random_uuid();
begin
  select * into i from public.help_interactions where id = p_interaction_id;
  if not found or i.requester_id <> v_uid then
    raise exception 'Only the person who asked for help can confirm completion.' using errcode = 'P0002';
  end if;
  select * into r from public.help_requests where id = i.request_id for update;
  select * into i from public.help_interactions where id = p_interaction_id for update;
  if i.status <> 'awaiting_confirmation' then
    raise exception 'The helper needs to mark this as done first.' using errcode = 'P0001';
  end if;

  update public.help_interactions set status = 'completed', completed_at = now() where id = i.id;
  update public.help_requests set status = 'completed', completed_at = now() where id = r.id;

  select * into parent from public.kindness_connections
    where recipient_id = i.helper_id
    order by created_at desc, id desc limit 1;

  insert into public.kindness_connections
    (id, interaction_id, request_id, helper_id, recipient_id, parent_id, root_id, depth, category)
  values
    (v_conn, i.id, r.id, i.helper_id, i.requester_id, parent.id,
     coalesce(parent.root_id, v_conn), coalesce(parent.depth + 1, 0), r.category);

  perform public._notify(i.helper_id, 'completion_confirmed', 'You made a difference',
    format('%s confirmed your help with "%s". Thank you.', public._display_name(v_uid), r.title),
    '/impact', v_uid);

  if parent.id is not null then
    if parent.helper_id <> i.requester_id then
      perform public._notify(parent.helper_id, 'ripple_extended', 'Your kindness rippled outward',
        format('%s, who you helped, just helped someone else.', public._display_name(i.helper_id)),
        '/ripple', i.helper_id);
    end if;
    select * into root from public.kindness_connections where id = parent.root_id;
    if root.id is not null and root.helper_id not in (parent.helper_id, i.requester_id, i.helper_id) then
      perform public._notify(root.helper_id, 'ripple_extended', 'A ripple you started keeps growing',
        format('A chain of help you began is now %s links long.', parent.depth + 2),
        '/ripple', i.helper_id);
    end if;
  end if;

  return v_conn;
end $$;

create or replace function public.cancel_request(p_request_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_user();
  r public.help_requests;
  v_helper record;
begin
  select * into r from public.help_requests where id = p_request_id for update;
  if not found or r.requester_id <> v_uid then
    raise exception 'Request not found.' using errcode = 'P0002';
  end if;
  if r.status in ('completed','cancelled') then
    raise exception 'This request is already closed.' using errcode = 'P0001';
  end if;

  for v_helper in
    update public.matches set status = 'closed'
    where request_id = r.id and status in ('offered','invited','accepted')
    returning helper_id
  loop
    perform public._notify(v_helper.helper_id, 'request_update', 'A request was cancelled',
      format('"%s" was cancelled by the requester.', r.title), '/requests', v_uid);
  end loop;

  update public.help_interactions set status = 'cancelled', cancelled_at = now()
    where request_id = r.id and status not in ('completed','cancelled');
  update public.help_requests set status = 'cancelled' where id = r.id;
end $$;

create or replace function public.leave_feedback(p_interaction_id uuid, p_rating integer, p_comment text default '')
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_user();
  i public.help_interactions;
  v_to uuid;
  v_id uuid;
begin
  select * into i from public.help_interactions where id = p_interaction_id;
  if not found or v_uid not in (i.requester_id, i.helper_id) then
    raise exception 'Interaction not found.' using errcode = 'P0002';
  end if;
  if i.status <> 'completed' then
    raise exception 'Feedback opens once help is complete.' using errcode = 'P0001';
  end if;
  if p_rating is null or p_rating not between 1 and 5 then
    raise exception 'Rating must be between 1 and 5.' using errcode = '22023';
  end if;
  v_to := case when v_uid = i.helper_id then i.requester_id else i.helper_id end;
  insert into public.feedback (interaction_id, author_id, recipient_id, rating, comment)
  values (i.id, v_uid, v_to, p_rating, left(coalesce(p_comment, ''), 500))
  on conflict (interaction_id, author_id) do nothing
  returning id into v_id;
  if v_id is null then
    raise exception 'You have already left feedback for this.' using errcode = 'P0001';
  end if;
  perform public._notify(v_to, 'feedback_received', 'You received feedback',
    format('%s left a note about your recent help exchange.', public._display_name(v_uid)),
    '/requests/' || i.request_id, v_uid);
  return v_id;
end $$;

create or replace function public.notify_opportunities(p_request_id uuid, p_helper_ids uuid[])
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_user();
  r public.help_requests;
  v_helper uuid;
  v_count integer := 0;
begin
  select * into r from public.help_requests where id = p_request_id;
  if not found or r.requester_id <> v_uid then
    raise exception 'Request not found.' using errcode = 'P0002';
  end if;
  if r.status not in ('open','matched') or r.moderation_status <> 'visible' then return 0; end if;
  if cardinality(p_helper_ids) > 5 then
    raise exception 'Too many recipients.' using errcode = '22023';
  end if;
  foreach v_helper in array coalesce(p_helper_ids, '{}') loop
    if v_helper <> v_uid
       and exists (select 1 from public.profiles p where p.id = v_helper and p.visibility = 'community')
       and not public.is_blocked_pair(v_uid, v_helper)
       and not exists (select 1 from public.notifications n
                       where n.user_id = v_helper and n.type = 'opportunity'
                         and n.link = '/requests/' || r.id) then
      perform public._notify(v_helper, 'opportunity', 'A request that matches your skills',
        format('"%s" could use someone like you.', r.title), '/requests/' || r.id, v_uid);
      v_count := v_count + 1;
    end if;
  end loop;
  return v_count;
end $$;

create or replace function public.submit_report(
  p_target_type text, p_target_id uuid, p_reason text, p_details text default ''
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_user();
  v_owner uuid;
  v_id uuid;
  v_reporters integer;
begin
  if p_target_type = 'user' then
    v_owner := (select id from public.profiles where id = p_target_id);
  elsif p_target_type = 'request' then
    v_owner := (select requester_id from public.help_requests where id = p_target_id);
  elsif p_target_type = 'offer' then
    v_owner := (select helper_id from public.help_offers where id = p_target_id);
  else
    raise exception 'Unknown report type.' using errcode = '22023';
  end if;
  if v_owner is null then raise exception 'Nothing to report.' using errcode = 'P0002'; end if;
  if v_owner = v_uid then raise exception 'You cannot report yourself.' using errcode = 'P0001'; end if;
  if (select count(*) from public.reports where reporter_id = v_uid and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Report limit reached for today.' using errcode = 'P0001';
  end if;

  insert into public.reports (reporter_id, target_type, target_user_id, target_request_id, target_offer_id, reason, details)
  values (v_uid, p_target_type,
          case when p_target_type = 'user' then p_target_id end,
          case when p_target_type = 'request' then p_target_id end,
          case when p_target_type = 'offer' then p_target_id end,
          p_reason, left(coalesce(p_details, ''), 1000))
  returning id into v_id;

  if p_target_type in ('request','offer') then
    select count(distinct reporter_id) into v_reporters from public.reports
      where status = 'open'
        and (target_request_id = p_target_id or target_offer_id = p_target_id);
    if v_reporters >= 3 then
      if p_target_type = 'request' then
        update public.help_requests set moderation_status = 'flagged'
          where id = p_target_id and moderation_status = 'visible';
      else
        update public.help_offers set moderation_status = 'flagged'
          where id = p_target_id and moderation_status = 'visible';
      end if;
    end if;
  end if;
  return v_id;
end $$;

create or replace function public.admin_resolve_report(p_report_id uuid, p_action text, p_note text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_user();
  rep public.reports;
  v_owner uuid;
begin
  if not public.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  select * into rep from public.reports where id = p_report_id for update;
  if not found then raise exception 'Report not found.' using errcode = 'P0002'; end if;
  if p_action not in ('dismiss','remove','restore') then
    raise exception 'Unknown action.' using errcode = '22023';
  end if;

  if p_action = 'remove' then
    if rep.target_type = 'request' then
      update public.help_requests set moderation_status = 'removed' where id = rep.target_request_id
        returning requester_id into v_owner;
    elsif rep.target_type = 'offer' then
      update public.help_offers set moderation_status = 'removed', active = false where id = rep.target_offer_id
        returning helper_id into v_owner;
    else
      v_owner := rep.target_user_id;
      update public.help_requests set moderation_status = 'removed'
        where requester_id = v_owner and status in ('open','matched');
      update public.help_offers set moderation_status = 'removed', active = false where helper_id = v_owner;
      update public.profiles set visibility = 'private' where id = v_owner;
    end if;
    if v_owner is not null then
      perform public._notify(v_owner, 'moderation', 'Content removed by a moderator',
        'Something you posted was removed for not meeting KINDRED community guidelines.', '/settings', v_uid);
    end if;
  elsif p_action = 'restore' then
    update public.help_requests set moderation_status = 'visible'
      where id = rep.target_request_id and moderation_status in ('flagged','removed');
    update public.help_offers set moderation_status = 'visible'
      where id = rep.target_offer_id and moderation_status in ('flagged','removed');
  end if;

  update public.reports
    set status = case when p_action = 'dismiss' then 'dismissed' else 'actioned' end,
        resolution_note = left(coalesce(p_note, ''), 500),
        resolved_by = v_uid, resolved_at = now()
    where id = rep.id;

  if p_action = 'dismiss' then
    if rep.target_request_id is not null and not exists (
        select 1 from public.reports where target_request_id = rep.target_request_id and status = 'open') then
      update public.help_requests set moderation_status = 'visible'
        where id = rep.target_request_id and moderation_status = 'flagged';
    end if;
    if rep.target_offer_id is not null and not exists (
        select 1 from public.reports where target_offer_id = rep.target_offer_id and status = 'open') then
      update public.help_offers set moderation_status = 'visible'
        where id = rep.target_offer_id and moderation_status = 'flagged';
    end if;
  end if;
end $$;

create or replace function public.get_user_impact(p_user uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := public._require_user();
  p public.profiles;
  v jsonb;
begin
  select * into p from public.profiles where id = p_user;
  if not found then return null; end if;
  if p_user <> v_uid and not public.is_admin()
     and (p.visibility = 'private' or not p.show_history or public.is_blocked_pair(v_uid, p_user)) then
    return null;
  end if;

  with recursive downstream as (
    select c.id, c.helper_id from public.kindness_connections c where c.helper_id = p_user
    union
    select c.id, c.helper_id from public.kindness_connections c join downstream d on c.parent_id = d.id
  )
  select jsonb_build_object(
    'people_helped', (select count(distinct recipient_id) from public.kindness_connections where helper_id = p_user),
    'requests_completed', (select count(*) from public.kindness_connections where helper_id = p_user),
    'help_received', (select count(*) from public.kindness_connections where recipient_id = p_user),
    'help_offered', (select count(*) from public.matches
                     where helper_id = p_user and (initiated_by = 'helper' or status in ('accepted','closed'))),
    'active_offers', (select count(*) from public.help_offers
                      where helper_id = p_user and active and moderation_status = 'visible'),
    'hours_contributed', (select coalesce(sum(hours), 0) from public.help_interactions
                          where helper_id = p_user and status = 'completed'),
    'skills_shared', (select count(distinct s) from public.kindness_connections c
                      join public.help_requests r on r.id = c.request_id
                      cross join lateral unnest(r.skills_needed) s
                      where c.helper_id = p_user),
    'chains_started', (select count(*) from public.kindness_connections
                       where helper_id = p_user and parent_id is null),
    'ripple_reach', (select count(*) from downstream where helper_id <> p_user),
    'paid_forward', exists (select 1 from public.kindness_connections c
                            where c.helper_id = p_user and c.parent_id is not null)
  ) into v;
  return v;
end $$;

create or replace function public.get_community_impact()
returns jsonb language sql stable security definer set search_path = '' as $$
  with demo as (select id from public.profiles where is_demo),
  chains as (
    select root_id, count(*) as links, max(depth) as max_depth
    from public.kindness_connections group by root_id
  )
  select jsonb_build_object(
    'members', (select count(*) from public.profiles),
    'demo_members', (select count(*) from demo),
    'completed_exchanges', (select count(*) from public.kindness_connections),
    'demo_exchanges', (select count(*) from public.kindness_connections c
                       where c.helper_id in (select id from demo) or c.recipient_id in (select id from demo)),
    'people_helped', (select count(distinct recipient_id) from public.kindness_connections),
    'active_helpers', (select count(distinct helper_id) from public.kindness_connections),
    'hours_contributed', (select coalesce(sum(hours), 0) from public.help_interactions where status = 'completed'),
    'open_requests', (select count(*) from public.help_requests
                      where status in ('open','matched') and moderation_status = 'visible'),
    'active_offers', (select count(*) from public.help_offers where active and moderation_status = 'visible'),
    'ripple_chains', (select count(*) from chains where links > 1),
    'longest_chain', (select coalesce(max(max_depth) + 1, 0) from chains),
    'by_category', (select coalesce(jsonb_object_agg(category, n), '{}'::jsonb) from (
                      select category, count(*) n from public.kindness_connections
                      where category is not null group by category) x),
    'weekly', (select coalesce(jsonb_agg(jsonb_build_object('week', wk, 'count', n) order by wk), '[]'::jsonb) from (
                 select to_char(date_trunc('week', created_at), 'YYYY-MM-DD') wk, count(*) n
                 from public.kindness_connections
                 where created_at > now() - interval '12 weeks'
                 group by 1) w)
  )
$$;

revoke execute on function public._require_user() from public, anon;
revoke execute on function public._display_name(uuid) from public, anon, authenticated;
revoke execute on function public._notify(uuid, text, text, text, text, uuid) from public, anon, authenticated;
revoke execute on function public._refresh_request_status(uuid) from public, anon, authenticated;
revoke execute on function public._accept_match(uuid, uuid) from public, anon, authenticated;

do $$
declare f text;
begin
  foreach f in array array[
    'offer_help(uuid, text, uuid)', 'invite_helper(uuid, uuid, numeric, jsonb)', 'accept_match(uuid)',
    'respond_to_invitation(uuid, boolean)', 'decline_match(uuid)', 'withdraw_match(uuid)',
    'start_interaction(uuid)', 'mark_helper_complete(uuid, numeric)', 'reopen_interaction(uuid)',
    'confirm_completion(uuid)', 'cancel_request(uuid)', 'leave_feedback(uuid, integer, text)',
    'notify_opportunities(uuid, uuid[])', 'submit_report(text, uuid, text, text)',
    'admin_resolve_report(uuid, text, text)', 'get_user_impact(uuid)', 'get_community_impact()'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
