alter table public.profiles
  add column pronouns text not null default '' check (char_length(pronouns) <= 24),
  add column headline text not null default '' check (char_length(headline) <= 80),
  add column banner text not null default 'mist'
    check (banner in ('mist', 'mono', 'ocean', 'dusk', 'meadow', 'ember')),
  add column avatar_path text
    check (
      avatar_path is null
      or (
        char_length(avatar_path) <= 120
        and avatar_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]+\.(webp|jpg|jpeg|png)$'
        and split_part(avatar_path, '/', 1) = id::text
      )
    );

grant update (pronouns, headline, banner, avatar_path) on public.profiles to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 524288, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "avatars_insert_own_folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars_update_own_folder" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars_delete_own_folder" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars_select_own_folder" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
