import type { CopyFormat, LibraryBook } from "./library";
import { alphaCompare, authorSortKey } from "./library-filters";
import { words } from "./lookup";

// The wishlist (docs/wishlist-plan.md): books Alexandra wants, in the format
// and edition she wants them, and where to find them. Pure helpers, shared by
// her Wishlist page and the guests' "Buy her a book" page.

export type WishStore = "kobo" | "librofm" | "indigo" | "amazon" | "bookoutlet" | "other";
export type WishLink = { store: WishStore; url: string; note?: string };

export type Wish = {
  id: string;
  title: string;
  subtitle: string | null;
  authors: string[];
  series: string | null;
  seriesNumber: number | null;
  description: string | null;
  firstPublished: number | null;
  coverUrl: string | null;
  openlibraryKey: string | null;
  // None means any format; print_unknown means any print.
  formats: CopyFormat[];
  exactEdition: boolean;
  isbn13: string | null;
  editionNote: string | null;
  secondhandOk: boolean;
  links: WishLink[];
  note: string | null;
  topPick: boolean;
  // She has read it already and wants her own copy.
  readIt: boolean;
  addedAt: string;
};

export const STORES: [WishStore, string][] = [
  ["kobo", "Kobo"],
  ["librofm", "Libro.fm"],
  ["indigo", "Indigo"],
  ["amazon", "Amazon"],
  ["bookoutlet", "Book Outlet"],
  ["other", "Elsewhere"],
];
export const STORE_NAME = Object.fromEntries(STORES) as Record<WishStore, string>;

// Which store a link is for, from its address.
export function storeOf(url: string): WishStore {
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return "other";
  }
  const is = (domain: string) => host === domain || host.endsWith(`.${domain}`);
  if (is("kobo.com")) return "kobo";
  if (is("libro.fm")) return "librofm";
  if (is("indigo.ca") || is("chapters.indigo.ca")) return "indigo";
  if (/(^|\.)amazon\.[a-z.]+$/.test(host) || is("amzn.to") || is("a.co")) return "amazon";
  if (is("bookoutlet.ca") || is("bookoutlet.com")) return "bookoutlet";
  return "other";
}

export const WISH_FORMATS: [CopyFormat, string][] = [
  ["hardcover", "Hardcover"],
  ["trade_paperback", "Trade paperback"],
  ["mass_market", "Mass-market paperback"],
  ["print_unknown", "Any print"],
  ["ebook", "Ebook"],
  ["audiobook", "Audiobook"],
];
const FORMAT_NAME = Object.fromEntries(WISH_FORMATS) as Record<CopyFormat, string>;
const PRINT: CopyFormat[] = ["hardcover", "trade_paperback", "mass_market", "print_unknown"];

