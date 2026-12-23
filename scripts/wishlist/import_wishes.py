"""Import Alexandra's reviewed wishlist (data/wishlist/*round-2*) into public.wishes.

Usage: python3 scripts/wishlist/import_wishes.py <import.json> <ol.json> [--write]
Without --write it only prints what it would do. Safe to re-run: a wish with
the same title and first author as one already saved is skipped.
"""
import json, sys, urllib.request

def run(sql):
    tok = [l.split("=", 1)[1].strip().strip("\"'") for l in open(".env.supabase") if l.startswith("SUPABASE_ACCESS_TOKEN=")][0]
    r = urllib.request.Request(
        "https://api.supabase.com/v1/projects/hfykwgjzmmcwmsqmfwnt/database/query",
        data=json.dumps({"query": sql}).encode(),
        headers={"Authorization": "Bearer " + tok, "Content-Type": "application/json", "User-Agent": "home-library-admin"},
    )
    return json.loads(urllib.request.urlopen(r).read())

def lit(v):
    if v is None: return "null"
    return "$q$" + str(v).replace("$q$", "") + "$q$"

def arr(values, typ):
    return "array[" + ",".join(lit(v) for v in values) + f"]::{typ}[]" if values else f"'{{}}'::{typ}[]"

def main():
    items = json.load(open(sys.argv[1])); ol = json.load(open(sys.argv[2])); write = "--write" in sys.argv
    rows = []
    for o in items:
        m = ol.get(o["title"] + "|" + ",".join(o["authors"]), {})
        cover = f"https://covers.openlibrary.org/b/id/{m['cover']}-M.jpg" if m.get("cover") else None
        year = m.get("year") if m.get("year") and 1000 <= m["year"] <= 2100 else None
        rows.append("(" + ",".join([
            lit(o["title"]), lit(o.get("subtitle")), arr(o["authors"], "text"), lit(o.get("series")),
            "null" if o.get("series_number") is None else repr(o["series_number"]),
            lit(m.get("desc")), "null" if year is None else str(year), lit(cover), lit(m.get("key")),
            arr(o["formats"], "public.copy_format"), "true" if o["exact"] else "false", lit(o.get("isbn13")),
            lit(o.get("edition_note")), "true", lit(json.dumps(o["links"])) + "::jsonb", lit(o.get("note")),
            "true" if o.get("read_it") else "false",
        ]) + ")")
    sql = f"""
    with me as (select owner_id from public.titles limit 1),
    v(title, subtitle, authors, series, series_number, description, first_published, cover_url, openlibrary_key,
      formats, exact_edition, isbn13, edition_note, secondhand_ok, links, note, read_it) as (values {",".join(rows)})
    insert into public.wishes (owner_id, title, subtitle, authors, series, series_number, description, first_published,
      cover_url, openlibrary_key, formats, exact_edition, isbn13, edition_note, secondhand_ok, links, note, read_it)
    select me.owner_id, v.title, v.subtitle, v.authors, v.series, v.series_number, v.description, v.first_published::smallint,
      v.cover_url, v.openlibrary_key, v.formats, v.exact_edition, v.isbn13, v.edition_note, v.secondhand_ok, v.links, v.note, v.read_it
    from v cross join me
    where not exists (select 1 from public.wishes w where w.owner_id = me.owner_id and lower(w.title) = lower(v.title)
      and coalesce(lower(w.authors[1]), '') = coalesce(lower(v.authors[1]), ''))
    returning id;
    """
    if write:
        print("added", len(run(sql)))
    else:
        print(len(rows), "wishes ready; run with --write to save")


if __name__ == "__main__":
    main()
