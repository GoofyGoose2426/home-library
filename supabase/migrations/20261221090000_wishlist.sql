-- Wishlist (docs/wishlist-plan.md, approved 2026-12-21): books Alexandra wants,
-- with the formats and edition she wants them in and where to find them. Kept
-- apart from titles, so wishes never count as owned and never reach stats.
-- Only she can change it; the view-only link can read all of it.

create type public.wish_store as enum ('kobo', 'librofm', 'indigo', 'amazon', 'bookoutlet', 'other');

create table public.wishes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (btrim(title) <> '' and length(title) <= 300),
  subtitle text check (length(subtitle) <= 300),
  authors text[] not null default '{}' check (cardinality(authors) <= 10),
  series text check (length(series) <= 200),
  series_number numeric check (series_number >= 0),
  description text check (length(description) <= 5000),
  first_published smallint,
  cover_url text check (cover_url ~ '^https://covers\.openlibrary\.org/b/(id/[0-9]+|isbn/[0-9X]+)-[SML]\.jpg$'),
  openlibrary_key text check (length(openlibrary_key) <= 100),
  -- Formats she wants it in; none means any format. print_unknown = any print.
  formats public.copy_format[] not null default '{}',
  -- "This edition only": the ISBN and/or a note naming the edition.
  exact_edition boolean not null default false,
  isbn13 text check (isbn13 ~ '^97[89][0-9]{10}$'),
  edition_note text check (length(edition_note) <= 500),
  secondhand_ok boolean not null default true,
  -- Where to find it: [{ "store": wish_store, "url": "https://…", "note": "…" }].
  links jsonb not null default '[]' check (jsonb_typeof(links) = 'array' and jsonb_array_length(links) <= 10),
  note text check (length(note) <= 1000),
  top_pick boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index wishes_owner_idx on public.wishes (owner_id);

-- Every link is an https address with a known store.
create function public.wish_links_ok(p_links jsonb)
returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(bool_and(
    jsonb_typeof(l) = 'object'
    and (l - array['store', 'url', 'note']::text[]) = '{}'::jsonb
    and l ->> 'store' in ('kobo', 'librofm', 'indigo', 'amazon', 'bookoutlet', 'other')
    and (l ->> 'url') ~ '^https://[^\s<>"]+$' and length(l ->> 'url') <= 1000
    and coalesce(length(l ->> 'note'), 0) <= 300
  ), true)
  from jsonb_array_elements(p_links) l;
$$;
alter table public.wishes add constraint wishes_links_valid check (public.wish_links_ok(links));

create trigger wishes_updated_at before update on public.wishes
  for each row execute function public.set_updated_at();

alter table public.wishes enable row level security;
create policy owner_only on public.wishes
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
-- The view-only link reads the whole wishlist and can never write.
create policy shared_view on public.wishes for select to anon
  using (owner_id = (select public.shared_owner()));
revoke all on public.wishes from anon;
grant select on public.wishes to anon;
grant select, insert, update, delete on public.wishes to authenticated;
