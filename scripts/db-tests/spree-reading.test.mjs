import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import { streakLine, streakNote } from "../../src/lib/got-how.ts";
import { FINISH_FORMATS, audioBonusCents, baseCents, bonusCents, shareCents, shelfCopies, shelfStart } from "../../src/lib/book-money.ts";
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
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const cut = files.findIndex((f) => f.endsWith("_spree_reading.sql"));
const apply = async (list) => {
  for (const f of list) {
    try { await db.exec(fs.readFileSync(`${dir}/${f}`, "utf8")); }
    catch (e) { console.log("FAIL", f, e.message); process.exit(1); }
  }
};
await apply(files.slice(0, cut));
const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222";
await db.exec(`insert into auth.users values ('${A}','a@example.com'),('${B}','b@example.com')`);
const q = async (sql, p = []) => (await db.query(sql, p)).rows;
let fails = 0; const check = (c, m) => { console.log(c ? "PASS" : "FAIL", m); if (!c) fails++; };
const as = async (role, uid, headers) => db.exec(`reset role; select set_config('test.uid', '${uid ?? ""}', false);
  select set_config('request.headers', '${JSON.stringify(headers ?? {})}', false); set role ${role};`);
const refused = async (sql) => { try { const r = await db.query(sql); return (r.affectedRows ?? 0) === 0 && r.rows.length === 0; } catch { return true; } };
const sys = async (sql) => { await db.exec("reset role"); await db.exec(sql); await as("authenticated", A); };
const today = (d) => sys(`create or replace function public.halifax_today() returns date language sql stable set search_path = '' as $$ select date '${d}' $$;`);
const says = async (m, re, sql, p) => { let w = null; try { await db.query(sql, p); } catch (e) { w = e.message; } check(w !== null && re.test(w), `${m} (${w ?? "ALLOWED"})`); };
const one = async (sql, p) => Object.values((await q(sql, p))[0])[0];

// Spree Reading (docs/spree-reading-plan.md), added on top of a library and a
// Book money finish that are already there.
await today("2026-12-26");
const old = async (title, status, { type = "prose", ref = false, format = "hardcover" } = {}) => {
  const id = await one(`insert into public.titles (title, read_status, book_type, is_reference) values ($1, $2, $3, $4) returning id`, [title, status, type, ref]);
  await q(`insert into public.copies (title_id, format, source) values ($1, $2, $3)`, [id, format, format === "audiobook" ? "librofm" : "shelf"]);
  return id;
};
const kiss = await old("Kiss", "read", { format: "audiobook" });
await q(`select public.add_finish($1, 'audiobook', '2026-12-26', 1)`, [kiss]);
const u1 = await old("Unread 1", "unread"), u2 = await old("Unread 2", "unread");
await old("Partly", "partly_read");
await old("Cookbook", "unread", { ref: true }); await old("Picture", "unread", { type: "picture_book" });
const soldBook = await old("Sold", "unread"); await q(`update public.copies set gone_at = now(), gone_reason = 'sold' where title_id = $1`, [soldBook]);
const before = JSON.stringify([await q(`select * from public.titles order by id`), await q(`select * from public.copies order by id`), await q(`select id, round_id, title_id, amount_cents, base_cents, bonus_cents, previous_status, pages, finished_on from public.book_finishes`)]);

await db.exec("reset role"); await apply(files.slice(cut));
console.log("migrations ok");
await today("2026-12-26");
check(before === JSON.stringify([await q(`select * from public.titles order by id`), await q(`select * from public.copies order by id`), await q(`select id, round_id, title_id, amount_cents, base_cents, bonus_cents, previous_status, pages, finished_on from public.book_finishes`)]), "her books, copies and saved finish are exactly as they were");
check((await one(`select reread from public.book_finishes`)) === false, "the saved finish keeps its $2");

