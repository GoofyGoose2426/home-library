import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CopyFormat } from "./library";
import type { Collecting, Wish, WishLink } from "./wishlist";

type Row = {
  id: string;
  title: string;
  subtitle: string | null;
  authors: string[];
  series: string | null;
  series_number: number | null;
  description: string | null;
  first_published: number | null;
  cover_url: string | null;
  openlibrary_key: string | null;
  formats: CopyFormat[];
  exact_edition: boolean;
  isbn13: string | null;
  edition_note: string | null;
  secondhand_ok: boolean;
  links: WishLink[];
  note: string | null;
  top_pick: boolean;
  read_it: boolean;
  created_at: string;
};

export function toWish(r: Row): Wish {
  return {
    id: r.id,
    title: r.title,
    subtitle: r.subtitle,
    authors: r.authors ?? [],
    series: r.series,
    seriesNumber: r.series_number == null ? null : Number(r.series_number),
    description: r.description,
    firstPublished: r.first_published,
    coverUrl: r.cover_url,
    openlibraryKey: r.openlibrary_key,
    formats: r.formats ?? [],
    exactEdition: r.exact_edition,
    isbn13: r.isbn13,
    editionNote: r.edition_note,
    secondhandOk: r.secondhand_ok,
    links: r.links ?? [],
    note: r.note,
    topPick: r.top_pick,
    readIt: !!r.read_it,
    addedAt: r.created_at,
  };
}

// The whole wishlist. RLS limits it to her rows, or to what the link may read.
export async function loadWishes(supabase: SupabaseClient): Promise<Wish[]> {
  const { data, error } = await supabase.from("wishes").select("*").order("created_at").range(0, 4999);
  if (error) throw new Error(error.message);
  return (data as Row[]).map(toWish);
}

export async function loadWish(supabase: SupabaseClient, id: string): Promise<Wish | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await supabase.from("wishes").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toWish(data as Row) : null;
}

type CollectingRow = {
  id: string;
  kind: "author" | "series";
  name: string;
  author: string | null;
  formats: CopyFormat[];
  edition_note: string | null;
  note: string | null;
};

// Authors and series she's collecting. RLS as for the wishlist.
export async function loadCollecting(supabase: SupabaseClient): Promise<Collecting[]> {
  const { data, error } = await supabase.from("collecting").select("id, kind, name, author, formats, edition_note, note").range(0, 999);
  if (error) throw new Error(error.message);
  return (data as CollectingRow[]).map((r) => ({
    id: r.id,
    kind: r.kind,
    name: r.name,
    author: r.author,
    formats: r.formats ?? [],
    editionNote: r.edition_note,
    note: r.note,
  }));
}
