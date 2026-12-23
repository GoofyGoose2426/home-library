import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
const dir = process.argv[2];
const db = new PGlite();
await db.exec(`
create role anon; create role authenticated; create role service_role;
create schema auth; create table auth.users(id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
grant usage on schema auth to anon, authenticated;
create schema storage; create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects(id uuid default gen_random_uuid() primary key, bucket_id text, name text, owner uuid);
create function storage.foldername(name text) returns text[] language sql immutable as $$ select string_to_array(name,'/') $$;
alter table storage.objects enable row level security;
grant usage on schema public to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
`);
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
  try { await db.exec(fs.readFileSync(`${dir}/${f}`, "utf8")); }
  catch (e) { console.log("FAIL", f, e.message); process.exit(1); }
}
console.log("migrations ok");
const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222";
await db.exec(`insert into auth.users values ('${A}','a@example.com'),('${B}','b@example.com')`);
const q = async (sql, p = []) => (await db.query(sql, p)).rows;
let fails = 0; const check = (c, m) => { console.log(c ? "PASS" : "FAIL", m); if (!c) fails++; };
const as = async (role, uid, headers) => db.exec(`reset role; select set_config('test.uid', '${uid ?? ""}', false);
  select set_config('request.headers', '${JSON.stringify(headers ?? {})}', false); set role ${role};`);
const refused = async (sql) => { try { const r = await db.query(sql); return (r.affectedRows ?? 0) === 0 && r.rows.length === 0; } catch { return true; } };

// Every table in the app is locked.
const tables = (await q(`select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' order by 1`));
check(tables.length >= 15 && tables.every((t) => t.relrowsecurity), `row security on all ${tables.length} tables (${tables.filter((t) => !t.relrowsecurity).map((t) => t.relname).join(", ") || "none missing"})`);

// Wishlist (docs/wishlist-plan.md): only she changes it; the link reads it all.
await as("authenticated", A);
const wish = async (fields) => (await q(`insert into public.wishes (title, authors, formats, links) values ($1, $2::text[], $3::public.copy_format[], $4::jsonb) returning id`,
  [fields.title, `{${(fields.authors ?? []).map((a) => `"${a}"`).join(",")}}`, `{${(fields.formats ?? []).join(",")}}`, JSON.stringify(fields.links ?? [])]))[0].id;
const w1 = await wish({ title: "Piranesi", authors: ["Susanna Clarke"], formats: ["hardcover"],
  links: [{ store: "indigo", url: "https://www.indigo.ca/en-ca/piranesi/9781635575637.html", note: "the blue cover" }] });
await wish({ title: "Circe", authors: ["Madeline Miller"] });
check((await q(`select count(*)::int n from public.wishes`))[0].n === 2, "Alexandra sees her wishes");
check(await refused(`insert into public.wishes (title, links) values ('x', '[{"store":"kobo","url":"javascript:alert(1)"}]')`), "a link must be an https address");
check(await refused(`insert into public.wishes (title, links) values ('x', '[{"store":"ebay","url":"https://ebay.com"}]')`), "a link needs a known store");
check(await refused(`insert into public.wishes (title, links) values ('x', '[{"store":"kobo","url":"https://kobo.com","extra":"y"}]')`), "a link holds nothing else");
check(await refused(`insert into public.wishes (title, cover_url) values ('x', 'https://evil.example/x.jpg')`), "covers only come from Open Library");
check(await refused(`insert into public.wishes (title) values ('  ')`), "a wish needs a title");
await q(`update public.wishes set top_pick = true, note = 'Signed if you can', read_it = true where id = $1`, [w1]);
check((await q(`select count(*)::int n from public.wishes where read_it`))[0].n === 1, "a wish can be marked read");

await as("anon");
check((await q(`select count(*)::int n from public.wishes`))[0].n === 0, "logged-out visitor sees no wishes");
check(await refused(`insert into public.wishes (owner_id, title) values ('${A}', 'x')`), "logged-out visitor can't add a wish");

