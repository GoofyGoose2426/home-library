import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { signCoverPaths } from "./covers";
import { alphaCompare } from "./library-filters";
import type { CopyFormat, CopySource } from "./library";
import type { Audience, ListTag, TagKind } from "./classification";
import type { Recommendation } from "./ratings";
import type { IdentityCategory, IdentityValue } from "./representation";

export type FieldSource = { source: string; confirmed: boolean };

export type BookCopy = {
  id: string;
  format: CopyFormat;
  source: CopySource;
  publisher: string | null;
  edition: string | null;
  editionType: string | null;
  isbn13: string | null;
  isbn10: string | null;
  coverUrl: string | null;
  // "photo" when it's Alexandra's own photo, otherwise where the image is hosted.
  coverKind: "photo" | "openlibrary" | "other" | null;
  coverConfirmed: boolean;
  pages: number | null;
  audioMinutes: number | null;
  estWords: number | null;
  containsFrom: number | null;
  containsTo: number | null;
  bonusNotes: string | null;
  keepsakeNotes: string | null;
  onLoanTo: string | null;
  narrators: string[];
  sources: Record<string, FieldSource>;
  goneAt: string | null;
  goneReason: "sold" | "donated" | "gave_away" | "lost" | "other" | null;
  audioPerformance: number | null;
  audioNote: string | null;
};

export type SeriesBook = {
  id: string;
  title: string;
  number: number | null;
  readStatus: string;
  formats: CopyFormat[];
};

export type TitleReview = {
  body: string | null;
  brokeMyBrain: boolean | null;
  moods: string[];
  wouldReread: boolean | null;
  favouriteQuote: string | null;
  confirmedSpice: string | null;
};

// One story, essay, poem or novel inside a book. part: the part of the book
// it sits in. alsoIn: her other collections with the same piece. ownBooks:
// the same thing as a book of its own, when she owns that too.
export type BookPiece = {
  id: string;
  title: string;
  kind: string;
  part: string | null;
  isRead: boolean;
  authors: { id: string; name: string }[];
  alsoIn: { id: string; title: string }[];
  ownBooks: { id: string; title: string }[];
  rating: number | null;
  note: string | null;
};

export type Book = {
  id: string;
  title: string;
  subtitle: string | null;
  credits: { id: string; name: string; role: string }[];
  // What each writing credit has said about themselves (not narrators).
  authorIdentities: { personId: string; checkedAt: string | null; values: Pick<IdentityValue, "category" | "value" | "confirmed">[] }[];
  characterReps: IdentityValue[];
  ownVoices: boolean | null;
  series: { id: string; name: string; number: number | null; books: SeriesBook[] } | null;
  readStatus: "unread" | "partly_read" | "read";
  bookType: string;
  isReference: boolean;
  needsCheck: boolean;
  checkNote: string | null;
  reviewCleared: ("cover" | "author")[];
  description: string | null;
  firstPublished: number | null;
  typicalPages: number | null;
  romanticSubplot: boolean | null;
  spice: string | null;
  storyFocus: string | null;
  vibeMain: string | null;
  vibeSecond: string | null;
  rating: number | null;
  writingQuality: number | null;
  recommendation: Recommendation | null;
  // Her written review (Phase 3). Stars, writing and recommendation are above.
  review: TitleReview;
  // A collection's contents, in order, each with its own optional review.
  pieces: BookPiece[];
  // Every list value on the book (genres, subgenres, tropes…), with its source.
  tags: { id: string; name: string; kind: TagKind; source: string; confirmed: boolean }[];
  audience: Audience | null;
  // Copies she owns now; ones she's parted with are in goneCopies.
  copies: BookCopy[];
  goneCopies: BookCopy[];
  sources: Record<string, FieldSource>;
  // Existing names, offered as suggestions when editing.
  seriesNames: string[];
  peopleNames: string[];
  // Every list, for the classification editor.
  lists: ListTag[];
};

const FORMAT_ORDER: CopyFormat[] = ["hardcover", "trade_paperback", "mass_market", "print_unknown", "ebook", "audiobook"];

type Person = { name: string } | null;
type PieceRow = {
  id: string;
  position: number;
  piece_title: string;
  kind: string;
  part: string | null;
  is_read: boolean;
  credits: { position: number; people: { id: string; name: string } | null }[];
  reviews: { rating: number | null; body: string | null }[];
};
type CreditPerson = {
  id: string;
  name: string;
  identity_checked_at: string | null;
  author_identities: { category: IdentityCategory; value: string; confirmed: boolean }[];
} | null;

