create table public.interaction_messages (
  id uuid primary key default gen_random_uuid(),
  interaction_id uuid not null references public.help_interactions(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index interaction_messages_thread_idx on public.interaction_messages(interaction_id, created_at);

create or replace function public.is_interaction_participant(p_interaction uuid, p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.help_interactions i
    where i.id = p_interaction and p_user in (i.requester_id, i.helper_id)
  )
$$;
revoke execute on function public.is_interaction_participant(uuid, uuid) from anon;

alter table public.interaction_messages enable row level security;
revoke all on public.interaction_messages from anon, authenticated;
grant select, insert on public.interaction_messages to authenticated;

create policy interaction_messages_select on public.interaction_messages for select to authenticated
  using (public.is_interaction_participant(interaction_id, (select auth.uid())) or public.is_admin());

create policy interaction_messages_insert on public.interaction_messages for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and public.is_interaction_participant(interaction_id, (select auth.uid()))
    and exists (select 1 from public.help_interactions i
                where i.id = interaction_id and i.status in ('accepted','in_progress','awaiting_confirmation'))
  );

alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check check (type in (
  'opportunity','match_offered','match_invited','match_accepted','match_declined',
  'match_withdrawn','request_update','completion_requested','completion_confirmed',
  'feedback_received','ripple_extended','moderation','message'));

create or replace function public.notify_new_message()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  i public.help_interactions;
  v_to uuid;
  v_link text;
begin
  select * into i from public.help_interactions where id = new.interaction_id;
  v_to := case when new.author_id = i.helper_id then i.requester_id else i.helper_id end;
  v_link := '/requests/' || i.request_id;
  if not exists (select 1 from public.notifications n
                 where n.user_id = v_to and n.type = 'message' and n.link = v_link and n.read_at is null) then
    perform public._notify(v_to, 'message', 'New message', format('%s sent you a message.', public._display_name(new.author_id)), v_link, new.author_id);
  end if;
  return new;
end $$;
revoke execute on function public.notify_new_message() from public, anon, authenticated;

create trigger interaction_messages_notify after insert on public.interaction_messages
  for each row execute function public.notify_new_message();
