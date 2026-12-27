-- Spree Reading (docs/spree-reading-plan.md, approved 2026-12-26). "Book
-- money" gets a new name on screen, and gains: rereads, the count of books
-- left to read, days without buying books, and borrowed books. No book or
-- saved finish is changed. All of it is private to her: no shared_view policy
-- and no access for the view-only link.

-------------------------------------------------------------------------------
-- Rereads: a print reread earns half, a digital one nothing.
-------------------------------------------------------------------------------

alter table public.book_finishes add column reread boolean not null default false;

create function public.book_money_share(p_cents integer, p_format public.copy_format, p_reread boolean)
returns integer
language sql immutable set search_path = '' as $$
  select case
    when not p_reread then p_cents
    when p_format in ('ebook', 'audiobook') then 0
    else p_cents / 2
  end;
$$;

-- The same as before, plus p_reread. A book that already has an earlier
-- finish is always a reread.
drop function public.add_finish(uuid, public.copy_format, date, integer);
create function public.add_finish(
  p_title_id uuid, p_format public.copy_format, p_finished_on date, p_pages integer, p_reread boolean default false
)
returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  t public.titles%rowtype;
  v_round uuid;
  v_reread boolean;
  v_ticked uuid[] := '{}';
  v_id uuid;
begin
  select * into t from public.titles where id = p_title_id for update;
  if t.id is null then
    raise exception 'That book wasn''t found.';
  end if;
  if not exists (select 1 from public.copies where title_id = t.id and gone_at is null) then
    raise exception 'You don''t own this book any more, so it can''t earn.';
  end if;
  if p_format is null or p_format = 'print_unknown' then
    raise exception 'Pick the format you finished.';
  end if;
  -- A print copy whose type isn't set can be finished as any print format.
  if not exists (
    select 1 from public.copies
    where title_id = t.id and gone_at is null
      and (format = p_format or (format = 'print_unknown' and p_format in ('hardcover', 'trade_paperback', 'mass_market')))
  ) then
    raise exception 'You don''t own this book in that format.';
  end if;
  if t.read_status = 'partly_read' then
    raise exception 'This book is only partly read. Finish the rest of it first.';
  end if;
  if p_pages is null or p_pages not between 1 and 20000 then
    raise exception 'Enter how many pages it has.';
  end if;
  perform public.check_finish_date(p_finished_on);

  v_round := public.book_money_round(p_finished_on);
  if exists (select 1 from public.book_finishes where round_id = v_round and title_id = t.id) then
    raise exception 'This book already counted this round.';
  end if;
  v_reread := coalesce(p_reread, false)
    or exists (select 1 from public.book_finishes where title_id = t.id and finished_on < p_finished_on);

  if t.read_status <> 'read' then
    with ticked as (
      update public.pieces set is_read = true where title_id = t.id and not is_read returning id
    )
    select coalesce(array_agg(id), '{}') into v_ticked from ticked;
    update public.titles set read_status = 'read' where id = t.id;
    insert into public.field_sources (entity_table, entity_id, field, source, confirmed)
    values ('titles', t.id, 'read_status', 'alexandra', true)
    on conflict (entity_table, entity_id, field) do update set source = 'alexandra', source_url = null, confirmed = true;
  end if;

  insert into public.book_finishes
    (round_id, title_id, book_title, format, finished_on, pages, reread, base_cents, bonus_cents, previous_status, ticked_pieces)
  values
    (v_round, t.id, t.title, p_format, p_finished_on, p_pages, v_reread,
     public.book_money_share(public.book_money_base(p_format), p_format, v_reread),
     public.book_money_share(public.book_money_bonus(p_pages), p_format, v_reread),
     t.read_status, v_ticked)
  returning id into v_id;
  return v_id;
end;
$$;

-- Corrects a finish. Only what she changes is worked out again: a new date
-- alone keeps the amount it earned. p_reread null leaves that answer alone.
drop function public.update_finish(uuid, public.copy_format, date, integer);
create function public.update_finish(
  p_id uuid, p_format public.copy_format, p_finished_on date, p_pages integer, p_reread boolean default null
)
returns void
language plpgsql security invoker set search_path = '' as $$
declare
  f public.book_finishes%rowtype;
  v_round uuid;
  v_reread boolean;
