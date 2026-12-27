"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useMemo, useState, useTransition } from "react";
import { BookCover } from "@/components/book-cover";
import {
  FIRST_DAY,
  MAX_MINUTES,
  MAX_PAGES,
  baseCents,
  lengthBonusCents,
  dayText,
  dollars,
  finishFormats,
  formatLabel,
  isDigital,
  shareCents,
  suggestedPages,
  type Finish,
  type FinishBook,
  type FinishFormat,
} from "@/lib/book-money";
import { findBooks } from "@/lib/lookup";
import { addFinish, undoFinish, updateFinish } from "../actions";

const box = "mt-1 block w-full rounded-xl border border-border bg-background px-3 py-2 text-base";
const OFFLINE = "Couldn't save that. Check your connection and try again.";

// "I finished a book": pick it, check the format, day and pages, see what it
// earns, save. With `finish`, corrects one she's already added.
export function FinishForm({
  books,
  finish,
  startWith = null,
  firstRead = false,
  today,
}: {
  books: FinishBook[];
  finish?: Finish;
  startWith?: string | null;
  // She has just marked startWith Read.
  firstRead?: boolean;
  today: string;
}) {
  const [bookId, setBookId] = useState(startWith);
  const [saved, setSaved] = useState<{ id: string; book: FinishBook; amountCents: number } | null>(null);
  const [undone, setUndone] = useState<string | null>(null);

  if (saved) {
    return (
      <Saved
        saved={saved}
        onUndone={() => {
          setUndone(saved.book.title);
          setSaved(null);
          setBookId(null);
        }}
        onAnother={() => {
          setSaved(null);
          setBookId(null);
        }}
      />
    );
  }

  const book = finish ? (books[0] ?? null) : books.find((b) => b.id === bookId);
  return (
    <>
      <h1 className="mt-3 font-serif text-3xl font-semibold">{finish ? "Edit a finished book" : "I finished a book"}</h1>
      {undone && !book && (
        <p role="status" className="mt-4 rounded-2xl bg-accent-soft px-4 py-3 text-sm">
          <strong>{undone}</strong> is out of Spree Reading, and its status is back to how it was.
        </p>
      )}
      {finish || book ? (
        <Details
          key={finish?.id ?? book!.id}
          book={book ?? null}
          finish={finish}
          firstRead={firstRead && book?.id === startWith}
          today={today}
          onChange={finish ? undefined : () => setBookId(null)}
          onSaved={(id, amountCents) => setSaved({ id, amountCents, book: book! })}
        />
      ) : (
        <PickBook
          books={books}
          onPick={(id) => {
            setUndone(null);
            setBookId(id);
          }}
        />
      )}
    </>
  );
}