// Left to read.
const left = () => one(`select public.left_to_read()`);
const from = (s) => one(`select public.left_to_read_from($1)`, [s]);
const R1 = "2026-12-25", R2 = "2027-06-05";
check((await left()) === 3, "partly read counts; reference, picture and sold books don't");
check((await from(R1)) === 3, "the round under way starts from today's count");
const got = (title, how, on, { status = "unread", format = "hardcover", source, id = null, type } = {}) =>
  one(`select public.add_book_got($1, $2::jsonb, $3::jsonb, $4, $5)`, [id, id ? null : JSON.stringify({ title, read_status: status, book_type: type ?? "prose" }), JSON.stringify({ format, source: source ?? (format === "audiobook" || format === "ebook" ? "kobo" : "shelf") }), how, on]);
const days = async () => (await q(`select days, best, last_bought::text l from public.days_without_buying()`))[0];
const is = async (d, b, m) => { const x = await days(); check(x.days === d && x.best === b, `${m} (days ${x.days}, best ${x.best})`); };

// Days without buying.
await is(0, 0, "December 26 is day 0, before it starts");
await got("Boxing Day buy", "bought", "2026-12-26");
await today("2026-12-27"); await is(1, 1, "December 27 is day 1, whatever she bought before");
await today("2027-01-05"); await is(10, 10, "it goes up a day at a time");
const n0 = await left();
const buy = await got("Bought", "bought", "2027-01-05");
await is(0, 9, "a normal purchase sets it to 0 and keeps her best");
check((await left()) === n0 + 1, "and joins the unread count");
await today("2027-01-06"); await is(1, 9, "the next day is 1");
await got("Credit", "librofm_credit", "2027-01-06", { format: "audiobook", source: "librofm" });
await got("Gift", "gift", "2027-01-06"); await got("Free", "free", "2027-01-06");
await is(1, 9, "a Libro.fm credit, a gift and a free book don't touch it");
check((await left()) === n0 + 4, "but all three join the unread count");
await got("Libro cash", "bought", "2027-01-06", { format: "audiobook", source: "librofm" });
await is(0, 9, "a Libro.fm book paid for with money sets it to 0");
await today("2027-06-04"); await is(149, 149, "a long run becomes her best");
await got("Spree buy", "bought", "2027-06-04");
await is(0, 148, "a spree day purchase sets it to 0 too");
await today("2027-06-05"); await is(1, 148, "and the count carries on the day after");
await got("Second spree-week buy", "bought", "2027-06-05"); await got("Same day", "bought", "2027-06-05");
await is(0, 148, "two purchases on one day count once");
await today("2027-06-10"); await is(5, 148, "five days on");
const late = await got("Entered late", "bought", "2027-06-08");
await is(2, 148, "a purchase entered late goes by its own date");
const lateCopy = await one(`select id from public.copies where title_id = $1`, [late]);
await q(`select public.set_acquisition($1, 'gift', '2027-06-08')`, [lateCopy]);
await is(5, 148, "changing it to a gift puts the days back");
await q(`select public.set_acquisition($1, 'bought', '2027-06-08')`, [lateCopy]);
await is(2, 148, "and changing it back takes them away");
await q(`select public.delete_copy($1)`, [lateCopy]);
await is(5, 148, "removing a book added by mistake puts the days back");
await q(`update public.copies set gone_at = now(), gone_reason = 'sold' where title_id = $1`, [buy]);
await is(5, 148, "selling a book she bought doesn't erase the purchase");
await got("Old find", "had_it", null); await got("Old purchase", "bought", "2019-03-01");
await is(5, 148, "older books never affect it");
await got(null, "bought", "2027-06-10", { id: u1, format: "ebook" });
await is(0, 148, "buying another format of a book she owns sets it to 0");

