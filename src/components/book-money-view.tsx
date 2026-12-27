"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { addCashOut, addSpree, setEstimate } from "@/app/spree-reading/actions";
import { AmountForm } from "@/components/amount-form";
import {
  SPINES,
  dayText,
  daysBetween,
  dollars,
  formatLabel,
  isDigital,
  leftoverCents,
  parseDollars,
  spineOf,
  type BookMoney,
  type CashReminder,
  type FinishFormat,
  type PendingSpree,
  type ShelfSpine,
} from "@/lib/book-money";
import { daysText, streakLine } from "@/lib/got-how";

// The Spree Reading screen (docs/spree-reading-plan.md): days to the spree, the
// ribbon bookmark, cash, and the shelf. The estimate is a guide, so nothing
// here ever says she's behind.
export function BookMoneyView({ money: m }: { money: BookMoney }) {
  const days = daysBetween(m.today, m.endsOn);
  const spree = dayText(m.endsOn, false);
  // What happened to the cash-out or spree she just entered.
  const [note, setNote] = useState<string | null>(null);
  const waiting = m.reminders.some((r) => r.spreeDay === m.endsOn);
  return (
    <>
      <p className="mt-1 text-muted">
        {days <= 0 ? "It's spree day!" : `${days} ${days === 1 ? "day" : "days"} to your ${spree} spree`}
      </p>

      {m.reminders.map((r) => (
        <CashCard key={r.day} reminder={r} today={m.today} onSaved={setNote} />
      ))}
      {m.sprees.map((s) => (
        <SpreeCard key={s.roundId} spree={s} today={m.today} onSaved={setNote} />
      ))}
      {note && (
        <p role="status" className="mt-4 rounded-2xl bg-accent-soft px-4 py-3 text-sm">
          {note}{" "}
          <Link href="/spree-reading/history" className="text-accent underline underline-offset-4">
            Fix it
          </Link>
        </p>
      )}

      <section aria-label="The End Fund" className="mt-4 grid grid-cols-[auto_auto] justify-center gap-x-5 gap-y-4 rounded-3xl border border-border bg-surface p-4 pt-5.5 [--day:clamp(9rem,48vw,13rem)] sm:grid-cols-[auto_1fr_auto] sm:gap-x-6 sm:p-6">
        {/* Side by side when there's room: the bookmark, its money, then the
            calendar at the right. On a phone the money goes underneath. */}
        <Bookmark earned={m.earnedCents} estimate={m.estimateCents} />
        <div className="order-last col-span-2 min-w-0 sm:order-none sm:col-span-1">
          <p className="font-medium text-spree">The End Fund</p>
          <p className="font-serif text-5xl font-semibold leading-tight">{dollars(m.earnedCents)}</p>
          <Estimate key={m.estimateCents} cents={m.estimateCents} startsOn={m.startsOn} />
          <p className="mt-4 text-sm">{dollars(m.takenCents)} in cash so far</p>
          <p className="mt-2 inline-block rounded-2xl bg-accent-soft px-3 py-1.5 text-sm">
            {waiting
              ? `${dollars(m.dueCents)} due now`
              : m.nextCashDay
                ? `${dollars(m.dueCents)} due ${dayText(m.nextCashDay, false)}`
                : m.dueCents
                  ? `${dollars(m.dueCents)} not taken out`
                  : "All taken out"}
          </p>
          <p className="mt-4 text-sm">
            <strong className="text-base">{m.leftToRead}</strong> left to read
            {!!m.leftChange && `, ${m.leftChange < 0 ? "down" : "up"} ${Math.abs(m.leftChange)} this round`}
          </p>
        </div>
        <div className="w-(--day)">
          <DayPage days={m.streak.days} />
          <p className="mt-3 text-center text-sm text-muted">{streakLine(m.streak, m.today)}</p>
        </div>
      </section>

      <Shelf spines={m.shelf} />
      {/* Stays in reach at the bottom of the screen while a long shelf scrolls. */}
      <Link
        href="/spree-reading/finish"
        className="sticky bottom-[calc(1rem+env(safe-area-inset-bottom))] z-10 mt-4 flex min-h-13 items-center justify-center rounded-full bg-accent px-6 text-lg font-medium text-on-accent shadow-lg"
      >
        I finished a book
      </Link>
      <Link
        href="/spree-reading/history"
        className="mt-2 flex min-h-11 items-center justify-center text-sm text-accent underline-offset-4 hover:underline"
      >
        History: see or fix books, cash-outs and sprees
      </Link>
      {m.stillPossibleCents > 0 && (
        <p className="mt-2 text-center text-sm text-muted">
          The unread books you own could add up to {dollars(m.stillPossibleCents)} more.
        </p>
      )}
    </>
  );
}

