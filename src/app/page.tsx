import { Suspense } from "react";
import Link from "next/link";
import { LibraryView } from "@/components/library-view";
import { dayText, dollars } from "@/lib/book-money";
import { loadCashReminders, todayInHalifax } from "@/lib/book-money-load";
import { loadLibrary } from "@/lib/library";
import { createClient } from "@/lib/supabase/server";

export default function Home() {
  return (
    // The menus live in LibraryView (pinned on a phone, down the side on a
    // wide screen), so the page itself is just the library.
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 lg:pb-10">
      <Suspense fallback={null}>
        <CashReminders />
      </Suspense>
      <Suspense fallback={<LibrarySkeleton />}>
        <Library />
      </Suspense>
    </main>
  );
}

// Spree Reading's cash-out reminder, shown until she enters what she took. If it
// can't load, the library still opens.
async function CashReminders() {
  const today = await todayInHalifax();
  const supabase = await createClient();
  const reminders = await loadCashReminders(supabase, today).catch(() => []);
  return reminders.map((r) => (
    <Link
      key={r.day}
      href="/spree-reading"
      className="mt-3 mb-1 flex items-center justify-between gap-3 rounded-2xl bg-accent-soft px-4 py-3 text-sm"
    >
      <span>
        <strong>{r.day === today ? "It's cash-out day!" : `Your ${dayText(r.day, false)} cash-out:`}</strong> Take out {dollars(r.dueCents)} from
        The End Fund.
      </span>
      <span className="shrink-0 font-medium text-accent">Enter it →</span>
    </Link>
  ));
}

async function Library() {
  const supabase = await createClient();
  const books = await loadLibrary(supabase);
  return <LibraryView books={books} owner />;
}

function LibrarySkeleton() {
  return (
    <ul className="mt-16 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7" aria-label="Loading your library">
      {Array.from({ length: 12 }, (_, i) => (
        <li key={i} className="aspect-[2/3] animate-pulse rounded-xl bg-accent-soft" />
      ))}
    </ul>
  );
}