// The change this round.
check((await from(R1)) === 3, "the first round's starting count hasn't moved");
await today("2027-12-27");
const R3 = "2027-12-27", start = await left();
check((await from(R3)) === null, "nothing recorded until something changes");
await q(`select public.add_finish($1, 'hardcover', '2027-12-27', 300)`, [u2]);
check((await from(R3)) === start && (await left()) === start - 1, "the first change records the count the round started with; a finish is down 1");
await got("New unread", "gift", "2027-12-27");
check((await left()) - (await from(R3)) === 0, "a new book raises it");
const found = await got("Found on a shelf", "had_it", null); await got("Bought years ago", "bought", "2020-01-01");
check((await left()) === start + 2 && (await left()) - (await from(R3)) === 0, "older books raise the total but not this round's change");
await q(`select public.add_finish($1, 'hardcover', '2027-12-27', 300)`, [found]);
check((await left()) - (await from(R3)) === -1, "and finishing one still counts as progress");
await got("Read already", "gift", "2027-12-27", { status: "read" }); await got("Picture gift", "gift", "2027-12-27", { type: "picture_book" });
await got(null, "gift", "2027-12-27", { id: u1, format: "audiobook" });
check((await left()) - (await from(R3)) === -1, "read books, picture books and another format don't change it");
await q(`update public.copies set gone_at = now(), gone_reason = 'sold' where title_id = $1`, [u1]);
check((await left()) - (await from(R3)) === -2, "selling an unread book lowers it");
await sys(`select set_config('test.uid', '', false); update public.titles set updated_at = now()`);
check((await from(R3)) !== null, "work done outside her login doesn't trip over it");

// Rereads.
await today("2028-01-10");
const amount = async (id) => (await q(`select reread, base_cents b, bonus_cents x, amount_cents a from public.book_finishes where id = $1`, [id]))[0];
const reread = async (format, pages, re = true) => amount(await one(`select public.add_finish($1, $2, '2028-01-10', $3, $4)`, [await old(`R ${format} ${pages} ${re}`, "read", { format }), format, pages, re]));
for (const [f, p, want] of [["hardcover", 300, 500], ["trade_paperback", 300, 250], ["mass_market", 300, 250], ["hardcover", 650, 650], ["hardcover", 550, 600], ["hardcover", 750, 700], ["hardcover", 850, 750]])
  check((await reread(f, p)).a === want, `rereading a ${p}-page ${f} earns ${want} cents, half`);
check((await reread("audiobook", 850)).a === 0, "an audiobook reread earns nothing, bonus included");
check((await reread("hardcover", 650, false)).a === 1300, "a first read still earns in full");
check((await amount(await one(`select public.add_finish($1, 'hardcover', '2028-01-10', 300)`, [await old("No answer", "read")]))).a === 1000, "with no answer it's a first read, as before");
const eb = await old("Ebook", "read", { format: "audiobook" });
await q(`insert into public.copies (title_id, format, source) values ($1, 'ebook', 'kobo'), ($1, 'hardcover', 'shelf')`, [eb]);
const ef = await one(`select public.add_finish($1, 'ebook', '2028-01-10', 650, true)`, [eb]);
check((await amount(ef)).a === 0, "an ebook reread earns nothing");
const EDIT = `select public.update_finish($1, $2, $3, $4, $5)`;
await q(EDIT, [ef, "hardcover", "2028-01-10", 650, null]); check((await amount(ef)).a === 650, "changing that reread to hardcover earns half");
await q(EDIT, [ef, "hardcover", "2028-01-10", 650, false]); check((await amount(ef)).a === 1300, "correcting it to a first read earns in full");
await q(EDIT, [ef, "hardcover", "2028-01-09", 650, null]); check((await amount(ef)).a === 1300, "changing only the date changes nothing else");
await q(EDIT, [ef, "ebook", "2028-01-09", 650, true]); check((await amount(ef)).a === 0, "and back to an ebook reread, nothing");
const again = await one(`select public.add_finish($1, 'hardcover', '2028-01-10', 300, false)`, [found]).catch((e) => e.message);
check(/already counted this round/.test(again), "still once per book per round");
await today("2028-06-10");
const second = await amount(await one(`select public.add_finish($1, 'hardcover', '2028-06-10', 300, false)`, [found]));
check(second.reread && second.a === 500, "a book finished in an earlier round is always a reread");
const l1 = await left(); await q(`select public.add_finish($1, 'hardcover', '2028-06-10', 300, true)`, [u2]);
check((await left()) === l1, "a reread doesn't change the unread count");

// Audiobooks go by listening time.
const heard = async (min, re = false) => one(`select public.add_finish($1, 'audiobook', '2028-06-10', null, $2, $3)`, [await old(`Heard ${min} ${re}`, "read", { format: "audiobook" }), re, min]);
for (const [min, want] of [[1, 200], [719, 200], [720, 300], [1079, 300], [1080, 400], [1499, 400], [1500, 600], [3000, 600]])
  check((await amount(await heard(min))).a === want, `a ${Math.floor(min / 60)} h ${min % 60} min audiobook earns ${want} cents`);
