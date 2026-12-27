"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ownerClient } from "@/lib/supabase/owner";
import type { GoneReason } from "@/lib/gone";
import {
  AUDIENCE,
  SPICE,
  STORY_FOCUS,
  VIBE,
  type Audience,
  type Spice,
  type StoryFocus,
  type TagKind,
  type Vibe,
} from "@/lib/classification";
import { isQuarterStar, type Recommendation } from "@/lib/ratings";
import { isMood } from "@/lib/moods";
import { chartType, parseLookup } from "@/lib/ask";
import { isGotHow, type Got, type Streak } from "@/lib/got-how";

// Quick edits. Each one records Alexandra as the source of the value, which
// stops any later prefill from overwriting it (see field_sources_protect).

const UUID = /^[0-9a-f-]{36}$/i;
const RECOMMENDATIONS: Recommendation[] = ["no", "everyone", "specific"];
const PRINT_TYPES = ["hardcover", "trade_paperback", "mass_market", "print_unknown"] as const;
type PrintType = (typeof PRINT_TYPES)[number];

function check(ok: boolean, message = "That change isn't valid.") {
  if (!ok) throw new Error(message);
}

async function must(promise: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await promise;
  if (error) throw new Error(error.message);
}

async function markMine(supabase: SupabaseClient, table: "titles" | "copies", ids: string[], field: string) {
  if (!ids.length) return;
  await must(
    supabase.from("field_sources").upsert(
      ids.map((id) => ({ entity_table: table, entity_id: id, field, source: "alexandra", confirmed: true })),
      { onConflict: "entity_table,entity_id,field" },
    ),
  );
}

function refresh(titleId?: string) {
  revalidatePath("/");
  // The count of books left to read is there.
  revalidatePath("/spree-reading", "layout");
  if (titleId) revalidatePath(`/books/${titleId}`);
}

async function titleOfCopy(supabase: SupabaseClient, copyId: string) {
  const { data, error } = await supabase.from("copies").select("title_id").eq("id", copyId).maybeSingle();
  if (error) throw new Error(error.message);
  check(!!data, "That copy wasn't found.");
  return data!.title_id as string;
}

export async function setReadStatus(titleId: string, status: "read" | "unread") {
  check(UUID.test(titleId) && (status === "read" || status === "unread"));
  const { supabase } = await ownerClient();
  const { count, error } = await supabase
    .from("pieces")
    .select("id", { count: "exact", head: true })
    .eq("title_id", titleId);
  if (error) throw new Error(error.message);
  check(!count, "This is a collection: tick its pieces instead.");
  await must(supabase.from("titles").update({ read_status: status }).eq("id", titleId));
  await markMine(supabase, "titles", [titleId], "read_status");
  refresh(titleId);
}

export type ReviewPatch = {
  rating?: number | null;
  writingQuality?: number | null;
  recommendation?: Recommendation | null;
};

// Her ratings for a book. Writing quality and the recommendation go with a
// star rating, so clearing the stars clears them too.
export async function setReview(titleId: string, patch: ReviewPatch) {
  check(
    UUID.test(titleId) &&
      (patch.rating === undefined || patch.rating === null || isQuarterStar(patch.rating)) &&
      (patch.writingQuality == null || (Number.isInteger(patch.writingQuality) && patch.writingQuality >= 1 && patch.writingQuality <= 5)) &&
      (patch.recommendation == null || RECOMMENDATIONS.includes(patch.recommendation)),
  );
  const { supabase } = await ownerClient();
  const { data: existing, error } = await supabase
    .from("reviews")
    .select("id, rating, writing_quality, recommendation")
    .eq("title_id", titleId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const next = {
    rating: patch.rating !== undefined ? patch.rating : (existing?.rating ?? null),
    writing_quality: patch.writingQuality !== undefined ? patch.writingQuality : (existing?.writing_quality ?? null),
    recommendation: patch.recommendation !== undefined ? patch.recommendation : (existing?.recommendation ?? null),
  };
  if (next.rating === null) {
    check(patch.writingQuality == null && patch.recommendation == null, "Choose a star rating first.");
    next.writing_quality = null;
    next.recommendation = null;
  }
  if (existing) {
    await must(supabase.from("reviews").update(next).eq("id", existing.id));
  } else if (next.rating !== null) {
    await must(supabase.from("reviews").insert({ title_id: titleId, ...next }));
  }
  refresh(titleId);
}

// How an audiobook's narration was, with an optional note.
export async function setAudioReview(copyId: string, performance: number | null, note: string | null) {
  check(
    UUID.test(copyId) &&
      (performance === null || (Number.isInteger(performance) && performance >= 1 && performance <= 5)) &&
      (note === null || (typeof note === "string" && note.length <= 2000)),
  );
  const { supabase } = await ownerClient();
  const titleId = await titleOfCopy(supabase, copyId);
  const { data: existing, error } = await supabase.from("reviews").select("id").eq("copy_id", copyId).maybeSingle();
  if (error) throw new Error(error.message);
  const values = { audio_performance: performance, body: note?.trim() || null };
  if (existing) {
    await must(supabase.from("reviews").update(values).eq("id", existing.id));
  } else if (values.audio_performance !== null || values.body !== null) {
    await must(supabase.from("reviews").insert({ copy_id: copyId, ...values }));
  }
  refresh(titleId);
}

export async function setReference(titleId: string, isReference: boolean) {
  check(UUID.test(titleId) && typeof isReference === "boolean");
  const { supabase } = await ownerClient();
  await must(supabase.from("titles").update({ is_reference: isReference }).eq("id", titleId));
  await markMine(supabase, "titles", [titleId], "is_reference");
  refresh(titleId);
}

export async function setLoan(copyId: string, name: string | null) {
  const value = name?.trim() || null;
  check(UUID.test(copyId) && (value === null || value.length <= 80));
  const { supabase } = await ownerClient();
  await must(supabase.from("copies").update({ on_loan_to: value }).eq("id", copyId));
  await markMine(supabase, "copies", [copyId], "on_loan_to");
  refresh(await titleOfCopy(supabase, copyId));
}

export async function setKeepsake(copyId: string, notes: string | null) {
  const value = notes?.trim() || null;
  check(UUID.test(copyId) && (value === null || value.length <= 1000));
  const { supabase } = await ownerClient();
  await must(supabase.from("copies").update({ keepsake_notes: value }).eq("id", copyId));
  await markMine(supabase, "copies", [copyId], "keepsake_notes");
  refresh(await titleOfCopy(supabase, copyId));
}

const CREDIT_ROLES = ["author", "writer", "artist", "editor", "translator"] as const;
const BOOK_TYPES = ["prose", "graphic_novel", "manga", "comic_collection", "picture_book", "poetry"] as const;

export type DetailsInput = {
  title: string;
  subtitle: string;
  bookType: (typeof BOOK_TYPES)[number];
  series: string;
  seriesNumber: number | null;
  credits: { name: string; role: (typeof CREDIT_ROLES)[number] }[];
  narrators: { copyId: string; names: string[] }[];
  clearCheck: boolean;
};

// Saves a book's own details in one all-or-nothing database call. Returns
// the problem as text, because thrown errors are hidden in production.
export async function saveDetails(titleId: string, d: DetailsInput): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await saveDetailsOrThrow(titleId, d);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't save the details." };
  }
}

