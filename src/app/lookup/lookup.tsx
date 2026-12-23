"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { BookCover } from "@/components/book-cover";
import { GoalCard } from "@/components/collecting-view";
import { WishCard } from "@/components/wishlist-view";
import { useViewMode } from "@/components/view-mode";
import { copyList } from "@/lib/copy-labels";
import type { LibraryBook } from "@/lib/library";
import {
  PRINT_NAME,
  findBooks,
  findSeries,
  formatSummary,
  ranges,
  words,
  seriesStatus,
  type SeriesStatus,
} from "@/lib/lookup";
import { collectingFor, collectingTitle, findCollecting, findWishes, formatsText, ownedBook, type Collecting, type Wish } from "@/lib/wishlist";

// Viewers of the shared link read "Alexandra owns it", not "You own it".
function useWords() {
  const { readOnly } = useViewMode();
  return readOnly
    ? { own: "Alexandra owns", library: "Alexandra's library", have: "she has", missing: "she's missing", ownLower: "Alexandra owns", shelf: "her shelf", wishlist: "her wishlist", collecting: "She's collecting", neither: "Alexandra doesn't own this and hasn't saved it to her wishlist yet." }
    : { own: "You own", library: "your library", have: "you have", missing: "you're missing", ownLower: "you own", shelf: "your shelf", wishlist: "your wishlist", collecting: "You're collecting", neither: "It isn't in your library or on your wishlist." };
}

