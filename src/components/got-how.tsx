"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { setCopyGot } from "@/app/edit-actions";
import { dayText } from "@/lib/book-money";
import { GOT_LABEL, type Got, type GotHow } from "@/lib/got-how";

// How and when she got a copy. Private to her login: never on the view-only link.
export function GotFields({
  how,
  gotOn,
  librofm,
  today,
  onHow,
  onDate,
}: {
  how: GotHow | null;
  gotOn: string;
  // Credits only buy Libro.fm books.
  librofm: boolean;
  today: string;
  onHow: (how: GotHow) => void;
  onDate: (day: string) => void;
}) {
  const id = useId();
  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-labelledby={id}>
        <p id={id} className="mb-1.5 text-sm">
          How did you get it?
        </p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(GOT_LABEL) as GotHow[])
            .filter((h) => librofm || h !== "librofm_credit")
            .map((h) => (
              <button
                key={h}
                type="button"
                role="radio"
                aria-checked={how === h}
                onClick={() => onHow(h)}
                className={`min-h-11 rounded-full border px-4 text-sm ${how === h ? "border-accent bg-accent text-on-accent" : "border-border bg-background"}`}
              >
                {GOT_LABEL[h]}
              </button>
            ))}
        </div>
      </div>
      {how && how !== "had_it" && (
        <label className="block text-sm">
          When did you get it?
          <input
            type="date"
            value={gotOn}
            min="1900-01-01"
            max={today}
            required
            onChange={(e) => onDate(e.target.value)}
            className="mt-1 block w-full rounded-xl border border-border bg-background px-3 py-2 text-base"
          />
        </label>
      )}
    </div>
  );
}

// On the book page: what she answered, and a way to add or correct it.
export function CopyGot({ copyId, got, librofm, today }: { copyId: string; got: Got | null; librofm: boolean; today: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [how, setHow] = useState(got?.how ?? null);
  const [gotOn, setGotOn] = useState(got?.gotOn ?? today);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  function save(next: Got | null) {
    setError(null);
    startSaving(async () => {
      const r = await setCopyGot(copyId, next);
      if (!r.ok) return setError(r.error);
      setOpen(false);
      router.refresh();
    });
  }

  if (!open) {
    return (
      <p className="mt-3 text-sm">
        {got && (
          <>
            <span className="text-muted">How you got it:</span> {GOT_LABEL[got.how]}
            {got.gotOn && `, ${dayText(got.gotOn)}`}{" "}
          </>
        )}
        <button
          type="button"
          onClick={() => {
            setHow(got?.how ?? null);
            setGotOn(got?.gotOn ?? today);
            setError(null);
            setOpen(true);
          }}
          className="min-h-9 text-accent underline-offset-4 hover:underline"
        >
          {got ? "Change" : "Say how you got it"}
        </button>
      </p>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!how) return setError("Say how you got this book.");
        save({ how, gotOn: how === "had_it" ? null : gotOn });
      }}
      className="mt-3 space-y-3 rounded-2xl border border-border bg-background p-3"
    >
      <GotFields how={how} gotOn={gotOn} librofm={librofm} today={today} onHow={setHow} onDate={setGotOn} />
      {error && (
        <p role="alert" className="rounded-xl bg-accent-soft px-3 py-2 text-sm">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={saving} className="min-h-11 rounded-full bg-accent px-5 text-sm font-medium text-on-accent disabled:opacity-60">
          {saving ? "Saving…" : "Save"}
        </button>
        <button type="button" disabled={saving} onClick={() => setOpen(false)} className="min-h-11 rounded-full border border-border px-4 text-sm">
          Cancel
        </button>
        {got && (
          <button type="button" disabled={saving} onClick={() => save(null)} className="min-h-11 px-2 text-sm text-muted underline-offset-4 hover:underline">
            Clear the answer
          </button>
        )}
      </div>
    </form>
  );
}
