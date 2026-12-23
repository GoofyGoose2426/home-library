"""Fill empty cover, description, year and Open Library key on imported wishes
from an Open Library lookup file (title|authors -> {key, cover, year, desc}).
Only fills fields that are empty, so her own edits always win. Safe to re-run.

Usage: python3 scripts/wishlist/fill_from_openlibrary.py <ol.json>
"""
import json, sys
sys.path.insert(0, "scripts/wishlist")
from import_wishes import run, lit  # noqa: E402

ol = json.load(open(sys.argv[1]))
rows = []
for k, m in ol.items():
    if not m:
        continue
    title, authors = k.split("|", 1)
    first = authors.split(",")[0] if authors else ""
    cover = f"https://covers.openlibrary.org/b/id/{m['cover']}-M.jpg" if m.get("cover") else None
    year = m.get("year") if m.get("year") and 1000 <= m["year"] <= 2100 else None
    rows.append("(" + ",".join([lit(title), lit(first), lit(cover), lit(m.get("desc")), "null" if year is None else str(year), lit(m.get("key"))]) + ")")
if not rows:
    sys.exit("nothing to fill")
print(run(f"""
with v(title, first_author, cover_url, description, first_published, openlibrary_key) as (values {",".join(rows)})
update public.wishes w set
  cover_url = coalesce(w.cover_url, v.cover_url),
  description = coalesce(w.description, v.description),
  first_published = coalesce(w.first_published, v.first_published::smallint),
  openlibrary_key = coalesce(w.openlibrary_key, v.openlibrary_key)
from v
where lower(w.title) = lower(v.title) and coalesce(lower(w.authors[1]), '') = lower(v.first_author)
  and (w.cover_url is null or w.description is null or w.first_published is null or w.openlibrary_key is null)
returning w.id
""").__len__(), "wishes filled")