// On a cash-out day, and after it until she enters what she took.
function CashCard({ reminder: r, today, onSaved }: { reminder: CashReminder; today: string; onSaved: (note: string) => void }) {
  const day = dayText(r.day, false);
  const isSpree = r.day === r.spreeDay;
  return (
    <section aria-label={`${day} cash-out`} className="mt-4 rounded-3xl border-2 border-accent bg-surface p-4 sm:p-6">
      <h2 className="font-serif text-xl font-semibold">{r.day === today ? "It's cash-out day!" : `Your ${day} cash-out`}</h2>
      <p className="mt-1 text-sm">
        Take out <strong>{dollars(r.dueCents)}</strong>
        {isSpree ? " for your spree" : ""}, then enter what you actually took.
        {r.nextDay && ` Anything you leave carries over to ${dayText(r.nextDay, false)}.`}
      </p>
      <AmountForm
        label="How much did you take?"
        cents={r.dueCents}
        saveLabel="Save"
        onSave={async (cents) => {
          const res = await addCashOut(r.day, cents);
          if (res.ok) {
            const left = r.dueCents - cents;
            onSaved(
              `${dollars(cents)} taken out for ${day}.` +
                (left > 0
                  ? r.nextDay
                    ? ` ${dollars(left)} carries over to ${dayText(r.nextDay, false)}.`
                    : ` That leaves ${dollars(left)} not taken out.`
                  : left < 0 && r.nextDay
                    ? ` The extra ${dollars(-left)} comes off your next cash-out.`
                    : ""),
            );
          }
          return res;
        }}
      />
    </section>
  );
}

// From spree day until she enters what she spent.
function SpreeCard({
  spree: s,
  today,
  onSaved,
}: {
  spree: PendingSpree;
  today: string;
  onSaved: (note: string) => void;
}) {
  const day = dayText(s.day, false);
  const isToday = s.day === today;
  return (
    <section aria-label={`${day} spree`} className="mt-4 rounded-3xl border-2 border-accent bg-surface p-4 sm:p-6">
      <h2 className="font-serif text-2xl font-semibold">{isToday ? "It's spree day!" : `Your ${day} spree`}</h2>
      <p className="mt-1">
        You finished {s.finishes} {s.finishes === 1 ? "book" : "books"} and earned <strong>{dollars(s.earnedCents)}</strong>.
        {isToday && " Time to go book shopping."}
      </p>
      <AmountForm
        label="What did you spend on books?"
        cents={null}
        saveLabel={isToday ? "Start a fresh bookmark" : "Save"}
        note={(cents) =>
          cents !== null && (
            <p className="mt-3 rounded-2xl bg-accent-soft px-4 py-3 text-sm">
              <strong className="block text-lg">{dollars(leftoverCents(s.earnedCents, cents))} left over</strong>
              {leftoverCents(s.earnedCents, cents) > 0 ? "Moves to your other savings" : "You used all of The End Fund"}
            </p>
          )
        }
        onSave={async (cents) => {
          const res = await addSpree(s.roundId, cents);
          if (res.ok) {
            const left = leftoverCents(s.earnedCents, cents);
            onSaved(`${dollars(cents)} spent on your ${day} spree.` + (left > 0 ? ` ${dollars(left)} moves to your other savings.` : ""));
          }
          return res;
        }}
      />
      {isToday && <p className="mt-3 text-sm text-muted">The End Fund starts again at $0, with a fresh shelf. This round stays in your history.</p>}
    </section>
  );
}

// The bookmark: a card with rounded corners, and a teal ribbon through its
// hole. A picture hides in the fill: a pile of books, then her line about them.
const TOP = 40;
const BOTTOM = 254;
const CARD = { x: 2, y: TOP, width: 100, height: BOTTOM - TOP, rx: 13 };
const LINES = ["It's not", "hoarding", "if it's", "books"];
// Bottom book first: how far in it starts, its width, and its colour.
const PILE: [number, number, string][] = [
  [12, 80, "var(--spree)"],
  [17, 72, "var(--accent-soft)"],
  [11, 74, "var(--spine-paperback)"],
  [20, 66, "var(--spine-audiobook)"],
  [15, 70, "var(--surface)"],
  [22, 60, "var(--spree)"],
  [18, 62, "var(--spine-paperback)"],
];
const THICK = 12;