async function saveDetailsOrThrow(titleId: string, d: DetailsInput) {
  const short = (s: unknown, max: number) => typeof s === "string" && s.length <= max;
  check(
    UUID.test(titleId) &&
      short(d.title, 300) && d.title.trim().length > 0 &&
      short(d.subtitle, 300) && short(d.series, 200) &&
      BOOK_TYPES.includes(d.bookType) &&
      (d.seriesNumber === null || (Number.isFinite(d.seriesNumber) && d.seriesNumber >= 0 && d.seriesNumber < 10000)) &&
      Array.isArray(d.credits) && d.credits.length <= 50 &&
      d.credits.every((c) => short(c.name, 200) && CREDIT_ROLES.includes(c.role)) &&
      Array.isArray(d.narrators) && d.narrators.length <= 10 &&
      d.narrators.every((n) => UUID.test(n.copyId) && Array.isArray(n.names) && n.names.length <= 20 && n.names.every((x) => short(x, 200))) &&
      typeof d.clearCheck === "boolean",
  );
  const { supabase } = await ownerClient();
  const { error } = await supabase.rpc("save_title_details", {
    p_title_id: titleId,
    p_title: d.title,
    p_subtitle: d.subtitle,
    p_book_type: d.bookType,
    p_series: d.series,
    p_series_number: d.series.trim() ? d.seriesNumber : null,
    p_credits: d.credits,
    p_narrators: d.narrators.map((n) => ({ copy_id: n.copyId, names: n.names })),
    p_clear_check: d.clearCheck,
  });
  if (error) throw new Error(error.message);
  refresh(titleId);
}

// Sets the print type on print copies only; ebooks and audiobooks are left alone.
export async function setPrintType(copyIds: string[], format: PrintType) {
  check(
    copyIds.length > 0 && copyIds.length <= 500 && copyIds.every((id) => UUID.test(id)) && PRINT_TYPES.includes(format),
  );
  const { supabase } = await ownerClient();
  const { data, error } = await supabase
    .from("copies")
    .update({ format })
    .in("id", copyIds)
    .in("format", PRINT_TYPES)
    .select("id, title_id");
  if (error) throw new Error(error.message);
  await markMine(supabase, "copies", (data ?? []).map((c) => c.id), "format");
  refresh();
  for (const t of new Set((data ?? []).map((c) => c.title_id as string))) revalidatePath(`/books/${t}`);
  return (data ?? []).length;
}

