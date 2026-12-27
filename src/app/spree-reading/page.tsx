import { Suspense } from "react";
import Link from "next/link";
import { BookMoneyView } from "@/components/book-money-view";
import { loadBookMoney } from "@/lib/book-money-load";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Spree Reading · Home Library" };

export default function BookMoneyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-6">
      <Link href="/" className="text-sm text-accent underline-offset-4 hover:underline">
        ← Library
      </Link>
      <h1 className="mt-3 font-serif text-3xl font-semibold">Spree Reading</h1>
      <Suspense fallback={<p className="mt-6 text-muted">Adding it up…</p>}>
        <BookMoneyData />
      </Suspense>
    </main>
  );
}

async function BookMoneyData() {
  const supabase = await createClient();
  return <BookMoneyView money={await loadBookMoney(supabase)} />;
}
