create or replace function public.valid_category(c text)
returns boolean language sql immutable set search_path = '' as $$
  select c in ('education','technology','emotional_support','accessibility',
               'career','everyday','resources','other')
$$;

create or replace function public.valid_formats(f text[])
returns boolean language sql immutable set search_path = '' as $$
  select f <@ array['online','in_person','async']::text[]
$$;

create or replace function public.valid_availability(a text[])
returns boolean language sql immutable set search_path = '' as $$
  select a <@ array['weekday_daytime','weekday_evenings','weekends','flexible']::text[]
$$;

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

create table public.community_groups (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  name text not null check (char_length(name) between 2 and 60),
  description text not null default '' check (char_length(description) <= 280),
  created_at timestamptz not null default now()
);

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  name text not null check (char_length(name) between 2 and 60),
  category text not null check (public.valid_category(category)),
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40),
  bio text not null default '' check (char_length(bio) <= 500),
  avatar_hue smallint not null default 150 check (avatar_hue between 0 and 359),
  intent text not null default 'both' check (intent in ('request','offer','both')),
  interests text[] not null default '{}' check (cardinality(interests) <= 12),
  availability text[] not null default '{}' check (public.valid_availability(availability)),
  formats text[] not null default '{}' check (public.valid_formats(formats)),
  community_group_id uuid references public.community_groups(id) on delete set null,
  visibility text not null default 'community' check (visibility in ('community','private')),
  show_history boolean not null default true,
  onboarded boolean not null default false,
  is_admin boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_group_idx on public.profiles(community_group_id);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.user_skills (
  user_id uuid not null references public.profiles(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, skill_id)
);
create index user_skills_skill_idx on public.user_skills(skill_id);

create table public.help_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 5 and 120),
  description text not null check (char_length(description) between 20 and 2000),
  category text not null check (public.valid_category(category)),
  skills_needed text[] not null default '{}' check (cardinality(skills_needed) <= 10),
  tags text[] not null default '{}' check (cardinality(tags) <= 10),
  formats text[] not null check (cardinality(formats) >= 1 and public.valid_formats(formats)),
  availability text[] not null check (cardinality(availability) >= 1 and public.valid_availability(availability)),
  urgency text not null default 'normal' check (urgency in ('low','normal','high')),
  community_group_id uuid references public.community_groups(id) on delete set null,
  status text not null default 'open'
    check (status in ('open','matched','accepted','in_progress','completed','cancelled')),
  moderation_status text not null default 'visible'
    check (moderation_status in ('visible','flagged','removed')),
  ai_assisted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);
create index help_requests_feed_idx on public.help_requests(status, moderation_status, created_at desc);
create index help_requests_requester_idx on public.help_requests(requester_id, created_at desc);
create index help_requests_category_idx on public.help_requests(category);
create index help_requests_skills_idx on public.help_requests using gin(skills_needed);
create trigger help_requests_updated_at before update on public.help_requests
  for each row execute function public.set_updated_at();

