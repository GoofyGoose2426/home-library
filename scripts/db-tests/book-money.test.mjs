import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import { FINISH_FORMATS, SPINES, bonusCents, cashDayAfter, cashReminder, daysBetween, latestCashDay, leftoverCents, nextCashOutDay, parseDollars, spreeWaiting, suggestedPages } from "../../src/lib/book-money.ts";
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

// Book money (docs/book-money-plan.md).
const sys = async (sql) => { await db.exec("reset role"); await db.exec(sql); await as("authenticated", A); };
// Pretends it's a given day in Halifax.
const today = (d) => sys(`create or replace function public.halifax_today() returns date language sql stable set search_path = '' as $$ select date '${d}' $$;`);
// The message a refused action gives, or null if it was allowed.
const why = async (sql, p = []) => { try { await db.query(sql, p); return null; } catch (e) { return e.message; } };
const says = async (m, re, sql, p) => { const w = await why(sql, p); check(w !== null && re.test(w), `${m} (${w ?? "ALLOWED"})`); };
const day = (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v);

await as("authenticated", A);
let n = 0;
const book = async (formats, { status = "unread", pages = null, title } = {}) => {
  const id = (await q(`insert into public.titles (title, read_status, typical_pages) values ($1, $2, $3) returning id`, [title ?? `Book ${++n}`, status, pages]))[0].id;
  for (const f of formats) await q(`insert into public.copies (title_id, format, source) values ($1, $2, $3)`, [id, f, ["ebook", "audiobook"].includes(f) ? "kobo" : "shelf"]);
  return id;
};
const ADD = `select public.add_finish($1, $2, $3, $4) id`;
const finish = async (id, format, date, pages = 300) => (await q(ADD, [id, format, date, pages]))[0].id;
const row = async (id) => (await q(`select * from public.book_finishes where id = $1`, [id]))[0];
const status = async (id) => (await q(`select read_status from public.titles where id = $1`, [id]))[0].read_status;
const totals = async (start) => (await q(`select * from public.book_money_totals where starts_on = $1`, [start]))[0];
const R1 = "2026-12-25", R2 = "2027-06-05";

// Rates and bonuses.
await today("2026-12-30");
for (const [f, cents] of [["hardcover", 1000], ["trade_paperback", 500], ["mass_market", 500], ["ebook", 200], ["audiobook", 200]])
  check((await row(await finish(await book([f]), f, "2026-12-26"))).amount_cents === cents, `${f} earns ${cents} cents`);
for (const [p, bonus] of [[500, 0], [501, 200], [600, 200], [601, 300], [700, 300], [701, 400], [800, 400], [801, 500]]) {
  const r = await row(await finish(await book(["ebook"]), "ebook", "2026-12-26", p));
  check(r.bonus_cents === bonus && r.amount_cents === 200 + bonus && r.pages === p, `${p} pages: +${bonus} cents`);
}
check((await row(await finish(await book(["hardcover"]), "hardcover", "2026-12-26", 650))).amount_cents === 1300, "a 650-page hardcover earns $13");
const two = await book(["hardcover", "ebook"], { pages: 1 });
check((await row(await finish(two, "ebook", "2026-12-26", 352))).amount_cents === 200, "a book owned twice earns at the format she finished");
check((await q(`select typical_pages from public.titles where id = $1`, [two]))[0].typical_pages === 1, "the confirmed page count doesn't change the book");

// What the app shows before saving is what the database pays.
let agree = true;
for (const f of FINISH_FORMATS) agree &&= (await q(`select public.book_money_base($1) n`, [f.value]))[0].n === f.cents;
for (const r of await q(`select p, public.book_money_bonus(p) n from generate_series(1, 1200) p`)) agree &&= bonusCents(r.p) === r.n;
check(agree, "the app's preview matches the database for every format and 1 to 1,200 pages");

