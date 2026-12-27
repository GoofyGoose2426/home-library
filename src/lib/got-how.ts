// How she got a book, and the days without buying one (docs/spree-reading-plan.md).
// Private to her: never pass any of this to a page under /s.

export type GotHow = "bought" | "librofm_credit" | "gift" | "free" | "had_it";
export type Got = { how: GotHow; gotOn: string | null };
export const GOT_LABEL: Record<GotHow, string> = {
  bought: "Bought it",
  librofm_credit: "Libro.fm credit",
  gift: "Gift",
  free: "Free",
  had_it: "I already had it",
};
export const isGotHow = (v: unknown): v is GotHow => typeof v === "string" && Object.hasOwn(GOT_LABEL, v);

// lastBought only counts purchases from the day the counter began.
export type Streak = { days: number; best: number; lastBought: string | null };
export const STREAK_FROM = "2026-12-27";

export const daysText = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

// The line under the counter on Spree Reading.
export function streakLine(s: Streak, today: string) {
  if (today < STREAK_FROM) return "Day 1 is December 27.";
  if (s.days === 0) {
    return s.best > 0
      ? `A new book came home. Your best is still ${daysText(s.best)}, and a fresh streak starts tomorrow.`
      : "A new book came home. A fresh streak starts tomorrow.";
  }
  return s.days === s.best ? "Your best yet!" : `Your best: ${daysText(s.best)}`;
}

// What adding a book did to the counter, if there's anything to say.
export function streakNote(got: Got, s: Streak, today: string) {
  if (today < STREAK_FROM || got.how === "had_it") return null;
  if (got.how === "bought") {
    if (!got.gotOn || got.gotOn < STREAK_FROM) return null;
    if (s.days === 0) return streakLine(s, today);
    return `You're at ${daysText(s.days)} without buying books. Your best is ${daysText(s.best)}.`;
  }
  return s.days > 0 ? `Your streak is safe: ${daysText(s.days)} without buying books.` : null;
}
