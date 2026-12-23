"use client";

/* eslint-disable @next/next/no-img-element -- hotlinked Open Library covers */
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { lookupDetails } from "@/app/add/actions";
import { searchOpenLibrary, toIsbn13, type Result } from "@/app/add/add-book";
import { copyList } from "@/lib/copy-labels";
import type { CopyFormat, LibraryBook } from "@/lib/library";
import { STORE_NAME, WISH_FORMATS, storeOf, type Wish } from "@/lib/wishlist";
import { ownedBook } from "@/lib/wishlist";
import { saveWish, type WishInput } from "./actions";

// Add or edit a wish. A new one can start from an Open Library search, which
// fills in the details; everything stays editable before saving.

const box = "mt-1 block w-full rounded-xl border border-border bg-background px-3 py-2 text-base";
const coverFor = (id: number) => `https://covers.openlibrary.org/b/id/${id}-M.jpg`;

function fromWish(w: Wish | null): WishInput {
  return {
    title: w?.title ?? "",
    subtitle: w?.subtitle ?? "",
    authors: w?.authors ?? [],
    series: w?.series ?? "",
    seriesNumber: w?.seriesNumber != null ? String(w.seriesNumber) : "",
    description: w?.description ?? "",
    firstPublished: w?.firstPublished ? String(w.firstPublished) : "",
    coverUrl: w?.coverUrl ?? "",
    openlibraryKey: w?.openlibraryKey ?? "",
    formats: w?.formats ?? [],
    exactEdition: w?.exactEdition ?? false,
    isbn13: w?.isbn13 ?? "",
    editionNote: w?.editionNote ?? "",
    secondhandOk: w?.secondhandOk ?? true,
    links: w?.links.map((l) => ({ url: l.url, note: l.note ?? "" })) ?? [],
    note: w?.note ?? "",
    topPick: w?.topPick ?? false,
    readIt: w?.readIt ?? false,
  };
}