// The Book money screen's own sums.
for (const [d, end, want] of [
  ["2026-12-26", "2027-06-04", "2026-12-31"], ["2026-12-31", "2027-06-04", "2026-12-31"], ["2027-02-01", "2027-06-04", "2027-02-28"],
  ["2027-05-31", "2027-06-04", "2027-05-31"], ["2027-06-01", "2027-06-04", "2027-06-04"], ["2027-06-05", "2027-12-26", "2027-06-30"],
  ["2027-12-01", "2027-12-26", "2027-12-26"], ["2027-12-27", "2028-06-04", "2027-12-31"], ["2028-02-10", "2028-06-04", "2028-02-29"],
]) check(nextCashOutDay(d, end) === want, `on ${d} the next cash-out is ${want}`);
check(daysBetween("2027-04-18", "2027-06-04") === 47 && daysBetween("2026-12-26", "2027-06-04") === 160 && daysBetween("2027-06-04", "2027-06-04") === 0, "days to the spree, across the clock change");
check(parseDollars("$1,250.50") === 125050 && parseDollars("300") === 30000 && parseDollars("19.99") === 1999 && parseDollars("") === null && parseDollars("-5") === null && parseDollars("abc") === null, "typed amounts become whole cents");
check(FINISH_FORMATS.every((f) => SPINES.filter((s) => s.formats.includes(f.value)).length === 1), "every format has exactly one spine");

for (const [d, start, end, want] of [
  ["2026-12-26", "2026-12-25", "2027-06-04", null], ["2026-12-31", "2026-12-25", "2027-06-04", "2026-12-31"], ["2027-01-20", "2026-12-25", "2027-06-04", "2026-12-31"],
  ["2027-03-01", "2026-12-25", "2027-06-04", "2027-02-28"], ["2027-06-03", "2026-12-25", "2027-06-04", "2027-05-31"], ["2027-06-04", "2026-12-25", "2027-06-04", "2027-06-04"],
  ["2027-06-20", "2026-12-25", "2027-06-04", "2027-06-04"], ["2027-06-20", "2027-06-05", "2027-12-26", null],
]) check(latestCashDay(d, start, end) === want, `on ${d} the latest cash-out day of the round to ${end} is ${want}`);
check(cashDayAfter("2026-12-31", "2027-06-04") === "2027-01-31" && cashDayAfter("2027-05-31", "2027-06-04") === "2027-06-04" && cashDayAfter("2027-06-04", "2027-06-04") === null, "the day after a cash-out leads to the next one, and spree day is the last");
check(suggestedPages({ copies: [{ format: "audiobook", pages: null }], typicalPages: 1 }, "audiobook") === null && suggestedPages({ copies: [{ format: "ebook", pages: 1 }], typicalPages: 320 }, "ebook") === 320, "a page count that can't be right isn't suggested");

// What counts.
await says("the same book twice in a round is refused", /already counted/, ADD, [two, "hardcover", "2026-12-28", 352]);
await says("the table itself refuses a second one too", /once_per_round/, `insert into public.book_finishes (round_id, title_id, book_title, format, finished_on, pages, base_cents, bonus_cents, previous_status)
  select round_id, title_id, book_title, format, finished_on, pages, base_cents, bonus_cents, previous_status from public.book_finishes where title_id = '${two}'`);