check((await amount(await heard(1501, true))).a === 0, "a long audiobook reread still earns nothing");
let audioSame = true;
for (const r of await q(`select m, public.book_money_audio_bonus(m) n from generate_series(1, 2000) m`)) audioSame &&= audioBonusCents(r.m) === r.n;
check(audioSame, "the form and the database agree on every audiobook length");
const EDITM = `select public.update_finish($1, $2, $3, $4, $5, $6)`;
const kissF = await one(`select id from public.book_finishes where title_id = $1`, [kiss]);
await q(EDITM, [kissF, "audiobook", "2026-12-25", 1, null, null]);
check((await amount(kissF)).a === 200, "an audiobook saved before this rule can still change its date, and keeps its $2");
await q(EDITM, [kissF, "audiobook", "2026-12-25", null, null, 800]);
check((await amount(kissF)).a === 300 && (await one(`select pages from public.book_finishes where id = $1`, [kissF])) === null, "filling in its length works out the bonus");
const both = await old("Both", "read", { format: "audiobook" });
await q(`insert into public.copies (title_id, format, source) values ($1, 'hardcover', 'shelf')`, [both]);
const bf = await one(`select public.add_finish($1, 'audiobook', '2028-06-10', null, false, 1600)`, [both]);
await q(EDITM, [bf, "hardcover", "2028-06-10", 520, null, 1600]);
check((await amount(bf)).a === 1200 && (await one(`select audio_minutes from public.book_finishes where id = $1`, [bf])) === null, "switched to hardcover, it earns by pages");
await q(EDITM, [bf, "audiobook", "2028-06-10", 520, null, 60]);
check((await amount(bf)).a === 200, "and switched back, by its length again");
const quiet = await old("Quiet", "read", { format: "audiobook" });
await says("an audiobook with no length", /how long the audiobook/, `select public.add_finish($1, 'audiobook', '2028-06-10', null, false, null)`, [quiet]);
await says("an audiobook of no minutes", /how long the audiobook/, `select public.add_finish($1, 'audiobook', '2028-06-10', null, false, 0)`, [quiet]);
await says("a print book with only a length", /how many pages/, EDITM, [bf, "hardcover", "2028-06-10", null, null, 700]);

// The words about the counter: kind after a purchase, quiet when it isn't one.
const bought0 = { days: 0, best: 24, lastBought: "2027-06-04" }, safe5 = { days: 5, best: 24, lastBought: "2027-05-30" };
check(streakLine(bought0, "2027-06-04") === "A new book came home. Your best is still 24 days, and a fresh streak starts tomorrow.", "a purchase is met kindly, and keeps her best");
check(streakLine(safe5, "2027-06-04") === "Your best: 24 days" && streakLine({ ...safe5, days: 24 }, "2027-06-04") === "Your best yet!", "the best shows, and is cheered");
check(streakLine({ days: 0, best: 0, lastBought: null }, "2026-12-26") === "Day 1 is December 27.", "before it begins, it says when");
check(streakNote({ how: "librofm_credit", gotOn: "2027-06-04" }, safe5, "2027-06-04") === "Your streak is safe: 5 days without buying books.", "a credit says the streak is safe");
check(streakNote({ how: "had_it", gotOn: null }, safe5, "2027-06-04") === null && streakNote({ how: "bought", gotOn: "2020-01-01" }, safe5, "2027-06-04") === null, "older books say nothing");

// The shelf.
check([["2026-12-26", "2026-12-25"], ["2026-12-27", "2026-12-25"], ["2027-06-03", "2026-12-25"], ["2027-06-04", "2027-06-04"], ["2027-12-26", "2027-06-04"], ["2027-12-27", "2027-12-27"], ["2028-01-05", "2027-12-27"], ["2028-06-03", "2027-12-27"], ["2028-06-04", "2028-06-04"]]
  .every(([day, start]) => shelfStart(day) === start), "the shelf starts over on June 4 and December 27, and the first one keeps its books until June 4");