// Fills from the bottom toward the estimate, and stays full once she's past it.
function Bookmark({ earned, estimate }: { earned: number; estimate: number }) {
  const id = useId();
  const share = Math.min(1, Math.max(0, earned / estimate));
  const y = BOTTOM - share * (BOTTOM - TOP);
  const pileTop = BOTTOM - 8 - PILE.length * THICK;
  return (
    <svg
      viewBox="0 0 104 256"
      role="img"
      aria-label={`Bookmark: ${dollars(earned)} earned, filling toward an estimated ${dollars(estimate)}`}
      className="h-(--day) shrink-0"
    >
      <defs>
        <clipPath id={`${id}-card`}>
          <rect {...CARD} />
        </clipPath>
        <clipPath id={`${id}-full`}>
          <rect x="0" y={y} width="104" height={BOTTOM - y} />
        </clipPath>
      </defs>
      <rect {...CARD} fill="var(--accent-soft)" />
      <path d="M94 93.5H102M94 147H102M94 200.5H102" stroke="var(--muted)" strokeWidth="1.5" />
      <g clipPath={`url(#${id}-card)`}>
        <g clipPath={`url(#${id}-full)`}>
          <rect x="0" y={TOP} width="104" height={BOTTOM - TOP} fill="var(--accent)" />
          <path d="M94 93.5H102M94 147H102M94 200.5H102" stroke="var(--on-accent)" strokeWidth="1.5" />
          <g stroke="var(--on-accent)" strokeWidth="1.5">
            {PILE.map(([x, width, fill], i) => {
              const top = BOTTOM - 8 - (i + 1) * THICK;
              return (
                <g key={i}>
                  <rect x={x} y={top} width={width} height={THICK} rx="2" fill={fill} />
                  <path d={`M${x + 7} ${top}v${THICK}M${x + width - 7} ${top}v${THICK}`} strokeWidth="1" />
                </g>
              );
            })}
            {/* A cup of tea on top. */}
            <path d={`M41 ${pileTop - 14}h18v8a6 6 0 0 1-6 6h-6a6 6 0 0 1-6-6zM59 ${pileTop - 11}h3a3 3 0 0 1 0 7h-3`} fill="var(--surface)" />
          </g>
          <text textAnchor="middle" fill="var(--on-accent)" className="font-serif font-semibold" fontSize="16.5">
            {LINES.map((line, i) => (
              <tspan key={line} x="52" y={83 + i * 17}>
                {line}
              </tspan>
            ))}
          </text>
        </g>
      </g>
      <circle cx="52" cy="55" r="8" fill="var(--surface)" />
      {/* The ribbon, up through the hole and over, with a chevron cut in its end. */}
      <path d="M46 56C44 28 56 9 86 0.5L82 9.5L92 14C71 20 59 33 58 56A6 6 0 0 1 46 56Z" fill="var(--spree)" />
    </svg>
  );
}

// Days without buying books, as a square page from a page-a-day calendar, as
// tall as the bookmark beside it. Everything on it scales with the square, and
// a longer number is set smaller so it always fits.
function DayPage({ days }: { days: number }) {
  const digits = String(days).length;
  const size = digits <= 2 ? 56 : digits === 3 ? 46 : 35;
  return (
    <div role="img" aria-label={`${daysText(days)} without buying books`} className="relative size-(--day) shrink-0 text-center [container-type:inline-size]">
      {/* The binding rings. */}
      <div aria-hidden className="absolute inset-x-[14%] -top-1.5 z-10 flex justify-between">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="h-[9cqw] w-[4cqw] rounded-full border border-surface bg-muted" />
        ))}
      </div>
      <div className="relative flex h-full flex-col overflow-hidden rounded-2xl border-2 border-spree bg-background">
        <p className="bg-spree pb-[2cqw] pt-[6cqw] text-[7cqw] font-semibold uppercase leading-tight tracking-widest text-on-spree">
          {days === 1 ? "Day" : "Days"}
        </p>
        <p className="flex min-h-0 flex-1 items-center justify-center font-serif font-semibold leading-none" style={{ fontSize: `${size}cqw` }}>
          {days}
        </p>
        <p className="pb-[5cqw] text-[7.5cqw] font-medium leading-tight">
          without
          <br />
          buying books
        </p>
        {/* The next page, peeking out at the corner. */}
        <span aria-hidden className="absolute bottom-0 right-0 size-[11cqw] bg-[linear-gradient(135deg,var(--spree)_50%,var(--surface)_50%)]" />
      </div>
    </div>
  );
}