// Ticks a story, essay or poem in a collection. The collection is Read when
// every piece is ticked, Partly read when some are, Unread when none are.
export async function setPieceRead(pieceId: string, isRead: boolean) {
  check(UUID.test(pieceId) && typeof isRead === "boolean");
  const { supabase } = await ownerClient();
  const { data: piece, error } = await supabase
    .from("pieces")
    .update({ is_read: isRead })
    .eq("id", pieceId)
    .select("title_id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  check(!!piece, "That piece wasn't found.");
  const status = await recountPieces(supabase, piece!.title_id);
  refresh(piece!.title_id);
  return status;
}

// A collection's status follows its ticked pieces. With no pieces left, the
// status stays as it was.
async function recountPieces(supabase: SupabaseClient, titleId: string) {
  const { data: all, error } = await supabase.from("pieces").select("is_read").eq("title_id", titleId);
  if (error) throw new Error(error.message);
  if (!all?.length) return null;
  const done = all.filter((p) => p.is_read).length;
  const status = done === 0 ? "unread" : done === all.length ? "read" : "partly_read";
  await must(supabase.from("titles").update({ read_status: status }).eq("id", titleId));
  await markMine(supabase, "titles", [titleId], "read_status");
  return status;
}

// ---------------------------------------------------------------------------
// Covers, per copy. Each choice is marked as Alexandra's, so the cover finder
// never replaces it. A photo she replaces or removes is deleted from storage.

type Result = { ok: true } | { ok: false; error: string };

async function asResult(work: () => Promise<void>): Promise<Result> {
  try {
    await work();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't save the cover." };
  }
}

async function replaceCover(copyId: string, cover: { cover_url: string | null; cover_path: string | null; confirmed: boolean }) {
  const { supabase } = await ownerClient();
  const { data: before, error } = await supabase
    .from("copies")
    .select("title_id, cover_path")
    .eq("id", copyId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  check(!!before, "That copy wasn't found.");
  await must(
    supabase
      .from("copies")
      .update({ cover_url: cover.cover_url, cover_path: cover.cover_path, cover_confirmed: cover.confirmed })
      .eq("id", copyId),
  );
  await markMine(supabase, "copies", [copyId], "cover_url");
  if (before!.cover_path && before!.cover_path !== cover.cover_path) {
    await supabase.storage.from("covers").remove([before!.cover_path as string]);
  }
  refresh(before!.title_id as string);
}

// "This cover is right": confirms a best-guess cover, keeping where it came from.
export async function confirmCopyCover(copyId: string): Promise<Result> {
  return asResult(async () => {
    check(UUID.test(copyId));
    const { supabase } = await ownerClient();
    const titleId = await titleOfCopy(supabase, copyId);
    await must(supabase.from("copies").update({ cover_confirmed: true }).eq("id", copyId).not("cover_url", "is", null));
    await must(
      supabase.from("field_sources").update({ confirmed: true })
        .eq("entity_table", "copies").eq("entity_id", copyId).eq("field", "cover_url"),
    );
    refresh(titleId);
  });
}

// A cover chosen from Open Library's images (by its cover number).
export async function setCoverFromOpenLibrary(copyId: string, coverId: number): Promise<Result> {
  return asResult(async () => {
    check(UUID.test(copyId) && Number.isInteger(coverId) && coverId > 0 && coverId < 1e10);
    await replaceCover(copyId, {
      cover_url: `https://covers.openlibrary.org/b/id/${coverId}-M.jpg`,
      cover_path: null,
      confirmed: true,
    });
  });
}

// A photo she uploaded to her own folder: <her id>/<copy id>/<time>.jpg
export async function setCoverPhoto(copyId: string, path: string): Promise<Result> {
  return asResult(async () => {
    const { ownerId } = await ownerClient();
    check(
      UUID.test(copyId) && new RegExp(`^${ownerId}/${copyId}/\\d{10,16}\\.jpg$`).test(path),
      "That photo wasn't saved in the right place.",
    );
    await replaceCover(copyId, { cover_url: null, cover_path: path, confirmed: true });
  });
}

export async function removeCopyCover(copyId: string): Promise<Result> {
  return asResult(async () => {
    check(UUID.test(copyId));
    await replaceCover(copyId, { cover_url: null, cover_path: null, confirmed: false });
  });
}

// ---------------------------------------------------------------------------
// Adding books and copies (one all-or-nothing database call).

const FORMATS = ["hardcover", "trade_paperback", "mass_market", "print_unknown", "ebook", "audiobook"] as const;
const SOURCES = ["shelf", "kobo", "audible", "librofm", "other"] as const;

export type NewCopy = {
  format: (typeof FORMATS)[number];
  source: (typeof SOURCES)[number];
  isbn13: string;
  publisher: string;
  pages: number | null;
  coverUrl: string;
  onLoanTo: string;
  narrators: string[];
  // Looked up while adding (see app/add/actions.ts), when she kept them.
  estWords?: number | null;
  sources?: Partial<Record<"publisher" | "pages" | "est_words", LookupSource>>;
};

type LookupSource = "openlibrary" | "googlebooks";
const LOOKUP_SOURCES = ["openlibrary", "googlebooks"];
const sourcesOk = (s: unknown, fields: string[]) =>
  s === undefined ||
  (typeof s === "object" && s !== null &&
    Object.entries(s).every(([k, v]) => fields.includes(k) && LOOKUP_SOURCES.includes(v as string)));

export type NewBook = {
  title: string;
  subtitle: string;
  bookType: DetailsInput["bookType"];
  readStatus: "read" | "unread";
  series: string;
  seriesNumber: number | null;
  credits: DetailsInput["credits"];
  // Looked up while adding, kept by her in the form.
  description?: string;
  firstPublished?: number | null;
  typicalPages?: number | null;
  openlibraryKey?: string;
  lookedUp?: boolean;
  sources?: Partial<Record<"series" | "description" | "first_published" | "typical_pages", LookupSource>>;
};

// Adds a new book with its first copy, or (with titleId) a copy of a book
// she already has. Returns the book's id to open its page, and her days
// without buying books now (null if they couldn't be read).
export async function addBook(
  titleId: string | null,
  book: NewBook | null,
  copy: NewCopy,
  got: Got,
): Promise<{ ok: true; titleId: string; streak: Streak | null } | { ok: false; error: string }> {
  try {
    const short = (s: unknown, max: number) => typeof s === "string" && s.length <= max;
    check(
      FORMATS.includes(copy.format) &&
        SOURCES.includes(copy.source) &&
        (copy.isbn13 === "" || /^97[89]\d{10}$/.test(copy.isbn13)) &&
        short(copy.publisher, 200) &&
        (copy.pages === null || (Number.isInteger(copy.pages) && copy.pages > 0 && copy.pages < 20000)) &&
        (copy.coverUrl === "" || /^https:\/\/covers\.openlibrary\.org\/b\/id\/\d+-[SML]\.jpg$/.test(copy.coverUrl)) &&
        short(copy.onLoanTo, 80) &&
        Array.isArray(copy.narrators) && copy.narrators.length <= 20 && copy.narrators.every((n) => short(n, 200)) &&
        (copy.estWords == null || (Number.isInteger(copy.estWords) && copy.estWords > 0 && copy.estWords < 5_000_000)) &&
        sourcesOk(copy.sources, ["publisher", "pages", "est_words"]),
      "Some of the copy's details aren't valid. Check the ISBN (13 digits) and page count.",
    );
    checkGot(got);
    if (titleId) {
      check(UUID.test(titleId));
    } else {
      check(
        !!book &&
          short(book.title, 300) && book.title.trim().length > 0 &&
          short(book.subtitle, 300) && short(book.series, 200) &&
          ["read", "unread"].includes(book.readStatus) &&
          BOOK_TYPES.includes(book.bookType) &&
          (book.seriesNumber === null || (Number.isFinite(book.seriesNumber) && book.seriesNumber >= 0 && book.seriesNumber < 10000)) &&
          Array.isArray(book.credits) && book.credits.length <= 50 &&
          book.credits.every((c) => short(c.name, 200) && CREDIT_ROLES.includes(c.role)) &&
          (book.description === undefined || short(book.description, 5000)) &&
          (book.firstPublished == null || (Number.isInteger(book.firstPublished) && book.firstPublished >= 1000 && book.firstPublished <= 2100)) &&
          (book.typicalPages == null || (Number.isInteger(book.typicalPages) && book.typicalPages > 0 && book.typicalPages < 20000)) &&
          (book.openlibraryKey === undefined || book.openlibraryKey === "" || /^\/works\/OL\d+W$/.test(book.openlibraryKey)) &&
          sourcesOk(book.sources, ["series", "description", "first_published", "typical_pages"]),
        "A title is required.",
      );
    }
    const { supabase } = await ownerClient();
    const { data, error } = await supabase.rpc("add_book_got", {
      p_title_id: titleId,
      p_book: book && {
        title: book.title,
        subtitle: book.subtitle,
        book_type: book.bookType,
        read_status: book.readStatus,
        series: book.series,
        series_number: book.series.trim() ? book.seriesNumber : null,
        credits: book.credits.filter((c) => c.name.trim()),
        description: book.description ?? "",
        first_published: book.firstPublished ?? null,
        typical_pages: book.typicalPages ?? null,
        openlibrary_key: book.openlibraryKey ?? "",
        looked_up: !!book.lookedUp,
        sources: book.sources ?? {},
      },
      p_copy: {
        format: copy.format,
        source: copy.source,
        isbn13: copy.isbn13,
        publisher: copy.publisher,
        pages: copy.pages,
        cover_url: copy.coverUrl,
        on_loan_to: copy.onLoanTo,
        narrators: copy.narrators,
        est_words: copy.estWords ?? null,
        sources: copy.sources ?? {},
      },
      p_how: got.how,
      p_got_on: got.gotOn,
    });
    if (error) {
      throw new Error(/copies_isbn13_key/.test(error.message) ? "A copy with that ISBN is already in your library." : error.message);
    }
    refresh(data as string);
    const { data: s } = await supabase.rpc("days_without_buying").single<{ days: number; best: number; last_bought: string | null }>();
    return { ok: true, titleId: data as string, streak: s && { days: s.days, best: s.best, lastBought: s.last_bought } };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't add the book." };
  }
}

function checkGot(got: Got) {
  check(!!got && isGotHow(got.how), "Say how you got this book.");
  check(got.gotOn === null ? got.how === "had_it" : /^\d{4}-\d{2}-\d{2}$/.test(got.gotOn), "Enter the date you got it.");
}

// How she got a copy, or null to clear her answer.
export async function setCopyGot(copyId: string, got: Got | null): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    check(UUID.test(copyId));
    if (got) checkGot(got);
    const { supabase } = await ownerClient();
    const titleId = await titleOfCopy(supabase, copyId);
    await must(supabase.rpc("set_acquisition", { p_copy_id: copyId, p_how: got?.how ?? null, p_got_on: got?.gotOn ?? null }));
    refresh(titleId);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't save that." };
  }
}