await says("partly read is refused", /partly read/, ADD, [await book(["ebook"], { status: "partly_read" }), "ebook", "2026-12-26", 300]);
await says("a book with no copies is refused", /don't own/, ADD, [await book([]), "ebook", "2026-12-26", 300]);
const gone = await book(["ebook"]);
await q(`update public.copies set gone_at = now(), gone_reason = 'sold' where title_id = $1`, [gone]);
await says("a Gone book is refused", /don't own/, ADD, [gone, "ebook", "2026-12-26", 300]);
check((await status(gone)) === "unread", "a refused finish leaves the book alone");
await says("a format she doesn't own is refused", /that format/, ADD, [await book(["ebook"]), "hardcover", "2026-12-26", 300]);
await says("a missing page count is refused", /how many pages/, ADD, [await book(["ebook"]), "ebook", "2026-12-26", null]);
await says("before December 25, 2026 is refused", /starts on December 25/, ADD, [await book(["ebook"]), "ebook", "2026-12-24", 300]);
await says("tomorrow is refused", /hasn't happened/, ADD, [await book(["ebook"]), "ebook", "2026-12-31", 300]);
const unset = await book(["print_unknown"]);
await says("'type not set' isn't a format to finish", /Pick the format/, ADD, [unset, "print_unknown", "2026-12-26", 300]);
check((await row(await finish(unset, "hardcover", "2026-12-26"))).amount_cents === 1000, "a print copy with no type set can be finished as a hardcover");

// Selling a book later keeps its money; a deleted entry keeps its finish.
const sold = await book(["hardcover"]), soldF = await finish(sold, "hardcover", "2026-12-27");
await q(`update public.copies set gone_at = now(), gone_reason = 'sold' where title_id = $1`, [sold]);
check((await row(soldF)).amount_cents === 1000, "selling a book later keeps the money");
const oops = await book(["ebook"], { title: "Deleted book" }), oopsF = await finish(oops, "ebook", "2026-12-27");
await q(`delete from public.titles where id = $1`, [oops]);
check((await row(oopsF)).title_id === null && (await row(oopsF)).book_title === "Deleted book", "deleting a book's entry keeps its finish and name");
await q(`select public.undo_finish($1)`, [oopsF]);
check(!(await row(oopsF)), "and it can still be undone");

// Marks it Read; Undo puts it back.
const plain = await book(["ebook"]), plainF = await finish(plain, "ebook", "2026-12-26");
check((await status(plain)) === "read", "finishing marks the book Read");
check((await q(`select source from public.field_sources where entity_id = $1 and field = 'read_status'`, [plain]))[0].source === "alexandra", "Read is recorded as hers");
await q(`select public.undo_finish($1)`, [plainF]);
check((await status(plain)) === "unread" && !(await row(plainF)), "undo puts it back to Unread");
const old = await book(["ebook"], { status: "read" });
await q(`select public.undo_finish($1)`, [await finish(old, "ebook", "2026-12-26")]);
check((await status(old)) === "read", "undoing a reread leaves the book Read");
const coll = await book(["ebook"]);
await q(`insert into public.pieces (title_id, position, piece_title) values ($1, 1, 'One'), ($1, 2, 'Two')`, [coll]);
const collF = await finish(coll, "ebook", "2026-12-26");
const ticked = async () => (await q(`select count(*)::int n from public.pieces where title_id = $1 and is_read`, [coll]))[0].n;
check((await ticked()) === 2 && (await status(coll)) === "read", "finishing a collection ticks every story");
await q(`select public.undo_finish($1)`, [collF]);
check((await ticked()) === 0 && (await status(coll)) === "unread", "undo unticks them");
const changed = await book(["ebook"]), changedF = await finish(changed, "ebook", "2026-12-26");
await q(`update public.titles set read_status = 'partly_read' where id = $1`, [changed]);
await q(`select public.undo_finish($1)`, [changedF]);
check((await status(changed)) === "partly_read", "undo leaves a status she changed since");

// Edits, and a later rate change.
const EDIT = `select public.update_finish($1, $2, $3, $4)`;
const ed = await book(["hardcover", "ebook"]), edF = await finish(ed, "ebook", "2026-12-26", 480);
await q(EDIT, [edF, "hardcover", "2026-12-27", 520]);
let e = await row(edF);
check(e.amount_cents === 1200 && day(e.finished_on) === "2026-12-27", "editing the format and pages works the amount out again");
await says("an edit can't pick a format she never had", /that format/, EDIT, [edF, "audiobook", "2026-12-27", 520]);
await says("an edit can't pick a future day", /hasn't happened/, EDIT, [edF, "hardcover", "2027-01-15", 520]);
const before = await totals(R1);
const rate = (hc) => sys(`create or replace function public.book_money_base(p_format public.copy_format) returns integer language sql immutable set search_path = '' as $$
  select case p_format when 'hardcover' then ${hc} when 'trade_paperback' then 500 when 'mass_market' then 500 when 'ebook' then 200 when 'audiobook' then 200 end; $$;`);
await rate(5000);
check((await totals(R1)).earned_cents === before.earned_cents, "a later rate change doesn't alter past earnings");
await q(EDIT, [edF, "hardcover", "2026-12-28", 520]);
check((await row(edF)).amount_cents === 1200, "nor does fixing the date afterwards");
check((await row(await finish(await book(["hardcover"]), "hardcover", "2026-12-26"))).amount_cents === 5000, "a new finish uses the new rate");
await rate(1000);

// Halifax time and round edges.
const hfx = async (at) => day((await q(`select public.halifax_date($1::timestamptz)::text d`, [at]))[0].d);
check((await hfx("2027-06-05T02:59:59Z")) === "2027-06-04" && (await hfx("2027-06-05T03:00:00Z")) === "2027-06-05", "June: midnight in Halifax divides June 4 from June 5");
check((await hfx("2026-12-27T03:59:59Z")) === "2026-12-26" && (await hfx("2026-12-27T04:00:00Z")) === "2026-12-27", "December: midnight in Halifax divides December 26 from 27");
const dates = async (d) => { const r = (await q(`select starts_on::text s, ends_on::text e from public.book_money_round_dates($1)`, [d]))[0]; return `${r.s}..${r.e}`; };
for (const [d, want] of [
  ["2026-12-25", "2026-12-25..2027-06-04"], ["2026-12-26", "2026-12-25..2027-06-04"], ["2026-12-31", "2026-12-25..2027-06-04"],
  ["2027-06-04", "2026-12-25..2027-06-04"], ["2027-06-05", "2027-06-05..2027-12-26"], ["2027-12-26", "2027-06-05..2027-12-26"],
  ["2027-12-27", "2027-12-27..2028-06-04"], ["2028-01-01", "2027-12-27..2028-06-04"], ["2028-06-04", "2027-12-27..2028-06-04"],
  ["2028-06-05", "2028-06-05..2028-12-26"], ["2030-12-28", "2030-12-27..2031-06-04"],
]) check((await dates(d)) === want, `${d} is in ${want}`);

// Month ends, leftovers and late entries. A fresh start: clear the finishes above.
await q(`delete from public.book_finishes`);
const CASH = `select public.add_cash_out($1, $2) id`;
await today("2026-12-30");
await finish(await book(["hardcover"]), "hardcover", "2026-12-26");
await finish(await book(["trade_paperback"]), "trade_paperback", "2026-12-28");
await says("December 26, 2026 isn't a cash-out day", /isn't a cash-out day/, CASH, ["2026-12-26", 1500]);
await says("a cash-out can't be entered early", /hasn't come/, CASH, ["2026-12-31", 1500]);
await today("2026-12-31");
check((await totals(R1)).due_cents === 1500, "December 31: $15 due");
const dec = (await q(CASH, ["2026-12-31", 1000]))[0].id;
check((await totals(R1)).due_cents === 500 && (await totals(R1)).earned_cents === 1500, "she takes $10: $5 carries over, earned stays $15");
await says("the same cash-out twice is refused", /already entered/, CASH, ["2026-12-31", 500]);
await today("2027-01-31");
await finish(await book(["ebook"]), "ebook", "2027-01-10");
await finish(await book(["ebook"]), "ebook", "2026-12-29");
check((await totals(R1)).due_cents === 900, "January 31: leftover, January's book and a late December entry are all due");
await says("a day that isn't a month end is refused", /isn't a cash-out day/, CASH, ["2027-01-30", 100]);
await q(CASH, ["2027-01-31", 2000]);
check((await totals(R1)).due_cents === 0, "taking extra never shows less than $0 due");
await finish(await book(["hardcover"]), "hardcover", "2027-01-31");
await finish(await book(["trade_paperback"]), "trade_paperback", "2027-01-31");
check((await totals(R1)).due_cents === 400, "and the extra comes off the next cash-out");
await q(`update public.cash_outs set amount_cents = 1500 where id = $1`, [dec]);
check((await totals(R1)).due_cents === 0, "editing a cash-out is picked up");
await q(`delete from public.cash_outs where id = $1`, [dec]);
check((await totals(R1)).due_cents === 1400, "undoing a cash-out makes it due again");
await today("2027-02-28");
await q(CASH, ["2027-02-28", 1400]);
check((await totals(R1)).due_cents === 0, "February 28 is a cash-out day");

// Spree day.
const r1 = (await totals(R1)).round_id;
const SPREE = `select public.add_spree($1, $2) id`;
await today("2027-06-03");
await says("a spree can't be entered before its day", /hasn't come/, SPREE, [r1, 1000]);
await today("2027-06-04");
const again = await book(["ebook"]);
await finish(again, "ebook", "2027-06-04");
check((await totals(R1)).due_cents === 200, "June 4's book is due on spree day");
await q(CASH, ["2027-06-04", 200]);
const full = await totals(R1);
check(full.earned_cents === 3600 && full.taken_cents === 3600 && full.fund_cents === 3600 && full.due_cents === 0, "spree day: $36 earned, all taken out");
const cur = async () => { const id = (await q(`select public.book_money_current_round() id`))[0].id; return (await q(`select starts_on::text s from public.book_money_rounds where id = $1`, [id]))[0].s; };
check((await cur()) === R1, "before the spree, round 1 is on screen");
const spree = (await q(SPREE, [r1, 2050]))[0].id;
let t = await totals(R1);
check(t.fund_cents === 0 && t.leftover_cents === 1550 && t.earned_cents === 3600, "after the spree: fund $0, $15.50 moved to savings, history kept");
check((await cur()) === R2 && (await totals(R2)).earned_cents === 0 && (await totals(R2)).finishes === 0, "a fresh round starts at $0 with an empty shelf");
await says("the same spree twice is refused", /already entered/, SPREE, [r1, 100]);
await q(`delete from public.book_sprees where id = $1`, [spree]);
check(JSON.stringify(await totals(R1)) === JSON.stringify(full) && (await cur()) === R1, "undoing the spree brings everything back");
await q(SPREE, [r1, 9999]);
t = await totals(R1);
check(t.leftover_cents === 0 && t.spent_cents === 9999, "spending more than the fund: leftover $0, spending recorded");

// Round 2: a reread counts, and June 30 covers June 5 on.
await today("2027-06-30");
const reread = await finish(again, "ebook", "2027-06-05");
check(day((await q(`select r.starts_on::text s from public.book_finishes f join public.book_money_rounds r on r.id = f.round_id where f.id = $1`, [reread]))[0].s) === R2, "June 5 lands in round 2, and a reread there counts");
check((await totals(R2)).earned_cents === 0, "and earns nothing, being an ebook reread");
await finish(await book(["ebook"]), "ebook", "2027-06-05");
check((await totals(R2)).due_cents === 200, "June 30 covers June 5 onward only");
await says("moving a finish into a round where the book already counted is refused", /already counted/, EDIT, [reread, "ebook", "2027-06-04", 300]);
const mover = await finish(await book(["hardcover"]), "hardcover", "2027-06-05");
await q(EDIT, [mover, "hardcover", "2027-06-04", 300]);
check((await totals(R2)).earned_cents === 200 && (await totals(R1)).earned_cents === 4600, "fixing the date moves a finish to the right round");
// Undoing the first of two finishes, then the second.
const firstF = (await q(`select id from public.book_finishes where title_id = $1 order by finished_on limit 1`, [again]))[0].id;
await q(`select public.undo_finish($1)`, [firstF]);
check((await status(again)) === "read", "undoing one of two finishes keeps the book Read");
await q(`select public.undo_finish($1)`, [reread]);
check((await status(again)) === "unread", "undoing both puts it back to Unread");

// Merging duplicates keeps the money.
const MERGE = `select public.merge_titles($1, $2)`;
const k1 = await book(["hardcover"]), m1 = await book(["ebook"]), m1F = await finish(m1, "ebook", "2027-06-10");
await q(MERGE, [k1, m1]);
check((await row(m1F)).title_id === k1 && (await status(k1)) === "read", "a merge moves the finish to the kept entry");
await q(`select public.undo_finish($1)`, [m1F]);
check((await status(k1)) === "unread", "and undo still works after it");
const k2 = await book(["hardcover"], { status: "read" }), m2 = await book(["ebook"]), m2F = await finish(m2, "ebook", "2027-06-10");
await q(MERGE, [k2, m2]);
await q(`select public.undo_finish($1)`, [m2F]);
check((await status(k2)) === "read", "a book already Read before the merge stays Read after undo");
const k3 = await book(["hardcover"]), m3 = await book(["ebook"]);
await finish(k3, "hardcover", "2027-06-10"); await finish(m3, "ebook", "2027-06-11");
await says("two entries that both counted this round can't merge silently", /Undo one/, MERGE, [k3, m3]);
check((await q(`select count(*)::int n from public.titles where id = any($1)`, [`{${k3},${m3}}`]))[0].n === 2, "and nothing changes when it's refused");

// The most she could still earn.
await q(`update public.titles set read_status = 'read'`);
await book(["hardcover", "ebook"], { pages: 650 }); await book(["audiobook"]); await book(["ebook"], { status: "read" });
await q(`update public.titles set is_reference = true where id = $1`, [await book(["hardcover"])]);
check((await q(`select public.book_money_still_possible() n`))[0].n === 1500, "still possible: unread owned books at their best rate");

// The cash-out reminder, using the same rows the app reads.
const S = "2031-12-27", E = "2032-06-04";
const reminder = async (d) => {
  const t = await totals(S);
  const days = (await q(`select cash_out_day::text d from public.cash_outs where round_id = $1`, [t.round_id])).map((r) => r.d);
  return cashReminder(d, { startsOn: S, endsOn: E, dueCents: t.due_cents }, days);
};
await today("2032-01-10");
await finish(await book(["hardcover"]), "hardcover", "2032-01-10");
check((await reminder("2032-01-10"))?.day === "2031-12-31", "a book added after a missed cash-out day still reminds her");
await today("2032-01-31");
let r = await reminder("2032-01-31");
check(r?.day === "2032-01-31" && r.dueCents === 1000 && r.nextDay === "2032-02-29", "the reminder shows on the day, with what's due and where leftovers go");
await today("2032-02-10");
r = await reminder("2032-02-10");
check(r?.day === "2032-01-31" && r.nextDay === "2032-02-29", "it stays until she enters what she took");
await q(CASH, [r.day, 600]);
check((await reminder("2032-02-10")) === null, "entering an amount clears it, even with some left");
check((await totals(S)).due_cents === 400, "what she left is still due");
await today("2032-02-29");
r = await reminder("2032-02-29");
check(r?.day === "2032-02-29" && r.dueCents === 400, "and carries over to the next cash-out day");
const feb = (await q(CASH, [r.day, 0]))[0].id;
check((await reminder("2032-02-29")) === null && (await totals(S)).due_cents === 400, "taking $0 counts as an answer");
await q(`delete from public.cash_outs where id = $1`, [feb]);
check((await reminder("2032-02-29"))?.day === "2032-02-29", "undoing it brings the reminder back");
await today("2032-06-10");
r = await reminder("2032-06-10");
check(r?.day === E && r.dueCents === 400 && r.nextDay === null, "a missed spree-day cash-out still asks after the next round starts");
await q(CASH, [r.day, 400]);
check((await totals(S)).due_cents === 0 && (await reminder("2032-06-10")) === null, "and is entered in the round it belongs to");

// Asking what she spent, using the same rows the app reads.
const asks = async (d, reminders = []) => {
  const t = await totals(S);
  return spreeWaiting(d, { endsOn: E, earnedCents: t.earned_cents, spentCents: t.spent_cents }, reminders);
};
check(!(await asks("2032-06-03")) && (await asks(E)) && (await asks("2032-06-10")), "she's asked what she spent from spree day until she answers");
check(!(await asks(E, [{ day: E, dueCents: 400, spreeDay: E, nextDay: null }])), "but only after that day's cash-out");
check(!spreeWaiting(E, { endsOn: E, earnedCents: 0, spentCents: null }, []), "a round with no money doesn't ask");
const next = await finish(await book(["ebook"]), "ebook", "2032-06-10");
const sp = (await q(SPREE, [(await totals(S)).round_id, 700]))[0].id;
let st = await totals(S);
check(!(await asks("2032-06-10")) && st.leftover_cents === 300 && leftoverCents(st.earned_cents, 700) === 300, "entering it late stops the question, and the leftover matches the database");
check((await totals("2032-06-05")).earned_cents === 200, "the round that has already started keeps its books");
await q(`update public.book_sprees set spent_cents = 5000 where id = $1`, [sp]);
st = await totals(S);
check(st.leftover_cents === 0 && leftoverCents(st.earned_cents, 5000) === 0, "editing it to more than the fund leaves $0, never less");
await q(`delete from public.book_sprees where id = $1`, [sp]);
check((await asks("2032-06-10")) && (await totals(S)).fund_cents === 1000 && (await totals("2032-06-05")).earned_cents === 200, "undoing it asks again, brings the money back and leaves the new round alone");
await q(`select public.undo_finish($1)`, [next]);

// Private: not logged out, not another account, not the view-only link.
const T = ["book_money_rounds", "book_finishes", "cash_outs", "book_sprees", "book_money_totals"];
for (const x of T) check((await q(`select count(*)::int n from public.${x}`))[0].n > 0, `she sees ${x}`);
const hash = "a".repeat(64);
await q(`insert into public.share_links (token_hash) values ($1)`, [hash]);
const locked = async (who, denied) => {
  for (const x of T) {
    let rows = -1; try { rows = (await q(`select count(*)::int n from public.${x}`))[0].n; } catch {}
    check(denied ? rows === -1 : rows === 0, `${who} can't see ${x}`);
  }
  for (const x of T.slice(0, 4)) {
    check(await refused(`delete from public.${x}`), `${who} can't delete from ${x}`);
    check(await refused(`update public.${x} set updated_at = now()`), `${who} can't change ${x}`);
  }
  check(await refused(`insert into public.book_money_rounds (owner_id, starts_on, ends_on) values ('${A}', '2030-06-05', '2030-12-26')`), `${who} can't add a round`);
  check(await refused(`select public.add_finish('${two}', 'ebook', '2027-06-10', 300)`), `${who} can't add a finish`);
};
await as("anon"); await locked("a logged-out visitor", true);
await as("anon", null, { "x-share-key": hash });
check((await q(`select count(*)::int n from public.titles`))[0].n > 0, "(the guest link is on and does show her books)");
await locked("the guest link", true);
for (const f of ["book_money_still_possible()", "book_money_current_round()", "add_cash_out('2027-06-30', 1)", `add_spree('${r1}', 1)`])
  check(await refused(`select public.${f}`), `the guest link can't run ${f.split("(")[0]}`);
await as("authenticated", B); await locked("another account", false);

console.log(fails ? `${fails} FAILED` : "ALL PASSED");
process.exit(fails ? 1 : 0);