function Estimate({ cents, startsOn }: { cents: number; startsOn: string }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(String(cents / 100));
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();

  if (!editing) {
    return (
      <p className="font-medium">
        of about {dollars(cents)}{" "}
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label="Change the estimate"
          className="min-h-9 px-1 text-sm font-normal text-accent underline-offset-4 hover:underline"
        >
          Change
        </button>
      </p>
    );
  }
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        const next = parseDollars(text);
        if (next === null || next < 100) return setError("Enter an amount, like 300.");
        if (next === cents) return setEditing(false);
        start(async () => {
          try {
            const res = await setEstimate(startsOn, next);
            if (res.ok) setEditing(false);
            else setError(res.error);
          } catch {
            setError("Couldn't save that. Check your connection and try again.");
          }
        });
      }}
    >
      <label className="block text-sm">
        Estimate for this spree
        <input
          value={text}
          autoFocus
          inputMode="decimal"
          autoComplete="off"
          maxLength={10}
          onChange={(e) => setText(e.target.value)}
          className="mt-1 block w-full max-w-36 rounded-xl border border-border bg-background px-3 py-2 text-base"
        />
      </label>
      <p className="mt-1 text-xs text-muted">Just a guide for the bookmark.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className="min-h-10 rounded-full bg-accent px-4 text-sm font-medium text-on-accent disabled:opacity-40">
          {busy ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setText(String(cents / 100));
            setError(null);
            setEditing(false);
          }}
          className="min-h-10 rounded-full border border-border px-4 text-sm"
        >
          Cancel
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm">
          {error}
        </p>
      )}
    </form>
  );
}

// One book: an outline until she finishes it, then filled in.
function Spine({ format, thick = false, filled }: { format: FinishFormat; thick?: boolean; filled: boolean }) {
  const s = spineOf(format);
  const w = s.width + (thick ? 4 : 0);
  return (
    <svg aria-hidden width={w} height={s.height} viewBox={`0 0 ${w} ${s.height}`} className="block shrink-0">
      <path
        d={`M0.75 ${s.height}V3.75a3 3 0 0 1 3-3h${w - 7.5}a3 3 0 0 1 3 3V${s.height}`}
        fill={filled ? s.color : "none"}
        stroke={filled ? s.color : "var(--muted)"}
        strokeWidth="1.5"
      />
    </svg>
  );
}

// A version that didn't count says which one did.
const spineNote = ({ finish: f, counted }: ShelfSpine) =>
  !f
    ? "still to read"
    : `finished ${dayText(f.finishedOn, false)} · ${counted ? dollars(f.amountCents) : `counted as the ${formatLabel(f.format).toLowerCase()}`}`;

// Rows of books, each on a 5px board with a gap below. The boards are one
// repeating background, so rows can wrap at any width.
const BOARD = 5;
const GAP = 9;