// "Mr Hoddy" and "Mr. Hoddy" are the same story.
const pieceKey = (title: string) =>
  title
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['\u2018\u2019]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

// Which other collections she owns hold the same stories: same title, and at
// least one author in common.
async function otherCollections(supabase: SupabaseClient, titleId: string, pieces: PieceRow[]) {
  const found = new Map<string, { id: string; title: string }[]>();
  const people = [...new Set(pieces.flatMap((p) => p.credits.flatMap((c) => (c.people ? [c.people.id] : []))))];
  if (!people.length) return found;
  const { data, error } = await supabase
    .from("credits")
    .select("person_id, pieces!inner(piece_title, title_id, titles(id, title, copies(gone_at)))")
    .in("person_id", people)
    .neq("pieces.title_id", titleId);
  if (error) throw new Error(error.message);
  const others = new Map<string, Map<string, { id: string; title: string }>>();
  for (const row of data as unknown as {
    person_id: string;
    pieces: { piece_title: string; titles: { id: string; title: string; copies: { gone_at: string | null }[] } | null };
  }[]) {
    const book = row.pieces.titles;
    if (!book || !book.copies.some((c) => !c.gone_at)) continue;
    const key = `${row.person_id} ${pieceKey(row.pieces.piece_title)}`;
    others.set(key, (others.get(key) ?? new Map()).set(book.id, { id: book.id, title: book.title }));
  }
  for (const p of pieces) {
    const books = new Map(p.credits.flatMap((c) => (c.people ? [...(others.get(`${c.people.id} ${pieceKey(p.piece_title)}`) ?? [])] : [])));
    if (books.size) found.set(p.id, [...books.values()].sort((a, b) => alphaCompare(a.title, b.title)));
  }
  return found;
}

// Which of the pieces she also owns as a book of its own (First Test inside the
// Protector of the Small Quartet): same title and an author in common. A book
// with contents of its own is skipped: the story "Someone Like You" isn't the
// collection Someone Like You.
async function separateBooks(supabase: SupabaseClient, titleId: string, pieces: PieceRow[]) {
  const found = new Map<string, { id: string; title: string }[]>();
  const people = [...new Set(pieces.flatMap((p) => p.credits.flatMap((c) => (c.people ? [c.people.id] : []))))];
  if (!people.length) return found;
  const { data, error } = await supabase
    .from("credits")
    .select("person_id, titles!inner(id, title, copies(gone_at), pieces(count))")
    .in("person_id", people)
    .neq("title_id", titleId);
  if (error) throw new Error(error.message);
  const books = data as unknown as {
    person_id: string;
    titles: { id: string; title: string; copies: { gone_at: string | null }[]; pieces: { count: number }[] };
  }[];
  for (const p of pieces) {
    const authors = p.credits.flatMap((c) => (c.people ? [c.people.id] : []));
    const key = pieceKey(p.piece_title);
    const matches = new Map(
      books
        .filter(
          ({ person_id, titles: b }) =>
            authors.includes(person_id) && pieceKey(b.title) === key && !b.pieces[0]?.count && b.copies.some((c) => !c.gone_at),
        )
        .map(({ titles: b }) => [b.id, { id: b.id, title: b.title }]),
    );
    if (matches.size) found.set(p.id, [...matches.values()]);
  }
  return found;
}

export async function namesOf(supabase: SupabaseClient, table: "series" | "people") {
  const names: string[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(table).select("name").order("name").range(from, from + 999);
    if (error) throw new Error(error.message);
    names.push(...(data ?? []).map((r) => r.name as string));
    if ((data ?? []).length < 1000) return names;
  }
}

// Every list value (not the rough genres), in list order, with its parents.
export async function loadLists(supabase: SupabaseClient): Promise<ListTag[]> {
  const [tags, parents] = await Promise.all([
    supabase.from("tags").select("id, kind, name, sort_order").neq("kind", "rough_genre").range(0, 4999),
    supabase.from("tag_parents").select("tag_id, parent_id").range(0, 9999),
  ]);
  if (tags.error) throw new Error(tags.error.message);
  if (parents.error) throw new Error(parents.error.message);
  const parentsOf = new Map<string, string[]>();
  for (const p of parents.data ?? []) parentsOf.set(p.tag_id, [...(parentsOf.get(p.tag_id) ?? []), p.parent_id]);
  return (tags.data ?? [])
    .sort((a, b) => (a.sort_order ?? 9999) - (b.sort_order ?? 9999) || a.name.localeCompare(b.name))
    .map((t) => ({ id: t.id, kind: t.kind, name: t.name, parentIds: parentsOf.get(t.id) ?? [] }));
}

// shared: for the view-only link, which may not read loans, keepsake notes,
// why a copy left, or her private cover photos.
export async function loadBook(
  supabase: SupabaseClient,
  id: string,
  { shared = false }: { shared?: boolean } = {},
): Promise<Book | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;

  const { data: t, error } = await supabase
    .from("titles")
    .select(
      `id, title, subtitle, read_status, book_type, is_reference, needs_check, check_note, review_cleared, description, audience, own_voices,
       first_published, typical_pages,
       romantic_subplot, spice, story_focus, vibe_main, vibe_second, series_id, series_number,
       series(id, name),
       reviews(rating, writing_quality, recommendation, body, broke_my_brain, mood_reactions, would_reread, favourite_quote, confirmed_spice),
       pieces(id, position, piece_title, kind, part, is_read, credits(position, people(id, name)), reviews(rating, body)),
       credits(role, position, people(id, name, identity_checked_at, author_identities(category, value, confirmed))),
       character_representations(id, category, value, character_name, source, source_url, quote, confirmed),
       title_tags(source, confirmed, tags(id, kind, name)),
       copies(id, format, source, publisher, edition, edition_type, isbn13, isbn10, cover_url, cover_confirmed,
              pages, audio_minutes, est_words, contains_from, contains_to, bonus_notes, gone_at,
              ${shared ? "" : "cover_path, keepsake_notes, on_loan_to, gone_reason,"} credits(role, position, people(name)),
              reviews(audio_performance, body))`,
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!t) return null;

  const copyIds = t.copies.map((c: { id: string }) => c.id);
  const { data: sourceRows, error: sourceError } = await supabase
    .from("field_sources")
    .select("entity_table, entity_id, field, source, confirmed")
    .in("entity_id", [t.id, ...copyIds]);
  if (sourceError) throw new Error(sourceError.message);
  const sourcesFor = (entityId: string) =>
    Object.fromEntries(
      (sourceRows ?? [])
        .filter((s) => s.entity_id === entityId)
        .map((s) => [s.field, { source: s.source, confirmed: s.confirmed }]),
    );

  let series: Book["series"] = null;
  const seriesRow = t.series as unknown as { id: string; name: string } | null;
  if (seriesRow) {
    const { data: siblings, error: siblingError } = await supabase
      .from("titles")
      .select("id, title, series_number, read_status, copies(format, gone_at)")
      .eq("series_id", seriesRow.id);
    if (siblingError) throw new Error(siblingError.message);
    series = {
      id: seriesRow.id,
      name: seriesRow.name,
      number: t.series_number,
      books: (siblings ?? [])
        .map((s) => ({ ...s, copies: (s.copies as { format: CopyFormat; gone_at: string | null }[]).filter((c) => !c.gone_at) }))
        .filter((s) => s.copies.length > 0 || s.id === t.id)
        .map((s) => ({
          id: s.id,
          title: s.title,
          number: s.series_number,
          readStatus: s.read_status,
          formats: [...new Set(s.copies.map((c) => c.format))],
        }))
        .sort((a, b) => (a.number ?? 999) - (b.number ?? 999) || alphaCompare(a.title, b.title)),
    };
  }

  const creditRows = (t.credits as unknown as { role: string; position: number; people: CreditPerson }[])
    .sort((a, b) => a.position - b.position)
    .flatMap((c) => (c.people ? [{ ...c, people: c.people }] : []));
  const credits = creditRows.map((c) => ({ id: c.people.id, name: c.people.name, role: c.role }));
  const authorIdentities = [
    ...new Map(
      creditRows
        .filter((c) => c.role !== "narrator")
        .map((c) => [c.people.id, { personId: c.people.id, checkedAt: c.people.identity_checked_at, values: c.people.author_identities }]),
    ).values(),
  ];

  const pieceRows = (t.pieces as unknown as PieceRow[]).sort((a, b) => a.position - b.position);
  const [alsoIn, ownBooks, seriesNames, peopleNames, lists, signed] = await Promise.all([
    otherCollections(supabase, t.id, pieceRows),
    separateBooks(supabase, t.id, pieceRows),
    namesOf(supabase, "series"),
    namesOf(supabase, "people"),
    loadLists(supabase),
    signCoverPaths(
      supabase,
      (t.copies as unknown as { cover_path: string | null }[]).flatMap((c) => (c.cover_path ? [c.cover_path] : [])),
    ),
  ]);

  const allCopies: BookCopy[] = (t.copies as unknown as Record<string, unknown>[])
    .map((c) => ({
      id: c.id as string,
      format: c.format as CopyFormat,
      source: c.source as CopySource,
      publisher: c.publisher as string | null,
      edition: c.edition as string | null,
      editionType: c.edition_type as string | null,
      isbn13: c.isbn13 as string | null,
      isbn10: c.isbn10 as string | null,
      coverUrl: c.cover_path ? (signed.get(c.cover_path as string) ?? null) : (c.cover_url as string | null),
      coverKind: (c.cover_path
        ? "photo"
        : !c.cover_url
          ? null
          : String(c.cover_url).startsWith("https://covers.openlibrary.org/")
            ? "openlibrary"
            : "other") as BookCopy["coverKind"],
      coverConfirmed: c.cover_confirmed as boolean,
      pages: c.pages as number | null,
      audioMinutes: c.audio_minutes as number | null,
      estWords: c.est_words as number | null,
      containsFrom: c.contains_from as number | null,
      containsTo: c.contains_to as number | null,
      bonusNotes: c.bonus_notes as string | null,
      keepsakeNotes: (c.keepsake_notes as string | null) ?? null,
      onLoanTo: (c.on_loan_to as string | null) ?? null,
      narrators: (c.credits as { role: string; position: number; people: Person }[])
        .filter((cr) => cr.role === "narrator")
        .sort((a, b) => a.position - b.position)
        .flatMap((cr) => (cr.people ? [cr.people.name] : [])),
      sources: sourcesFor(c.id as string),
      goneAt: c.gone_at as string | null,
      goneReason: (c.gone_reason as BookCopy["goneReason"]) ?? null,
      audioPerformance: (c.reviews as { audio_performance: number | null }[])[0]?.audio_performance ?? null,
      audioNote: (c.reviews as { body: string | null }[])[0]?.body ?? null,
    }))
    .sort((a, b) => FORMAT_ORDER.indexOf(a.format) - FORMAT_ORDER.indexOf(b.format));

  const review = (
    t.reviews as unknown as {
      rating: number | null;
      writing_quality: number | null;
      recommendation: Recommendation | null;
      body: string | null;
      broke_my_brain: boolean | null;
      mood_reactions: string[];
      would_reread: boolean | null;
      favourite_quote: string | null;
      confirmed_spice: string | null;
    }[]
  )[0];

  return {
    seriesNames,
    peopleNames,
    lists,
    id: t.id,
    title: t.title,
    subtitle: t.subtitle,
    credits,
    authorIdentities,
    characterReps: (
      t.character_representations as unknown as {
        id: string;
        category: IdentityCategory;
        value: string;
        character_name: string | null;
        source: string;
        source_url: string | null;
        quote: string | null;
        confirmed: boolean;
      }[]
    )
      .map((r) => ({
        id: r.id,
        category: r.category,
        value: r.value,
        characterName: r.character_name,
        source: r.source,
        sourceUrl: r.source_url,
        quote: r.quote,
        confirmed: r.confirmed,
      }))
      .sort((a, b) => a.value.localeCompare(b.value)),
    ownVoices: t.own_voices,
    series,
    readStatus: t.read_status,
    bookType: t.book_type,
    isReference: t.is_reference,
    needsCheck: t.needs_check,
    checkNote: t.check_note,
    reviewCleared: (t.review_cleared ?? []) as Book["reviewCleared"],
    description: t.description,
    firstPublished: t.first_published,
    typicalPages: t.typical_pages,
    romanticSubplot: t.romantic_subplot,
    spice: t.spice,
    storyFocus: t.story_focus,
    vibeMain: t.vibe_main,
    vibeSecond: t.vibe_second,
    rating: review?.rating != null ? Number(review.rating) : null,
    writingQuality: review?.writing_quality ?? null,
    recommendation: review?.recommendation ?? null,
    review: {
      body: review?.body ?? null,
      brokeMyBrain: review?.broke_my_brain ?? null,
      moods: review?.mood_reactions ?? [],
      wouldReread: review?.would_reread ?? null,
      favouriteQuote: review?.favourite_quote ?? null,
      confirmedSpice: review?.confirmed_spice ?? null,
    },
    pieces: pieceRows.map((p) => ({
        id: p.id,
        title: p.piece_title,
        kind: p.kind,
        part: p.part,
        isRead: p.is_read,
        authors: p.credits.sort((a, b) => a.position - b.position).flatMap((c) => (c.people ? [{ id: c.people.id, name: c.people.name }] : [])),
        alsoIn: alsoIn.get(p.id) ?? [],
        ownBooks: ownBooks.get(p.id) ?? [],
        rating: p.reviews[0]?.rating != null ? Number(p.reviews[0].rating) : null,
        note: p.reviews[0]?.body ?? null,
      })),
    tags: (t.title_tags as unknown as { source: string; confirmed: boolean; tags: { id: string; kind: TagKind; name: string } | null }[])
      .flatMap((tt) => (tt.tags ? [{ ...tt.tags, source: tt.source, confirmed: tt.confirmed }] : [])),
    audience: t.audience,
    copies: allCopies.filter((c) => !c.goneAt),
    goneCopies: allCopies.filter((c) => c.goneAt),
    sources: sourcesFor(t.id),
  };
}
