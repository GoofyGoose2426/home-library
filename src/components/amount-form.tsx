"use client";

import { useState, useTransition, type ReactNode } from "react";
import { parseDollars } from "@/lib/book-money";

// One dollar amount to check and save: a cash-out, or what a spree cost.
export function AmountForm({
  label,
  cents,
  saveLabel,
  onSave,
  onCancel,
  note,
}: {
  label: string;
  // Filled in to start with; null leaves it empty.
  cents: number | null;
  saveLabel: string;
  onSave: (cents: number) => Promise<{ ok: true } | { ok: false; error: string }>;
  onCancel?: () => void;
  // What the amount typed so far would mean; null while it isn't an amount.
  note?: (cents: number | null) => ReactNode;
}) {
  const [text, setText] = useState(cents === null ? "" : cents % 100 ? (cents / 100).toFixed(2) : String(cents / 100));
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  return (
    <form
      noValidate
      className="mt-3"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        const amount = parseDollars(text);
        if (amount === null) return setError("Enter an amount, like 18 or 18.50. It can be 0.");
        start(async () => {
          try {
            const res = await onSave(amount);
            if (!res.ok) setError(res.error);
          } catch {
            setError("Couldn't save that. Check your connection and try again.");
          }
        });
      }}
    >
      <label className="block text-sm font-medium">
        {label}
        <span className="mt-1 flex max-w-48 items-center gap-2 rounded-xl border border-border bg-background px-3 focus-within:border-accent">
          <span aria-hidden className="text-muted">
            $
          </span>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            inputMode="decimal"
            autoComplete="off"
            maxLength={12}
            className="min-h-11 w-full bg-transparent text-base font-normal outline-none"
          />
        </span>
      </label>
      {note && <div aria-live="polite">{note(parseDollars(text))}</div>}
      <div className="mt-3 flex gap-2">
        <button type="submit" disabled={busy} className="min-h-11 rounded-full bg-accent px-5 text-sm font-medium text-on-accent disabled:opacity-40">
          {busy ? "Saving…" : saveLabel}
        </button>
        {onCancel && (
          <button type="button" disabled={busy} onClick={onCancel} className="min-h-11 rounded-full border border-border bg-surface px-5 text-sm">
            Cancel
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm">
          {error}
        </p>
      )}
    </form>
  );
}