// ---------------------------------------------------------------------------
// Removing copies. "No longer own" moves a copy to the Gone list (with Undo);
// "Added by mistake" deletes it for good, and the book too if it was the last.

const GONE_REASONS: GoneReason[] = ["sold", "donated", "gave_away", "lost", "other"];

async function setGone(copyId: string, reason: GoneReason | null): Promise<Result> {
  try {
    check(UUID.test(copyId) && (reason === null || GONE_REASONS.includes(reason)));
    const { supabase } = await ownerClient();
    const titleId = await titleOfCopy(supabase, copyId);
    await must(
      supabase
        .from("copies")
        .update({ gone_at: reason ? new Date().toISOString() : null, gone_reason: reason })
        .eq("id", copyId),
    );
    refresh(titleId);
    revalidatePath("/gone");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't save that." };
  }
}

export async function markCopyGone(copyId: string, reason: GoneReason) {
  return setGone(copyId, reason);
}

export async function undoCopyGone(copyId: string) {
  return setGone(copyId, null);
}

export async function deleteCopy(
  copyId: string,
): Promise<{ ok: true; titleDeleted: boolean } | { ok: false; error: string }> {
  try {
    check(UUID.test(copyId));
    const { supabase } = await ownerClient();
    const titleId = await titleOfCopy(supabase, copyId);
    const { data, error } = await supabase.rpc("delete_copy", { p_copy_id: copyId });
    if (error) throw new Error(error.message);
    const row = (data as { cover_path: string | null; title_deleted: boolean }[])[0];
    if (row?.cover_path) await supabase.storage.from("covers").remove([row.cover_path]);
    refresh(titleId);
    revalidatePath("/gone");
    return { ok: true, titleDeleted: !!row?.title_deleted };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't remove that copy." };
  }
}

