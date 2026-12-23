-- "I'm collecting" (docs/wishlist-plan.md, approved 2026-12-23): authors and
-- series Alexandra is collecting, with the format and edition she wants, so a
-- guest can buy a book that isn't on her wishlist yet. Only she can change it;
-- the view-only link can read all of it.

create table public.collecting (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('author', 'series')),
  -- The author's name, or the series name.
  name text not null check (btrim(name) <> '' and length(name) <= 200),
  -- For a series: who writes it (optional).
  author text check (length(author) <= 200),
  -- Formats she wants; none means any format. print_unknown = any print.
  formats public.copy_format[] not null default '{}',
  -- "Original covers", "not the 2023 re-release".
  edition_note text check (length(edition_note) <= 500),
  note text check (length(note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index collecting_owner_idx on public.collecting (owner_id);

create trigger collecting_updated_at before update on public.collecting
  for each row execute function public.set_updated_at();

alter table public.collecting enable row level security;
create policy owner_only on public.collecting
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
-- The view-only link reads the whole list and can never write.
create policy shared_view on public.collecting for select to anon
  using (owner_id = (select public.shared_owner()));
revoke all on public.collecting from anon;
grant select on public.collecting to anon;
grant select, insert, update, delete on public.collecting to authenticated;
