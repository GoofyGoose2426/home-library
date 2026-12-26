import { Suspense } from "react";
import Link from "next/link";
import { loadFinish, loadFinishBooks, todayInHalifax } from "@/lib/book-money-load";
import { createClient } from "@/lib/supabase/server";
import { FinishForm } from "./finish-form";

export const metadata = { title: "I finished a book · Home Library" };

export default function FinishPage({ searchParams }: PageProps<"/book-money/finish">) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-6">
      <Link href="/book-money" className="text-sm text-accent underline-offset-4 hover:underline">
        ← Book money
      </Link>
      <Suspense fallback={<p className="mt-6 text-muted">Opening your library…</p>}>
        <FinishData searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

// ?book=<id> starts with a book picked; ?edit=<id> corrects a finish.
async function FinishData({ searchParams }: Pick<PageProps<"/book-money/finish">, "searchParams">) {
  const { book, edit } = await searchParams;
  const supabase = await createClient();
  const today = await todayInHalifax();
  if (typeof edit === "string") {
    const finish = await loadFinish(supabase, edit);
    if (!finish) {
      return <p className="mt-6">That finished book isn&apos;t in Book money any more.</p>;
    }
    const books = finish.titleId ? await loadFinishBooks(supabase, finish.titleId) : [];
    return <FinishForm key={finish.id} books={books} finish={finish} today={today} />;
  }
  const books = await loadFinishBooks(supabase);
  const picked = typeof book === "string" && books.some((b) => b.id === book) ? book : null;
  return <FinishForm key={picked ?? "new"} books={books} startWith={picked} today={today} />;
}