export function formatsText(formats: CopyFormat[]) {
  if (!formats.length) return "Any format";
  const names = formats.map((f) => FORMAT_NAME[f]);
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} or ${names.at(-1)!.toLowerCase()}`;
}

// Does a wish accept this format? "Any print" accepts every print type, and a
// print-type filter shows wishes for any print.
export function acceptsFormat(wish: Pick<Wish, "formats">, format: CopyFormat) {
  if (!wish.formats.length) return true;
  if (wish.formats.includes(format)) return true;
  if (format === "print_unknown") return wish.formats.some((f) => PRINT.includes(f));
  return PRINT.includes(format) && wish.formats.includes("print_unknown");
}

export type WishSort = "top" | "new" | "title" | "author";
export type WishFilters = {
  format: CopyFormat | "";
  store: WishStore | "";
  series: "" | "yes" | "no";
  edition: "" | "exact" | "any";
  topPick: boolean;
  secondhand: boolean;
  readIt: boolean;
  sort: WishSort;
};
export const NO_FILTERS: WishFilters = { format: "", store: "", series: "", edition: "", topPick: false, secondhand: false, readIt: false, sort: "top" };

export function filterWishes(wishes: Wish[], f: WishFilters): Wish[] {
  const kept = wishes.filter(
    (w) =>
      (!f.format || acceptsFormat(w, f.format)) &&
      (!f.store || w.links.some((l) => l.store === f.store)) &&
      (!f.series || (f.series === "yes") === !!w.series) &&
      (!f.edition || (f.edition === "exact") === w.exactEdition) &&
      (!f.topPick || w.topPick) &&
      (!f.secondhand || w.secondhandOk) &&
      (!f.readIt || w.readIt),
  );
  const byTitle = (a: Wish, b: Wish) => alphaCompare(a.title, b.title);
  const byAuthor = (a: Wish, b: Wish) =>
    alphaCompare(authorSortKey(a.authors[0]), authorSortKey(b.authors[0])) ||
    alphaCompare(a.series ?? "", b.series ?? "") ||
    (a.seriesNumber ?? 0) - (b.seriesNumber ?? 0) ||
    byTitle(a, b);
  const newest = (a: Wish, b: Wish) => b.addedAt.localeCompare(a.addedAt);
  const sorts: Record<WishSort, (a: Wish, b: Wish) => number> = {
    top: (a, b) => Number(b.topPick) - Number(a.topPick) || byAuthor(a, b),
    new: (a, b) => newest(a, b) || byTitle(a, b),
    title: byTitle,
    author: byAuthor,
  };
  return [...kept].sort(sorts[f.sort]);
}

const surname = (name: string) => words(name).at(-1) ?? "";

// The book in her library that a wish is for: the same title, and an author
// in common when both have one.
export function ownedBook(wish: Pick<Wish, "title" | "authors">, books: LibraryBook[]): LibraryBook | null {
  const title = words(wish.title).join(" ");
  if (!title) return null;
  const names = new Set(wish.authors.map(surname));
  return (
    books.find(
      (b) =>
        words(b.title).join(" ") === title && (!names.size || !b.authors.length || b.authors.some((a) => names.has(surname(a)))),
    ) ?? null
  );
}

// Formats she already owns that the wish asks for (so it may be done).
export function ownedWanted(wish: Wish, book: LibraryBook | null): CopyFormat[] {
  if (!book) return [];
  return [...new Set(book.copies.map((c) => c.format))].filter((f) => acceptsFormat(wish, f));
}

// Wishes matching what someone typed: every word must start a word in the
// title, author or series. Exact titles first.
export function findWishes(wishes: Wish[], query: string): { wish: Wish; score: number }[] {
  const q = words(query);
  if (!q.length) return [];
  const qJoined = q.join(" ");
  return wishes
    .flatMap((wish) => {
      const titleWords = words(wish.title);
      const all = [...titleWords, ...wish.authors.flatMap(words), ...(wish.series ? words(wish.series) : [])];
      if (!q.every((w) => all.some((x) => x.startsWith(w)))) return [];
      const title = titleWords.join(" ");
      const score =
        title === qJoined ? 100
        : title.startsWith(qJoined) ? 80
        : q.every((w) => titleWords.some((x) => x.startsWith(w))) ? 60
        : 30;
      return [{ wish, score }];
    })
    .sort((a, b) => b.score - a.score || alphaCompare(a.wish.title, b.wish.title));
}

// "I'm collecting": authors and series she wants more of, so a guest can buy
// a book that isn't on the wishlist yet.
export type Collecting = {
  id: string;
  kind: "author" | "series";
  name: string;
  author: string | null;
  formats: CopyFormat[];
  editionNote: string | null;
  note: string | null;
};

const same = (a: string, b: string) => {
  const x = words(a).filter((w) => w !== "series").join(" ");
  return !!x && x === words(b).filter((w) => w !== "series").join(" ");
};

export function sortCollecting(goals: Collecting[]) {
  return [...goals].sort(
    (a, b) =>
      alphaCompare(authorSortKey(a.kind === "author" ? a.name : (a.author ?? a.name)), authorSortKey(b.kind === "author" ? b.name : (b.author ?? b.name))) ||
      Number(a.kind === "series") - Number(b.kind === "series") ||
      alphaCompare(a.name, b.name),
  );
}

// Goals that cover a book: by one of its authors, or in its series.
export function collectingFor(goals: Collecting[], book: { authors: string[]; series?: string | null }) {
  return goals.filter((g) =>
    g.kind === "author" ? book.authors.some((a) => same(a, g.name)) : !!book.series && same(book.series, g.name),
  );
}

// Goals matching what someone typed: every word must start a word in the
// name (or the series' author).
export function findCollecting(goals: Collecting[], query: string) {
  const q = words(query);
  if (!q.length) return [];
  return goals.filter((g) => {
    const all = [...words(g.name), ...(g.author ? words(g.author) : [])];
    return q.every((w) => all.some((x) => x.startsWith(w)));
  });
}

// "Everything by Freya Marske" / "The Kate Daniels series by Ilona Andrews".
export function collectingTitle(g: Collecting) {
  return g.kind === "author" ? `Everything by ${g.name}` : `The ${g.name.replace(/\s+series$/i, "")} series${g.author ? ` by ${g.author}` : ""}`;
}

// Ebooks and audiobooks can't be wrapped up, so guests are sent to a gift card
// instead of the book's page (her own view keeps the real link).
export const GIFT_CARDS: Partial<Record<WishStore, { label: string; url: string }>> = {
  kobo: { label: "Kobo gift card", url: "https://www.kobo.com/ca/en/p/giftcards" },
  librofm: { label: "Libro.fm credits", url: "https://libro.fm/gift" },
};