create table public.help_offers (
  id uuid primary key default gen_random_uuid(),
  helper_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  description text not null check (char_length(description) between 10 and 1000),
  category text not null check (public.valid_category(category)),
  skills text[] not null default '{}' check (cardinality(skills) <= 10),
  formats text[] not null check (cardinality(formats) >= 1 and public.valid_formats(formats)),
  availability text[] not null check (cardinality(availability) >= 1 and public.valid_availability(availability)),
  max_hours_per_week numeric(4,1) not null default 2 check (max_hours_per_week between 0.5 and 40),
  community_group_id uuid references public.community_groups(id) on delete set null,
  active boolean not null default true,
  moderation_status text not null default 'visible'
    check (moderation_status in ('visible','flagged','removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index help_offers_helper_idx on public.help_offers(helper_id);
create index help_offers_active_idx on public.help_offers(active, moderation_status, created_at desc);
create index help_offers_skills_idx on public.help_offers using gin(skills);
create trigger help_offers_updated_at before update on public.help_offers
  for each row execute function public.set_updated_at();

create or replace function public.check_skill_slugs()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_slugs text[];
  v_unknown text;
begin
  if tg_table_name = 'help_requests' then v_slugs := new.skills_needed; else v_slugs := new.skills; end if;
  select s into v_unknown from unnest(v_slugs) s
    where not exists (select 1 from public.skills k where k.slug = s) limit 1;
  if v_unknown is not null then
    raise exception 'Unknown skill: %', v_unknown using errcode = '22023';
  end if;
  return new;
end $$;
create trigger help_requests_skill_check before insert or update of skills_needed on public.help_requests
  for each row execute function public.check_skill_slugs();
create trigger help_offers_skill_check before insert or update of skills on public.help_offers
  for each row execute function public.check_skill_slugs();

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.help_requests(id) on delete cascade,
  helper_id uuid not null references public.profiles(id) on delete cascade,
  offer_id uuid references public.help_offers(id) on delete set null,
  initiated_by text not null check (initiated_by in ('helper','requester')),
  status text not null
    check (status in ('invited','offered','accepted','declined','withdrawn','closed')),
  message text not null default '' check (char_length(message) <= 500),
  score numeric(5,2) check (score is null or score between 0 and 100),
  score_breakdown jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (request_id, helper_id)
);
create unique index matches_one_accepted_per_request on public.matches(request_id) where status = 'accepted';
create index matches_helper_idx on public.matches(helper_id, status);
create trigger matches_updated_at before update on public.matches
  for each row execute function public.set_updated_at();

create table public.help_interactions (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.help_requests(id) on delete cascade,
  match_id uuid not null unique references public.matches(id) on delete cascade,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  helper_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'accepted'
    check (status in ('accepted','in_progress','awaiting_confirmation','completed','cancelled')),
  hours numeric(5,2) check (hours is null or hours between 0.25 and 100),
  started_at timestamptz,
  helper_completed_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  check (requester_id <> helper_id)
);
create unique index help_interactions_one_live_per_request
  on public.help_interactions(request_id) where status <> 'cancelled';
create index help_interactions_helper_idx on public.help_interactions(helper_id, status);
create index help_interactions_requester_idx on public.help_interactions(requester_id, status);

create table public.kindness_connections (
  id uuid primary key default gen_random_uuid(),
  interaction_id uuid not null unique references public.help_interactions(id) on delete cascade,
  request_id uuid references public.help_requests(id) on delete set null,
  helper_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.kindness_connections(id) on delete set null,
  root_id uuid not null references public.kindness_connections(id) on delete cascade,
  depth integer not null default 0 check (depth >= 0),
  category text check (category is null or public.valid_category(category)),
  created_at timestamptz not null default now()
);
create index kindness_connections_helper_idx on public.kindness_connections(helper_id, created_at desc);
create index kindness_connections_recipient_idx on public.kindness_connections(recipient_id, created_at desc);
create index kindness_connections_root_idx on public.kindness_connections(root_id);
create index kindness_connections_parent_idx on public.kindness_connections(parent_id);

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  interaction_id uuid not null references public.help_interactions(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  unique (interaction_id, author_id)
);
create index feedback_recipient_idx on public.feedback(recipient_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  type text not null check (type in (
    'opportunity','match_offered','match_invited','match_accepted','match_declined',
    'match_withdrawn','request_update','completion_requested','completion_confirmed',
    'feedback_received','ripple_extended','moderation')),
  title text not null check (char_length(title) <= 140),
  body text not null default '' check (char_length(body) <= 500),
  link text check (link is null or link ~ '^/[A-Za-z0-9/_?=&-]*$'),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications(user_id, created_at desc);
create index notifications_unread_idx on public.notifications(user_id) where read_at is null;

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('user','request','offer')),
  target_user_id uuid references public.profiles(id) on delete cascade,
  target_request_id uuid references public.help_requests(id) on delete cascade,
  target_offer_id uuid references public.help_offers(id) on delete cascade,
  reason text not null check (reason in ('spam','inappropriate','harassment','safety_concern','scam','other')),
  details text not null default '' check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open','actioned','dismissed')),
  resolution_note text not null default '' check (char_length(resolution_note) <= 500),
  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  check (
    (target_type = 'user' and target_user_id is not null) or
    (target_type = 'request' and target_request_id is not null) or
    (target_type = 'offer' and target_offer_id is not null)
  )
);
create index reports_status_idx on public.reports(status, created_at desc);

create table public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index blocks_blocked_idx on public.blocks(blocked_id);

insert into public.community_groups (slug, name, description) values
  ('open-community', 'Open Community', 'Everyone on KINDRED. A good default if you are not part of a specific group.'),
  ('students', 'Students', 'Learners helping learners: homework, study skills and school life.'),
  ('neighbours', 'Neighbours', 'People nearby sharing everyday help and resources. Never share your exact address.'),
  ('newcomers', 'Newcomers', 'New to an area, school or country? Find friendly people who have been there.'),
  ('caregivers', 'Parents & Caregivers', 'Practical support for people who look after others.');

insert into public.skills (slug, name, category) values
  ('math', 'Mathematics', 'education'),
  ('physics', 'Physics', 'education'),
  ('chemistry', 'Chemistry', 'education'),
  ('biology', 'Biology', 'education'),
  ('history', 'History', 'education'),
  ('essay-writing', 'Essay writing', 'education'),
  ('reading-support', 'Reading support', 'education'),
  ('spanish', 'Spanish', 'education'),
  ('french', 'French', 'education'),
  ('exam-prep', 'Exam preparation', 'education'),
  ('study-skills', 'Study skills', 'education'),
  ('python', 'Python programming', 'technology'),
  ('web-development', 'Web development', 'technology'),
  ('computer-basics', 'Computer basics', 'technology'),
  ('phone-setup', 'Phone and app setup', 'technology'),
  ('spreadsheets', 'Spreadsheets', 'technology'),
  ('graphic-design', 'Graphic design', 'technology'),
  ('video-editing', 'Video editing', 'technology'),
  ('online-safety', 'Online safety basics', 'technology'),
  ('active-listening', 'Active listening', 'emotional_support'),
  ('peer-mentoring', 'Peer mentoring', 'emotional_support'),
  ('study-buddy', 'Study buddy / accountability', 'emotional_support'),
  ('settling-in', 'Settling in somewhere new', 'emotional_support'),
  ('screen-reader-help', 'Screen reader help', 'accessibility'),
  ('sign-language', 'Sign language', 'accessibility'),
  ('plain-language', 'Plain-language editing', 'accessibility'),
  ('accessible-documents', 'Accessible documents', 'accessibility'),
  ('resume-review', 'Resume review', 'career'),
  ('interview-practice', 'Interview practice', 'career'),
  ('career-exploration', 'Career exploration', 'career'),
  ('college-applications', 'College applications', 'career'),
  ('scholarship-search', 'Scholarship search', 'career'),
  ('cooking', 'Cooking', 'everyday'),
  ('gardening', 'Gardening', 'everyday'),
  ('bike-repair', 'Bike repair', 'everyday'),
  ('home-repair', 'Basic home repair', 'everyday'),
  ('pet-care', 'Pet care', 'everyday'),
  ('budgeting', 'Budgeting basics', 'everyday'),
  ('book-lending', 'Book and textbook lending', 'resources'),
  ('tool-lending', 'Tool lending', 'resources'),
  ('clothing-swap', 'Clothing and uniform swap', 'resources'),
  ('device-lending', 'Device lending', 'resources'),
  ('music-lessons', 'Music', 'other'),
  ('art-crafts', 'Art and crafts', 'other'),
  ('photography', 'Photography', 'other'),
  ('sports-coaching', 'Sports coaching', 'other');
