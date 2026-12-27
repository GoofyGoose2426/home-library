# Book money plan

**Status: approved and built 2026-12-26. The database change is live, with her OK.** Based on her spec and the Bookmark mock-up. Cost: $0. **Now called Spree Reading: where `docs/spree-reading-plan.md` differs, that file wins.**

Finishing a book she owns adds money to a fund for two book shopping sprees a year.

## The rules

- **Rates:** hardcover $10, paperback (trade or mass-market) $5, ebook or audiobook $2.
- **Long-book bonus:** 501–600 pages +$2, 601–700 +$3, 701–800 +$4, over 800 +$5. Audiobooks use the print edition's page count.
- **What counts:** books she owns and has finished. Once per book per round, at the rate for the format she finished. A reread counts once per round.
- **Rounds** go by finish date, in Halifax time. Round 1: December 25, 2026 to June 4, 2027. Round 2: June 5 to December 26, 2027.
- **No set goals.** The bookmark fills toward an estimate: about $300 per spree (100 books, 80 digital and 20 print, plus about 33 cents a book in bonuses). It's a guide, never a target she is behind on. She can edit it.
- **Most she could still earn** from unread books is worked out live (about $1,283 on 2026-12-26).
- **Money** is in Canadian dollars, stored as whole cents. Each finish keeps the amount it earned, so later rate changes don't alter it.

## Cash

- **Due now** = everything earned this round, minus cash already taken out this round. Leftovers carry forward by themselves, and a finish entered late is picked up by the next cash-out.
- **Cash-out days:** the last day of each month, plus June 4 and December 26. The first is December 31, 2026. June 30 covers June 5 onward.
- **Reminder:** a message inside the app on the day, staying until she enters what she took. No phone notifications or emails.
- **After a spree:** she enters what she spent. Leftover = earned minus spent, recorded as moved to other savings. The next round starts at $0 with an empty shelf, and past rounds stay in the history.

## Choices made for her (change any)

1. **"I finished a book" also marks it Read.** Undoing puts the status back as it was. For a collection, it ticks every story too.
2. **Marking a book Read elsewhere in the app** doesn't add money by itself. It offers "Add to Book money?", so tidying old books never earns by accident.
3. **Page counts are always shown for her to confirm.** Some online counts are wrong (*Kiss Her Once for Me* says 1 page). If there's none, the app asks. The number is saved with the finish and doesn't change the book's own details.
4. **Selling or giving a book away later** keeps the money it earned.
5. **Private.** Book money never shows on the guest link. This is an exception to the rule that guests see future dashboards.
6. **Rounds keep repeating** after 2027: December 27 to June 4, then June 5 to December 26.
7. **Spending more than the fund** is fine: the leftover shows as $0 and what she spent is recorded.

## Screens

Follows the mock-up's layout, with the app's own colours, fonts, cards and buttons, in light and dark mode.

- **Book money:** days until the next spree; the ribbon bookmark; total earned, the estimate, cash taken so far, and the next cash-out amount and date; the shelf; the amount earned from each format; the "I finished a book" button.
- **Shelf:** one spine per finish. Four new spine colours are chosen to suit the app's palette and be told apart by colour-blind readers. Print spines are taller than digital, over 500 pages is thicker, and a few blank outlined spines follow.
- **I finished a book:** pick the book, format and finish date, check the pages, see what it earns, save.
- **Spree day:** enter what she spent, see the leftover, start a fresh bookmark.
- **History:** every finish, cash-out and spree, each with Edit and Undo, and past rounds.

## Steps

| # | Step | What Alexandra checks |
|---|---|---|
| 1 | **Backup and database.** Save a full backup of the live data. Add new tables for rounds, finishes, cash-outs and sprees, locked to her login. Existing book tables aren't changed. Test the money rules on a throwaway database. She gives a separate OK before the live database changes. | The backup exists; OK the change |
| 2 | **I finished a book.** The form, the earning rules, edit and undo. | Add a book finished since December 25 |
| 3 | **The Book money screen.** Bookmark, shelf, format totals, and a menu button. | Look at it on her phone, light and dark |
| 4 | **Cash-outs.** The reminder, entering what she took, carry-over, edit and undo. | Try it on December 31 |
| 5 | **Spree day and history.** Spending, leftover, fresh bookmark, past rounds, undo. | Walk through it with sample data |
| 6 | **Finish up.** Add Book money to the backup download, and update the build plan, `CLAUDE.md` rule 1 and the changelog. | Final look, then OK to publish |

## Tests

- Every format rate, and the bonus at 500, 501, 600, 601, 700, 701, 800 and 801 pages.
- A 650-page hardcover earns $13.
- The same book twice in one round is refused; a reread in the next round counts.
- Partly read, unowned and Gone books can't be added.
- Month-end leftovers, late entries, and spree-day cash-outs.
- Finishes on June 4 and June 5 land in the right rounds, including around midnight Halifax time.
- A spree resets the fund to $0, and undoing it brings everything back.
- A later rate change doesn't alter past earnings.
- Guests and logged-out visitors can't see any of it.
