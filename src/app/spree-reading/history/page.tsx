import { Suspense } from "react";
import Link from "next/link";
import { MoneyHistory } from "@/components/money-history";
import { loadMoneyRounds } from "@/lib/book-money-load";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Spree Reading history · Home Library" };

export default function BookMoneyHistoryPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-6">
      <Link href="/spree-reading" className="text-sm text-accent underline-offset-4 hover:underline">
        ← Spree Reading
      </Link>
      <h1 className="mt-3 font-serif text-3xl font-semibold">History</h1>
      <Suspense fallback={<p className="mt-6 text-muted">Looking back…</p>}>
        <Rounds />
      </Suspense>
    </main>
  );
}

async function Rounds() {
  const supabase = await createClient();
  return <MoneyHistory rounds={await loadMoneyRounds(supabase)} />;
}