// ---------------------------------------------------------------------------
// Classification: genres, subgenres and their deeper levels, tropes, story
// fields. One all-or-nothing database call; everything is marked hers.

export type ClassificationInput = {
  tagIds: string[];
  newTags: { kind: TagKind; name: string; parentIds: string[] }[];
  audience: Audience | null;
  romanticSubplot: boolean | null;
  spice: Spice | null;
  storyFocus: StoryFocus | null;
  vibeMain: Vibe | null;
  vibeSecond: Vibe | null;
};

const NEW_TAG_KINDS: TagKind[] = [
  "genre", "subgenre", "supernatural_being", "shifter_type", "queer_romance_type", "retelling_type",
  "trope", "subject", "reason", "gn_style", "manga_demographic", "franchise",
];

export async function saveClassification(titleId: string, c: ClassificationInput): Promise<Result> {
  try {
    const oneOf = (v: unknown, list: readonly unknown[]) => v === null || list.includes(v);
    check(
      UUID.test(titleId) &&
        Array.isArray(c.tagIds) && c.tagIds.length <= 300 && c.tagIds.every((id) => UUID.test(id)) &&
        Array.isArray(c.newTags) && c.newTags.length <= 30 &&
        c.newTags.every(
          (t) =>
            NEW_TAG_KINDS.includes(t.kind) && typeof t.name === "string" && t.name.trim().length > 0 && t.name.length <= 80 &&
            Array.isArray(t.parentIds) && t.parentIds.length <= 20 && t.parentIds.every((id) => UUID.test(id)),
        ) &&
        oneOf(c.audience, AUDIENCE.map((a) => a[0])) &&
        oneOf(c.romanticSubplot, [true, false]) &&
        oneOf(c.spice, SPICE.map((x) => x[0])) &&
        oneOf(c.storyFocus, STORY_FOCUS.map((x) => x[0])) &&
        oneOf(c.vibeMain, VIBE.map((x) => x[0])) &&
        oneOf(c.vibeSecond, VIBE.map((x) => x[0])),
      "Some of those choices aren't valid.",
    );
    const { supabase } = await ownerClient();
    await must(
      supabase.rpc("save_classification", {
        p_title_id: titleId,
        p_tag_ids: c.tagIds,
        p_new_tags: c.newTags.map((t) => ({ kind: t.kind, name: t.name.trim(), parent_ids: t.parentIds })),
        p_fields: {
          audience: c.audience,
          romantic_subplot: c.romanticSubplot,
          spice: c.spice,
          story_focus: c.storyFocus,
          vibe_main: c.vibeMain,
          vibe_second: c.vibeSecond,
        },
      }),
    );
    refresh(titleId);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't save that." };
  }
}

// ---------------------------------------------------------------------------
// Merging a duplicate entry into another (one entry per book).