await as("authenticated", B);
check((await q(`select count(*)::int n from public.wishes`))[0].n === 0, "another account sees none of her wishes");
check(await refused(`update public.wishes set title = 'x'`), "another account can't change her wishes");
check(await refused(`insert into public.wishes (owner_id, title) values ('${A}', 'x')`), "another account can't add to her wishlist");

// "I'm collecting": same rules as the wishlist.
await as("authenticated", A);
await q(`insert into public.collecting (kind, name, formats, edition_note) values ('author', 'Freya Marske', '{trade_paperback,mass_market}', null),
  ('series', 'Kate Daniels', '{mass_market}', 'original covers')`);
await q(`update public.collecting set author = 'Ilona Andrews' where name = 'Kate Daniels'`);
check((await q(`select count(*)::int n from public.collecting`))[0].n === 2, "Alexandra sees her collecting list");
check(await refused(`insert into public.collecting (kind, name) values ('publisher', 'Tor')`), "collecting is an author or a series");
check(await refused(`insert into public.collecting (kind, name) values ('author', ' ')`), "collecting needs a name");
await as("anon");
check((await q(`select count(*)::int n from public.collecting`))[0].n === 0, "logged-out visitor sees no collecting list");
check(await refused(`insert into public.collecting (owner_id, kind, name) values ('${A}', 'author', 'x')`), "logged-out visitor can't add to it");
await as("authenticated", B);
check((await q(`select count(*)::int n from public.collecting`))[0].n === 0, "another account sees none of her collecting list");
check(await refused(`update public.collecting set name = 'x'`), "another account can't change it");

const hash = "a".repeat(64);
await as("authenticated", A);
await q(`insert into public.share_links (token_hash) values ($1)`, [hash]);
await as("anon", null, { "x-share-key": hash });
const seen = await q(`select title, note, top_pick, links, read_it from public.wishes order by title`);
check(seen.length === 2 && seen[1].note === "Signed if you can" && seen[1].top_pick && seen[1].links[0].store === "indigo" && seen[1].read_it, "link shows the whole wishlist, notes, links and read marks");
check(await refused(`update public.wishes set title = 'x'`), "link can't change a wish");
check(await refused(`update public.wishes set read_it = false`), "link can't change a read mark");
check(await refused(`delete from public.wishes`), "link can't remove a wish");
check(await refused(`insert into public.wishes (owner_id, title) values ('${A}', 'x')`), "link can't add a wish");
check((await q(`select count(*)::int n from public.titles`))[0].n === 0, "wishes aren't books in her library");
const col = await q(`select name, author, edition_note from public.collecting order by name`);
check(col.length === 2 && col[1].author === "Ilona Andrews" && col[1].edition_note === "original covers", "link shows the collecting list");
check(await refused(`update public.collecting set name = 'x'`), "link can't change the collecting list");
check(await refused(`delete from public.collecting`), "link can't remove from the collecting list");
check(await refused(`insert into public.collecting (owner_id, kind, name) values ('${A}', 'author', 'x')`), "link can't add to the collecting list");
await as("anon", null, { "x-share-key": "b".repeat(64) });
check((await q(`select count(*)::int n from public.wishes`))[0].n === 0, "a wrong key sees no wishes");
await as("authenticated", A);
await q(`update public.share_links set turned_off_at = now()`);
await as("anon", null, { "x-share-key": hash });
check((await q(`select count(*)::int n from public.wishes`))[0].n === 0, "a turned-off link sees no wishes");
check((await q(`select count(*)::int n from public.collecting`))[0].n === 0, "a turned-off link sees no collecting list");

await as("authenticated", A);
await q(`delete from public.wishes where id = $1`, [w1]);
check((await q(`select count(*)::int n from public.wishes`))[0].n === 1, "she can remove a wish");

console.log(fails ? `${fails} FAILED` : "ALL PASS");
process.exit(fails ? 1 : 0);