// wishes: when given, the answer also says whether it's on the wishlist.
// collecting: authors and series she's collecting, for books on neither.
export function Lookup({ books, wishes, collecting = [] }: { books: LibraryBook[]; wishes?: Wish[]; collecting?: Collecting[] }) {
  const w = useWords();
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query);

  const matches = useMemo(() => findBooks(books, q), [books, q]);
  const seriesNamed = useMemo(() => findSeries(books, q), [books, q]);
  const series = useMemo(() => {
    const names = [
      ...seriesNamed,
      ...matches.slice(0, 5).flatMap((m) => (m.book.series ? [m.book.series] : [])),
    ];
    return [...new Set(names)].slice(0, 3).map((n) => seriesStatus(books, n));
  }, [books, matches, seriesNamed]);

  const typed = q.trim().length >= 2;
  const exact = matches.filter((m) => m.score >= 60);
  const wished = useMemo(() => (wishes && typed ? findWishes(wishes, q) : []), [wishes, q, typed]);
  const wishedExact = wished.filter((m) => m.score >= 60);
  // A title that's on neither list: ask Open Library who wrote it, to check
  // the authors she's collecting. Only the typed words are sent.
  const [online, setOnline] = useState<{ q: string; authors: string[] }>({ q: "", authors: [] });
  const known = matches.length > 0 || wished.length > 0;
  const askOnline = collecting.some((g) => g.kind === "author") && q.trim().length >= 3 && !known && !findCollecting(collecting, q).length;
  useEffect(() => {
    if (!askOnline) return;
    const ask = new AbortController();
    const wait = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ title: q.trim(), fields: "title,author_name", limit: "5" });
        const res = await fetch(`https://openlibrary.org/search.json?${params}`, { signal: ask.signal });
        if (!res.ok) return;
        const docs: { title: string; author_name?: string[] }[] = (await res.json()).docs ?? [];
        const typedTitle = words(q).join(" ");
        const authors = docs.filter((d) => words(d.title).join(" ").startsWith(typedTitle)).flatMap((d) => d.author_name ?? []);
        setOnline({ q, authors });
      } catch {
        // Offline or blocked: the answer just doesn't mention collecting.
      }
    }, 500);
    return () => {
      clearTimeout(wait);
      ask.abort();
    };
  }, [askOnline, q]);
  const goals = useMemo(() => {
    if (!typed || !collecting.length) return [];
    const found = [
      ...findCollecting(collecting, q),
      ...(askOnline && online.q === q ? collectingFor(collecting, { authors: online.authors }).filter((g) => g.kind === "author") : []),
      ...matches.slice(0, 5).flatMap((m) => collectingFor(collecting, m.book)),
      ...wished.slice(0, 5).flatMap((m) => collectingFor(collecting, m.wish)),
    ];
    return [...new Map(found.map((g) => [g.id, g])).values()];
  }, [collecting, q, typed, matches, wished, askOnline, online]);
  const verdict = !typed
    ? null
    : exact.length
      ? "own"
      : wishedExact.length
        ? "wished"
      : seriesNamed.length
        ? "series"
        : goals.length
          ? "collecting"
        : matches.length
          ? "maybe"
          : "none";
  const seriesCards = series
    .filter((s) => s.volumes.length + s.unnumbered.length > 0)
    .map((s) => <SeriesCard key={s.name} status={s} />);

  return (
    <div className="mt-4">
      <label className="block">
        <span className="sr-only">Title, author or series</span>
        <input
          type="search"
          autoFocus
          enterKeyHint="search"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Title, author or series"
          className="w-full rounded-3xl border-2 border-border bg-surface px-5 py-4 text-xl outline-none focus:border-accent"
        />
      </label>

      {!typed && (
        <p className="mt-4 text-muted">
          Type a few letters of a title, author or series. You&apos;ll see straight away whether it&apos;s in {w.library},
          in which formats, and which volumes of the series {w.missing}.
        </p>
      )}

      {verdict === "own" && (
        <Verdict tone="own" title={`✓ ${w.own} it`}>
          {exact.length === 1 ? "1 book matches." : `${exact.length} books match.`}
          {wishedExact.length > 0 &&
            ` It's also on ${w.wishlist}, in ${wishedExact.map((m) => formatsText(m.wish.formats).toLowerCase()).join("; ")}: see below.`}
        </Verdict>
      )}
      {verdict === "wished" && (
        <Verdict tone="own" title={`♥ It's on ${w.wishlist}`}>
          {wishedExact.length === 1 ? "See the format and edition below, and where to find it." : `${wishedExact.length} books match. See the formats and editions below.`}
        </Verdict>
      )}
      {verdict === "series" && (
        <Verdict tone="own" title={`✓ ${w.own} books in this series`}>
          See which volumes {w.have} and which {w.missing} below.
        </Verdict>
      )}
      {verdict === "series" && seriesCards}
      {verdict === "collecting" && (
        <Verdict tone="own" title={`♥ ${w.collecting} ${goals.length === 1 ? collectingTitle(goals[0]).replace(/^E/, "e").replace(/^The /, "the ") : "these"}`}>
          {wishes ? "It isn't on the wishlist by name, but " : ""}
          {goals.length > 1
            ? "any book by these authors or in these series is welcome"
            : goals[0].kind === "author"
              ? `any book by ${goals[0].name} is welcome`
              : "any book in this series is welcome"}
          , in the format shown below.
          {matches.length > 0 ? " Check the list of books below first." : ""}
        </Verdict>
      )}
      {goals.length > 0 && (
        <section className="mt-4">
          <h2 className="mb-2 font-serif text-lg font-semibold">{w.collecting}</h2>
          <ul className="space-y-2">
            {goals.map((g) => (
              <li key={g.id}>
                <GoalCard goal={g} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {verdict === "maybe" && (
        <Verdict tone="maybe" title="Not by that title">
          No title matches exactly, but these books share an author or series.
        </Verdict>
      )}
      {verdict === "none" && (
        <Verdict tone="none" title={wishes ? "Not yet" : `✗ Not in ${w.library}`}>
          {wishes ? (
            <>
              Nothing matches &ldquo;{q.trim()}&rdquo;. {w.neither}
            </>
          ) : (
            <>
              Nothing {w.ownLower} matches &ldquo;{q.trim()}&rdquo;.
            </>
          )}
        </Verdict>
      )}

      {wished.length > 0 && (
        <section className="mt-4">
          <h2 className="mb-2 font-serif text-lg font-semibold">On {w.wishlist}</h2>
          <ul className="space-y-3">
            {wished.map(({ wish }) => (
              <li key={wish.id}>
                <WishCard wish={wish} book={ownedBook(wish, books)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {matches.length > 0 && wished.length > 0 && <h2 className="mt-6 font-serif text-lg font-semibold">In {w.library}</h2>}
      {matches.length > 0 && (
        <ul className="mt-4 space-y-3">
          {matches.map(({ book }) => (
            <li key={book.id}>
              <BookResult book={book} />
            </li>
          ))}
        </ul>
      )}

      {typed && verdict !== "series" && seriesCards}
    </div>
  );
}

function Verdict({ tone, title, children }: { tone: "own" | "maybe" | "none"; title: string; children: React.ReactNode }) {
  const style =
    tone === "own"
      ? "bg-accent text-on-accent"
      : tone === "none"
        ? "border-2 border-border bg-surface"
        : "bg-accent-soft";
  return (
    <div role="status" className={`mt-5 rounded-3xl px-5 py-4 ${style}`}>
      <p className="font-serif text-2xl font-semibold">{title}</p>
      <p className="mt-1 text-sm opacity-90">{children}</p>
    </div>
  );
}

function BookResult({ book }: { book: LibraryBook }) {
  const { base } = useViewMode();
  const { digitalOnly } = formatSummary(book);
  return (
    <Link href={`${base}/books/${book.id}`} className="flex gap-3 rounded-2xl border border-border bg-surface p-3 hover:bg-accent-soft">
      <BookCover title={book.title} authors={[]} url={book.coverUrl} className="w-14 shrink-0 !rounded-lg !p-1 [&_p]:hidden" />
      <div className="min-w-0">
        <p className="font-medium leading-snug">{book.title}</p>
        <p className="text-sm text-muted">
          {book.authors.join(", ")}
          {book.series && ` · ${book.series}${book.seriesNumber != null ? ` #${Number(book.seriesNumber)}` : ""}`}
        </p>
        <p className="mt-1 text-sm">{copyList(book)}</p>
        <p className="text-xs text-muted">
          {book.readStatus === "read" ? "✓ Read" : book.readStatus === "partly_read" ? "Partly read" : "Unread"}
          {book.onLoanTo.length > 0 && ` · On loan to ${book.onLoanTo.join(", ")}`}
        </p>
        {digitalOnly && (
          <p className="mt-1 inline-block rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium">
            No print copy yet
          </p>
        )}
      </div>
    </Link>
  );
}

function SeriesCard({ status: s }: { status: SeriesStatus }) {
  const { base } = useViewMode();
  const w = useWords();
  const owned = s.volumes.filter((v) => v.book).length + s.unnumbered.length;
  return (
    <section className="mt-6 rounded-3xl border border-border bg-surface p-4">
      <h2 className="font-serif text-xl font-semibold">{s.name}</h2>
      <p className="mt-1 text-sm">
        {w.own} <strong>{owned}</strong> {owned === 1 ? "book" : "books"} in this series
        {s.missing.length > 0 ? (
          <>
            . <strong>Missing {ranges(s.missing)}</strong>
          </>
        ) : s.volumes.length > 0 ? (
          `, #1–#${s.volumes.length} with no gaps`
        ) : (
          ""
        )}
        .
      </p>
      {s.matchFormat && (
        <p className="mt-1 text-sm">
          To match {w.shelf}, buy <strong>{PRINT_NAME[s.matchFormat]}</strong>.
          {s.mismatched.length > 0 && ` (${ranges(s.mismatched)} ${s.mismatched.length === 1 ? "is a" : "are"} different print type.)`}
        </p>
      )}
      {s.noPrint.length > 0 && <p className="mt-1 text-sm text-muted">No print copy yet: {ranges(s.noPrint)}.</p>}

      {s.volumes.length > 0 && (
        <ol className="mt-3 divide-y divide-border rounded-2xl border border-border">
          {s.volumes.map((v) => (
            <li key={v.number} className="flex items-baseline gap-3 px-3 py-2 text-sm">
              <span className="w-9 shrink-0 text-muted">#{v.number}</span>
              {v.book ? (
                <>
                  <Link href={`${base}/books/${v.book.id}`} className="min-w-0 flex-1 underline-offset-4 hover:underline">
                    {v.book.title}
                  </Link>
                  <span
                    className={`shrink-0 text-xs ${
                      s.mismatched.includes(v.number) || !v.printFormat ? "font-medium text-accent" : "text-muted"
                    }`}
                  >
                    {v.printFormat ? PRINT_NAME[v.printFormat] : "no print"}
                  </span>
                </>
              ) : (
                <span className="flex-1 font-medium text-accent">Missing</span>
              )}
            </li>
          ))}
        </ol>
      )}
      {s.unnumbered.length > 0 && (
        <p className="mt-2 text-xs text-muted">
          Also in this series (prequels, novellas or unnumbered):{" "}
          {s.unnumbered
            .map((b) => (b.seriesNumber != null ? `${b.title} (#${Number(b.seriesNumber)})` : b.title))
            .join(", ")}
        </p>
      )}
      <p className="mt-2 text-xs text-muted">
        Gaps are counted up to the highest number {w.ownLower}. Volumes after that aren&apos;t known
        yet.
      </p>
    </section>
  );
}
