# Spree Reading plan

**Status: approved by Alexandra 2026-12-26, with the changes marked below. Built 2026-12-26. The database changes are live and it is published, both with her OK.** Builds on `docs/book-money-plan.md`; where they differ, this file wins. Cost: $0.

**Goal:** help her finish books she already owns and stop buying new ones.

## Names

"Book money" is now **Spree Reading**. The money it earns is **The End Fund**. Every screen, button and message changes; saved data stays. Table and function names in the code keep `book_money`, because nobody sees them.

A **Spree Reading** button sits beside "Do I own it?", "+ Add" and "Wishlist", in its own colour (deep teal), and stays in the smaller menu too.

## Rules

- **Audiobooks go by length, not pages (her change, 2026-12-26):** under 12 hours $2, 12 hours or more $3, 18 or more $4, 25 or more $6. "I finished a book" asks for hours and minutes. Ebooks still go by pages.
- **Unchanged:** first-read rates, page bonuses for print and ebooks, rounds, cash-outs, spree resets.
- **Rereads (her change, 2026-12-26):** a print reread earns half, bonus included. An ebook or audiobook reread earns nothing. Finishes saved before this keep what they earned.
- **Left to read:** owned books that are TBR or partly read, without reference and picture books (as in stats). Shown with the change this round.
  - Finishing a book lowers it; adding an owned unread book raises it; selling an unread book lowers it; a reread doesn't change it.
  - Adding an older book she already had raises the total but doesn't undo this round's progress.
  - The first round is measured from the count on the day this went live (315 on 2026-12-26).
- **Days without buying books (her change, 2026-12-26):** one counter. It goes up every day and back to 0 whenever she buys a book, **spree day or not**. It keeps her best.
  - December 27, 2026 is day 1. The day she buys shows 0, the next day 1.
  - Only "bought" resets it, and that includes a Libro.fm book paid for with money and a new format of a book she owns.
  - Libro.fm credits, gifts, free books and "I already had it" never do.
  - It goes by the date she got the book, so entering one late corrects it.
  - Shown as a page-a-day calendar page, always square, beside the bookmark and as tall (her change, 2026-12-26).
- **The bookmark** is a rounded card with a chevron-ended ribbon. Filling it uncovers a pile of books and "It's not hoarding if it's books".
- **Your shelf (her change, 2026-12-26):** one empty spine for every book left to read, coloured in where it stands when she finishes it.
  - Three shelves, each by author's last name and in series order: print together (hardcovers tall, trade paperbacks medium, mass-market short), ebooks inside an ereader, audiobooks inside a phone with headphones.
  - It starts over every June 4 and December 27, whether or not she buys anything. The first one runs to June 4, 2027, so books finished since December 25, 2026 stay on it.
- **How she got a book:** bought, Libro.fm credit, gift, free, or "I already had it", plus the date. Asked when adding, and she can change it later. Books already in the library have no answer and don't count.
- **A book in several formats (her decision, 2026-12-26):** it still counts once a round. "I finished a book" asks which format to count, and only that one earns. Every format she owns has its own spine, and all of them are coloured in together.
- **Borrowed books:** dropped (her call, 2026-12-26: too busy). The empty, locked `borrowed_books` table stays in the database, unused.
- **Private:** none of this ever shows on the guest link, including how she got a book.
- **Wording:** encouraging, and kind when the counter goes back to 0.

## Steps

1. Backup and database. Her OK before the live change.
2. New name, the big button, and the reread question on "I finished a book".
3. Unread count and days without buying, with the questions when adding a book.
4. ~~Borrowed books.~~ Dropped.
5. Backup download, notes and changelog, then her OK to publish.

## Tests

A normal purchase, a spree day purchase, a Libro.fm credit, a Libro.fm book bought with money, a gift, a free book, an older book, a late entry, and removing a purchase added by mistake.
