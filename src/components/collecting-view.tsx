"use client";

import { useState, useTransition } from "react";
import { removeCollecting, saveCollecting, type CollectingInput } from "@/app/wishlist/actions";
import { useViewMode } from "@/components/view-mode";
import type { CopyFormat } from "@/lib/library";
import { WISH_FORMATS, collectingTitle, formatsText, sortCollecting, type Collecting } from "@/lib/wishlist";

// "I'm collecting": authors and series Alexandra wants more of. She adds and
// edits them here; guests see the same list, read only.

const box = "mt-1 block w-full rounded-xl border border-border bg-background px-3 py-2 text-base";

export function CollectingView({ goals }: { goals: Collecting[] }) {
  const { readOnly } = useViewMode();
  const [adding, setAdding] = useState(false);
  const sorted = sortCollecting(goals);
  if (readOnly && !goals.length) return null;
  return (
    <div className="mt-3">
      {sorted.length > 0 ? (
        <ul className="space-y-2">
          {sorted.map((g) => (
            <li key={g.id}>
              <GoalCard goal={g} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">Nothing yet. Add an author or series you&apos;re collecting, with the format you want.</p>
      )}
      {!readOnly &&
        (adding ? (
          <GoalForm goal={null} onDone={() => setAdding(false)} />
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="mt-3 inline-flex min-h-10 items-center rounded-full border border-accent px-4 text-sm font-medium text-accent"
          >
            + Add an author or series
          </button>
        ))}
    </div>
  );
}

export function GoalCard({ goal: g }: { goal: Collecting }) {
  const { readOnly } = useViewMode();
  const [editing, setEditing] = useState(false);
  if (editing) return <GoalForm goal={g} onDone={() => setEditing(false)} />;
  return (
    <article className="rounded-2xl border border-border bg-surface p-3">
      <h3 className="font-medium leading-snug">{collectingTitle(g)}</h3>
      <p className="mt-1 text-sm">
        <strong>{readOnly ? "Wanted in: " : "In: "}</strong>
        {formatsText(g.formats)}
        {g.editionNote && <span className="text-muted"> · {g.editionNote}</span>}
      </p>
      {g.note && <p className="mt-2 whitespace-pre-line rounded-xl bg-background px-3 py-2 text-sm">{g.note}</p>}
      {!readOnly && (
        <div className="mt-2 flex gap-2 text-sm">
          <button type="button" onClick={() => setEditing(true)} className="min-h-9 rounded-full border border-border px-4">
            Edit
          </button>
        </div>
      )}
    </article>
  );
}

function GoalForm({ goal, onDone }: { goal: Collecting | null; onDone: () => void }) {
  const [v, setV] = useState<CollectingInput>({
    kind: goal?.kind ?? "author",
    name: goal?.name ?? "",
    author: goal?.author ?? "",
    formats: goal?.formats ?? [],
    editionNote: goal?.editionNote ?? "",
    note: goal?.note ?? "",
  });
  const [busy, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const set = <K extends keyof CollectingInput>(k: K, value: CollectingInput[K]) => setV((x) => ({ ...x, [k]: value }));
  const run = (work: () => Promise<{ ok: boolean; error?: string }>) => {
    setMessage(null);
    start(async () => {
      const r = await work();
      if (r.ok) onDone();
      else setMessage(r.error ?? "Couldn't save that.");
    });
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveCollecting(goal?.id ?? null, v));
      }}
      className="mt-2 space-y-3 rounded-2xl border border-accent bg-surface p-3"
    >
      <div role="radiogroup" aria-label="Author or series" className="flex gap-2">
        {(["author", "series"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={v.kind === k}
            onClick={() => set("kind", k)}
            className={`min-h-10 rounded-full border px-4 text-sm ${v.kind === k ? "border-accent bg-accent text-on-accent" : "border-border bg-background"}`}
          >
            {k === "author" ? "An author" : "A series"}
          </button>
        ))}
      </div>
      <label className="block text-sm font-medium">
        {v.kind === "author" ? "Author" : "Series"}
        <input value={v.name} onChange={(e) => set("name", e.target.value)} className={box} placeholder={v.kind === "author" ? "Freya Marske" : "Kate Daniels"} />
      </label>
      {v.kind === "series" && (
        <label className="block text-sm font-medium">
          By (optional)
          <input value={v.author} onChange={(e) => set("author", e.target.value)} className={box} placeholder="Ilona Andrews" />
        </label>
      )}
      <div>
        <p className="text-sm font-medium">Format</p>
        <p className="text-xs text-muted">Pick any that would do. Pick none for any format.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {WISH_FORMATS.map(([f, label]) => {
            const on = v.formats.includes(f);
            return (
              <button
                key={f}
                type="button"
                aria-pressed={on}
                onClick={() => set("formats", on ? v.formats.filter((x) => x !== f) : [...v.formats, f as CopyFormat])}
                className={`min-h-10 rounded-full border px-3 text-sm ${on ? "border-accent bg-accent text-on-accent" : "border-border bg-background"}`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
      <label className="block text-sm font-medium">
        Edition (optional)
        <input value={v.editionNote} onChange={(e) => set("editionNote", e.target.value)} className={box} placeholder="Original covers, not the re-release" />
      </label>
      <label className="block text-sm font-medium">
        Note for gift-givers (optional)
        <textarea rows={2} value={v.note} onChange={(e) => set("note", e.target.value)} className={box} />
      </label>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <button type="submit" disabled={busy} className="min-h-10 rounded-full bg-accent px-4 font-medium text-on-accent disabled:opacity-40">
          {busy ? "Saving…" : "Save"}
        </button>
        <button type="button" onClick={onDone} className="min-h-10 px-2 text-muted underline-offset-4 hover:underline">
          Cancel
        </button>
        {goal &&
          (confirm ? (
            <span>
              Remove it?{" "}
              <button type="button" disabled={busy} onClick={() => run(() => removeCollecting(goal.id))} className="font-medium text-accent underline-offset-4 hover:underline">
                Yes, remove
              </button>
            </span>
          ) : (
            <button type="button" onClick={() => setConfirm(true)} className="ml-auto min-h-10 px-2 text-muted underline-offset-4 hover:underline">
              Remove
            </button>
          ))}
      </div>
      {message && (
        <p role="alert" className="text-xs text-accent">
          {message}
        </p>
      )}
    </form>
  );
}