export function WishForm({ wish, books }: { wish: Wish | null; books: LibraryBook[] }) {
  const router = useRouter();
  const [v, setV] = useState<WishInput>(() => fromWish(wish));
  const [authorsText, setAuthorsText] = useState(v.authors.join(", "));
  const [searching, setSearching] = useState(!wish);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const set = <K extends keyof WishInput>(key: K, value: WishInput[K]) => setV((x) => ({ ...x, [key]: value }));
  const authors = authorsText.split(",").map((a) => a.trim()).filter(Boolean);
  const owned = v.title.trim() ? ownedBook({ title: v.title, authors }, books) : null;

  function pick(r: Result, details: Awaited<ReturnType<typeof lookupDetails>> | null) {
    const f = details?.ok ? details.looked.fields : {};
    setV((x) => ({
      ...x,
      title: r.title,
      subtitle: r.subtitle ?? "",
      authors: r.authors,
      coverUrl: r.coverId ? coverFor(r.coverId) : "",
      openlibraryKey: details?.ok ? (details.looked.openlibraryKey ?? r.key) : r.key,
      firstPublished: r.year ? String(r.year) : String(f.first_published?.value ?? ""),
      description: String(f.description?.value ?? ""),
      series: String(f.series?.value ?? ""),
      seriesNumber: String(f.series_number?.value ?? ""),
      isbn13: r.isbn13 ?? x.isbn13,
      exactEdition: r.isbn13 ? true : x.exactEdition,
    }));
    setAuthorsText(r.authors.join(", "));
    setSearching(false);
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startSaving(async () => {
      const r = await saveWish(wish?.id ?? null, { ...v, authors, isbn13: v.isbn13 ? (toIsbn13(v.isbn13) ?? v.isbn13) : "" });
      if (!r.ok) return setError(r.error);
      router.push("/wishlist");
      router.refresh();
    });
  }

  if (searching) return <Search onPick={pick} onManual={(typed) => { set("title", typed); setSearching(false); }} />;

  return (
    <form onSubmit={save} className="mt-4 space-y-5">
      {!wish && (
        <button type="button" onClick={() => setSearching(true)} className="text-sm text-accent underline-offset-4 hover:underline">
          ← Search again
        </button>
      )}

      {owned && (
        <p role="status" className="rounded-2xl bg-accent-soft px-4 py-3 text-sm">
          <strong>You already own this</strong> ({copyList(owned)}). That&apos;s fine if you want it in another format or edition: say
          which below.
        </p>
      )}

      <fieldset className="space-y-3">
        <legend className="font-serif text-xl font-semibold">The book</legend>
        <div className="flex gap-3">
          {v.coverUrl && <img src={v.coverUrl} alt="" className="w-20 shrink-0 self-start rounded-lg" />}
          <div className="min-w-0 flex-1 space-y-3">
            <label className="block text-sm font-medium">
              Title
              <input required value={v.title} onChange={(e) => set("title", e.target.value)} className={box} />
            </label>
            <label className="block text-sm font-medium">
              Subtitle
              <input value={v.subtitle} onChange={(e) => set("subtitle", e.target.value)} className={box} />
            </label>
          </div>
        </div>
        {v.coverUrl && (
          <button type="button" onClick={() => set("coverUrl", "")} className="text-xs text-muted underline-offset-4 hover:underline">
            Not this cover
          </button>
        )}
        <label className="block text-sm font-medium">
          Author(s), separated by commas
          <input value={authorsText} onChange={(e) => setAuthorsText(e.target.value)} className={box} />
        </label>
        <div className="grid grid-cols-[1fr_6rem] gap-3">
          <label className="block text-sm font-medium">
            Series
            <input value={v.series} onChange={(e) => set("series", e.target.value)} className={box} />
          </label>
          <label className="block text-sm font-medium">
            Number
            <input inputMode="decimal" value={v.seriesNumber} onChange={(e) => set("seriesNumber", e.target.value)} className={box} />
          </label>
        </div>
        <label className="block text-sm font-medium">
          First published
          <input inputMode="numeric" value={v.firstPublished} onChange={(e) => set("firstPublished", e.target.value)} className={`${box} max-w-32`} />
        </label>
        <label className="block text-sm font-medium">
          Description
          <textarea rows={4} value={v.description} onChange={(e) => set("description", e.target.value)} className={box} />
        </label>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-serif text-xl font-semibold">How you want it</legend>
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
        <div role="radiogroup" aria-label="Edition" className="flex flex-wrap gap-2">
          {[
            [false, "Any edition is fine"],
            [true, "This edition only"],
          ].map(([val, label]) => (
            <button
              key={String(val)}
              type="button"
              role="radio"
              aria-checked={v.exactEdition === val}
              onClick={() => set("exactEdition", val as boolean)}
              className={`min-h-10 rounded-full border px-3 text-sm ${v.exactEdition === val ? "border-accent bg-accent text-on-accent" : "border-border bg-background"}`}
            >
              {label as string}
            </button>
          ))}
        </div>
        <label className="block text-sm font-medium">
          {v.exactEdition ? "Which edition" : "Edition note (optional)"}
          <input
            value={v.editionNote}
            onChange={(e) => set("editionNote", e.target.value)}
            placeholder={v.exactEdition ? "Penguin Clothbound Classics, 2021" : "Any, but the matching cover would be lovely"}
            className={box}
          />
        </label>
        <label className="block text-sm font-medium">
          ISBN of that edition (optional)
          <input inputMode="numeric" value={v.isbn13} onChange={(e) => set("isbn13", e.target.value)} className={`${box} max-w-56`} />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={v.secondhandOk} onChange={(e) => set("secondhandOk", e.target.checked)} className="size-5 accent-[var(--accent)]" />
          Second-hand is welcome
        </label>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-serif text-xl font-semibold">Where to find it</legend>
        <p className="text-xs text-muted">Paste a link to the book or your wishlist on Kobo, Libro.fm, Indigo, Amazon, Book Outlet or anywhere else.</p>
        {v.links.map((l, i) => (
          <div key={i} className="rounded-xl border border-border p-3">
            <label className="block text-sm font-medium">
              Link {l.url.startsWith("https://") && <span className="font-normal text-muted">· {STORE_NAME[storeOf(l.url)]}</span>}
              <input
                type="url"
                inputMode="url"
                value={l.url}
                placeholder="https://"
                onChange={(e) => set("links", v.links.map((x, j) => (j === i ? { ...x, url: e.target.value.trim() } : x)))}
                className={box}
              />
            </label>
            <label className="mt-2 block text-sm font-medium">
              Note (optional)
              <input
                value={l.note}
                placeholder="On my Kobo wishlist"
                onChange={(e) => set("links", v.links.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))}
                className={box}
              />
            </label>
            <button type="button" onClick={() => set("links", v.links.filter((_, j) => j !== i))} className="mt-2 text-xs text-muted underline-offset-4 hover:underline">
              Remove this link
            </button>
          </div>
        ))}
        {v.links.length < 10 && (
          <button type="button" onClick={() => set("links", [...v.links, { url: "", note: "" }])} className="min-h-10 rounded-full border border-accent px-4 text-sm font-medium text-accent">
            + Add a link
          </button>
        )}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-serif text-xl font-semibold">For gift-givers</legend>
        <label className="block text-sm font-medium">
          Note (optional)
          <textarea rows={2} value={v.note} placeholder="Matches my hardcover set" onChange={(e) => set("note", e.target.value)} className={box} />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={v.topPick} onChange={(e) => set("topPick", e.target.checked)} className="size-5 accent-[var(--accent)]" />
          ★ Top pick (shows first)
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={v.readIt} onChange={(e) => set("readIt", e.target.checked)} className="size-5 accent-[var(--accent)]" />
          I&apos;ve read it already (guests see &ldquo;She&apos;s read it and would love her own copy&rdquo;)
        </label>
      </fieldset>

      {error && (
        <p role="alert" className="text-sm text-accent">
          {error}
        </p>
      )}
      <button type="submit" disabled={saving} className="min-h-12 w-full rounded-2xl bg-accent px-5 font-medium text-on-accent disabled:opacity-40">
        {saving ? "Saving…" : wish ? "Save changes" : "Add to my wishlist"}
      </button>
    </form>
  );
}

