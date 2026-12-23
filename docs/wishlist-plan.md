# Wishlist plan

Approved by Alexandra · 2026-12-21, with her answers below. **Live 2026-12-21.** Additions approved 2026-12-23 (below). **Step 4 done 2026-12-23:** 489 wishes imported from her reviewed spreadsheet (`scripts/wishlist/`).

You want your wishlists in the app, so that anyone with your guest link can see **what you have and what you want**, and buy you a book you don't already own.

## What it does

- **One Wishlist** (in the menu), with full book details: cover, title, author, series and number, description and year.
- **The format and edition you want**, per book:
  - **Formats:** pick one or more of hardcover, trade paperback, mass-market, any print, ebook or audiobook. Pick none for "any format".
  - **Edition:** "any edition is fine", or "**this edition only**" with the ISBN and a note ("the Penguin Clothbound Classics edition").
  - **Second-hand OK?** Yes by default, especially welcome when it's the right edition.
- **Where to find it:** links to your wishlists or the book's page on **Kobo, Libro.fm, Indigo, Amazon, Book Outlet** or anywhere else. The app recognises the store from the link. A note for each link is optional.
- **A note for gift-givers** ("matches my hardcover set") and **top picks**, which show first.
- **Adding a wish** works like adding a book: search by title or ISBN, or type it in. The app warns you if you already own it. Owning the ebook and wishing for the paperback is fine, and the wish says so.
- **"I got it!"** opens Add a book already filled in (as a new copy, if you own another format), and takes it off the wishlist once it's saved.

## What your guests see: "Buy her a book"

- **A "Buy her a book" page**, the main button on the guest pages.
- **Search first:** a friend types any title or author and sees the answer straight away:
  - "**Alexandra owns it**" (in which formats),
  - "**It's on her wishlist**" (in which format and edition, and where to find it),
  - both ("She owns the ebook, and wants the paperback"),
  - or "**Alexandra doesn't own this and hasn't saved it to her wishlist yet.**"
- **Then the whole wishlist**, with filters for **format**, **store**, **in a series or standalone**, **top picks**, **exact edition** and **second-hand OK**, and sorting by **top picks**, **newest**, **title** or **author**.
- Guests can still browse your whole library, read only. Your guest link is on now and stays exactly as it is. Nothing new to send.
- Guests still don't see loans, keepsake notes or the Gone list.

## What it doesn't do

- **No "I'm buying this" button** for guests. That would let guests write to your library, which breaks the "view only, never any editing" rule, and two friends could still buy the same book. If you want this later, it needs its own plan.
- **No automatic syncing** with Kobo, Audible, Amazon or Goodreads. None of them offers a simple export.
- **Wishlist books aren't in your stats**, which cover owned books only.

## Getting your current wishlists in

The same way as the original import: send me **screenshots** (or a list or document) of each wishlist, wherever it lives. I bring them in, mark the format from where each came from (an Audible wishlist is audiobooks), flag anything you already own, and show you anything unclear before saving.

## Steps

| # | Step | What you'll check |
|---|---|---|
| 1 | Database: a wishlist table that only you can change, readable by the guest link. Tests that guests can read it but not change it, and that loans, keepsake notes and the Gone list still never come out. | — |
| 2 | Wishlist page: list, add, edit, top picks, remove, "I got it!". | Add one wish and move it to your library |
| 3 | Guest pages: Wishlist page, and "Do I own it?" answering "on her wishlist". | Open your guest link on your phone |
| 4 | Import your current wishlists from your screenshots. | Review the uncertain ones |
| 5 | Test at phone width in light and dark mode, update `CLAUDE.md` rule 1, the build plan and the changelog, then publish. | — |

## Cost

$0. It uses the same free Vercel and Supabase plans, and the free Open Library and Google Books lookups.

## Your answers

1. Wishlists are on Kobo, Libro.fm, Indigo, Amazon and Book Outlet. Second-hand is welcome, especially in the right edition.
2. One wishlist that guests see in full and can filter and sort.
3. Some books are collected in a set format or a specific print edition; for others the format doesn't matter.

## Additions (approved 2026-12-23)

1. **I'm collecting:** authors and series she's collecting (Karen Rose on ebook, Kate Daniels in mass-market with the original covers, Hidden Legacy in the original release, everything by Freya Marske in paperback...), each with format(s), an edition note and a note. A guest who searches for a book that isn't on the wishlist but is by one of those authors, or in one of those series, is told so. For a title that isn't in her library or wishlist, the guest's browser asks Open Library who wrote it (only the typed words are sent). One new table, `collecting`, with the same rules as `wishes`: only she changes it, the guest link only reads it.
2. **Gift cards for digital:** on guest pages, Kobo links become a Kobo gift card link (https://www.kobo.com/ca/en/p/giftcards) and Libro.fm links become Libro.fm credits (https://libro.fm/gift). Her own view keeps the book links.
3. **Shop local:** a note at the top of "Buy her a book" asks guests to buy from a local independent bookstore if they can, and use the store links for prices and details.
4. **Read it already** (approved 2026-12-23): a tick on each wish for books she has read and wants to own. Guests see "She's read it and would love her own copy", with a filter. Covers her second Indigo list, "Books I've read and want to collect".
