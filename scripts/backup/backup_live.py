"""Save every table of the live library as JSON, and prove the copy is complete.

Usage: python3 scripts/backup/backup_live.py
Only reads (the database is asked for a read-only session). Writes to
backups/<date-time>/, which git ignores: one JSON file per table, plus
manifest.json with the row counts. Each table's rows are fingerprinted by the
database and again from the saved file, and the two must match.
"""
import hashlib, json, os, sys, urllib.request
from datetime import datetime

PAGE = 400


def run(sql):
    tok = [l.split("=", 1)[1].strip().strip("\"'") for l in open(".env.supabase") if l.startswith("SUPABASE_ACCESS_TOKEN=")][0]
    r = urllib.request.Request(
        "https://api.supabase.com/v1/projects/hfykwgjzmmcwmsqmfwnt/database/query",
        data=json.dumps({"query": sql, "read_only": True}).encode(),
        headers={"Authorization": "Bearer " + tok, "Content-Type": "application/json", "User-Agent": "home-library-admin"},
    )
    return json.loads(urllib.request.urlopen(r).read())


def fingerprint(hashes):
    return hashlib.md5("".join(sorted(hashes)).encode()).hexdigest()


def main():
    out = os.path.join("backups", datetime.now().strftime("%Y-%m-%d-%H%M%S"))
    os.makedirs(out, mode=0o700)
    tables = [r["t"] for r in run("select tablename as t from pg_tables where schemaname = 'public' order by 1")]
    manifest, bad = {}, []
    for t in tables:
        texts, after = [], "(0,0)"
        while True:
            # Paging by row position keeps each reply small, whatever the table's key is.
            rows = run(f"""select ctid::text as c, to_jsonb(x)::text as j from public."{t}" x
                           where ctid > '{after}'::tid order by ctid limit {PAGE}""")
            texts += [r["j"] for r in rows]
            if len(rows) < PAGE:
                break
            after = rows[-1]["c"]
        # One row per line, exactly as the database wrote it.
        path = os.path.join(out, t + ".json")
        with open(path, "w", encoding="utf-8") as f:
            f.write("[\n" + ",\n".join(texts) + "\n]\n")
        os.chmod(path, 0o600)
        live = run(f"""select count(*)::int as n, md5(coalesce(string_agg(h, '' order by h collate "C"), '')) as h
                       from (select md5(to_jsonb(x)::text) as h from public."{t}" x) s""")[0]
        # Check the file itself, not what's in memory.
        raw = open(path, encoding="utf-8").read()
        saved = len(json.loads(raw))
        lines = [l.removesuffix(",") for l in raw.split("\n")[1:-2] if l]
        print_ = fingerprint(hashlib.md5(l.encode()).hexdigest() for l in lines)
        ok = saved == len(lines) == live["n"] and print_ == live["h"]
        manifest[t] = {"saved": saved, "live": live["n"], "fingerprint": print_, "matches": ok}
        if not ok:
            bad.append(t)
        print("ok      " if ok else "MISMATCH", t, saved, live["n"])
    migrations = [r["version"] for r in run("select version from supabase_migrations.schema_migrations order by 1")]
    with open(os.path.join(out, "manifest.json"), "w") as f:
        json.dump({"saved_at": datetime.now().isoformat(), "tables": manifest, "migrations": migrations}, f, indent=1)
    print("saved to", out, "·", len(tables), "tables ·", sum(m["saved"] for m in manifest.values()), "rows ·", len(migrations), "migrations")
    if bad:
        sys.exit("Saved copy doesn't match for: " + ", ".join(bad))


if __name__ == "__main__":
    main()
