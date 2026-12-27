import "server-only";
import { io } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  cashDayAfter,
  cashReminder,
  halifaxToday,
  leftoverCents,
  nextCashOutDay,
  lengthBonusCents,
  shelfCopies,
  shelfStart,
  spreeWaiting,
  type BookMoney,
  type CashReminder,
  type Finish,
  type FinishBook,
  type FinishFormat,
  type MoneyRound,
  type PendingSpree,
  type ShelfSpine,
} from "./book-money";
import { signCoverPaths } from "./covers";
import type { Got } from "./got-how";
import type { CopyFormat } from "./library";
import { compareByAuthor } from "./library-filters";

// Spree Reading reads. Only for pages behind her login: never use these under
// /s (the view-only link has no access to these tables anyway).

type FinishRow = {
  id: string;
  title_id: string | null;
  book_title: string;
  format: FinishFormat;
  finished_on: string;
  pages: number | null;
  audio_minutes?: number | null;
  base_cents: number;
  bonus_cents: number;
  reread: boolean;
  amount_cents: number;
  titles: { title: string } | null;
};
const FINISH = "*, titles(title)";

const toFinish = (f: FinishRow): Finish => ({
  id: f.id,
  titleId: f.title_id,
  bookTitle: f.titles?.title ?? f.book_title,
  format: f.format,
  finishedOn: f.finished_on,
  pages: f.pages,
  minutes: f.audio_minutes ?? null,
  baseCents: f.base_cents,
  bonusCents: f.bonus_cents,
  reread: f.reread,
  amountCents: f.amount_cents,
});

export async function loadFinish(supabase: SupabaseClient, id: string): Promise<Finish | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await supabase.from("book_finishes").select(FINISH).eq("id", id).maybeSingle<FinishRow>();
  if (error) throw new Error(error.message);
  return data && toFinish(data);
}

type SpreeRow = { id: string; spent_cents: number };

// Every round with something in it, newest first.
export async function loadMoneyRounds(supabase: SupabaseClient): Promise<MoneyRound[]> {
  const { data, error } = await supabase
    .from("book_money_rounds")
    .select(`id, starts_on, ends_on, book_finishes(${FINISH}, created_at), cash_outs(id, cash_out_day, amount_cents), book_sprees(id, spent_cents)`)
    .order("starts_on", { ascending: false })
    .returns<
      {
        id: string;
        starts_on: string;
        ends_on: string;
        book_finishes: (FinishRow & { created_at: string })[];
        cash_outs: { id: string; cash_out_day: string; amount_cents: number }[];
        // At most one per round. The API may give the row itself or a list.
        book_sprees: SpreeRow | SpreeRow[] | null;
      }[]
    >();
  if (error) throw new Error(error.message);
  return data
    .map((r) => ({ ...r, spree: [r.book_sprees].flat()[0] ?? null }))
    .filter((r) => r.book_finishes.length || r.cash_outs.length || r.spree)
    .map((r) => ({ ...r, earned: r.book_finishes.reduce((sum, f) => sum + f.amount_cents, 0) }))
    .map((r) => ({
      id: r.id,
      startsOn: r.starts_on,
      endsOn: r.ends_on,
      earnedCents: r.earned,
      takenCents: r.cash_outs.reduce((sum, c) => sum + c.amount_cents, 0),
      finishes: r.book_finishes
        .sort((a, b) => b.finished_on.localeCompare(a.finished_on) || b.created_at.localeCompare(a.created_at))
        .map(toFinish),
      cashOuts: r.cash_outs
        .map((c) => ({ id: c.id, day: c.cash_out_day, amountCents: c.amount_cents }))
        .sort((a, b) => b.day.localeCompare(a.day)),
      spree: r.spree && {
        id: r.spree.id,
        spentCents: r.spree.spent_cents,
        leftoverCents: leftoverCents(r.earned, r.spree.spent_cents),
      },
    }));
}

