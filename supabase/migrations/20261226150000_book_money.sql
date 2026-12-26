-- Book money (docs/book-money-plan.md, approved 2026-12-26): finishing a book
-- Alexandra owns adds money to a fund for two book shopping sprees a year.
-- New tables only: no book table or book row is changed here. Money is whole
-- cents, dates are Halifax dates. Private to her: there is no shared_view
-- policy and no access for the view-only link.

-------------------------------------------------------------------------------
-- The rules
-------------------------------------------------------------------------------

-- The day it is in Halifax at a given moment.
create function public.halifax_date(p_at timestamptz)
returns date
language sql stable set search_path = '' as $$
  select (p_at at time zone 'America/Halifax')::date;
$$;

create function public.halifax_today()
returns date
language sql stable set search_path = '' as $$
  select public.halifax_date(now());
$$;

-- What a format earns, before any long-book bonus.
create function public.book_money_base(p_format public.copy_format)
returns integer
language sql immutable set search_path = '' as $$
  select case p_format
    when 'hardcover' then 1000
    when 'trade_paperback' then 500
    when 'mass_market' then 500
    when 'ebook' then 200
    when 'audiobook' then 200
  end;
$$;

create function public.book_money_bonus(p_pages integer)
returns integer
language sql immutable set search_path = '' as $$
  select case
    when p_pages > 800 then 500
    when p_pages > 700 then 400
    when p_pages > 600 then 300
    when p_pages > 500 then 200
    else 0
  end;
$$;

-- First and last day of the round a date falls in. The first round starts
-- December 25, 2026; after that, rounds run December 27 to June 4 and June 5
-- to December 26, for good.
create function public.book_money_round_dates(p_day date)
returns table (starts_on date, ends_on date)
language plpgsql immutable set search_path = '' as $$
declare
  y int := extract(year from p_day)::int;
begin
  if p_day is null or p_day < date '2026-12-25' then
    raise exception 'Book money starts on December 25, 2026.';
  elsif p_day <= date '2027-06-04' then
    return query select date '2026-12-25', date '2027-06-04';
  elsif p_day <= make_date(y, 6, 4) then
    return query select make_date(y - 1, 12, 27), make_date(y, 6, 4);
  elsif p_day <= make_date(y, 12, 26) then
    return query select make_date(y, 6, 5), make_date(y, 12, 26);
  else
    return query select make_date(y, 12, 27), make_date(y + 1, 6, 4);
  end if;
end;
$$;

-------------------------------------------------------------------------------
-- Tables
-------------------------------------------------------------------------------

create table public.book_money_rounds (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  starts_on date not null,
  -- The last day is spree day.
  ends_on date not null,
  -- What the bookmark fills toward. A guide she can edit, never a goal.
  estimate_cents integer not null default 30000 check (estimate_cents between 100 and 10000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on > starts_on),
  unique (owner_id, starts_on)
);

create table public.book_finishes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  round_id uuid not null references public.book_money_rounds on delete restrict,
  -- Emptied if the book is ever deleted; the finish and its money stay.
  title_id uuid references public.titles on delete set null,
  book_title text not null check (btrim(book_title) <> ''),
  format public.copy_format not null check (format <> 'print_unknown'),
  finished_on date not null,
  -- The count she confirmed. The book's own details are left alone.
  pages integer not null check (pages between 1 and 20000),
  -- What it earned at the time, so later rate changes don't alter it.
  base_cents integer not null check (base_cents >= 0),
  bonus_cents integer not null check (bonus_cents >= 0),
  amount_cents integer not null generated always as (base_cents + bonus_cents) stored,
  -- For Undo: how the book stood before, and the stories this finish ticked.
  previous_status public.read_status not null,
  ticked_pieces uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Once per book per round.
  constraint book_finishes_once_per_round unique (round_id, title_id)
);
create index book_finishes_owner_idx on public.book_finishes (owner_id);
create index book_finishes_title_idx on public.book_finishes (title_id);

create table public.cash_outs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  round_id uuid not null references public.book_money_rounds on delete restrict,
  -- The cash-out day it's for: a month end, June 4 or December 26.
  cash_out_day date not null check (
    cash_out_day = (date_trunc('month', cash_out_day::timestamp) + interval '1 month' - interval '1 day')::date
    or (extract(month from cash_out_day) = 6 and extract(day from cash_out_day) = 4)
    or (extract(month from cash_out_day) = 12 and extract(day from cash_out_day) = 26)
  ),
  -- What she actually took, which can be nothing.
  amount_cents integer not null check (amount_cents between 0 and 10000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cash_outs_once_per_day unique (round_id, cash_out_day)
);
create index cash_outs_owner_idx on public.cash_outs (owner_id);

