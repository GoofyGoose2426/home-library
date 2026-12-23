import { Suspense } from "react";
import Link from "next/link";
import { CollectingView } from "@/components/collecting-view";
import { WishlistView } from "@/components/wishlist-view";
import { loadLibrary } from "@/lib/library";
import { createClient } from "@/lib/supabase/server";
import { loadCollecting, loadWishes } from "@/lib/wishlist-load";

export const metadata = { title: "Wishlist · Home Library" };

export default function WishlistPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-6">
      <Link href="/" className="text-sm text-accent underline-offset-4 hover:underline">
        ← Library
      </Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-semibold">Wishlist</h1>
        <Link href="/wishlist/add" className="inline-flex min-h-10 items-center rounded-full bg-accent px-4 text-sm font-medium text-on-accent">
          + Add a wish
        </Link>
      </div>
      <p className="mt-1 text-sm text-muted">
        Guests with your link see this list on <strong>Buy her a book</strong>, read only.
      </p>
      <Suspense fallback={<p className="mt-6 text-muted">Opening your wishlist…</p>}>
        <WishlistData />
      </Suspense>
    </main>
  );
}

async function WishlistData() {
  const supabase = await createClient();
  const [wishes, books, goals] = await Promise.all([loadWishes(supabase), loadLibrary(supabase), loadCollecting(supabase)]);
  return (
    <>
      <section aria-labelledby="collecting" className="mt-6">
        <h2 id="collecting" className="font-serif text-xl font-semibold">
          I&apos;m collecting
        </h2>
        <p className="mt-1 text-sm text-muted">
          Authors and series you want more of. Guests who search for a book by one of them are told, even if it isn&apos;t on your list.
        </p>
        <CollectingView goals={goals} />
      </section>
      <h2 className="mt-10 font-serif text-xl font-semibold">Books</h2>
      <WishlistView wishes={wishes} books={books} />
    </>
  );
}