export async function mergeTitles(keepId: string, mergeId: string): Promise<Result> {
  try {
    check(UUID.test(keepId) && UUID.test(mergeId) && keepId !== mergeId, "Pick two different books.");
    const { supabase } = await ownerClient();
    await must(supabase.rpc("merge_titles", { p_keep: keepId, p_merge: mergeId }));
    refresh(keepId);
    revalidatePath(`/books/${mergeId}`);
    revalidatePath("/duplicates");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't merge those books." };
  }
}

const APP_NAME: Record<string, string> = { kobo: "Kobo", audible: "Audible", librofm: "Libro.fm" };

export type MergeCandidate = { id: string; title: string; authors: string[]; copies: string[] };

// Books whose title contains the words typed, for "Merge another entry".
export async function findMergeCandidates(
  q: string,
  exceptId: string,
): Promise<{ ok: true; books: MergeCandidate[] } | { ok: false; error: string }> {
  try {
    check(typeof q === "string" && q.trim().length >= 2 && q.length <= 100 && UUID.test(exceptId));
    const { supabase } = await ownerClient();
    let query = supabase
      .from("titles")
      .select("id, title, credits(role, people(name)), copies(format, source, gone_at)")
      .neq("id", exceptId)
      .order("title")
      .limit(8);
    for (const word of q.trim().split(/\s+/).slice(0, 5)) query = query.ilike("title", `%${word.replace(/[%_\\]/g, "")}%`);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return {
      ok: true,
      books: (data ?? []).map((t) => ({
        id: t.id,
        title: t.title,
        authors: (t.credits as unknown as { role: string; people: { name: string } | null }[])
          .filter((c) => c.role !== "narrator" && c.people)
          .map((c) => c.people!.name),
        copies: (t.copies as { format: string; source: string; gone_at: string | null }[])
          .filter((c) => !c.gone_at)
          .map((c) => (c.format === "ebook" || c.format === "audiobook" ? `${APP_NAME[c.source] ?? "Other"} ${c.format}` : "Bookshelf")),
      })),
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't search." };
  }
}

// Series check: put a book in a series (or confirm it isn't), with its number,
// optionally tidying "(Series name)" out of its title.
export async function setSeries(
  titleId: string,
  series: string | null,
  number: number | null,
  newTitle: string | null,
): Promise<Result> {
  try {
    check(
      UUID.test(titleId) &&
        (series === null || (typeof series === "string" && series.trim().length > 0 && series.length <= 200)) &&
        (number === null || (Number.isFinite(number) && number >= 0 && number < 10000)) &&
        (newTitle === null || (typeof newTitle === "string" && newTitle.trim().length > 0 && newTitle.length <= 300)),
      "Check the series name and number.",
    );
    const { supabase } = await ownerClient();
    await must(supabase.rpc("set_series", { p_title_id: titleId, p_series: series, p_number: number, p_new_title: newTitle }));
    refresh(titleId);
    revalidatePath("/series-check");
    revalidatePath("/series", "layout");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't save that." };
  }
}

// Series page: start a new series (with no books yet), rename one, or delete
// one. Deleting a series keeps its books; they're just no longer in it.
const seriesName = (name: unknown) =>
  typeof name === "string" && name.trim().length > 0 && name.length <= 200 ? name.trim().replace(/\s+/g, " ") : null;

function friendlySeriesError(message: string, name: string) {
  return /series_owner_name_key|duplicate key/.test(message) ? `You already have a series called “${name}”.` : message;
}

export async function createSeries(name: string): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const clean = seriesName(name);
  if (!clean) return { ok: false, error: "Give the series a name." };
  const { supabase } = await ownerClient();
  const { data: existing } = await supabase.from("series").select("id").ilike("name", clean.replace(/[\\%_]/g, "\\$&")).maybeSingle();
  if (existing) return { ok: true, id: existing.id };
  const { data, error } = await supabase.from("series").insert({ name: clean }).select("id").single();
  if (error) return { ok: false, error: friendlySeriesError(error.message, clean) };
  revalidatePath("/series");
  return { ok: true, id: data.id };
}

