"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { removeWish, setTopPick } from "@/app/wishlist/actions";
import { BookCover } from "@/components/book-cover";
import { useViewMode } from "@/components/view-mode";
import { copyList } from "@/lib/copy-labels";
import type { LibraryBook } from "@/lib/library";
import {
  GIFT_CARDS,
  NO_FILTERS,
  STORES,
  STORE_NAME,
  WISH_FORMATS,
  filterWishes,
  formatsText,
  ownedBook,
  ownedWanted,
  type Wish,
  type WishFilters,
  type WishSort,
} from "@/lib/wishlist";

// The wishlist with filters and sorting. Alexandra sees edit buttons; guests
// on the view-only link see the same list, read only.

const select = "min-h-10 rounded-full border border-border bg-surface px-3 text-sm";

export function WishlistView({ wishes, books }: { wishes: Wish[]; books: LibraryBook[] }) {
  const { readOnly } = useViewMode();
  const [f, setF] = useState<WishFilters>(NO_FILTERS);
  const shown = useMemo(() => filterWishes(wishes, f), [wishes, f]);
  const stores = STORES.filter(([s]) => wishes.some((w) => w.links.some((l) => l.store === s)));
  const set = <K extends keyof WishFilters>(key: K, value: WishFilters[K]) => setF((x) => ({ ...x, [key]: value }));
  const filtered = Object.entries(f).some(([k, v]) => k !== "sort" && v !== NO_FILTERS[k as keyof WishFilters]);

  if (!wishes.length) {
    return (
      <p className="mt-6 rounded-3xl border border-border bg-surface p-5 text-muted">
        {readOnly ? "Alexandra hasn't added any books to her wishlist yet." : "Your wishlist is empty. Add the first book you'd love to have."}
      </p>
    );
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter the wishlist">
        <label className="sr-only" htmlFor="wf-format">Format</label>
        <select id="wf-format" value={f.format} onChange={(e) => set("format", e.target.value as WishFilters["format"])} className={select}>
          <option value="">Any format</option>
          {WISH_FORMATS.map(([v, label]) => (
            <option key={v} value={v}>{label}</option>
          ))}
        </select>
        {stores.length > 0 && (
          <>
            <label className="sr-only" htmlFor="wf-store">Store</label>
            <select id="wf-store" value={f.store} onChange={(e) => set("store", e.target.value as WishFilters["store"])} className={select}>
              <option value="">Any store</option>
              {stores.map(([v, label]) => (
                <option key={v} value={v}>{label}</option>
              ))}
            </select>
          </>
        )}
        <label className="sr-only" htmlFor="wf-series">Series</label>
        <select id="wf-series" value={f.series} onChange={(e) => set("series", e.target.value as WishFilters["series"])} className={select}>
          <option value="">Series or not</option>
          <option value="yes">In a series</option>
          <option value="no">Standalone</option>
        </select>
        <label className="sr-only" htmlFor="wf-edition">Edition</label>
        <select id="wf-edition" value={f.edition} onChange={(e) => set("edition", e.target.value as WishFilters["edition"])} className={select}>
          <option value="">Any edition rule</option>
          <option value="exact">A specific edition</option>
          <option value="any">Any edition is fine</option>
        </select>
        <Toggle on={f.topPick} onClick={() => set("topPick", !f.topPick)}>★ Top picks</Toggle>
        <Toggle on={f.secondhand} onClick={() => set("secondhand", !f.secondhand)}>Second-hand OK</Toggle>
        <Toggle on={f.readIt} onClick={() => set("readIt", !f.readIt)}>{readOnly ? "She's read it" : "Read it already"}</Toggle>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted" role="status">
          {shown.length === wishes.length ? `${wishes.length} ${wishes.length === 1 ? "book" : "books"}` : `${shown.length} of ${wishes.length} books`}
          {filtered && (
            <>
              {" · "}
              <button type="button" onClick={() => setF({ ...NO_FILTERS, sort: f.sort })} className="text-accent underline-offset-4 hover:underline">
                Clear filters
              </button>
            </>
          )}
        </p>
        <label className="flex items-center gap-2 text-sm">
          Sort
          <select value={f.sort} onChange={(e) => set("sort", e.target.value as WishSort)} className={select}>
            <option value="top">Top picks first</option>
            <option value="new">Newest</option>
            <option value="title">Title</option>
            <option value="author">Author</option>
          </select>
        </label>
      </div>

      <ul className="mt-4 space-y-3">
        {shown.map((w) => (
          <li key={w.id}>
            <WishCard wish={w} book={ownedBook(w, books)} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-10 rounded-full border px-3 text-sm ${on ? "border-accent bg-accent text-on-accent" : "border-border bg-surface"}`}
    >
      {children}
    </button>
  );
}

export function WishCard({ wish: w, book }: { wish: Wish; book: LibraryBook | null }) {
  const { readOnly, base } = useViewMode();
  const has = ownedWanted(w, book);
  // Guests get a gift card for ebook and audiobook stores, not the book's page.
  const links = [
    ...new Map(
      w.links.map((l) => {
        const gift = readOnly ? GIFT_CARDS[l.store] : undefined;
        return gift
          ? [gift.url, { url: gift.url, label: gift.label, note: undefined }]
          : [l.url, { url: l.url, label: STORE_NAME[l.store], note: l.note }];
      }),
    ).values(),
  ];
  return (
    <article className="rounded-2xl border border-border bg-surface p-3">
      <div className="flex gap-3">
        <BookCover title={w.title} authors={w.authors} url={w.coverUrl} className="w-16 shrink-0 !rounded-lg !p-1 [&_p]:hidden" />
        <div className="min-w-0 flex-1">
          <h3 className="font-medium leading-snug">
            {w.topPick && (
              <span className="text-accent" title="Top pick">
                ★{" "}
              </span>
            )}
            {w.title}
            {w.subtitle && <span className="font-normal text-muted">: {w.subtitle}</span>}
          </h3>
          <p className="text-sm text-muted">
            {w.authors.join(", ")}
            {w.series && ` · ${w.series}${w.seriesNumber != null ? ` #${w.seriesNumber}` : ""}`}
            {w.firstPublished && ` · ${w.firstPublished}`}
          </p>
          <p className="mt-1 text-sm">
            <strong>{readOnly ? "Wanted in: " : "In: "}</strong>
            {formatsText(w.formats)}
          </p>
          <p className="text-sm">
            {w.exactEdition ? (
              <>
                <strong>This edition only</strong>
                {w.editionNote && `: ${w.editionNote}`}
                {w.isbn13 && <span className="text-muted"> (ISBN {w.isbn13})</span>}
              </>
            ) : (
              <>
                Any edition is fine
                {w.editionNote && <span className="text-muted"> · {w.editionNote}</span>}
              </>
            )}
          </p>
          {(w.secondhandOk || w.readIt) && (
            <p className="mt-1 flex flex-wrap gap-1">
              {w.readIt && (
                <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium">
                  {readOnly ? "She's read it and would love her own copy" : "Read it already"}
                </span>
              )}
              {w.secondhandOk && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium">Second-hand welcome</span>}
            </p>
          )}
        </div>
      </div>

      {w.note && <p className="mt-2 whitespace-pre-line rounded-xl bg-background px-3 py-2 text-sm">{w.note}</p>}

      {links.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {links.map((l) => (
            <li key={l.url}>
              <a
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center rounded-full border border-accent px-3 text-sm text-accent"
              >
                {l.label} ↗
              </a>
              {l.note && <span className="ml-1 text-xs text-muted">{l.note}</span>}
            </li>
          ))}
        </ul>
      )}

      {book && (
        <p className="mt-2 text-sm text-muted">
          {readOnly ? "She already has: " : "You have: "}
          <Link href={`${base}/books/${book.id}`} className="underline underline-offset-2">
            {copyList(book)}
          </Link>
          {has.length > 0 && (readOnly ? " (this may already be covered)" : ". That's a format you asked for: done with this wish?")}
        </p>
      )}

      {w.description && (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer text-accent">About this book</summary>
          <p className="mt-1 whitespace-pre-line break-words">{w.description}</p>
        </details>
      )}

      {!readOnly && <OwnerActions wish={w} />}
    </article>
  );
}

function OwnerActions({ wish }: { wish: Wish }) {
  const [busy, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const run = (work: () => Promise<{ ok: boolean; error?: string }>) => {
    setMessage(null);
    start(async () => {
      const r = await work();
      if (!r.ok) setMessage(r.error ?? "Couldn't save that.");
    });
  };
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3 text-sm">
      <Link href={`/add?wish=${wish.id}`} className="inline-flex min-h-9 items-center rounded-full bg-accent px-4 font-medium text-on-accent">
        I got it!
      </Link>
      <Link href={`/wishlist/${wish.id}`} className="inline-flex min-h-9 items-center rounded-full border border-border px-4">
        Edit
      </Link>
      <button
        type="button"
        disabled={busy}
        aria-pressed={wish.topPick}
        onClick={() => run(() => setTopPick(wish.id, !wish.topPick))}
        className="min-h-9 rounded-full border border-border px-4 disabled:opacity-40"
      >
        {wish.topPick ? "★ Top pick" : "☆ Make top pick"}
      </button>
      {confirm ? (
        <span>
          Remove it?{" "}
          <button type="button" disabled={busy} onClick={() => run(() => removeWish(wish.id))} className="font-medium text-accent underline-offset-4 hover:underline">
            Yes, remove
          </button>{" "}
          <button type="button" onClick={() => setConfirm(false)} className="text-muted underline-offset-4 hover:underline">
            Cancel
          </button>
        </span>
      ) : (
        <button type="button" onClick={() => setConfirm(true)} className="min-h-9 px-2 text-muted underline-offset-4 hover:underline">
          Remove
        </button>
      )}
      {message && (
        <p role="alert" className="w-full text-xs text-accent">
          {message}
        </p>
      )}
    </div>
  );
}