// Today in Halifax. io() tells Next.js this belongs to the visit, not to the
// part of the page it can prepare ahead.
export async function todayInHalifax() {
  await io();
  return halifaxToday();
}

// Cash-outs whose day has come and that she hasn't entered, oldest first. A
// round stops asking once its spree is entered.
export async function loadCashReminders(supabase: SupabaseClient, today: string): Promise<CashReminder[]> {
  const [rounds, cash] = await Promise.all([
    supabase
      .from("book_money_totals")
      .select("round_id, starts_on, ends_on, due_cents")
      .gt("due_cents", 0)
      .order("starts_on")
      .returns<{ round_id: string; starts_on: string; ends_on: string; due_cents: number }[]>(),
    supabase.from("cash_outs").select("round_id, cash_out_day").returns<{ round_id: string; cash_out_day: string }[]>(),
  ]);
  if (rounds.error) throw new Error(rounds.error.message);
  if (cash.error) throw new Error(cash.error.message);
  return rounds.data.flatMap(
    (r) =>
      cashReminder(
        today,
        { startsOn: r.starts_on, endsOn: r.ends_on, dueCents: r.due_cents },
        cash.data.filter((c) => c.round_id === r.round_id).map((c) => c.cash_out_day),
      ) ?? [],
  );
}

// Spree days that have come and that she hasn't entered, oldest first.
async function loadPendingSprees(supabase: SupabaseClient, today: string, reminders: CashReminder[]): Promise<PendingSpree[]> {
  const { data, error } = await supabase
    .from("book_money_totals")
    .select("round_id, ends_on, finishes, earned_cents, spent_cents")
    .lte("ends_on", today)
    .is("spent_cents", null)
    .order("ends_on")
    .returns<{ round_id: string; ends_on: string; finishes: number; earned_cents: number; spent_cents: number | null }[]>();
  if (error) throw new Error(error.message);
  return data
    .filter((r) => spreeWaiting(today, { endsOn: r.ends_on, earnedCents: r.earned_cents, spentCents: r.spent_cents }, reminders))
    .map((r) => ({ roundId: r.round_id, day: r.ends_on, finishes: r.finishes, earnedCents: r.earned_cents }));
}

type BookRow = {
  id: string;
  title: string;
  read_status: FinishBook["readStatus"];
  typical_pages: number | null;
  series_number: number | null;
  series: { name: string } | null;
  credits: { role: string; position: number; people: { name: string } | null }[];
  pieces: { count: number }[];
  copies: { format: CopyFormat; pages: number | null; cover_url: string | null; cover_path: string | null; gone_at: string | null }[];
  book_finishes: { finished_on: string }[];
};

// The books she owns now, or (with onlyId) one book with every copy she has
// or had, for correcting a finish.
export async function loadFinishBooks(supabase: SupabaseClient, onlyId?: string): Promise<FinishBook[]> {
  const rows: BookRow[] = [];
  for (let from = 0; ; from += 1000) {
    let query = supabase
      .from("titles")
      .select(
        `id, title, read_status, typical_pages, series_number, series(name), credits(role, position, people(name)),
         pieces(count), copies(format, pages, cover_url, cover_path, gone_at), book_finishes(finished_on)`,
      )
      .order("title")
      .order("id")
      .range(from, from + 999);
    if (onlyId) query = query.eq("id", onlyId);
    const { data, error } = await query.returns<BookRow[]>();
    if (error) throw new Error(error.message);
    rows.push(...data);
    if (data.length < 1000) break;
  }
  const books = rows
    .map((t) => ({ ...t, copies: onlyId ? t.copies : t.copies.filter((c) => !c.gone_at) }))
    .filter((t) => onlyId || t.copies.length);
  const coverOf = (t: BookRow) => t.copies.find((c) => c.cover_path) ?? t.copies.find((c) => c.cover_url);
  const signed = await signCoverPaths(supabase, books.flatMap((t) => coverOf(t)?.cover_path ?? []));
  return books.map((t) => {
    const cover = coverOf(t);
    return {
      id: t.id,
      title: t.title,
      authors: t.credits
        .filter((c) => c.role !== "narrator")
        .sort((a, b) => a.position - b.position)
        .flatMap((c) => (c.people ? [c.people.name] : [])),
      series: t.series?.name ?? null,
      seriesNumber: t.series_number,
      readStatus: t.read_status,
      pieceCount: t.pieces[0]?.count ?? 0,
      copies: t.copies.map((c) => ({ format: c.format, pages: c.pages })),
      typicalPages: t.typical_pages,
      coverUrl: cover?.cover_path ? (signed.get(cover.cover_path) ?? null) : (cover?.cover_url ?? null),
      lastFinished: t.book_finishes.map((f) => f.finished_on).sort().at(-1) ?? null,
    };
  });
}

