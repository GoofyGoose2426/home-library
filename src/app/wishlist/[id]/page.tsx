import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadLibrary } from "@/lib/library";
import { createClient } from "@/lib/supabase/server";
import { loadWish } from "@/lib/wishlist-load";
import { WishForm } from "../wish-form";

export const metadata = { title: "Edit a wish · Home Library" };

export default function EditWishPage({ params }: PageProps<"/wishlist/[id]">) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-6">
      <Link href="/wishlist" className="text-sm text-accent underline-offset-4 hover:underline">
        ← Wishlist
      </Link>
      <h1 className="mt-3 font-serif text-3xl font-semibold">Edit a wish</h1>
      <Suspense fallback={<p className="mt-6 text-muted">Opening…</p>}>
        <EditWishData params={params} />
      </Suspense>
    </main>
  );
}

async function EditWishData({ params }: Pick<PageProps<"/wishlist/[id]">, "params">) {
  const { id } = await params;
  const supabase = await createClient();
  const [wish, books] = await Promise.all([loadWish(supabase, id), loadLibrary(supabase)]);
  if (!wish) notFound();
  return <WishForm wish={wish} books={books} />;
}
