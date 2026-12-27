-- Audiobooks earn their long-book bonus by listening time, not pages
-- (her decision, 2026-12-26): 12 hours or more +$1, 18 or more +$2, 25 or
-- more +$4. Finishes already saved keep what they earned.

alter table public.book_finishes
  add column audio_minutes integer check (audio_minutes between 1 and 60000),
  alter column pages drop not null,
  -- An audiobook has a length, or the page count from before this rule.
  add constraint book_finishes_length_known check (
    case when format = 'audiobook' then audio_minutes is not null or pages is not null
    else pages is not null and audio_minutes is null end
  );

create function public.book_money_audio_bonus(p_minutes integer)
returns integer
language sql immutable set search_path = '' as $$
  select case
    when p_minutes >= 25 * 60 then 400
    when p_minutes >= 18 * 60 then 200
    when p_minutes >= 12 * 60 then 100
    else 0
  end;
$$;

create function public.book_money_length_bonus(p_format public.copy_format, p_pages integer, p_minutes integer)
returns integer
language sql immutable set search_path = '' as $$
  select case when p_format = 'audiobook' then public.book_money_audio_bonus(p_minutes) else public.book_money_bonus(p_pages) end;
$$;

-- As in 20261226193000_spree_reading.sql, plus the audiobook's length.
drop function public.add_finish(uuid, public.copy_format, date, integer, boolean);
create function public.add_finish(
  p_title_id uuid, p_format public.copy_format, p_finished_on date, p_pages integer, p_reread boolean default false,
  p_minutes integer default null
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
  if p_format = 'audiobook' and p_minutes is not null then
    if p_minutes not between 1 and 60000 then
      raise exception 'Enter how long the audiobook is.';
    end if;
  elsif p_pages is null or p_pages not between 1 and 20000 then
    raise exception '%', case when p_format = 'audiobook' then 'Enter how long the audiobook is.' else 'Enter how many pages it has.' end;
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
    (round_id, title_id, book_title, format, finished_on, pages, audio_minutes, reread, base_cents, bonus_cents, previous_status, ticked_pieces)
  values
    (v_round, t.id, t.title, p_format, p_finished_on, p_pages, case when p_format = 'audiobook' then p_minutes end, v_reread,
     public.book_money_share(public.book_money_base(p_format), p_format, v_reread),
     public.book_money_share(public.book_money_length_bonus(p_format, p_pages, p_minutes), p_format, v_reread),
     t.read_status, v_ticked)
  returning id into v_id;
  return v_id;
end;
$$;

drop function public.update_finish(uuid, public.copy_format, date, integer, boolean);
create function public.update_finish(
  p_id uuid, p_format public.copy_format, p_finished_on date, p_pages integer, p_reread boolean default null,
  p_minutes integer default null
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
  if p_format = 'audiobook' and p_minutes is not null then
    if p_minutes not between 1 and 60000 then
      raise exception 'Enter how long the audiobook is.';
    end if;
  elsif p_pages is null or p_pages not between 1 and 20000 then
    raise exception '%', case when p_format = 'audiobook' then 'Enter how long the audiobook is.' else 'Enter how many pages it has.' end;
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
    audio_minutes = case when p_format = 'audiobook' then p_minutes end,
    reread = v_reread,
    base_cents = case when p_format = f.format and v_reread = f.reread then f.base_cents
      else public.book_money_share(public.book_money_base(p_format), p_format, v_reread) end,
    bonus_cents = case
      when v_reread = f.reread and p_format = f.format and p_format = 'audiobook' and p_minutes is not distinct from f.audio_minutes then f.bonus_cents
      when v_reread = f.reread and p_pages = f.pages and p_format <> 'audiobook' and f.format <> 'audiobook'
        and (p_format = f.format or not v_reread) then f.bonus_cents
      else public.book_money_share(public.book_money_length_bonus(p_format, p_pages, p_minutes), p_format, v_reread) end
  where id = f.id;
end;
$$;

-- As in 20261226150000_book_money.sql, with each copy's own kind of bonus.
create or replace function public.book_money_still_possible()
returns integer
language sql stable security invoker set search_path = '' as $$
  select coalesce(sum(b.best), 0)::int
  from (
    -- A print copy whose type isn't set counts as a paperback.
    select max(coalesce(public.book_money_base(c.format), 500)
      + public.book_money_length_bonus(c.format, t.typical_pages, c.audio_minutes)) as best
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
    'book_money_audio_bonus(integer)',
    'book_money_length_bonus(public.copy_format, integer, integer)',
    'add_finish(uuid, public.copy_format, date, integer, boolean, integer)',
    'update_finish(uuid, public.copy_format, date, integer, boolean, integer)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