function PickBook({ books, onPick }: { books: FinishBook[]; onPick: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query);
  const matches = useMemo(() => findBooks(books, q), [books, q]);
  const typed = q.trim().length >= 2;
  return (
    <div className="mt-4">
      <label className="block">
        <span className="text-sm text-muted">Which book?</span>
        <input
          type="search"
          autoFocus
          enterKeyHint="search"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Title, author or series"
          className="mt-1 w-full rounded-3xl border-2 border-border bg-surface px-5 py-3 text-lg outline-none focus:border-accent"
        />
      </label>
      {typed && matches.length > 0 && (
        <ul className="mt-4 space-y-3">
          {matches.map(({ book }) => (
            <li key={book.id}>
              <button
                type="button"
                onClick={() => onPick(book.id)}
                className="flex w-full gap-3 rounded-2xl border border-border bg-surface p-3 text-left hover:bg-accent-soft"
              >
                <BookLine book={book} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {typed && !matches.length && (
        <p className="mt-4 text-sm text-muted">
          Nothing you own matches &ldquo;{q.trim()}&rdquo;. Only books in your library count.{" "}
          <Link href="/add" className="text-accent underline underline-offset-4">
            Add a book
          </Link>
        </p>
      )}
    </div>
  );
}

function BookLine({ book }: { book: FinishBook }) {
  return (
    <>
      <BookCover title={book.title} authors={[]} url={book.coverUrl} className="w-12 shrink-0 self-start !rounded-lg !p-1 [&_p]:hidden" />
      <span className="min-w-0">
        <span className="block font-medium leading-snug">{book.title}</span>
        <span className="block text-sm text-muted">
          {[book.authors.join(", "), book.series && `${book.series}${book.seriesNumber != null ? ` #${Number(book.seriesNumber)}` : ""}`]
            .filter(Boolean)
            .join(" · ")}
        </span>
        <span className="block text-xs text-muted">
          {book.readStatus === "read" ? "✓ Read" : book.readStatus === "partly_read" ? "Partly read" : "Unread"}
          {book.lastFinished && ` · In Spree Reading, finished ${dayText(book.lastFinished)}`}
        </span>
      </span>
    </>
  );
}

function Details({
  book,
  finish,
  firstRead,
  today,
  onChange,
  onSaved,
}: {
  book: FinishBook | null;
  finish?: Finish;
  firstRead: boolean;
  today: string;
  onChange?: () => void;
  onSaved: (id: string, amountCents: number) => void;
}) {
  const router = useRouter();
  const formats = useMemo(() => {
    const owned = book ? finishFormats(book.copies) : [];
    return finish && !owned.includes(finish.format) ? [finish.format, ...owned] : owned;
  }, [book, finish]);
  const [format, setFormat] = useState<FinishFormat | null>(finish?.format ?? (formats.length === 1 ? formats[0] : null));
  const [day, setDay] = useState(finish?.finishedOn ?? today);
  // null until she types: the suggestion follows the format she picks.
  const [typedPages, setTypedPages] = useState<string | null>(finish?.pages && finish.format !== "audiobook" ? String(finish.pages) : null);
  const [hours, setHours] = useState(finish?.minutes ? String(Math.floor(finish.minutes / 60)) : "");
  const [mins, setMins] = useState(finish?.minutes ? String(finish.minutes % 60) : "");
  // A book already marked Read could be either, so she says which.
  const [answer, setAnswer] = useState<boolean | null>(
    finish ? finish.reread : firstRead || book?.readStatus !== "read" ? false : null,
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, start] = useTransition();

  const suggested = book && !finish ? suggestedPages(book, format) : null;
  const pagesText = typedPages ?? (suggested ? String(suggested) : "");
  const pages = /^\d+$/.test(pagesText.trim()) ? Number(pagesText.trim()) : null;
  const pagesOk = pages !== null && pages >= 1 && pages <= MAX_PAGES;
  // An audiobook goes by its length. One saved before that rule keeps its page
  // count until she fills the length in.
  const audio = format === "audiobook";
  const typedTime = hours.trim() + mins.trim() !== "";
  const timeOk = /^\d*$/.test(hours.trim()) && /^[0-5]?\d?$/.test(mins.trim());
  const minutes = timeOk && typedTime ? Number(hours.trim()) * 60 + Number(mins.trim()) : null;
  const oldAudio = !!finish && finish.format === "audiobook" && !finish.minutes && !typedTime;
  const lengthOk = audio ? oldAudio || (minutes !== null && minutes >= 1 && minutes <= MAX_MINUTES) : pagesOk;
  // Counted in an earlier round: it can only be a reread.
  const countedBefore = !finish && !!book?.lastFinished && book.lastFinished < day;
  const reread = countedBefore ? true : answer;
  const sameRead = finish?.reread === reread;
  // As the database does it: what she hasn't changed keeps what it earned.
  const base = format && (finish?.format === format && sameRead ? finish.baseCents : shareCents(baseCents(format), format, !!reread));
  const bonus =
    !lengthOk || !format
      ? 0
      : finish && sameRead && (audio ? finish.format === format && finish.minutes === minutes : finish.format !== "audiobook" && finish.pages === pages && (finish.format === format || !reread))
        ? finish.bonusCents
        : shareCents(lengthBonusCents(format, pages, minutes), format, !!reread);
  const versions = new Set(book?.copies.map((c) => c.format)).size;
  const partly = !finish && book?.readStatus === "partly_read";

  function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!format) return setError("Pick the format you finished.");
    if (!day) return setError("Pick the day you finished it.");
    if (!lengthOk) return setError(audio ? "Enter how long the audiobook is, in hours and minutes (0 to 59)." : "Enter how many pages it has, as a whole number.");
    if (reread === null) return setError("Say if it was your first time reading it.");
    const input = { format, finishedOn: day, pages: audio ? (oldAudio ? finish.pages : null) : pages, minutes: audio ? minutes : null, reread };
    start(async () => {
      try {
        if (finish) {
          const res = await updateFinish(finish.id, input);
          if (res.ok) router.push("/spree-reading/history");
          else setError(res.error);
        } else {
          const res = await addFinish(book!.id, input);
          if (res.ok) onSaved(res.id, res.amountCents);
          else setError(res.error);
        }
      } catch {
        setError(OFFLINE);
      }
    });
  }

  return (
    <form onSubmit={save} noValidate className="mt-4 space-y-5">
      <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-3">
        {book ? <BookLine book={book} /> : <span className="font-medium">{finish?.bookTitle}</span>}
        {onChange && (
          <button type="button" onClick={onChange} className="ml-auto min-h-9 shrink-0 text-sm text-accent underline-offset-4 hover:underline">
            Change
          </button>
        )}
      </div>

      {partly ? (
        <div className="rounded-2xl bg-accent-soft px-4 py-3 text-sm">
          <p>
            This book is only <strong>partly read</strong>, so it can&apos;t earn yet. Tick the rest of its contents on its page once
            you&apos;ve read them, then add it here.
          </p>
          <Link href={`/books/${book!.id}`} className="mt-2 inline-flex min-h-10 items-center rounded-full bg-accent px-4 font-medium text-on-accent">
            Open the book
          </Link>
        </div>
      ) : (
        <>
          <div role="radiogroup" aria-labelledby="format-label">
            <p id="format-label" className="mb-1.5 text-sm font-medium">
              Which format did you {versions > 1 ? "read" : "finish"}?
            </p>
            {versions > 1 && (
              <p className="-mt-0.5 mb-2 text-sm text-muted">
                This one sets what you earn. Every version you own gets coloured in on your shelf.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {formats.map((f) => (
                <button
                  key={f}
                  type="button"
                  role="radio"
                  aria-checked={format === f}
                  onClick={() => setFormat(f)}
                  className={`min-h-11 rounded-full border px-4 text-sm ${format === f ? "border-accent bg-accent text-on-accent" : "border-border bg-background"}`}
                >
                  {formatLabel(f)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              When did you finish it?
              <input type="date" value={day} min={FIRST_DAY} max={today} onChange={(e) => setDay(e.target.value)} className={`${box} min-h-11 font-normal dark:[color-scheme:dark]`} />
            </label>
            {audio ? (
              <fieldset className="text-sm font-medium">
                <legend>How long is it?</legend>
                <div className="flex gap-3">
                  {([["Hours", hours, setHours, 3], ["Minutes", mins, setMins, 2]] as const).map(([name, value, set, max]) => (
                    <label key={name} className="flex min-w-0 flex-1 items-center gap-2 font-normal">
                      <input
                        value={value}
                        onChange={(e) => set(e.target.value)}
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={max}
                        aria-describedby="length-note"
                        className={`${box} min-h-11 min-w-0`}
                      />
                      {name.toLowerCase()}
                    </label>
                  ))}
                </div>
                <p id="length-note" className="mt-1 text-xs font-normal text-muted">
                  The full length, as Audible or Libro.fm shows it. 12 hours or more earns a bonus.
                </p>
              </fieldset>
            ) : (
              <label className="block text-sm font-medium">
                How many pages?
                <input
                  value={pagesText}
                  onChange={(e) => setTypedPages(e.target.value)}
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={5}
                  aria-describedby="pages-note"
                  className={`${box} min-h-11 font-normal`}
                />
                <span id="pages-note" className="mt-1 block text-xs font-normal text-muted">
                  {finish
                    ? "Saved with this finish only."
                    : suggested
                      ? "This is a best guess, so check it and fix it if it's off."
                      : "There's no page count for this one yet, so type it in."}
                </span>
              </label>
            )}
          </div>

          {countedBefore ? (
            <p className="text-sm">
              You finished this one on {dayText(book!.lastFinished!)}, so this counts as a <strong>reread</strong>.
            </p>
          ) : (
            <div role="radiogroup" aria-labelledby="reread-label">
              <p id="reread-label" className="mb-1.5 text-sm font-medium">
                Was this your first time reading it?
              </p>
              <div className="flex flex-wrap gap-2">
                {([false, true] as const).map((again) => (
                  <button
                    key={String(again)}
                    type="button"
                    role="radio"
                    aria-checked={answer === again}
                    onClick={() => setAnswer(again)}
                    className={`min-h-11 rounded-full border px-4 text-sm ${answer === again ? "border-accent bg-accent text-on-accent" : "border-border bg-background"}`}
                  >
                    {again ? "It's a reread" : "First time"}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div aria-live="polite" className="rounded-3xl bg-accent-soft px-5 py-4">
            {format && reread === null ? (
              <p className="text-sm">Say if it was your first time to see what it earns.</p>
            ) : format && reread && isDigital(format) && !(base! + bonus) ? (
              <>
                <p className="font-serif text-2xl font-semibold">A spot on your shelf</p>
                <p className="mt-1 text-sm">Digital rereads don&apos;t earn money, but this one still counts as a book you finished.</p>
              </>
            ) : format && base !== null ? (
              <>
                <p className="font-serif text-2xl font-semibold">
                  {finish ? "It earns" : "You'll earn"} {dollars(base + bonus)}
                </p>
                <p className="mt-1 text-sm">
                  {dollars(base)} for {isDigital(format) ? "an" : "a"} {formatLabel(format).toLowerCase()}
                  {reread && " reread"}
                  {bonus > 0 && ` + ${dollars(bonus)} because it's ${audio ? `${minutes! >= 1500 ? 25 : minutes! >= 1080 ? 18 : 12} hours or longer` : `over ${pages! > 800 ? 800 : pages! > 700 ? 700 : pages! > 600 ? 600 : 500} pages`}`}
                  {reread && ". Rereads earn half."}
                </p>
              </>
            ) : (
              <p className="text-sm">Pick a format to see what it earns.</p>
            )}
          </div>

          {!finish && book?.readStatus === "unread" && (
            <p className="text-sm text-muted">
              Saving also marks it Read{book.pieceCount > 0 && ` and ticks all ${book.pieceCount} pieces in it`}.
            </p>
          )}

          {error && (
            <p role="alert" className="rounded-2xl border border-accent px-4 py-3 text-sm">
              {error}
            </p>
          )}

          <button type="submit" disabled={saving} className="min-h-12 w-full rounded-full bg-accent px-6 font-medium text-on-accent disabled:opacity-40">
            {saving ? "Saving…" : finish ? "Save changes" : "Add to Spree Reading"}
          </button>
        </>
      )}
    </form>
  );
}

function Saved({
  saved,
  onUndone,
  onAnother,
}: {
  saved: { id: string; book: FinishBook; amountCents: number };
  onUndone: () => void;
  onAnother: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  return (
    <div className="mt-6">
      <div role="status" className="rounded-3xl bg-accent px-5 py-5 text-on-accent">
        <p className="font-serif text-3xl font-semibold">
          {saved.amountCents ? `+${dollars(saved.amountCents)} for The End Fund` : "Another one finished!"}
        </p>
        <p className="mt-1">
          <strong>{saved.book.title}</strong> is on your shelf. Nice reading!
        </p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/spree-reading" className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 text-sm font-medium text-on-accent">
          See Spree Reading
        </Link>
        <button type="button" onClick={onAnother} disabled={busy} className="min-h-11 rounded-full border border-accent px-5 text-sm font-medium text-accent">
          Add another
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            start(async () => {
              setError(null);
              try {
                const res = await undoFinish(saved.id, saved.book.id);
                if (res.ok) onUndone();
                else setError(res.error);
              } catch {
                setError("Couldn't undo that. Check your connection and try again.");
              }
            })
          }
          className="min-h-11 px-3 text-sm text-accent underline-offset-4 hover:underline disabled:opacity-40"
        >
          {busy ? "Undoing…" : "Undo"}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm">
          {error}
        </p>
      )}
      <p className="mt-6 text-sm text-muted">
        Want to say how it was?{" "}
        <Link href={`/books/${saved.book.id}#review`} className="text-accent underline underline-offset-4">
          Rate and review it
        </Link>
      </p>
    </div>
  );
}
