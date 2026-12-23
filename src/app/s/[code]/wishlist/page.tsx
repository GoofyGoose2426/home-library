import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { CollectingView } from "@/components/collecting-view";
import { WishlistView } from "@/components/wishlist-view";
import { Lookup } from "@/app/lookup/lookup";
import { loadLibrary } from "@/lib/library";
import { sharedClient } from "@/lib/supabase/shared";
import { loadCollecting, loadWishes } from "@/lib/wishlist-load";
import { LinkOff, SharedFrame } from "../shared";

export const metadata = { title: "Buy Alexandra a book" };

// For friends buying her a gift: check any book against her library and
// wishlist, then browse the wishlist. View only, like every shared page.
export default function BuyHerABookPage({ params }: PageProps<"/s/[code]/wishlist">) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-6">
      <Suspense fallback={<p className="mt-6 text-muted">Opening the wishlist…</p>}>
        <BuyHerABook params={params} />
      </Suspense>
      <footer className="mt-12 border-t border-border pt-4 text-xs text-muted">View only. Shared by Alexandra.</footer>
    </main>
  );
}

async function BuyHerABook({ params }: Pick<PageProps<"/s/[code]/wishlist">, "params">) {
  const { code } = await params;
  const supabase = await sharedClient(code);
  if (!supabase) return <LinkOff />;
  const [books, wishes, goals] = await Promise.all([
    loadLibrary(supabase, { shared: true }),
    loadWishes(supabase),
    loadCollecting(supabase),
  ]);
  return (
    <SharedFrame code={code}>
      <BackLink />
      <h1 className="mt-3 font-serif text-3xl font-semibold">Buy Alexandra a book</h1>
      <aside className="mt-4 rounded-3xl bg-accent-soft px-5 py-4 text-sm">
        <p className="font-serif text-lg font-semibold">Please shop local if you can</p>
        <p className="mt-1">
          Alexandra would love her books to come from a local independent bookstore. The store links below are there
          for prices and book details, so use them to look, then buy wherever suits you.
        </p>
        <p className="mt-2">
          For ebooks and audiobooks, a gift card is easiest. Libro.fm credits support a local bookstore of your choice.
        </p>
      </aside>
      <section aria-labelledby="check" className="mt-4">
        <h2 id="check" className="font-serif text-xl font-semibold">
          Thinking of a book?
        </h2>
        <p className="mt-1 text-sm text-muted">Type it in to see whether she has it already, or wants it.</p>
        <Lookup books={books} wishes={wishes} collecting={goals} />
      </section>
      {goals.length > 0 && (
        <section aria-labelledby="collecting" className="mt-10">
          <h2 id="collecting" className="font-serif text-xl font-semibold">
            Authors and series she&apos;s collecting
          </h2>
          <p className="mt-1 text-sm text-muted">
            Any book by these authors or in these series is welcome, in the format shown, if she doesn&apos;t have it yet.
            Check a title in the search box above first.
          </p>
          <CollectingView goals={goals} />
        </section>
      )}
      <section aria-labelledby="list" className="mt-10">
        <h2 id="list" className="font-serif text-xl font-semibold">
          Her wishlist
        </h2>
        <p className="mt-1 text-sm text-muted">
          Each book says the format and edition she&apos;d like, whether second-hand is welcome, and where to find it.
        </p>
        <WishlistView wishes={wishes} books={books} />
      </section>
    </SharedFrame>
  );
}