export async function renameSeries(id: string, name: string): Promise<Result> {
  const clean = seriesName(name);
  if (!UUID.test(id) || !clean) return { ok: false, error: "Give the series a name." };
  const { supabase } = await ownerClient();
  const { error } = await supabase.from("series").update({ name: clean }).eq("id", id);
  if (error) return { ok: false, error: friendlySeriesError(error.message, clean) };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteSeries(id: string): Promise<Result> {
  if (!UUID.test(id)) return { ok: false, error: "That request isn't valid." };
  const { supabase } = await ownerClient();
  const { error } = await supabase.from("series").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

// Needs review: Alexandra says a flagged book is fine as it is (or, with
// undo, puts the flag back).
const REVIEW_REASONS = ["cover", "author", "guess"] as const;

export async function clearReview(titleId: string, reasons: string[], undo = false): Promise<Result> {
  if (!UUID.test(titleId) || !reasons.length || !reasons.every((r) => (REVIEW_REASONS as readonly string[]).includes(r)))
    return { ok: false, error: "That request isn't valid." };
  const { supabase } = await ownerClient();
  const { error } = await supabase.rpc("clear_review", { p_title_id: titleId, p_reasons: reasons, p_undo: undo === true });
  if (error) return { ok: false, error: error.message };
  refresh(titleId);
  return { ok: true };
}

// Her review of a whole series: stars, writing, recommendation and notes.
// Notes can stand alone; clearing the stars clears writing and recommendation,
// as for a book.
export async function setSeriesReview(
  seriesId: string,
  patch: ReviewPatch & { body?: string | null },
): Promise<Result> {
  try {
    check(
      UUID.test(seriesId) &&
        (patch.rating === undefined || patch.rating === null || isQuarterStar(patch.rating)) &&
        (patch.writingQuality == null || (Number.isInteger(patch.writingQuality) && patch.writingQuality >= 1 && patch.writingQuality <= 5)) &&
        (patch.recommendation == null || RECOMMENDATIONS.includes(patch.recommendation)) &&
        (patch.body == null || (typeof patch.body === "string" && patch.body.length <= 20000)),
    );
    const { supabase } = await ownerClient();
    const { data: existing, error } = await supabase
      .from("reviews")
      .select("id, rating, writing_quality, recommendation, body")
      .eq("series_id", seriesId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    const next = {
      rating: patch.rating !== undefined ? patch.rating : (existing?.rating ?? null),
      writing_quality: patch.writingQuality !== undefined ? patch.writingQuality : (existing?.writing_quality ?? null),
      recommendation: patch.recommendation !== undefined ? patch.recommendation : (existing?.recommendation ?? null),
      body: patch.body !== undefined ? patch.body?.trim() || null : (existing?.body ?? null),
    };
    if (next.rating === null) {
      check(patch.writingQuality == null && patch.recommendation == null, "Choose a star rating first.");
      next.writing_quality = null;
      next.recommendation = null;
    }
    if (existing) await must(supabase.from("reviews").update(next).eq("id", existing.id));
    else if (next.rating !== null || next.body !== null) await must(supabase.from("reviews").insert({ series_id: seriesId, ...next }));
    revalidatePath("/series", "layout");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't save that." };
  }
}

// Her written review of a book: text, broke my brain, mood reactions, would
// re-read, favourite quote and confirmed spice. Only the fields in the patch
// change. Confirmed spice also becomes the book's spice, marked hers, so it
// replaces any suggested spice everywhere.
export type TitleReviewPatch = {
  body?: string | null;
  brokeMyBrain?: boolean | null;
  moods?: string[];
  wouldReread?: boolean | null;
  favouriteQuote?: string | null;
  confirmedSpice?: Spice | null;
};

export async function setTitleReview(titleId: string, patch: TitleReviewPatch): Promise<Result> {
  try {
    const text = (v: unknown, max: number) => v === undefined || v === null || (typeof v === "string" && v.length <= max);
    const yesNo = (v: unknown) => v === undefined || v === null || typeof v === "boolean";
    check(
      UUID.test(titleId) &&
        text(patch.body, 50000) &&
        text(patch.favouriteQuote, 5000) &&
        yesNo(patch.brokeMyBrain) &&
        yesNo(patch.wouldReread) &&
        (patch.moods === undefined || (Array.isArray(patch.moods) && patch.moods.length <= 40 && patch.moods.every(isMood))) &&
        (patch.confirmedSpice === undefined || patch.confirmedSpice === null || SPICE.some((x) => x[0] === patch.confirmedSpice)),
    );
    const row: Record<string, unknown> = {};
    if (patch.body !== undefined) row.body = patch.body?.trim() || null;
    if (patch.favouriteQuote !== undefined) row.favourite_quote = patch.favouriteQuote?.trim() || null;
    if (patch.brokeMyBrain !== undefined) row.broke_my_brain = patch.brokeMyBrain;
    if (patch.wouldReread !== undefined) row.would_reread = patch.wouldReread;
    if (patch.moods !== undefined) row.mood_reactions = [...new Set(patch.moods)];
    if (patch.confirmedSpice !== undefined) row.confirmed_spice = patch.confirmedSpice;

    const { supabase } = await ownerClient();
    const { data: existing, error } = await supabase.from("reviews").select("id").eq("title_id", titleId).maybeSingle();
    if (error) throw new Error(error.message);
    if (existing) await must(supabase.from("reviews").update(row).eq("id", existing.id));
    else await must(supabase.from("reviews").insert({ title_id: titleId, ...row }));

    if (patch.confirmedSpice) {
      await must(supabase.from("titles").update({ spice: patch.confirmedSpice }).eq("id", titleId));
      await markMine(supabase, "titles", [titleId], "spice");
    }
    refresh(titleId);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't save that." };
  }
}

// ---------------------------------------------------------------------------
// A collection's contents: stories, essays and poems, each with its own
// author(s) and an optional short review. The collection's own review is the
// book's Review section.

// part: the part of the book it sits in, if the contents page has headings.
const PIECE_KINDS = ["story", "essay", "poem", "novel", "other"] as const;
export type PieceInput = { title: string; kind: (typeof PIECE_KINDS)[number]; authors: string[]; part?: string | null };

export async function addPieces(titleId: string, pieces: PieceInput[]): Promise<Result> {
  try {
    check(
      UUID.test(titleId) &&
        Array.isArray(pieces) && pieces.length > 0 && pieces.length <= 300 &&
        pieces.every(
          (p) =>
            typeof p.title === "string" && p.title.trim().length > 0 && p.title.length <= 500 &&
            PIECE_KINDS.includes(p.kind) &&
            (p.part == null || (typeof p.part === "string" && p.part.trim().length > 0 && p.part.length <= 200)) &&
            Array.isArray(p.authors) && p.authors.length <= 10 &&
            p.authors.every((a) => typeof a === "string" && a.trim().length > 0 && a.length <= 200),
        ),
      "Check the contents: each line needs a title.",
    );
    const { supabase } = await ownerClient();
    const { data: title, error } = await supabase.from("titles").select("read_status").eq("id", titleId).maybeSingle();
    if (error) throw new Error(error.message);
    check(!!title, "That book wasn't found.");
    const { data: last } = await supabase.from("pieces").select("position").eq("title_id", titleId).order("position", { ascending: false }).limit(1);
    const start = (last?.[0]?.position ?? 0) + 1;
    // A book already marked Read was read cover to cover, so its pieces start ticked.
    const isRead = title!.read_status === "read";
    const { data: rows, error: insertError } = await supabase
      .from("pieces")
      .insert(pieces.map((p, i) => ({ title_id: titleId, position: start + i, piece_title: p.title.trim(), kind: p.kind, part: p.part?.trim() ?? null, is_read: isRead })))
      .select("id, position");
    if (insertError) throw new Error(insertError.message);
    const credits = [];
    for (const row of rows ?? []) {
      const piece = pieces[row.position - start];
      for (const [i, name] of piece.authors.entries()) {
        const { data: personId, error: personError } = await supabase.rpc("find_or_add_person", { p_name: name.trim() });
        if (personError) throw new Error(personError.message);
        credits.push({ piece_id: row.id, person_id: personId, role: "author", position: i + 1 });
      }
    }
    if (credits.length) await must(supabase.from("credits").insert(credits));
    await recountPieces(supabase, titleId);
    refresh(titleId);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't add those." };
  }
}

export async function removePiece(pieceId: string): Promise<Result> {
  try {
    check(UUID.test(pieceId));
    const { supabase } = await ownerClient();
    const { data, error } = await supabase.from("pieces").delete().eq("id", pieceId).select("title_id").maybeSingle();
    if (error) throw new Error(error.message);
    check(!!data, "That piece wasn't found.");
    await recountPieces(supabase, data!.title_id);
    refresh(data!.title_id);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't remove that." };
  }
}

export async function setPieceReview(pieceId: string, patch: { rating?: number | null; body?: string | null }): Promise<Result> {
  try {
    check(
      UUID.test(pieceId) &&
        (patch.rating === undefined || patch.rating === null || isQuarterStar(patch.rating)) &&
        (patch.body == null || (typeof patch.body === "string" && patch.body.length <= 10000)),
    );
    const { supabase } = await ownerClient();
    const { data: piece, error } = await supabase.from("pieces").select("title_id").eq("id", pieceId).maybeSingle();
    if (error) throw new Error(error.message);
    check(!!piece, "That piece wasn't found.");
    const row: Record<string, unknown> = {};
    if (patch.rating !== undefined) row.rating = patch.rating;
    if (patch.body !== undefined) row.body = patch.body?.trim() || null;
    const { data: existing } = await supabase.from("reviews").select("id").eq("piece_id", pieceId).maybeSingle();
    if (existing) await must(supabase.from("reviews").update(row).eq("id", existing.id));
    else await must(supabase.from("reviews").insert({ piece_id: pieceId, ...row }));
    refresh(piece!.title_id);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't save that." };
  }
}

// ---------------------------------------------------------------------------
// Ask your library: pin an answer to the Stats page. Only a checked,
// read-only lookup is saved (the database checks its shape too).

export async function pinReport(name: string, question: string, lookup: unknown): Promise<Result> {
  const clean = typeof name === "string" ? name.trim().replace(/\s+/g, " ").slice(0, 120) : "";
  const spec = parseLookup(lookup);
  if (!clean) return { ok: false, error: "Give it a name." };
  if (!spec) return { ok: false, error: "That lookup isn't one the app can run." };
  const { supabase } = await ownerClient();
  const { data: last } = await supabase.from("saved_reports").select("position").order("position", { ascending: false, nullsFirst: false }).limit(1).maybeSingle();
  const { error } = await supabase.from("saved_reports").insert({
    name: clean,
    question: typeof question === "string" ? question.trim().slice(0, 1000) || null : null,
    spec,
    chart_type: chartType(spec),
    pinned: true,
    position: (last?.position ?? 0) + 1,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/stats");
  return { ok: true };
}

export async function unpinReport(id: string): Promise<Result> {
  if (!UUID.test(id)) return { ok: false, error: "That request isn't valid." };
  const { supabase } = await ownerClient();
  const { error } = await supabase.from("saved_reports").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/stats");
  return { ok: true };
}
