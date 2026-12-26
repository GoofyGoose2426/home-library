import type { CopyFormat } from "./library";

// Book money (docs/book-money-plan.md): what finishing a book earns, for
// showing before she saves. The database works out and stores the real
// amount; scripts/db-tests/book-money.test.mjs checks that the two agree.

export type FinishFormat = Exclude<CopyFormat, "print_unknown">;

export const FINISH_FORMATS: { value: FinishFormat; label: string; cents: number }[] = [
  { value: "hardcover", label: "Hardcover", cents: 1000 },
  { value: "trade_paperback", label: "Trade paperback", cents: 500 },
  { value: "mass_market", label: "Mass-market paperback", cents: 500 },
  { value: "ebook", label: "Ebook", cents: 200 },
  { value: "audiobook", label: "Audiobook", cents: 200 },
];

export const formatLabel = (f: FinishFormat) => FINISH_FORMATS.find((x) => x.value === f)!.label;
export const baseCents = (f: FinishFormat) => FINISH_FORMATS.find((x) => x.value === f)!.cents;

export function bonusCents(pages: number) {
  return pages > 800 ? 500 : pages > 700 ? 400 : pages > 600 ? 300 : pages > 500 ? 200 : 0;
}

export const MAX_PAGES = 20000;

// $13, or $15.50 when there are cents.
export function dollars(cents: number) {
  const n = cents / 100;
  return `$${n.toLocaleString("en-CA", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
}

// The formats she can say she finished: a print copy whose type isn't set
// could be any of the three.
export function finishFormats(copies: { format: CopyFormat }[]): FinishFormat[] {
  const has = new Set(copies.map((c) => c.format));
  const anyPrint = has.has("print_unknown");
  return FINISH_FORMATS.map((f) => f.value).filter(
    (f) => has.has(f) || (anyPrint && f !== "ebook" && f !== "audiobook"),
  );
}

// Dates are plain days ("2026-12-26"), read at noon UTC so no time zone can
// shift them.
export function dayText(day: string, withYear = true) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-CA", {
    timeZone: "UTC",
    month: "long",
    day: "numeric",
    ...(withYear ? { year: "numeric" } : {}),
  });
}

export function halifaxToday() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Halifax", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export const FIRST_DAY = "2026-12-25";

// A book she can pick on "I finished a book".
export type FinishBook = {
  id: string;
  title: string;
  authors: string[];
  series: string | null;
  seriesNumber: number | null;
  readStatus: "unread" | "partly_read" | "read";
  pieceCount: number;
  copies: { format: CopyFormat; pages: number | null }[];
  typicalPages: number | null;
  coverUrl: string | null;
  // The last day it was finished in Book money, if any.
  lastFinished: string | null;
};

export type Finish = {
  id: string;
  titleId: string | null;
  bookTitle: string;
  format: FinishFormat;
  finishedOn: string;
  pages: number;
  baseCents: number;
  bonusCents: number;
  amountCents: number;
};

export type CashOut = { id: string; day: string; amountCents: number };
export type Spree = { id: string; spentCents: number; leftoverCents: number };

// A round in the history, newest entries first.
export type MoneyRound = {
  id: string;
  startsOn: string;
  endsOn: string;
  earnedCents: number;
  takenCents: number;
  finishes: Finish[];
  cashOuts: CashOut[];
  // Null until she enters what she spent.
  spree: Spree | null;
};

// The page count to offer: the copy she finished, another print copy, then
// the usual edition. Always hers to check.
export function suggestedPages(book: Pick<FinishBook, "copies" | "typicalPages">, format: FinishFormat | null) {
  const print = format !== "ebook" && format !== "audiobook";
  const own = print ? book.copies.find((c) => c.format === format && c.pages) : undefined;
  const otherPrint = book.copies.find((c) => c.format !== "ebook" && c.format !== "audiobook" && c.pages);
  const ebook = book.copies.find((c) => c.format === "ebook" && c.pages);
  // Some online counts are plainly wrong ("1 page"): better to ask.
  return [own?.pages, otherPrint?.pages, book.typicalPages, ebook?.pages].find((p) => p != null && p >= 20) ?? null;
}

// The Book money screen: the round on now.
export type BookMoney = {
  today: string;
  startsOn: string;
  // Spree day.
  endsOn: string;
  estimateCents: number;
  earnedCents: number;
  takenCents: number;
  dueCents: number;
  // The most she could still earn from books she owns and hasn't read.
  stillPossibleCents: number;
  // Cash-outs waiting for her, including one from a round that has ended.
  reminders: CashReminder[];
  // Spree days that have come, waiting for what she spent.
  sprees: PendingSpree[];
  // The cash-out day after those; null once spree day's is entered.
  nextCashDay: string | null;
  // Oldest first, the order they went on the shelf.
  finishes: Finish[];
};

export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);

// The next day she takes cash out: the end of this month, or spree day if
// that comes first.
export function nextCashOutDay(today: string, spreeDay: string) {
  const [y, m] = today.split("-").map(Number);
  const monthEnd = new Date(Date.UTC(y, m, 0, 12)).toISOString().slice(0, 10);
  return monthEnd < spreeDay ? monthEnd : spreeDay;
}

const dayAfter = (day: string) => new Date(Date.parse(`${day}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

// The cash-out day following one that's been entered; none after spree day.
export const cashDayAfter = (day: string, spreeDay: string) => (day >= spreeDay ? null : nextCashOutDay(dayAfter(day), spreeDay));

// The latest cash-out day that has come in a round, or null before its first.
export function latestCashDay(today: string, startsOn: string, spreeDay: string) {
  if (today >= spreeDay) return spreeDay;
  const [y, m] = today.split("-").map(Number);
  const thisMonthEnd = nextCashOutDay(today, "9999-12-31");
  const day = thisMonthEnd === today ? today : new Date(Date.UTC(y, m - 1, 0, 12)).toISOString().slice(0, 10);
  return day >= startsOn ? day : null;
}

// day: the cash-out it's for. nextDay: where anything she leaves carries to.
export type CashReminder = { day: string; dueCents: number; spreeDay: string; nextDay: string | null };

// The message on a cash-out day, which stays until she enters what she took.
// Missed days roll into the latest one. With nothing due there's no message.
export function cashReminder(
  today: string,
  round: { startsOn: string; endsOn: string; dueCents: number },
  enteredDays: string[],
): CashReminder | null {
  const day = latestCashDay(today, round.startsOn, round.endsOn);
  if (!day || round.dueCents <= 0 || enteredDays.some((d) => d >= day)) return null;
  return {
    day,
    dueCents: round.dueCents,
    spreeDay: round.endsOn,
    nextDay: day === today ? cashDayAfter(day, round.endsOn) : today >= round.endsOn ? null : nextCashOutDay(today, round.endsOn),
  };
}

export type PendingSpree = { roundId: string; day: string; finishes: number; earnedCents: number };

// Leftover goes to her other savings. Spending more than the fund is fine.
export const leftoverCents = (earnedCents: number, spentCents: number) => Math.max(0, earnedCents - spentCents);

// Whether to ask what she spent: from spree day on, once that day's cash-out
// is entered, until she answers. A round with no money in it doesn't ask.
export const spreeWaiting = (
  today: string,
  round: { endsOn: string; earnedCents: number; spentCents: number | null },
  reminders: CashReminder[],
) =>
  today >= round.endsOn && round.spentCents === null && round.earnedCents > 0 && !reminders.some((r) => r.spreeDay === round.endsOn);

// "$1,250.50" or "300" as cents; null if it isn't an amount.
export function parseDollars(text: string) {
  const clean = text.replace(/[$,\s]/g, "");
  return /^\d{1,6}(\.\d{1,2})?$/.test(clean) ? Math.round(Number(clean) * 100) : null;
}

// The four kinds of spine. Trade and mass-market are both paperbacks.
export const SPINES = [
  { key: "hardcover", label: "Hardcover", formats: ["hardcover"], color: "var(--spine-hardcover)", height: 92 },
  { key: "paperback", label: "Paperback", formats: ["trade_paperback", "mass_market"], color: "var(--spine-paperback)", height: 76 },
  { key: "ebook", label: "Ebook", formats: ["ebook"], color: "var(--spine-ebook)", height: 62 },
  { key: "audiobook", label: "Audiobook", formats: ["audiobook"], color: "var(--spine-audiobook)", height: 62 },
] as const satisfies readonly { key: string; label: string; formats: readonly FinishFormat[]; color: string; height: number }[];

export const spineOf = (f: FinishFormat) => SPINES.find((s) => (s.formats as readonly string[]).includes(f))!;
