"use server";

import { revalidatePath } from "next/cache";
import { ownerClient } from "@/lib/supabase/owner";
import { STORES, WISH_FORMATS, storeOf, type WishLink } from "@/lib/wishlist";

// Changing the wishlist: only Alexandra (ownerClient), and the database
// checks every value again (supabase/migrations/20261221090000_wishlist.sql).

export type WishInput = {
  title: string;
  subtitle: string;
  authors: string[];
  series: string;
  seriesNumber: string;
  description: string;
  firstPublished: string;
  coverUrl: string;
  openlibraryKey: string;
  formats: string[];
  exactEdition: boolean;
  isbn13: string;
  editionNote: string;
  secondhandOk: boolean;
  links: { url: string; note: string }[];
  note: string;
  topPick: boolean;
  readIt: boolean;
};

type Result = { ok: true; id: string } | { ok: false; error: string };

const UUID = /^[0-9a-f-]{36}$/i;
const FORMATS = WISH_FORMATS.map(([f]) => f as string);
const COVER = /^https:\/\/covers\.openlibrary\.org\/b\/(id\/[0-9]+|isbn\/[0-9X]+)-[SML]\.jpg$/;

function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message);
}
const text = (v: unknown, max: number, what: string) => {
  check(typeof v === "string" && v.length <= max, `${what} is too long.`);
  return (v as string).trim() || null;
};

function clean(input: WishInput) {
  check(input && typeof input === "object", "That wish isn't valid.");
  const title = text(input.title, 300, "The title");
  check(title, "A wish needs a title.");
  check(Array.isArray(input.authors) && input.authors.length <= 10, "Too many authors.");
  const authors = input.authors.map((a) => text(a, 200, "An author's name")).filter((a): a is string => !!a);
  const seriesNumber = text(input.seriesNumber, 10, "The series number");
  check(!seriesNumber || /^\d+(\.\d+)?$/.test(seriesNumber), "The series number should be a number, like 2 or 2.5.");
  const year = text(input.firstPublished, 4, "The year");
  check(!year || /^\d{3,4}$/.test(year), "The year should be like 2019.");
  const cover = text(input.coverUrl, 200, "The cover");
  check(!cover || COVER.test(cover), "Covers can only come from Open Library.");
  check(Array.isArray(input.formats) && input.formats.every((f) => FORMATS.includes(f)), "Pick formats from the list.");
  const isbn = text(input.isbn13, 13, "The ISBN");
  check(!isbn || /^97[89]\d{10}$/.test(isbn), "The ISBN should be 13 digits starting 978 or 979.");
  check(Array.isArray(input.links) && input.links.length <= 10, "Up to 10 links.");
  const links: WishLink[] = input.links.flatMap((l) => {
    const url = text(l.url, 1000, "A link");
    if (!url) return [];
    check(/^https:\/\/[^\s<>"]+$/.test(url) && URL.canParse(url), `"${url}" isn't a web address starting with https://`);
    const note = text(l.note, 300, "A link's note");
    const store = storeOf(url);
    check(STORES.some(([s]) => s === store), "Unknown store.");
    return [{ store, url, ...(note ? { note } : {}) }];
  });
  return {
    title,
    subtitle: text(input.subtitle, 300, "The subtitle"),
    authors,
    series: text(input.series, 200, "The series"),
    series_number: seriesNumber ? Number(seriesNumber) : null,
    description: text(input.description, 5000, "The description"),
    first_published: year ? Number(year) : null,
    cover_url: cover,
    openlibrary_key: text(input.openlibraryKey, 100, "The Open Library key"),
    formats: [...new Set(input.formats)],
    exact_edition: !!input.exactEdition,
    isbn13: isbn,
    edition_note: text(input.editionNote, 500, "The edition note"),
    secondhand_ok: !!input.secondhandOk,
    links,
    note: text(input.note, 1000, "The note"),
    top_pick: !!input.topPick,
    read_it: !!input.readIt,
  };
}

function refresh() {
  revalidatePath("/wishlist");
  revalidatePath("/lookup");
}

export async function saveWish(id: string | null, input: WishInput): Promise<Result> {
  try {
    check(id === null || UUID.test(id), "That wish wasn't found.");
    const row = clean(input);
    const { supabase } = await ownerClient();
    const { data, error } = id
      ? await supabase.from("wishes").update(row).eq("id", id).select("id").maybeSingle()
      : await supabase.from("wishes").insert(row).select("id").single();
    if (error) throw new Error(error.message);
    check(data, "That wish wasn't found.");
    refresh();
    return { ok: true, id: data.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't save that wish." };
  }
}

export async function removeWish(id: string): Promise<Result> {
  try {
    check(UUID.test(id), "That wish wasn't found.");
    const { supabase } = await ownerClient();
    const { error } = await supabase.from("wishes").delete().eq("id", id);
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true, id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't remove that wish." };
  }
}

export async function setTopPick(id: string, on: boolean): Promise<Result> {
  try {
    check(UUID.test(id) && typeof on === "boolean", "That change isn't valid.");
    const { supabase } = await ownerClient();
    const { error } = await supabase.from("wishes").update({ top_pick: on }).eq("id", id);
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true, id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't change that." };
  }
}

export type CollectingInput = {
  kind: string;
  name: string;
  author: string;
  formats: string[];
  editionNote: string;
  note: string;
};

export async function saveCollecting(id: string | null, input: CollectingInput): Promise<Result> {
  try {
    check(id === null || UUID.test(id), "That wasn't found.");
    check(input && typeof input === "object" && (input.kind === "author" || input.kind === "series"), "Pick an author or a series.");
    const name = text(input.name, 200, "The name");
    check(name, input.kind === "author" ? "Type the author's name." : "Type the series name.");
    check(Array.isArray(input.formats) && input.formats.every((f) => FORMATS.includes(f)), "Pick formats from the list.");
    const row = {
      kind: input.kind,
      name,
      author: input.kind === "series" ? text(input.author, 200, "The author") : null,
      formats: [...new Set(input.formats)],
      edition_note: text(input.editionNote, 500, "The edition note"),
      note: text(input.note, 1000, "The note"),
    };
    const { supabase } = await ownerClient();
    const { data, error } = id
      ? await supabase.from("collecting").update(row).eq("id", id).select("id").maybeSingle()
      : await supabase.from("collecting").insert(row).select("id").single();
    if (error) throw new Error(error.message);
    check(data, "That wasn't found.");
    refresh();
    return { ok: true, id: data.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't save that." };
  }
}

export async function removeCollecting(id: string): Promise<Result> {
  try {
    check(UUID.test(id), "That wasn't found.");
    const { supabase } = await ownerClient();
    const { error } = await supabase.from("collecting").delete().eq("id", id);
    if (error) throw new Error(error.message);
    refresh();
    return { ok: true, id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't remove that." };
  }
}
