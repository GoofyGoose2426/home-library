import { Suspense } from "react";
import Link from "next/link";
import { loadFinish, loadFinishBooks, todayInHalifax } from "@/lib/book-money-load";
import { createClient } from "@/lib/supabase/server";
import { FinishForm } from "./finish-form";

export const metadata = { title: "I finished a book · Home Library" };

export default function FinishPage({ searchParams }: PageProps<"/spree-reading/finish">) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-6">
      <Link href="/spree-reading" className="text-sm text-accent underline-offset-4 hover:underline">
        ← Spree Reading
      </Link>
      <Suspense fallback={<p className="mt-6 text-muted">Opening your library…</p>}>
        <FinishData searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

// ?book=<id> starts with a book picked (&first=1 when she has just marked it
// Read, so it's a first read); ?edit=<id> corrects a finish.
async function FinishData({ searchParams }: Pick<PageProps<"/spree-reading/finish">, "searchParams">) {
  const { book, edit, first } = await searchParams;
  const supabase = await createClient();
  const today = await todayInHalifax();
  if (typeof edit === "string") {
    const finish = await loadFinish(supabase, edit);
    if (!finish) {
      return <p className="mt-6">That finished book isn&apos;t in Spree Reading any more.</p>;
    }
    const books = finish.titleId ? await loadFinishBooks(supabase, finish.titleId) : [];
    return <FinishForm key={finish.id} books={books} finish={finish} today={today} />;
  }
  const books = await loadFinishBooks(supabase);
  const picked = typeof book === "string" && books.some((b) => b.id === book) ? book : null;
  return <FinishForm key={picked ?? "new"} books={books} startWith={picked} firstRead={first === "1"} today={today} />;
}