const shapes = (copies, done = null) => shelfCopies(copies.map((format) => ({ format, pages: null })), done).map((c) => c.format).join();
check(shapes(["trade_paperback", "audiobook"]) === "trade_paperback,audiobook" && shapes(["trade_paperback", "audiobook"], "audiobook") === "trade_paperback,audiobook", "a book in two formats has a spine for each, before and after it's finished");
check(shapes(["ebook", "ebook"]) === "ebook" && shapes(["print_unknown"]) === "trade_paperback" && shapes(["print_unknown"], "hardcover") === "hardcover" && shapes([], "ebook") === "ebook", "no doubles, and untyped or parted-with copies still show");

// What the form shows before she saves is what the database stores.
let same = true;
for (const { value: f } of FINISH_FORMATS) if (f !== "audiobook") for (const p of [300, 550, 650, 750, 850]) for (const re of [true, false])
  same &&= (await one(`select public.book_money_share(public.book_money_base($1), $1, $3) + public.book_money_share(public.book_money_bonus($2), $1, $3)`, [f, p, re])) === shareCents(baseCents(f), f, re) + shareCents(bonusCents(p), f, re);
check(same, "the form and the database agree on every format, page bonus and reread");

// What's refused.
await says("no answer", /how you got/, `select public.add_book_got(null, '{"title":"X"}', '{"format":"hardcover","source":"shelf"}', null, null)`);
await says("no date", /date you got it/, `select public.add_book_got(null, '{"title":"X"}', '{"format":"hardcover","source":"shelf"}', 'bought', null)`);
await says("a future date", /hasn't come/, `select public.add_book_got(null, '{"title":"X"}', '{"format":"hardcover","source":"shelf"}', 'bought', '2028-06-11')`);
await says("a credit on a print book", /Libro.fm credit/, `select public.add_book_got(null, '{"title":"X"}', '{"format":"hardcover","source":"shelf"}', 'librofm_credit', '2028-06-10')`);
check((await one(`select count(*)::int from public.titles where title = 'X'`)) === 0, "and a refused book isn't half-added");
await q(`select public.set_acquisition($1, 'bought', '2028-06-10')`, [await one(`select id from public.copies where title_id = $1 limit 1`, [kiss])]);
check((await days()).days === 0, "she can answer for a book already in the library");
await q(`select public.set_acquisition($1, null, null)`, [await one(`select id from public.copies where title_id = $1 limit 1`, [kiss])]);
check((await days()).days === 366, "and clear the answer again (last bought June 10, 2027)");
await says("messages use the new name", /Spree Reading/, `select public.book_money_round_dates('2026-12-01')`);

// Private: not logged out, not the view-only link, not another account.
const hash = "a".repeat(64);
await q(`insert into public.share_links (token_hash) values ($1)`, [hash]);
const copyId = await one(`select id from public.copies limit 1`);
const locked = async (who, denied) => {
  for (const x of ["acquisitions", "borrowed_books"]) {
    let rows = -1; try { rows = (await q(`select count(*)::int n from public.${x}`))[0].n; } catch {}
    check(denied ? rows === -1 : rows === 0, `${who} can't see ${x}`);
    check(await refused(`delete from public.${x}`), `${who} can't delete from ${x}`);
    check(await refused(`update public.${x} set updated_at = now()`), `${who} can't change ${x}`);
  }
  check(await refused(`select public.set_acquisition('${copyId}', 'bought', '2028-06-10')`), `${who} can't say how she got a book`);
  if (denied) for (const f of ["left_to_read()", "left_to_read_from('2027-06-05')", "days_without_buying()", `add_finish('${u2}', 'hardcover', '2028-06-10', 300, true)`])
    check(await refused(`select public.${f}`), `${who} can't run ${f.split("(")[0]}`);
};
await as("anon"); await locked("a logged-out visitor", true);
await as("anon", null, { "x-share-key": hash });
check((await one(`select count(*)::int from public.titles`)) > 0, "(the guest link is on and does show her books)");
await locked("the guest link", true);
await as("authenticated", B); await locked("another account", false);

console.log(fails ? `${fails} FAILED` : "ALL PASSED");
process.exit(fails ? 1 : 0);