// How she got each copy, by copy id. Books from before this have no answer.
export async function loadGot(supabase: SupabaseClient, copyIds: string[]): Promise<Record<string, Got>> {
  if (!copyIds.length) return {};
  const { data, error } = await supabase
    .from("acquisitions")
    .select("copy_id, how, got_on")
    .in("copy_id", copyIds)
    .returns<{ copy_id: string; how: Got["how"]; got_on: string | null }[]>();
  if (error) throw new Error(error.message);
  return Object.fromEntries((data ?? []).map((a) => [a.copy_id, { how: a.how, gotOn: a.got_on }]));
}

// What puts a book in its place on the shelf.
const PLACE = "title, series_number, series(name), credits(role, position, people(name)), copies(format, pages, gone_at)";
type Place = { title: string; series_number: number | null; series: { name: string } | null; credits: BookRow["credits"]; copies: { format: CopyFormat; pages: number | null; gone_at: string | null }[] };
const placeOf = (t: Place) => ({
  title: t.title,
  authors: [...t.credits]
    .filter((c) => c.role !== "narrator")
    .sort((a, b) => a.position - b.position)
    .flatMap((c) => (c.people ? [c.people.name] : [])),
  series: t.series?.name ?? null,
  seriesNumber: t.series_number,
});

// Books finished since the shelf last started over, by date alone (whatever
// she's entered for the spree), and the books left to read, by the same rules
// as left_to_read() in the database. In the library's author and series order.
async function loadShelf(supabase: SupabaseClient, today: string): Promise<ShelfSpine[]> {
  const spines: (ShelfSpine & { place: ReturnType<typeof placeOf> })[] = [];
  const { data: finished, error: finishError } = await supabase
    .from("book_finishes")
    .select(FINISH.replace("titles(title)", `titles(${PLACE})`))
    .gte("finished_on", shelfStart(today))
    .returns<(Omit<FinishRow, "titles"> & { titles: Place | null })[]>();
  if (finishError) throw new Error(finishError.message);
  for (const row of finished) {
    const finish = toFinish(row);
    // A book she has since deleted keeps its name, but not its author.
    const place = row.titles ? placeOf(row.titles) : { title: row.book_title, authors: [], series: null, seriesNumber: null };
    const owned = (row.titles?.copies ?? []).filter((c) => !c.gone_at);
    for (const copy of shelfCopies(owned, finish.format)) {
      const counted = copy.format === finish.format;
      spines.push({ key: `${finish.id}-${copy.format}`, bookId: finish.titleId, title: finish.bookTitle, author: place.authors[0] ?? null, format: copy.format, long: lengthBonusCents(copy.format, counted ? finish.pages : copy.pages, counted ? finish.minutes : null) > 0, finish, counted, place });
    }
  }
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from("titles")
      .select(`id, ${PLACE}`)
      .neq("read_status", "read")
      .eq("is_reference", false)
      .neq("book_type", "picture_book")
      .order("id")
      .range(from, from + 999)
      .returns<(Place & { id: string })[]>();
    if (error) throw new Error(error.message);
    for (const t of data) {
      const owned = t.copies.filter((c) => !c.gone_at);
      const place = placeOf(t);
      for (const copy of shelfCopies(owned, null)) {
        spines.push({ key: `${t.id}-${copy.format}`, bookId: t.id, title: t.title, author: place.authors[0] ?? null, format: copy.format, long: lengthBonusCents(copy.format, copy.pages, null) > 0, finish: null, counted: false, place });
      }
    }
    if (data.length < 1000) break;
  }
  return spines
    .sort((a, b) => compareByAuthor(a.place, b.place) || a.key.localeCompare(b.key))
    .map(({ key, bookId, title, author, format, long, finish, counted }) => ({ key, bookId, title, author, format, long, finish, counted }));
}