function Search({ onPick, onManual }: { onPick: (r: Result, d: Awaited<ReturnType<typeof lookupDetails>> | null) => void; onManual: (typed: string) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const [picking, setPicking] = useState<string | null>(null);

  return (
    <div className="mt-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!query.trim()) return;
          setError(null);
          start(async () => {
            try {
              setResults(await searchOpenLibrary(query.trim()));
            } catch (err) {
              setError(err instanceof Error ? err.message : "Search didn't work.");
            }
          });
        }}
        className="flex gap-2"
      >
        <label className="sr-only" htmlFor="wish-search">Title, author or ISBN</label>
        <input
          id="wish-search"
          type="search"
          autoFocus
          enterKeyHint="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Title, author or ISBN"
          className="min-w-0 flex-1 rounded-2xl border-2 border-border bg-surface px-4 py-3 text-lg outline-none focus:border-accent"
        />
        <button type="submit" disabled={busy} className="min-h-12 rounded-2xl bg-accent px-4 font-medium text-on-accent disabled:opacity-40">
          {busy ? "…" : "Search"}
        </button>
      </form>
      {error && <p role="alert" className="mt-3 text-sm text-accent">{error}</p>}
      {results && results.length === 0 && <p className="mt-3 text-sm text-muted">Nothing found on Open Library.</p>}
      {results && results.length > 0 && (
        <ul className="mt-4 space-y-2">
          {results.map((r) => (
            <li key={r.key}>
              <button
                type="button"
                disabled={!!picking}
                onClick={() => {
                  setPicking(r.key);
                  lookupDetails({ title: r.title, authors: r.authors, isbn13: r.isbn13 ?? null, format: "trade_paperback" })
                    .catch(() => null)
                    .then((d) => onPick(r, d));
                }}
                className="flex w-full gap-3 rounded-2xl border border-border bg-surface p-3 text-left hover:bg-accent-soft disabled:opacity-60"
              >
                {r.coverId ? (
                  <img src={`https://covers.openlibrary.org/b/id/${r.coverId}-S.jpg`} alt="" className="w-10 shrink-0 self-start rounded" />
                ) : (
                  <span className="w-10 shrink-0" />
                )}
                <span className="min-w-0">
                  <span className="block font-medium leading-snug">{r.title}</span>
                  <span className="block text-sm text-muted">
                    {r.authors.join(", ")}
                    {r.year && ` · ${r.year}`}
                  </span>
                  {picking === r.key && <span className="block text-xs text-accent">Looking up the details…</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" onClick={() => onManual(query.trim())} className="mt-4 text-sm text-accent underline-offset-4 hover:underline">
        Enter it yourself instead
      </button>
    </div>
  );
}