function Rows({ label, spines, picked, onPick }: { label: string; spines: ShelfSpine[]; picked: string | null; onPick: (key: string | null) => void }) {
  const row = Math.max(38, ...spines.map((s) => spineOf(s.format).height)) + 6 + BOARD + GAP;
  const boards = `repeating-linear-gradient(to bottom, transparent 0 ${row - BOARD - GAP}px, var(--shelf) ${row - BOARD - GAP}px ${row - GAP}px, transparent ${row - GAP}px ${row}px)`;
  return (
    <ul aria-label={label} className="flex flex-wrap px-1" style={{ backgroundImage: boards, minHeight: row }}>
      {spines.map((s) => (
        <li key={s.key}>
          <button
            type="button"
            // Unread books are skipped by the Tab key: there are hundreds.
            tabIndex={s.finish ? 0 : -1}
            aria-pressed={picked === s.key}
            aria-label={`${s.title}, ${formatLabel(s.format)}, ${spineNote(s)}`}
            title={s.title}
            onClick={() => onPick(picked === s.key ? null : s.key)}
            className="flex items-end px-px"
            style={{ height: row, paddingBottom: BOARD + GAP }}
          >
            <span className={`transition-transform motion-reduce:transition-none ${picked === s.key ? "-translate-y-1.5" : ""}`}>
              <Spine format={s.format} thick={s.long} filled={!!s.finish} />
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

const earnedOn = (spines: ShelfSpine[]) => spines.reduce((sum, s) => sum + (s.finish && s.counted ? s.finish.amountCents : 0), 0);

function ShelfHeading({ name, spines }: { name: string; spines: ShelfSpine[] }) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
      <h3 className="font-medium">{name}</h3>
      <p className="text-muted">
        {spines.filter((s) => s.finish).length} of {spines.length} · <strong className="text-foreground">{dollars(earnedOn(spines))}</strong>
      </p>
    </div>
  );
}

function Shelf({ spines }: { spines: ShelfSpine[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const shown = spines.find((s) => s.key === picked);
  const print = spines.filter((s) => !isDigital(s.format));
  const ebooks = spines.filter((s) => s.format === "ebook");
  const audiobooks = spines.filter((s) => s.format === "audiobook");
  // Books, not spines: a book in two formats is one book.
  const finished = new Set(spines.flatMap((s) => (s.finish ? [s.finish.id] : []))).size;
  const toRead = new Set(spines.flatMap((s) => (s.finish ? [] : [s.bookId]))).size;
  return (
    <section aria-labelledby="shelf" className="mt-4 rounded-3xl border border-border bg-surface p-4 sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="shelf" className="font-serif text-xl font-semibold">
          Your shelf
        </h2>
        <p className="text-sm text-muted">
          {finished} finished, {toRead} to read
        </p>
      </div>

      {/* Above the books and always in view: the shelf is longer than a phone. */}
      <p aria-live="polite" className="sticky top-0 z-20 -mx-1 flex min-h-12 items-center bg-surface px-1 py-1 text-sm">
        {shown ? (
          <span>
            {shown.bookId ? (
              <Link href={`/books/${shown.bookId}`} className="font-semibold underline decoration-border underline-offset-4">
                {shown.title}
              </Link>
            ) : (
              <strong>{shown.title}</strong>
            )}
            <span className="text-muted">
              {shown.author && ` by ${shown.author}`} · {formatLabel(shown.format)} ·{" "}
              {spineNote(shown)}
            </span>
          </span>
        ) : (
          <span className="text-muted">Every book you finish gets coloured in. Tap one to see what it is.</span>
        )}
      </p>

      <div className="mt-2">
        <ShelfHeading name="Print" spines={print} />
        <Rows label="Print books" spines={print} picked={picked} onPick={setPicked} />
        <ul aria-label="Earned from each kind of print book" className="mt-1 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {SPINES.filter((s) => !isDigital(s.formats[0])).map((s) => (
            <li key={s.key} className="flex items-center gap-2">
              <span aria-hidden className="w-2.5 rounded-t-[3px]" style={{ height: s.height / 2.4, backgroundColor: s.color }} />
              {s.label} <strong>{dollars(earnedOn(print.filter((x) => spineOf(x.format).key === s.key)))}</strong>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-8 grid items-end gap-8 sm:grid-cols-[1fr_15rem] sm:gap-6">
        <div>
          <ShelfHeading name="Ebooks" spines={ebooks} />
          {/* An ereader, with its shelf on the screen. */}
          <div className="rounded-3xl border-2 border-muted px-4 pt-4">
            <div className="rounded-md border border-border bg-background px-2 pb-1 pt-3">
              <Rows label="Ebooks" spines={ebooks} picked={picked} onPick={setPicked} />
            </div>
            <span aria-hidden className="mx-auto my-3 block size-5 rounded-full border-2 border-muted" />
          </div>
        </div>
        <div>
          <ShelfHeading name="Audiobooks" spines={audiobooks} />
          {/* A phone wearing headphones, with its shelf on the screen. */}
          <div className="relative mx-auto w-60 px-4 pt-9">
            <span aria-hidden className="absolute inset-x-1.5 top-0 h-40 rounded-t-full border-[6px] border-b-0 border-spine-audiobook" />
            <span aria-hidden className="absolute left-0 top-32 z-10 h-20 w-6 rounded-full bg-spine-audiobook" />
            <span aria-hidden className="absolute right-0 top-32 z-10 h-20 w-6 rounded-full bg-spine-audiobook" />
            <div className="relative rounded-[2rem] border-2 border-muted bg-surface px-3 pb-3">
              <span aria-hidden className="mx-auto my-3 block h-1.5 w-12 rounded-full bg-muted" />
              <div className="rounded-xl border border-border bg-background px-2 pb-1 pt-3">
                <Rows label="Audiobooks" spines={audiobooks} picked={picked} onPick={setPicked} />
              </div>
              <span aria-hidden className="mx-auto mt-3 block h-1 w-16 rounded-full bg-muted" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