// The round on screen: today's, or the next one once today's round has had
// its spree. A round nobody has used yet has no row, so it reads as empty.
export async function loadBookMoney(supabase: SupabaseClient): Promise<BookMoney> {
  const today = await todayInHalifax();
  const roundOn = async (day: string) => {
    const { data: dates, error } = await supabase.rpc("book_money_round_dates", { p_day: day }).single<{ starts_on: string; ends_on: string }>();
    if (error) throw new Error(error.message);
    const { data: totals, error: totalsError } = await supabase
      .from("book_money_totals")
      .select("round_id, estimate_cents, earned_cents, taken_cents, due_cents, spent_cents")
      .eq("starts_on", dates.starts_on)
      .maybeSingle<{ round_id: string; estimate_cents: number; earned_cents: number; taken_cents: number; due_cents: number; spent_cents: number | null }>();
    if (totalsError) throw new Error(totalsError.message);
    return { ...dates, totals };
  };
  const possible = supabase.rpc("book_money_still_possible");
  let round = await roundOn(today);
  if (round.totals && round.totals.spent_cents !== null) {
    const next = new Date(`${round.ends_on}T12:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    round = await roundOn(next.toISOString().slice(0, 10));
  }
  const [still, reminders, cash, left, leftFrom, streak, shelf] = await Promise.all([
    possible,
    loadCashReminders(supabase, today),
    round.totals
      ? supabase.from("cash_outs").select("cash_out_day").eq("round_id", round.totals.round_id).returns<{ cash_out_day: string }[]>()
      : null,
    supabase.rpc("left_to_read"),
    supabase.rpc("left_to_read_from", { p_starts_on: round.starts_on }),
    supabase.rpc("days_without_buying").single<{ days: number; best: number; last_bought: string | null }>(),
    loadShelf(supabase, today),
  ]);
  if (still.error) throw new Error(still.error.message);
  if (cash?.error) throw new Error(cash.error.message);
  if (left.error) throw new Error(left.error.message);
  if (leftFrom.error) throw new Error(leftFrom.error.message);
  if (streak.error) throw new Error(streak.error.message);
  const sprees = await loadPendingSprees(supabase, today, reminders);
  // After a spree the next round is on screen a day before it starts.
  const from = today < round.starts_on ? round.starts_on : today;
  const upcoming = nextCashOutDay(from, round.ends_on);
  const entered = (cash?.data ?? []).some((c) => c.cash_out_day === upcoming);
  return {
    leftToRead: left.data as number,
    leftChange: today < round.starts_on || leftFrom.data === null ? null : (left.data as number) - (leftFrom.data as number),
    streak: { days: streak.data.days, best: streak.data.best, lastBought: streak.data.last_bought },
    today,
    startsOn: round.starts_on,
    endsOn: round.ends_on,
    estimateCents: round.totals?.estimate_cents ?? 30000,
    earnedCents: round.totals?.earned_cents ?? 0,
    takenCents: round.totals?.taken_cents ?? 0,
    dueCents: round.totals?.due_cents ?? 0,
    stillPossibleCents: still.data as number,
    shelf,
    reminders,
    sprees,
    nextCashDay: entered ? cashDayAfter(upcoming, round.ends_on) : upcoming,
  };
}