begin
  select * into f from public.book_finishes where id = p_id for update;
  if f.id is null then
    raise exception 'That finished book wasn''t found.';
  end if;
  if p_format is null or p_format = 'print_unknown' then
    raise exception 'Pick the format you finished.';
  end if;
  -- Copies she has parted with since still count here.
  if p_format <> f.format and f.title_id is not null and not exists (
    select 1 from public.copies
    where title_id = f.title_id
      and (format = p_format or (format = 'print_unknown' and p_format in ('hardcover', 'trade_paperback', 'mass_market')))
  ) then
    raise exception 'You don''t own this book in that format.';
  end if;
  if p_pages is null or p_pages not between 1 and 20000 then
    raise exception 'Enter how many pages it has.';
  end if;
  perform public.check_finish_date(p_finished_on);

  v_round := public.book_money_round(p_finished_on);
  if exists (select 1 from public.book_finishes where round_id = v_round and title_id = f.title_id and id <> f.id) then
    raise exception 'This book already counted that round.';
  end if;
  v_reread := coalesce(p_reread, f.reread);

  update public.book_finishes set
    round_id = v_round,
    format = p_format,
    finished_on = p_finished_on,
    pages = p_pages,
    reread = v_reread,
    base_cents = case when p_format = f.format and v_reread = f.reread then f.base_cents
      else public.book_money_share(public.book_money_base(p_format), p_format, v_reread) end,
    bonus_cents = case when p_pages = f.pages and v_reread = f.reread and (p_format = f.format or not v_reread) then f.bonus_cents
      else public.book_money_share(public.book_money_bonus(p_pages), p_format, v_reread) end
  where id = f.id;
end;
$$;

-------------------------------------------------------------------------------
-- How she got each copy. A copy with no row was in the library before this.
-------------------------------------------------------------------------------

create type public.got_how as enum ('bought', 'librofm_credit', 'gift', 'free', 'had_it');

create table public.acquisitions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  -- Goes with the copy, so a copy added by mistake never counts.
  copy_id uuid not null unique references public.copies on delete cascade,
  how public.got_how not null,
  -- Not needed for a book she already had.
  got_on date check (got_on >= date '1900-01-01'),
  -- The day she added it here, and whether that raised her unread count.
  added_on date not null default public.halifax_today(),
  raised_unread boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (how = 'had_it' or got_on is not null)
);
create index acquisitions_owner_idx on public.acquisitions (owner_id);

create function public.check_acquisition(p_copy_id uuid, p_how public.got_how, p_got_on date)
returns void
language plpgsql stable security invoker set search_path = '' as $$
begin
  if p_how is null then
    raise exception 'Say how you got this book.';
  end if;
  if p_how <> 'had_it' and p_got_on is null then
    raise exception 'Enter the date you got it.';
  end if;
  if p_got_on > public.halifax_today() then
    raise exception 'That date hasn''t come yet.';
  end if;
  if p_how = 'librofm_credit' and not exists (select 1 from public.copies where id = p_copy_id and source = 'librofm') then
    raise exception 'Only a Libro.fm book can be bought with a Libro.fm credit.';
  end if;
end;
$$;

-------------------------------------------------------------------------------
-- Books left to read
-------------------------------------------------------------------------------

-- Owned, not finished, and not in the category stats leave out.
create function public.is_left_to_read(p_title_id uuid)
returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists (
    select 1 from public.titles t
    where t.id = p_title_id and t.read_status <> 'read' and not t.is_reference and t.book_type <> 'picture_book'
      and exists (select 1 from public.copies c where c.title_id = t.id and c.gone_at is null)
  );
$$;

create function public.left_to_read()
returns integer
language sql stable security invoker set search_path = '' as $$
  select count(*)::int from public.titles t
  where t.read_status <> 'read' and not t.is_reference and t.book_type <> 'picture_book'
    and exists (select 1 from public.copies c where c.title_id = t.id and c.gone_at is null);
$$;

-- The count when the round started.
alter table public.book_money_rounds add column unread_at_start integer check (unread_at_start >= 0);

-- The count only moves when a book or copy is changed, so noting it just
-- before a round's first change gives the count the round started with. It
-- must never get in the way of the change itself.
create function public.note_unread_at_start()
returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  v_today date := public.halifax_today();
begin
  if auth.uid() is null or v_today < date '2026-12-25' or exists (
    select 1 from public.book_money_rounds
    where v_today between starts_on and ends_on and unread_at_start is not null
  ) then
    return null;
  end if;
  begin
    update public.book_money_rounds set unread_at_start = public.left_to_read()
    where id = public.book_money_round(v_today);
  exception when others then
    null;
  end;
  return null;
end;
$$;

create trigger titles_note_unread before insert or update or delete on public.titles
  for each statement execute function public.note_unread_at_start();
create trigger copies_note_unread before insert or update or delete on public.copies
  for each statement execute function public.note_unread_at_start();

-- What this round's change is measured from: the count at the start, plus
-- older books added since, so cataloguing them never undoes her progress.
-- Null when nothing has changed yet this round.
create function public.left_to_read_from(p_starts_on date)
returns integer
language sql stable security invoker set search_path = '' as $$
  select r.unread_at_start + (
    select count(*)::int from public.acquisitions a
    where a.raised_unread and a.added_on between r.starts_on and r.ends_on
      and (a.how = 'had_it' or a.got_on < r.starts_on)
  )
  from public.book_money_rounds r where r.starts_on = p_starts_on;
$$;

