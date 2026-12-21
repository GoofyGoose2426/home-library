import { Suspense } from "react";
import Link from "next/link";
import { loadLibrary } from "@/lib/library";
import { createClient } from "@/lib/supabase/server";
import { WishForm } from "../wish-form";

export const metadata = { title: "Add a wish · Home Library" };

export default function AddWishPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-6">
      <Link href="/wishlist" className="text-sm text-accent underline-offset-4 hover:underline">
        ← Wishlist
      </Link>
      <h1 className="mt-3 font-serif text-3xl font-semibold">Add a wish</h1>
      <Suspense fallback={<p className="mt-6 text-muted">Opening…</p>}>
        <AddWishData />
      </Suspense>
    </main>
  );
}

async function AddWishData() {
  const supabase = await createClient();
  const books = await loadLibrary(supabase);
  return <WishForm wish={null} books={books} />;
}
