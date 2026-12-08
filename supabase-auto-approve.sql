-- Run once in Supabase → SQL Editor, AFTER supabase.sql.
-- New drawings appear in the gallery instantly (no manual approval).

alter table public.artworks alter column is_approved set default true;

drop policy if exists "anyone submits unapproved" on public.artworks;
create policy "anyone submits" on public.artworks
  for insert to anon, authenticated with check (is_approved = true);

-- Approve everything already submitted
update public.artworks set is_approved = true;

-- To hide or remove a drawing later: untick is_approved or delete the row in Table Editor.