-- The round already under way starts from today's count.
update public.book_money_rounds r set unread_at_start = (
  select count(*)::int from public.titles t
  where t.owner_id = r.owner_id and t.read_status <> 'read' and not t.is_reference and t.book_type <> 'picture_book'
    and exists (select 1 from public.copies c where c.title_id = t.id and c.gone_at is null)
)
where public.halifax_today() between r.starts_on and r.ends_on;

-------------------------------------------------------------------------------
-- Days without buying books. December 27, 2026 is day 1; the day she buys a
-- book is 0, spree day or not. Worked out from the dates, so a late entry or
-- a correction is picked up by itself.
-------------------------------------------------------------------------------

create function public.days_without_buying()
returns table (days integer, best integer, last_bought date)
language sql stable security invoker set search_path = '' as $$
  with bought as (
    select distinct got_on as d from public.acquisitions
    where how = 'bought' and got_on between date '2026-12-27' and public.halifax_today()
  ),
  resets as (
    select date '2026-12-26' as d union select d from bought
  ),
  runs as (
    select coalesce(lead(d) over (order by d) - 1, greatest(public.halifax_today(), date '2026-12-26')) - d as n from resets
  )
  select greatest(public.halifax_today() - (select max(d) from resets), 0), (select max(n) from runs), (select max(d) from bought);
$$;

-------------------------------------------------------------------------------
-- Adding a book, with how she got it. The adding itself is add_book, as before.
-------------------------------------------------------------------------------

create function public.add_book_got(p_title_id uuid, p_book jsonb, p_copy jsonb, p_how public.got_how, p_got_on date)
returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_owned boolean := exists (select 1 from public.copies where title_id = p_title_id and gone_at is null);
  v_before uuid[] := array(select id from public.copies where title_id = p_title_id);
  v_title uuid;
  v_copy uuid;
begin
  v_title := public.add_book(p_title_id, p_book, p_copy);
  select id into strict v_copy from public.copies where title_id = v_title and id <> all (v_before);
  perform public.check_acquisition(v_copy, p_how, p_got_on);
  insert into public.acquisitions (copy_id, how, got_on, raised_unread)
  values (v_copy, p_how, p_got_on, not v_owned and public.is_left_to_read(v_title));
  return v_title;
end;
$$;

-- Sets or corrects how she got a copy. Null clears the answer.
create function public.set_acquisition(p_copy_id uuid, p_how public.got_how, p_got_on date)
returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not exists (select 1 from public.copies where id = p_copy_id) then
    raise exception 'That copy wasn''t found.';
  end if;
  if p_how is null then
    delete from public.acquisitions where copy_id = p_copy_id;
    return;
  end if;
  perform public.check_acquisition(p_copy_id, p_how, p_got_on);
  insert into public.acquisitions (copy_id, how, got_on) values (p_copy_id, p_how, p_got_on)
  on conflict (copy_id) do update set how = excluded.how, got_on = excluded.got_on;
end;
$$;

-------------------------------------------------------------------------------
-- Borrowed books. Kept apart from her library, so they can't earn or count.
-------------------------------------------------------------------------------

create type public.borrowed_from as enum ('library', 'kobo_plus');

create table public.borrowed_books (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (btrim(title) <> '' and length(title) <= 300),
  author text check (length(author) <= 300),
  source public.borrowed_from not null,
  borrowed_on date not null default public.halifax_today() check (borrowed_on >= date '1900-01-01'),
  -- Empty until she finishes it.
  finished_on date check (finished_on >= borrowed_on),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index borrowed_books_owner_idx on public.borrowed_books (owner_id);

-------------------------------------------------------------------------------
-- Only she can see, change or run any of it.
-------------------------------------------------------------------------------

do $$
declare
  t text;
  f text;
begin
  foreach t in array array['acquisitions', 'borrowed_books'] loop
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_updated_at', t);
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy owner_only on public.%I for all to authenticated
         using (owner_id = (select auth.uid()))
         with check (owner_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
  foreach f in array array[
    'book_money_share(integer, public.copy_format, boolean)',
    'add_finish(uuid, public.copy_format, date, integer, boolean)',
    'update_finish(uuid, public.copy_format, date, integer, boolean)',
    'check_acquisition(uuid, public.got_how, date)', 'is_left_to_read(uuid)', 'left_to_read()',
    'left_to_read_from(date)', 'days_without_buying()',
    'add_book_got(uuid, jsonb, jsonb, public.got_how, date)', 'set_acquisition(uuid, public.got_how, date)',
    'note_unread_at_start()'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;

-------------------------------------------------------------------------------
-- The new name in the messages she can see. Nothing else in them changes.
-------------------------------------------------------------------------------

do $$
declare
  f regprocedure;
  v_def text;
begin
  foreach f in array array[
    'public.merge_titles(uuid, uuid)'::regprocedure, 'public.book_money_round_dates(date)'::regprocedure
  ] loop
    v_def := pg_get_functiondef(f);
    if position('Book money' in v_def) = 0 then
      raise exception 'Expected the old name in %.', f;
    end if;
    execute replace(v_def, 'Book money', 'Spree Reading');
  end loop;
end;
$$;
