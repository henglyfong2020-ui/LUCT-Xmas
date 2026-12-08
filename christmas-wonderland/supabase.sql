-- Run this once in Supabase → SQL Editor.

create table if not exists public.artworks (
  id uuid primary key default gen_random_uuid(),
  artist_name text not null check (char_length(artist_name) between 1 and 60),
  artwork_title text not null check (char_length(artwork_title) between 1 and 80),
  christmas_message text not null check (char_length(christmas_message) between 1 and 200),
  image_url text not null check (image_url ~ '^https://'),
  created_at timestamptz not null default now(),
  is_approved boolean not null default false
);

alter table public.artworks enable row level security;

-- Visitors can only SEE approved artwork...
create policy "public reads approved" on public.artworks
  for select to anon, authenticated using (is_approved = true);

-- ...and can only SUBMIT artwork that is not yet approved.
create policy "anyone submits unapproved" on public.artworks
  for insert to anon, authenticated with check (is_approved = false);

-- (No update/delete policies: only you, via the dashboard, can approve or remove.)

-- Storage bucket: public images, PNG only, max 500 KB each.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('artworks', 'artworks', true, 512000, array['image/png'])
on conflict (id) do nothing;

create policy "anyone uploads artwork png" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'artworks');

-- Live updates
alter publication supabase_realtime add table public.artworks;
