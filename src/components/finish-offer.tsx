import Link from "next/link";

// Shown when she marks a book Read somewhere else in the app. Marking a book
// Read never adds money by itself: this only offers it.
export function FinishOffer({ titleId, className = "" }: { titleId: string; className?: string }) {
  return (
    <div role="status" className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-accent-soft px-4 py-3 text-sm ${className}`}>
      <span>Just finished it?</span>
      <Link
        href={`/spree-reading/finish?book=${titleId}&first=1`}
        className="inline-flex min-h-10 items-center rounded-full border border-accent px-4 font-medium text-accent"
      >
        Add to Spree Reading?
      </Link>
    </div>
  );
}
