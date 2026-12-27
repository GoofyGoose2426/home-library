"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { undoCashOut, undoFinish, undoSpree, updateCashOut, updateSpree } from "@/app/spree-reading/actions";
import { AmountForm } from "@/components/amount-form";
import { audioLength, dayText, dollars, formatLabel, type Finish, type MoneyRound } from "@/lib/book-money";

const link = "min-h-9 text-accent underline-offset-4 hover:underline";

// The history: every round with its spree, cash-outs and finished books, each with
// Edit and Undo.
export function MoneyHistory({ rounds }: { rounds: MoneyRound[] }) {
  if (!rounds.length) {
    return <p className="mt-6 rounded-2xl bg-accent-soft px-4 py-3 text-sm">Nothing here yet. Finish a book and add it to start The End Fund.</p>;
  }
  return (
    <>
      {rounds.map((r) => (
        <section key={r.id} className="mt-6">
          <h2 className="font-serif text-xl font-semibold">{dollars(r.earnedCents)} earned</h2>
          <p className="text-sm text-muted">
            {dayText(r.startsOn)} to {dayText(r.endsOn)}
          </p>

          {r.spree && (
            <>
              <h3 className="mt-4 font-medium">Spree</h3>
              <ul className="mt-2 rounded-2xl border border-border bg-surface">
                <AmountRow
                  title={dayText(r.endsOn)}
                  detail={
                    r.spree.leftoverCents > 0
                      ? `${dollars(r.spree.leftoverCents)} left over, moved to your other savings`
                      : "Nothing left over"
                  }
                  cents={r.spree.spentCents}
                  suffix=" spent"
                  label="What did you spend on books?"
                  question="Take this spree back? The money and the shelf come back as they were."
                  onSave={(cents) => updateSpree(r.spree!.id, cents)}
                  onUndo={() => undoSpree(r.spree!.id)}
                />
              </ul>
            </>
          )}

          {r.cashOuts.length > 0 && (
            <>
              <h3 className="mt-4 flex items-baseline justify-between gap-3 font-medium">
                Cash taken out <span className="text-sm font-normal text-muted">{dollars(r.takenCents)}</span>
              </h3>
              <ul className="mt-2 divide-y divide-border rounded-2xl border border-border bg-surface">
                {r.cashOuts.map((c) => (
                  <AmountRow
                    key={c.id}
                    title={dayText(c.day)}
                    cents={c.amountCents}
                    label="How much did you take?"
                    question={
                      r.spree ? "Take this cash-out back?" : "Take this cash-out back? The money counts as due again."
                    }
                    onSave={(cents) => updateCashOut(c.id, cents)}
                    onUndo={() => undoCashOut(c.id)}
                  />
                ))}
              </ul>
            </>
          )}

          {r.finishes.length > 0 && (
            // Folded away once the spree is done, so past rounds stay short.
            <details open={!r.spree} className="group mt-4">
              <summary className="flex min-h-9 cursor-pointer list-none items-baseline justify-between gap-3 font-medium [&::-webkit-details-marker]:hidden">
                <span>
                  Finished books{" "}
                  <span aria-hidden className="inline-block text-sm text-accent transition-transform group-open:rotate-90">
                    ▸
                  </span>
                </span>
                <span className="text-sm font-normal text-muted">{r.finishes.length}</span>
              </summary>
              <ul className="mt-2 divide-y divide-border rounded-2xl border border-border bg-surface">
                {r.finishes.map((f) => (
                  <FinishRow key={f.id} finish={f} />
                ))}
              </ul>
            </details>
          )}
        </section>
      ))}
    </>
  );
}

type Saved = Promise<{ ok: true } | { ok: false; error: string }>;

// A cash-out or a spree: an amount she can edit or undo.
function AmountRow({
  title,
  detail,
  cents,
  suffix = "",
  label,
  question,
  onSave,
  onUndo,
}: {
  title: string;
  detail?: string;
  cents: number;
  suffix?: string;
  label: string;
  question: string;
  onSave: (cents: number) => Saved;
  onUndo: () => Saved;
}) {
  const [mode, setMode] = useState<"show" | "edit" | "undo">("show");
  return (
    <li className="px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">{title}</p>
          {detail && <p className="mt-0.5 text-sm text-muted">{detail}</p>}
        </div>
        <p className="shrink-0 font-medium">
          {dollars(cents)}
          {suffix}
        </p>
      </div>
      {mode === "show" && (
        <div className="mt-1 flex gap-4 text-sm">
          <button type="button" onClick={() => setMode("edit")} className={link}>
            Edit
          </button>
          <button type="button" onClick={() => setMode("undo")} className={link}>
            Undo
          </button>
        </div>
      )}
      {mode === "edit" && (
        <AmountForm
          label={label}
          cents={cents}
          saveLabel="Save"
          onCancel={() => setMode("show")}
          onSave={async (next) => {
            const res = await onSave(next);
            if (res.ok) setMode("show");
            return res;
          }}
        />
      )}
      {mode === "undo" && (
        <ConfirmUndo
          question={question}
          onUndo={onUndo}
          onKeep={() => setMode("show")}
        />
      )}
    </li>
  );
}

function ConfirmUndo({
  question,
  onUndo,
  onKeep,
}: {
  question: string;
  onUndo: () => Saved;
  onKeep: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  return (
    <div className="mt-2 rounded-2xl bg-accent-soft p-3 text-sm">
      <p>{question}</p>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            start(async () => {
              setError(null);
              try {
                const res = await onUndo();
                if (!res.ok) setError(res.error);
              } catch {
                setError("Couldn't undo that. Check your connection and try again.");
              }
            })
          }
          className="min-h-10 rounded-full bg-accent px-4 font-medium text-on-accent disabled:opacity-40"
        >
          {busy ? "Undoing…" : "Yes, undo"}
        </button>
        <button type="button" disabled={busy} onClick={onKeep} className="min-h-10 rounded-full border border-border bg-surface px-4">
          Keep it
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2">
          {error}
        </p>
      )}
    </div>
  );
}

function FinishRow({ finish: f }: { finish: Finish }) {
  const [asking, setAsking] = useState(false);
  return (
    <li className="px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {f.titleId ? (
            <Link href={`/books/${f.titleId}`} className="font-medium leading-snug underline-offset-4 hover:underline">
              {f.bookTitle}
            </Link>
          ) : (
            <p className="font-medium leading-snug">{f.bookTitle}</p>
          )}
          <p className="mt-0.5 text-sm text-muted">
            {dayText(f.finishedOn, false)} · {formatLabel(f.format)}{f.reread && " reread"} · {f.minutes ? audioLength(f.minutes) : `${f.pages?.toLocaleString("en-CA")} ${f.pages === 1 ? "page" : "pages"}`}
          </p>
        </div>
        <p className="shrink-0 text-right font-medium">
          {dollars(f.amountCents)}
          {f.bonusCents > 0 && <span className="block text-xs font-normal text-muted">{dollars(f.bonusCents)} long-book bonus</span>}
        </p>
      </div>
      {asking ? (
        <ConfirmUndo
          question="Take this out of Spree Reading? The book's status goes back to how it was before."
          onUndo={() => undoFinish(f.id, f.titleId)}
          onKeep={() => setAsking(false)}
        />
      ) : (
        <div className="mt-1 flex gap-4 text-sm">
          <Link href={`/spree-reading/finish?edit=${f.id}`} className="inline-flex min-h-9 items-center text-accent underline-offset-4 hover:underline">
            Edit
          </Link>
          <button type="button" onClick={() => setAsking(true)} className={link}>
            Undo
          </button>
        </div>
      )}
    </li>
  );
}
