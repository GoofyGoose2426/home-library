"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { addCashOut, addSpree, setEstimate } from "@/app/book-money/actions";
import { AmountForm } from "@/components/amount-form";
import {
  SPINES,
  dayText,
  daysBetween,
  dollars,
  formatLabel,
  leftoverCents,
  parseDollars,
  spineOf,
  type BookMoney,
  type CashReminder,
  type Finish,
  type PendingSpree,
} from "@/lib/book-money";

// The Book money screen (docs/book-money-plan.md): days to the spree, the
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
          <Link href="/book-money/history" className="text-accent underline underline-offset-4">
            Fix it
          </Link>
        </p>
      )}

      <section aria-label="Your spree fund" className="mt-4 flex items-center gap-5 rounded-3xl border border-border bg-surface p-4 sm:gap-8 sm:p-6">
        <Bookmark earned={m.earnedCents} estimate={m.estimateCents} />
        <div className="min-w-0">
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
        </div>
      </section>

      <Shelf finishes={m.finishes} />
      {m.today < m.startsOn && (
        <p className="mt-3 text-center text-sm text-muted">Books you finish from {dayText(m.startsOn, false)} go on this shelf.</p>
      )}

      {/* Stays in reach at the bottom of the screen while a long shelf scrolls. */}
      <Link
        href="/book-money/finish"
        className="sticky bottom-[calc(1rem+env(safe-area-inset-bottom))] z-10 mt-4 flex min-h-13 items-center justify-center rounded-full bg-accent px-6 text-lg font-medium text-on-accent shadow-lg"
      >
        I finished a book
      </Link>
      <Link
        href="/book-money/history"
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
              {leftoverCents(s.earnedCents, cents) > 0 ? "Moves to your other savings" : "You used the whole fund"}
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
      {isToday && <p className="mt-3 text-sm text-muted">Your next fund starts at $0, with an empty shelf. This one stays in your history.</p>}
    </section>
  );
}

const RIBBON = "M20 24H92A12 12 0 0 1 104 36V258L56 226L8 258V36A12 12 0 0 1 20 24Z";
const BOOK = "M56 160C48 153 38 152 28 154V186C38 184 48 185 56 192C64 185 74 184 84 186V154C74 152 64 153 56 160V192";
const TOP = 24;
const BOTTOM = 258;

// A ribbon that fills from the bottom toward the estimate, and stays full
// once she's past it.
function Bookmark({ earned, estimate }: { earned: number; estimate: number }) {
  const id = useId();
  const share = Math.min(1, Math.max(0, earned / estimate));
  const y = BOTTOM - share * (BOTTOM - TOP);
  return (
    <svg
      viewBox="0 0 112 262"
      role="img"
      aria-label={`Bookmark: ${dollars(earned)} earned, filling toward an estimated ${dollars(estimate)}`}
      className="h-56 w-24 shrink-0"
    >
      <defs>
        <clipPath id={`${id}-ribbon`}>
          <path d={RIBBON} />
        </clipPath>
        <clipPath id={`${id}-full`}>
          <rect x="0" y={y} width="112" height={BOTTOM - y} />
        </clipPath>
        <clipPath id={`${id}-empty`}>
          <rect x="0" y="0" width="112" height={y} />
        </clipPath>
      </defs>
      <path d="M56 42C56 18 76 8 98 6" fill="none" stroke="var(--muted)" strokeWidth="5" strokeLinecap="round" />
      <path d={RIBBON} fill="var(--accent-soft)" />
      <g clipPath={`url(#${id}-ribbon)`}>
        <rect x="0" y={y} width="112" height={BOTTOM - y} fill="var(--accent)" />
      </g>
      {/* The quarter marks and the little book change colour where the fill reaches them. */}
      {(["empty", "full"] as const).map((part) => (
        <g key={part} clipPath={`url(#${id}-${part})`} fill="none" stroke={part === "full" ? "var(--on-accent)" : "var(--muted)"}>
          <path d="M90 82H104M90 141H104M90 199H104" strokeWidth="2" />
          <path d={BOOK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
        </g>
      ))}
      <circle cx="56" cy="43" r="6" fill="var(--surface)" />
    </svg>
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

// Each shelf row is this tall: books, a 7px board, then a gap. The boards are
// one repeating background, so rows can wrap at any width.
const ROW = 118;
const BOARD = 7;
const GAP = 12;
const boards = `repeating-linear-gradient(to bottom, transparent 0 ${ROW - BOARD - GAP}px, var(--shelf) ${ROW - BOARD - GAP}px ${ROW - GAP}px, transparent ${ROW - GAP}px ${ROW}px)`;
const BLANKS = [76, 92, 62, 76, 62];

function Shelf({ finishes }: { finishes: Finish[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const shown = finishes.find((f) => f.id === picked);
  return (
    <section aria-labelledby="shelf" className="mt-4 rounded-3xl border border-border bg-surface p-4 sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="shelf" className="font-serif text-xl font-semibold">
          Your shelf
        </h2>
        <p className="text-sm text-muted">{finishes.length} finished</p>
      </div>

      <ul className="mt-3 flex flex-wrap px-2" style={{ backgroundImage: boards }}>
        {finishes.map((f) => {
          const s = spineOf(f.format);
          return (
            <li key={f.id}>
              <button
                type="button"
                aria-pressed={picked === f.id}
                aria-label={`${f.bookTitle}, ${formatLabel(f.format)}, ${dollars(f.amountCents)}`}
                title={f.bookTitle}
                onClick={() => setPicked(picked === f.id ? null : f.id)}
                className="flex items-end px-[1.5px]"
                style={{ height: ROW, paddingBottom: BOARD + GAP }}
              >
                <span
                  className={`block rounded-t-[5px] transition-transform motion-reduce:transition-none ${picked === f.id ? "-translate-y-1.5" : ""}`}
                  style={{ width: f.pages > 500 ? 27 : 18, height: s.height, backgroundColor: s.color }}
                />
              </button>
            </li>
          );
        })}
        {BLANKS.map((height, i) => (
          <li key={`blank-${i}`} aria-hidden className="flex items-end px-[1.5px]" style={{ height: ROW, paddingBottom: BOARD + GAP }}>
            <span className="block w-[18px] rounded-t-[5px] border-2 border-b-0 border-muted opacity-60" style={{ height }} />
          </li>
        ))}
      </ul>

      <p aria-live="polite" className="min-h-10 text-sm">
        {shown ? (
          <>
            <strong>{shown.bookTitle}</strong>
            <span className="text-muted">
              {" "}
              · {dayText(shown.finishedOn, false)} · {formatLabel(shown.format)} · {dollars(shown.amountCents)}
            </span>
          </>
        ) : (
          <span className="text-muted">{finishes.length ? "Tap a spine to see which book it is." : "The first book you finish goes here."}</span>
        )}
      </p>

      <ul aria-label="Earned from each format" className="mt-2 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
        {SPINES.map((s) => (
          <li key={s.key} className="flex items-center gap-2">
            <span aria-hidden className="h-4.5 w-3 shrink-0 rounded-[3px]" style={{ backgroundColor: s.color }} />
            <span className="flex-1">{s.label}</span>
            <strong>{dollars(finishes.filter((f) => spineOf(f.format).key === s.key).reduce((sum, f) => sum + f.amountCents, 0))}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}
