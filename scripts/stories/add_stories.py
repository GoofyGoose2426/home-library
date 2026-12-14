"""Add collections' stories, fix editor names and add cover subtitles.

Usage: python3 -I scripts/stories/add_stories.py data/stories/<file>.json [--dry-run]

Reads the "books" (stories in order, with authors), "people_fixes" and
"subtitles" in the file. Everything runs in one transaction. Safe to re-run:
a book that already has contents keeps them (only a missing part
heading, or "other" that should be "novel", is filled in), a name already fixed is left
alone, and a subtitle is only added where there is none.

Needs SUPABASE_ACCESS_TOKEN (from .env.supabase) in the environment.
"""

import json
import os
import sys
import urllib.error
import urllib.request

REF = "hfykwgjzmmcwmsqmfwnt"


def query(sql):
    req = urllib.request.Request(
        f"https://api.supabase.com/v1/projects/{REF}/database/query",
        data=json.dumps({"query": sql}).encode(),
        headers={
            "Authorization": "Bearer " + os.environ["SUPABASE_ACCESS_TOKEN"],
            "Content-Type": "application/json",
            "User-Agent": "home-library-admin",
        },
    )
    try:
        return json.load(urllib.request.urlopen(req))
    except urllib.error.HTTPError as e:
        sys.exit(e.read().decode())


def lit(s):
    return "'" + s.replace("'", "''") + "'"


def js(v):
    return lit(json.dumps(v, ensure_ascii=False)) + "::jsonb"


def main():
    args = [a for a in sys.argv[1:] if a != "--dry-run"]
    dry = "--dry-run" in sys.argv
    if len(args) != 1:
        sys.exit(__doc__)
    d = json.load(open(args[0]))
    sql = f"""
    begin;
    select set_config('request.jwt.claims',
      json_build_object('sub', (select distinct owner_id from public.titles), 'role', 'authenticated')::text, true);

    -- Names first, so a story's author finds the cleaned-up person.
    do $do$
    declare f jsonb; v_old uuid; v_keep uuid;
    begin
      for f in select * from jsonb_array_elements({js(d.get("people_fixes", []))}) loop
        select id into v_old from public.people where name = f->>'from';
        continue when v_old is null;
        select id into v_keep from public.people where name = f->>'to';
        if v_keep is null then
          update public.people set name = f->>'to' where id = v_old;
        else
          if exists (select 1 from public.author_identities where person_id = v_old) then
            raise exception 'Merge % with merge_people.py: it has identity values', f->>'from';
          end if;
          update public.credits set person_id = v_keep where person_id = v_old;
          delete from public.people where id = v_old;
        end if;
      end loop;
    end $do$;

    -- Editors of a book: shown as editor, in cover order.
    do $do$
    declare b jsonb; v_person uuid; v_title uuid; n record;
    begin
      for b in select * from jsonb_array_elements({js(d.get("editors", []))}) loop
        v_title := (b->>'title_id')::uuid;
        for n in select value #>> '{{}}' as name, ordinality as pos from jsonb_array_elements(b->'editors') with ordinality loop
          v_person := public.find_or_add_person(n.name);
          if exists (select 1 from public.credits where title_id = v_title and person_id = v_person and role = 'editor') then
            continue;
          end if;
          update public.credits set role = 'editor', position = n.pos
            where title_id = v_title and person_id = v_person and role = 'author';
          if not found then
            insert into public.credits (person_id, role, position, title_id) values (v_person, 'editor', n.pos, v_title);
          end if;
        end loop;
      end loop;
    end $do$;

    -- Stories. A book marked Read was read cover to cover, so they start ticked.
    do $do$
    declare b jsonb; s record; a record; v_title uuid; v_piece uuid; v_read boolean;
    begin
      for b in select * from jsonb_array_elements({js(d["books"])}) loop
        v_title := (b->>'title_id')::uuid;
        select read_status = 'read' into strict v_read from public.titles where id = v_title;
        continue when exists (select 1 from public.pieces where title_id = v_title);
        for s in select value as v, ordinality as pos from jsonb_array_elements(b->'stories') with ordinality loop
          insert into public.pieces (title_id, position, piece_title, kind, part, is_read)
            values (v_title, s.pos, s.v->>'title', coalesce(s.v->>'kind', 'story')::public.piece_kind, s.v->>'part', v_read)
            returning id into v_piece;
          for a in select value #>> '{{}}' as name, ordinality as pos from jsonb_array_elements(s.v->'authors') with ordinality loop
            insert into public.credits (piece_id, person_id, role, position)
              values (v_piece, public.find_or_add_person(a.name), 'author', a.pos);
          end loop;
        end loop;
      end loop;
    end $do$;

    -- Part headings and "novel" on books added before the app had them.
    update public.pieces p
      set part = coalesce(p.part, w.part),
          kind = case when p.kind = 'other' and w.kind = 'novel' then 'novel' else p.kind end
      from (select (b->>'title_id')::uuid as title_id, s.pos, s.v->>'title' as title, s.v->>'part' as part, s.v->>'kind' as kind
              from jsonb_array_elements({js(d["books"])}) b, jsonb_array_elements(b->'stories') with ordinality s(v, pos)) w
      where p.title_id = w.title_id and p.position = w.pos and p.piece_title = w.title
        and ((p.part is null and w.part is not null) or (p.kind = 'other' and w.kind = 'novel'));

    -- Subtitles from the covers.
    with s as (select (v->>'title_id')::uuid as id, v->>'subtitle' as subtitle from jsonb_array_elements({js(d.get("subtitles", []))}) v),
    u as (update public.titles t set subtitle = s.subtitle from s where t.id = s.id and t.subtitle is null returning t.id)
    insert into public.field_sources (entity_table, entity_id, field, source, confirmed)
      select 'titles', id, 'subtitle', 'alexandra', true from u
      on conflict (entity_table, entity_id, field) do update set source = excluded.source, confirmed = excluded.confirmed;

    {"" if dry else "commit;"}
    select t.title, t.subtitle, t.read_status,
      (select count(*) from public.pieces p where p.title_id = t.id) stories,
      (select count(*) from public.pieces p where p.title_id = t.id and p.is_read) ticked,
      (select count(*) from public.pieces p where p.title_id = t.id and p.kind = 'novel') novels,
      (select count(distinct p.part) from public.pieces p where p.title_id = t.id) parts,
      (select count(*) from public.pieces p join public.credits c on c.piece_id = p.id where p.title_id = t.id) story_credits,
      (select string_agg(p.name || ' (' || c.role || ')', ', ' order by c.position) from public.credits c join public.people p on p.id = c.person_id where c.title_id = t.id) people
    from public.titles t where t.id in ({", ".join(lit(b["title_id"]) for b in d["books"])}) order by t.title;
    {"rollback;" if dry else ""}
    """
    want = {b["title"]: len(b["stories"]) for b in d["books"]}
    for r in query(sql):
        ok = "ok" if want.get(r["title"]) == r["stories"] else "CHECK"
        print(f"[{ok}] {r['title']} | {r['subtitle'] or '-'} | {r['read_status']} | {r['stories']} pieces ({r['novels']} novels, {r['parts']} parts), {r['ticked']} ticked, {r['story_credits']} credits | {r['people']}")
    print("Dry run. Nothing saved." if dry else "Saved.")


main()