create table public.book_sprees (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  round_id uuid not null references public.book_money_rounds on delete restrict,
  -- May be more than the fund.
  spent_cents integer not null check (spent_cents between 0 and 10000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint book_sprees_once_per_round unique (round_id)
);
create index book_sprees_owner_idx on public.book_sprees (owner_id);

-- Only she can see or change any of it.
do $$
declare
  t text;
begin
  foreach t in array array['book_money_rounds', 'book_finishes', 'cash_outs', 'book_sprees'] loop
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_updated_at', t);
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy owner_only on public.%I for all to authenticated
         using (owner_id = (select auth.uid()))
         with check (owner_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end;
$$;

-------------------------------------------------------------------------------
-- Each round's money, always worked out from the rows above, so an edit, an
-- undo or a late entry is picked up by itself.
-------------------------------------------------------------------------------

create view public.book_money_totals with (security_invoker = on) as
select
  r.id as round_id, r.owner_id, r.starts_on, r.ends_on, r.estimate_cents,
  f.finishes,
  f.earned_cents,
  c.taken_cents,
  -- Cash still to take out. Taking extra comes off the next cash-out. After
  -- the spree the round is settled, so nothing is due.
  case when s.id is null then greatest(f.earned_cents - c.taken_cents, 0) else 0 end as due_cents,
  s.spent_cents,
  -- Moved to her other savings after the spree.
  case when s.id is not null then greatest(f.earned_cents - s.spent_cents, 0) end as leftover_cents,
  -- What's in the fund: back to $0 once the spree is entered.
  case when s.id is null then f.earned_cents else 0 end as fund_cents
from public.book_money_rounds r
cross join lateral (
  select count(*)::int as finishes, coalesce(sum(amount_cents), 0)::int as earned_cents
  from public.book_finishes where round_id = r.id
) f
cross join lateral (
  select coalesce(sum(amount_cents), 0)::int as taken_cents
  from public.cash_outs where round_id = r.id
) c
left join public.book_sprees s on s.round_id = r.id;

revoke all on public.book_money_totals from public, anon, authenticated;
grant select on public.book_money_totals to authenticated;

-------------------------------------------------------------------------------
-- Actions
-------------------------------------------------------------------------------

-- The round a date falls in, made the first time it's needed.
create function public.book_money_round(p_day date)
returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_start date;
  v_end date;
  v_id uuid;
begin
  select d.starts_on, d.ends_on into v_start, v_end from public.book_money_round_dates(p_day) d;
  insert into public.book_money_rounds (starts_on, ends_on) values (v_start, v_end)
  on conflict (owner_id, starts_on) do nothing;
  select id into v_id from public.book_money_rounds where owner_id = auth.uid() and starts_on = v_start;
  return v_id;
end;
$$;

-- The round on screen today: today's, or the next one once today's spree is
-- entered (on June 4 or December 26 itself).
create function public.book_money_current_round()
returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid := public.book_money_round(public.halifax_today());
  v_end date;
begin
  select r.ends_on into v_end from public.book_money_rounds r
  where r.id = v_id and exists (select 1 from public.book_sprees s where s.round_id = r.id);
  return case when v_end is null then v_id else public.book_money_round(v_end + 1) end;
end;
$$;

create function public.check_finish_date(p_day date)
returns void
language plpgsql stable set search_path = '' as $$
begin
  if p_day is null then
    raise exception 'Pick the day you finished it.';
  elsif p_day < date '2026-12-25' then
    raise exception 'Book money starts on December 25, 2026.';
  elsif p_day > public.halifax_today() then
    raise exception 'That day hasn''t happened yet.';
  end if;
end;
$$;

-- "I finished a book": records what it earned and marks the book Read (and
-- every story in a collection).
create function public.add_finish(p_title_id uuid, p_format public.copy_format, p_finished_on date, p_pages integer)
returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  t public.titles%rowtype;
  v_round uuid;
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
    (round_id, title_id, book_title, format, finished_on, pages, base_cents, bonus_cents, previous_status, ticked_pieces)
  values
    (v_round, t.id, t.title, p_format, p_finished_on, p_pages,
     public.book_money_base(p_format), public.book_money_bonus(p_pages), t.read_status, v_ticked)
  returning id into v_id;
  return v_id;
end;
$$;

-- Corrects a finish. Only what she changes is worked out again: a new date
-- alone keeps the amount it earned.
create function public.update_finish(p_id uuid, p_format public.copy_format, p_finished_on date, p_pages integer)
returns void
language plpgsql security invoker set search_path = '' as $$
declare
  f public.book_finishes%rowtype;
  v_round uuid;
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

  update public.book_finishes set
    round_id = v_round,
    format = p_format,
    finished_on = p_finished_on,
    pages = p_pages,
    base_cents = case when p_format = f.format then f.base_cents else public.book_money_base(p_format) end,
    bonus_cents = case when p_pages = f.pages then f.bonus_cents else public.book_money_bonus(p_pages) end
  where id = f.id;
end;
$$;

-- Takes a finish back and puts the book's status back as it was, unless she
-- has changed the status herself since.
create function public.undo_finish(p_id uuid)
returns void
language plpgsql security invoker set search_path = '' as $$
declare
  f public.book_finishes%rowtype;
  v_other uuid;
begin
  delete from public.book_finishes where id = p_id returning * into f;
  if f.id is null then
    raise exception 'That finished book wasn''t found.';
  end if;
  if f.title_id is null or f.previous_status = 'read' then
    return;
  end if;
  -- Finished again in another round: it stays Read, and that finish now
  -- remembers how the book stood at the start.
  select id into v_other from public.book_finishes
  where title_id = f.title_id order by finished_on, created_at limit 1;
  if v_other is not null then
    update public.book_finishes
    set previous_status = f.previous_status, ticked_pieces = f.ticked_pieces
    where id = v_other;
    return;
  end if;
  if exists (select 1 from public.titles where id = f.title_id and read_status = 'read') then
    update public.pieces set is_read = false where title_id = f.title_id and id = any (f.ticked_pieces);
    update public.titles set read_status = f.previous_status where id = f.title_id;
  end if;
end;
$$;

-- Records what she took out for a cash-out day. (Editing and undoing one are
-- a plain update or delete of the row.)
create function public.add_cash_out(p_day date, p_amount_cents integer)
returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_round uuid;
  v_id uuid;
begin
  if p_day is null or p_day > public.halifax_today() then
    raise exception 'That cash-out day hasn''t come yet.';
  end if;
  v_round := public.book_money_round(p_day);
  if p_day <> (date_trunc('month', p_day::timestamp) + interval '1 month' - interval '1 day')::date
     and not exists (select 1 from public.book_money_rounds where id = v_round and ends_on = p_day) then
    raise exception 'That isn''t a cash-out day.';
  end if;
  if p_amount_cents is null or p_amount_cents < 0 then
    raise exception 'Enter how much you took out.';
  end if;
  if exists (select 1 from public.cash_outs where round_id = v_round and cash_out_day = p_day) then
    raise exception 'You already entered that cash-out. Edit it instead.';
  end if;
  insert into public.cash_outs (round_id, cash_out_day, amount_cents)
  values (v_round, p_day, p_amount_cents) returning id into v_id;
  return v_id;
end;
$$;

-- Records what she spent on a spree, from spree day on. Undoing it is a plain
-- delete: nothing else was changed, so everything comes back.
create function public.add_spree(p_round_id uuid, p_spent_cents integer)
returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_end date;
  v_id uuid;
begin
  select ends_on into v_end from public.book_money_rounds where id = p_round_id;
  if v_end is null then
    raise exception 'That spree wasn''t found.';
  end if;
  if v_end > public.halifax_today() then
    raise exception 'That spree day hasn''t come yet.';
  end if;
  if p_spent_cents is null or p_spent_cents < 0 then
    raise exception 'Enter how much you spent.';
  end if;
  if exists (select 1 from public.book_sprees where round_id = p_round_id) then
    raise exception 'You already entered that spree. Edit it instead.';
  end if;
  insert into public.book_sprees (round_id, spent_cents)
  values (p_round_id, p_spent_cents) returning id into v_id;
  return v_id;
end;
$$;

-- The most she could still earn: every book she owns and hasn't finished, at
-- its best-paying format. Reference books are left out, as in stats.
create function public.book_money_still_possible()
returns integer
language sql stable security invoker set search_path = '' as $$
  select coalesce(sum(b.base + public.book_money_bonus(b.pages)), 0)::int
  from (
    select t.id, t.typical_pages as pages,
           -- A print copy whose type isn't set counts as a paperback.
           max(coalesce(public.book_money_base(c.format), 500)) as base
    from public.titles t
    join public.copies c on c.title_id = t.id and c.gone_at is null
    where t.read_status <> 'read' and not t.is_reference
    group by t.id
  ) b;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'halifax_date(timestamptz)', 'halifax_today()', 'book_money_base(public.copy_format)',
    'book_money_bonus(integer)', 'book_money_round_dates(date)', 'book_money_round(date)',
    'book_money_current_round()', 'check_finish_date(date)',
    'add_finish(uuid, public.copy_format, date, integer)',
    'update_finish(uuid, public.copy_format, date, integer)', 'undo_finish(uuid)',
    'add_cash_out(date, integer)', 'add_spree(uuid, integer)', 'book_money_still_possible()'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;

-------------------------------------------------------------------------------
-- Merging two entries for the same book keeps their finishes. This is the
-- same merge as in 20261030090000_merge_titles.sql, plus the part marked
-- "Book money".
-------------------------------------------------------------------------------

create or replace function public.merge_titles(p_keep uuid, p_merge uuid)
returns void
language plpgsql security invoker set search_path = '' as $$
declare
  k public.titles%rowtype;
  m public.titles%rowtype;
  v_keep_review uuid;
  v_merge_review uuid;
  v_take text[];
begin
  if p_keep = p_merge then
    raise exception 'Pick two different books.';
  end if;
  select * into k from public.titles where id = p_keep for update;
  select * into m from public.titles where id = p_merge for update;
  if k.id is null or m.id is null then
    raise exception 'That book wasn''t found.';
  end if;

  -- Copies (with their narrators, covers and copy reviews) move as they are.
  update public.copies set title_id = p_keep where title_id = p_merge;

  -- Book money: finishes move to the kept entry. A book counts once a round,
  -- so if both entries counted in the same one, she decides which to undo.
  if exists (
    select 1 from public.book_finishes a join public.book_finishes b on b.round_id = a.round_id
    where a.title_id = p_keep and b.title_id = p_merge
  ) then
    raise exception 'Both of these counted in Book money in the same round. Undo one of them there first.';
  end if;
  -- If either entry was Read without Book money, undoing a finish later
  -- mustn't make the merged book unread.
  if exists (
    select 1 from public.titles t
    where t.id in (p_keep, p_merge) and t.read_status = 'read'
      and not exists (select 1 from public.book_finishes f where f.title_id = t.id and f.previous_status <> 'read')
  ) then
    update public.book_finishes set previous_status = 'read', ticked_pieces = '{}' where title_id in (p_keep, p_merge);
  end if;
  update public.book_finishes set title_id = p_keep where title_id = p_merge;

  -- Credits, genres, tags and representation: add what's missing.
  insert into public.credits (owner_id, person_id, role, position, title_id)
  select c.owner_id, c.person_id, c.role,
         (select coalesce(max(position), 0) from public.credits where title_id = p_keep) + row_number() over (order by c.position),
         p_keep
  from public.credits c
  where c.title_id = p_merge
    and not exists (select 1 from public.credits x where x.title_id = p_keep and x.person_id = c.person_id and x.role = c.role);
  delete from public.credits where title_id = p_merge;

  insert into public.title_tags (owner_id, title_id, tag_id, is_primary, source, confirmed)
  select owner_id, p_keep, tag_id, is_primary, source, confirmed from public.title_tags where title_id = p_merge
  on conflict (title_id, tag_id) do update
    set source = case when excluded.source = 'alexandra' then 'alexandra' else public.title_tags.source end,
        confirmed = public.title_tags.confirmed or excluded.confirmed;
  delete from public.title_tags where title_id = p_merge;

  update public.character_representations set title_id = p_keep where title_id = p_merge;
  update public.import_items set matched_title_id = p_keep where matched_title_id = p_merge;

  -- Pieces (stories in a collection) come over only if the kept entry has none.
  if not exists (select 1 from public.pieces where title_id = p_keep) then
    update public.pieces set title_id = p_keep where title_id = p_merge;
  end if;

  -- One review per book: the kept one, filled in from the other where it's empty.
  select id into v_keep_review from public.reviews where title_id = p_keep;
  select id into v_merge_review from public.reviews where title_id = p_merge;
  if v_merge_review is not null and v_keep_review is null then
    update public.reviews set title_id = p_keep where id = v_merge_review;
  elsif v_merge_review is not null then
    update public.reviews r set
      rating = coalesce(r.rating, o.rating),
      writing_quality = case when coalesce(r.rating, o.rating) is null then null else coalesce(r.writing_quality, o.writing_quality) end,
      recommendation = case when coalesce(r.rating, o.rating) is null then null else coalesce(r.recommendation, o.recommendation) end,
      body = coalesce(r.body, o.body)
    from public.reviews o
    where r.id = v_keep_review and o.id = v_merge_review;
  end if;

  -- Book details: ours win. A detail only the other entry has comes over,
  -- with its source, unless she cleared it on ours herself.
  v_take := array(
    select f from (values
      ('subtitle', k.subtitle is null and m.subtitle is not null),
      ('series', k.series_id is null and m.series_id is not null),
      ('description', k.description is null and m.description is not null),
      ('audience', k.audience is null and m.audience is not null),
      ('romantic_subplot', k.romantic_subplot is null and m.romantic_subplot is not null),
      ('spice', k.spice is null and m.spice is not null),
      ('story_focus', k.story_focus is null and m.story_focus is not null),
      ('vibe', k.vibe_main is null and m.vibe_main is not null),
      ('first_published', k.first_published is null and m.first_published is not null),
      ('typical_pages', k.typical_pages is null and m.typical_pages is not null)
    ) as v(f, gap)
    where gap and not exists (
      select 1 from public.field_sources fs
      where fs.entity_table = 'titles' and fs.entity_id = p_keep and fs.field = v.f and fs.source = 'alexandra'));

  update public.titles set
    subtitle = case when 'subtitle' = any(v_take) then m.subtitle else k.subtitle end,
    series_id = case when 'series' = any(v_take) then m.series_id else k.series_id end,
    series_number = case when 'series' = any(v_take) then m.series_number else k.series_number end,
    description = case when 'description' = any(v_take) then m.description else k.description end,
    audience = case when 'audience' = any(v_take) then m.audience else k.audience end,
    romantic_subplot = case when 'romantic_subplot' = any(v_take) then m.romantic_subplot else k.romantic_subplot end,
    spice = case when 'spice' = any(v_take) then m.spice else k.spice end,
    story_focus = case when 'story_focus' = any(v_take) then m.story_focus else k.story_focus end,
    vibe_main = case when 'vibe' = any(v_take) then m.vibe_main else k.vibe_main end,
    vibe_second = case when 'vibe' = any(v_take) then m.vibe_second else k.vibe_second end,
    first_published = case when 'first_published' = any(v_take) then m.first_published else k.first_published end,
    typical_pages = case when 'typical_pages' = any(v_take) then m.typical_pages else k.typical_pages end,
    own_voices = coalesce(k.own_voices, m.own_voices),
    openlibrary_key = coalesce(k.openlibrary_key, m.openlibrary_key),
    is_reference = k.is_reference or m.is_reference,
    -- Read in either entry means read.
    read_status = case
      when 'read' in (k.read_status, m.read_status) then 'read'::public.read_status
      when 'partly_read' in (k.read_status, m.read_status) then 'partly_read'::public.read_status
      else 'unread'::public.read_status end
  where id = p_keep;

  -- Sources follow the values: for details that came over, the other
  -- entry's source replaces ours; fields only they recorded come too.
  delete from public.field_sources
  where entity_table = 'titles' and entity_id = p_keep and field = any(v_take)
    and exists (select 1 from public.field_sources o where o.entity_table = 'titles' and o.entity_id = p_merge and o.field = field_sources.field);
  update public.field_sources fs set entity_id = p_keep
  where fs.entity_table = 'titles' and fs.entity_id = p_merge
    and (fs.field = any(v_take)
         or not exists (select 1 from public.field_sources x where x.entity_table = 'titles' and x.entity_id = p_keep and x.field = fs.field));
  delete from public.field_sources where entity_table = 'titles' and entity_id = p_merge;

  delete from public.titles where id = p_merge;
end;
$$;

revoke execute on function public.merge_titles(uuid, uuid) from public, anon;
grant execute on function public.merge_titles(uuid, uuid) to authenticated;
