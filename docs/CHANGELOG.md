# Changelog

What's been built, in plain language. Newest first.

## 2026-12-26 · Spree Reading (Book money, renamed and bigger)

- **New names.** Book money is now **Spree Reading**, and the money you earn is **The End Fund**. Nothing you'd saved changed, and old links still work.
- **A teal Spree Reading button** sits beside **Do I own it?**, **+ Add** and **Wishlist**.
- **Days without buying books:** a calendar page that counts up from December 27, 2026 and goes back to 0 whenever you buy a book, spree day or not. It remembers your best. Libro.fm credits, gifts, free books and books you already had don't reset it.
- **How did you get it?** Adding a book now asks this, and when. You can add or change the answer on the book's page. Only you can see it.
- **Books left to read,** with how far it's gone down this round.
- **A new bookmark** with a teal ribbon and a picture that appears as The End Fund fills up.
- **Your shelf has a spine for every unread book:** print together, ebooks inside an ereader, audiobooks inside a phone with headphones. Finishing a book colours in every version you own. The shelf starts over each June 4 and December 27, first on June 4, 2027.
- **Rereads:** a print reread earns half; an ebook or audiobook reread earns nothing, but still goes on your shelf.
- **Audiobooks go by length** instead of pages: $2 under 12 hours, $3 from 12 hours, $4 from 18 and $6 from 25.
- **More than one format?** "I finished a book" asks which one you read, and that sets what you earn.
- **Backups** include how you got each book.
- Additions to the database for rereads, audiobook lengths, how you got each book, and the two counters, locked so only you can see or change them. Your existing books weren't changed.

## 2026-12-26 · Book money

- **Finish a book, earn book money.** Hardcovers earn $10, paperbacks $5, ebooks and audiobooks $2, with $2 to $5 extra for books over 500 pages. A book counts once per round, and rereads count.
- **I finished a book** (on the new **Book money** page): pick the book, format and date, check the pages, and save. It also marks the book Read. When you mark a book Read anywhere else, the app offers to add it, but never does so by itself.
- **The Book money page:** days to your next spree, a bookmark that fills toward about $300 (a guide you can change), your cash so far, and a shelf with a spine for every book you finish.
- **Cash-outs** on the last day of each month and on spree day. A reminder shows in the app until you enter what you took. Anything you leave carries over.
- **Spree day** (June 4 and December 26): enter what you spent, see what's left over for your other savings, and start a fresh bookmark.
- **History:** every finished book, cash-out and spree, each with **Edit** and **Undo**.
- **Private to you.** Book money never shows on your guest link.
- **Backups** include Book money.
- **The phone menu bar** has one more button: Book money is first.
- Four additions to the database, for rounds, finished books, cash-outs and sprees, locked so only you can see or change them. Your existing books weren't changed.

## 2026-12-23 · Your wishlists are in, and "Read it already"

- **489 books imported** from your Kobo, Amazon, Indigo, Book Outlet and Libro.fm wishlists, as you reviewed them in the spreadsheet: format, edition, notes, series and store links. The 3 you marked No were left out. Books on more than one list are one wish with all their links.
- **Read it already:** a new tick on each wish (in **Edit**). 184 books came in ticked, from your "Read?" column. Guests see "She's read it and would love her own copy", and both you and guests can filter by it.
- **Covers and descriptions** come from Open Library, where it has them. They're still being filled in, and only ever fill empty spots, so your edits are never replaced.
- One small addition to the database: the "read it" tick on wishes.

## 2026-12-23 · "I'm collecting", gift cards and "shop local"

- **I'm collecting**, at the top of your Wishlist page: add authors or series you're collecting, with the format you want and an edition note ("original covers", "not the re-release"). Tap **Edit** to change or remove one.
- **Guests are told about it.** If a guest searches for a book that isn't in your library or on your wishlist, but is by an author you're collecting, they see "She's collecting everything by Freya Marske", with the format you want. For a title the app doesn't know, it asks Open Library who wrote it (only the typed words are sent). Series match by name. **Buy her a book** also lists everything you're collecting.
- **Gift cards for ebooks and audiobooks.** On the guest pages, Kobo and Libro.fm links become **Kobo gift card** and **Libro.fm credits**. Your own view keeps the real book links.
- **"Please shop local if you can"**, a note at the top of **Buy her a book**: the store links are there for prices and book details, and Libro.fm credits support a local bookstore.
- Backups include the collecting list.
- One addition to the database: a collecting table, locked so only you can change it and the guest link can only read it.

## 2026-12-21 · Wishlist and "Buy her a book"

- **A Wishlist** (the **Wishlist** button next to **+ Add**). Add a book by searching Open Library or typing it in. For each one, say which format(s) you'd like (or any), whether it has to be a specific edition (with a note and ISBN), whether second-hand is welcome, and where to find it: paste links from Kobo, Libro.fm, Indigo, Amazon, Book Outlet or anywhere else, and the app names the store. Add a note for gift-givers and star your **top picks**.
- **If you already own the book**, the wishlist says which formats you have, so you can want a hardcover of something you own as an ebook.
- **I got it!** opens Add a book already filled in (as another format of the same book if you own one), then takes it off your wishlist.
- **Guests** on your view-only link now see **Buy her a book** as the main button. They can type any book and see whether you own it, want it, or both, or that "Alexandra doesn't own this and hasn't saved it to her wishlist yet." Below is your wishlist, which they can filter by format, store, series or standalone, edition, top picks and second-hand, and sort. They can't change anything.
- **Do I own it?** also tells you when a book is on your wishlist, and backups include the wishlist.
- One addition to the database: a wishlist table, locked so only you can change it and the guest link can only read it.

## 2026-12-14 · Clearer contents for omnibus books

- **Novels inside an omnibus say "Novel"** instead of "Other", and you can pick **Novel** when you add contents yourself.
- **Part headings** show above their stories, like "Memoirs of Sherlock Holmes" or "The House at Pooh Corner". When adding contents, end a line with a colon to make it a heading.
- **"You also own this separately"** links to the other book when you own something inside an omnibus or collection as its own book too, like *First Test* or *Emma*. The app works this out itself.
- One small addition to the database's structure: a place for the part heading, and the "Novel" type.

## 2026-12-14 · Contents for 51 more books

- **544 stories, essays, poems and novels added to 51 books**, from your Word document: ebook, audiobook and print collections, essay books and omnibuses. Everything in a book you've marked Read starts ticked.
- **Left out**, as before: introductions, forewords, afterwords, acknowledgments and notes.
- **Names tidied:** Roxane Gay is no longer in twice. She is now listed as editor of *Not That Bad*, Jonathan Strahan of *Someone in Time*, and Jordan Peele and John Joseph Adams of *Out There Screaming*.
- ***Everything I Know About Love*** has the publisher's list of 45 chapters, as you chose.
- ***Smut*** by Alan Bennett was missing from your library. It's now there as a mass-market paperback, with its two stories.
- **Left as it is:** *Grimms' Fairy Tales* (ignored for now, as you asked).
- No change to the app or the database's structure.

## 2026-12-14 · Security update

- **Next.js, the framework the app is built on, is updated** from 16.4.2 to 16.5.1, which fixes seven moderate security problems. From what we could tell, none of them affected your library: the app doesn't use the features involved.
- **Fixed:** nine book pages, including the Roald Dahl collections, scrolled sideways on a phone because of long web links in their descriptions. Those links now wrap.
- Nothing else looks or works differently, and there's no database change.

## 2026-12-14 · Stories in your collections

- **237 stories added to 13 collections**, with their authors, from your photos of the contents pages (and your list for *Switch Bitch*). Stories in books you've marked Read start ticked.
- **Shared stories are labelled.** When two of your collections hold the same story, each one says **Also in…** with a link to the other book, or **Only in this collection**. The app works this out itself, so it stays right as you add more. Your four Roald Dahl collections are the first to use it.
- **Authors of stories:** their names in a book's contents now link to their page, which has a new **In collections** list.
- **Editor names tidied** on these books: "Gwen Benaway (ed.)" is now Gwen Benaway, listed as editor. Joshua Whitehead is no longer in twice, and *Africa Risen* names all three editors.
- **Subtitles** added from the covers of six books.
- No change to the database's structure.

## 2026-11-13 · Rate what you've read (Phase 4, step 2)

- **A new rating screen** (Stats → "Rate them", or **Rate what you've read** in the menu). It shows one book you've read with no stars yet: its cover, author, series and format.
- **Tap the stars** (then a quarter if you like); it saves straight away. **Next** moves on. **Skip** sets a book aside, and **Back** returns to the last one.
- **Order:** by author (series in order), recently added, or random. Random keeps the same order between visits.
- **Stop any time:** books you rate leave the list for good, and skipped ones are remembered on that device, with **Show them again** to bring them back.
- **Write a full review** on each card opens the book's Review section.
- Reference and picture books aren't included. No database change. Tested at phone size in light and dark mode, without rating anything; the ratings are yours to make.

## 2026-11-13 · Phase 3 wrap-up

- **Phase 3 is done:** reviews (book, series, collection and story), Stats, and Ask your library.
- You pinned all five of your questions to the Stats page.
- New privacy checks: the view-only link can read your reviews and pinned answers, but can't change, add or unpin anything. All the database tests pass.
- Cost: $0. Ask your library stays free, answered in Claude sessions.
- The build plan is updated (revision 7), including what changed from the plan and what's still open.

## 2026-11-13 · Ask your library: your first five questions

- Two new kinds of answer, both read-only:
  - **What's inside each one:** for example, each of your top tropes with its genres and subgenres, or each unread genre with its subgenres.
  - **What's missing:** which fields have the most books with no value yet (or only Unknown). Each field is counted only where it applies: spice only for romance, ratings only for books you've read, tropes only for fiction, subjects only for nonfiction.
- Answers about one status (just unread, say) show each group's share of those books instead of "% read".
- The database check was updated to allow pinning these (migration `20261113100000`, applied with your OK). A test pin and unpin afterwards worked.

## 2026-11-13 · Ask your library (Phase 3, step 5)

- **How it works (option A, free):** ask me a question in a Claude session. I turn it into a lookup the app knows how to run, check the answer, and give you a link. The link opens an **answer page** in your app: the answer as a number, bars or a list, plus a line saying exactly how it was worked out.
- **Pin to dashboard:** on the answer page, name it and tap **Pin to dashboard**. It shows under **Your pinned answers** on the Stats page, worked out again from your books every time you open it, so it's always current. **Unpin** takes it off (it asks first).
- **Read-only by design:** a lookup can only pick books (by read status and any field on the Stats page) and then count them, group them, average your stars, writing or audio scores, or list them. It can't change anything, and the app refuses any link that isn't exactly that shape. The answer page needs your login.
- Tap a bar or **See these books in the library** to open those books, when the library's filters can show them exactly.
- The view-only link shows your pinned answers too, without Unpin.
- New field for lookups and the library filters: **In more than one format**.
- A database check that a pinned answer can only hold a lookup (migration `20261113090000`) was applied to the live database with your OK, as a second lock. A test pin and unpin afterwards worked.
- Tested with the five example questions from the build plan at phone size. I pinned one and unpinned it, so nothing is left behind.

## 2026-11-13 · Stats (Phase 3, step 4)

- **A new Stats page**, first in the menu (bottom bar on your phone, left side on a computer). The view-only link has it too, with a Stats button.
- **Read and unread** at the top: a ring with read, partly read and unread as their own slices, plus the numbers and percentages beside it. It counts the books you own, leaving out reference and picture books (it says how many it left out).
- **Break it down** by any field: genre, subgenre, book type, audience, format, where it lives, decade first published, vibe, spice, tropes, reasons for reading, your stars and writing scores, mood reactions, author and main-character identity, own voices, and more.
  - **All books** shows read, partly read and unread inside each bar. Switch the bars between **Number of books** and **Share read** to compare, say, how much of your horror you've read against your romance.
  - **Read**, **Partly read** or **Unread** shows just those books, with a sentence on top, like "Of your 298 unread books, 35% are Horror."
  - The 12 biggest show first; **Show all** shows the rest.
- **Tap anything** (a slice, a bar, a part of a bar, a name) to open exactly those books in the library. The library gets a new filter for this, **Counted in stats**.
- The library also gets two new filters: **Book type** and **Decade first published**.
- Colours: green for read, violet for partly read, pink for unread, checked with a colour-blindness tool in light and dark mode.
- Recharts wasn't needed: the charts are drawn directly, which keeps the page quick on your phone.
- No database change.

## 2026-11-10 · Collections: contents and a review for each story (Phase 3, step 3)

- **Every book page has a Contents section** (except picture books, manga and graphic novels). Tap **+ Add contents** and type or paste the stories, essays or poems in order, one per line. To add an author, put it after a dash: "The Lottery — Shirley Jackson". Numbers or bullets at the start of a line are tidied away.
- **Tick each piece as you read it.** The book becomes **Partly read** when some are ticked and **Read** when all are. Adding contents to a book you've already marked Read starts every piece ticked.
- **Review it** next to each piece opens stars (your quarter-star scale) and a short note. The book's own Review section becomes its **Overall review**.
- **Remove from contents** takes a piece off the list (it asks first).
- The view-only link shows the contents, ticks and your piece reviews, with no editing.
- No database change was needed. Tested on the live app at phone size in light and dark mode, with two temporary test stories on Burnout that were then removed. Burnout is back exactly as it was.
- That finishes the review part of Phase 3 (book, series and collection reviews). Next is the Stats dashboard.

## 2026-11-10 · Review a book (Phase 3, steps 1 and 2)

- **Mood reactions list approved**, with group headings. "Not for me" became **Room for growth**: parts that would have made a book even better (pacing, a frustrating character, the ending, hard to follow).
- **Every book page has a Review section** under the copies:
  - **Your review**: write as much as you like
  - **Break my brain / challenge my worldview**
  - **Would you re-read it?** Yes / No
  - **Mood reactions**, tap any, under their group headings
  - **Favourite quote**
  - **Confirmed spice** on the Scoville Smut Scale, for Romance or books with a romantic subplot. It replaces the suggested spice everywhere, and no later suggestion changes it.
- Taps save straight away; the review and quote save with **Save review and quote**. Unread books show a **Write a review** button instead of the full form.
- **Quick edit has a "Write a review" shortcut** that opens the book page at its Review section.
- **New library filters:** Mood reactions, Broke my brain, Would re-read and Written review (Yes, or "Not yet" for books you've read but haven't written about).
- The view-only link shows your review as written, with no editing.
- Tested on the live app at phone size in light and dark mode. To test saving, I turned one mood on and off on Pride and Prejudice; it's back exactly as it was.
- A database check now accepts only moods from your list (applied with your OK).

## 2026-11-10 · A–Z skips "The"; series reviews

- **Alphabetical order now ignores a leading "The", "A" or "An"**, for titles and for series names. "The Brown Sisters" sorts under B, as if it were "Brown Sisters, The". The names themselves don't change. This applies to the library, the Series list, series filters, author pages, Do I own it? and the spreadsheet download.
- **Review a whole series** on its page: stars on your own quarter-star scale, writing, whether you'd recommend it, and notes and commentary. Stars save as soon as you tap them; notes save with **Save notes**. Each book keeps its own review.
- The series rating shows under the series name and in the Series list. The view-only link shows the review but can't change it.
- No database change was needed; reviews already had a place for series.
- Tested on the live app at phone size in light and dark mode, with a temporary series that was then deleted along with its test review.

## 2026-11-10 · Needs review: see why, and clear it

- **A book's page now shows a "⚑ Needs review" box** listing exactly what's flagged (no cover, no author, or a title or author that was a guess from the shelf photos), with how to fix each one.
- **"It's fine as it is, clear this"** removes a flag without changing the book, for example a colouring book that has no author. "No issues, clear all" clears every flag at once.
- If you change your mind, **"Flag it again"** puts a cleared flag back.
- A database change adds a place to remember which flags you cleared. It was tested on a throwaway practice database first (6 checks, including that nobody else can change it), then applied to the live database with your OK. The live library loads normally with it. No book is flagged right now (you gave the colouring book its author), so the box itself will first show on the next flagged book.

## 2026-11-10 · Series pages: add a series, add books to it

- **New Series page** (bottom bar on a phone, left column on a computer). It lists all 239 of your series with a search box, how many books you own in each and how many you've read.
- **Add a series:** type its name and tap Add. You land on its page, ready to add books.
- **Each series has its own page:** the books in order with their number, cover, format and Read / TBR tag. Tap the series name on any book page to get there.
- **+ Add book to series:** search your library by title or author, tap the book, check the number (it's guessed from titles like "Nancy Drew #12", or the next number after the last one), then Add. The box stays open so you can add the next one straight away. If the book is already in another series, it tells you and moves it.
- **Books by the same author that aren't in a series yet** are listed under the search, each with a number box and an Add button, so a run of books takes one tap each.
- **Edit** next to a book changes its number or removes it from the series. **Rename** and **Delete series** are at the top. Deleting a series keeps its books in your library.
- Everything you set here counts as your own choice, so a later fill-in never changes it. The view-only link can see series pages, but can't change anything.
- "Gone list" moved into More on a phone to make room for Series in the bottom bar.
- Tested on the live app at phone and desktop size, in light and dark mode. To test, I added and deleted a temporary series; none of your books were changed.

## 2026-11-10 · Menus always in reach; Read, TBR and On loan tags

- **On a phone, the menus stay put while you scroll.** A compact bar at the top has Do I own it?, + Add, **All / Read / TBR** (with counts), **On loan** and the ⚑ review count. A bar at the bottom has To check, Gone list and **More**, which opens the other tools, the downloads and Sign out.
- **On a computer, the menus sit in a column on the left** that stays in place while the books scroll in the middle.
- **New quick buttons:** All (the default), Read, TBR (unread and partly read) and On loan. The view-only link gets All / Read / TBR, but no loans.
- **"Check covers" is gone from the menu.** The ⚑ review count covers it. The page still exists if you ever need it.
- **Clearer tags under each book:** **✓ Read** on green, **TBR** (or **Partly read**) on pink, and **On loan** on purple. The table view uses the same tags. The reading counts moved into the All / Read / TBR buttons.
- Tested on the live app at phone size (390 px) and desktop size (1280 px), in light and dark mode.

## 2026-11-10 · Library opens by author; search text carries over

- **The library now opens sorted "Author A–Z, series in order"** (it was Title A–Z). It's first in the Sort list, and Title A–Z is still there when you want it.
- **"Can't find it? Enter it yourself" keeps what you searched for.** The text from the search box goes into the Title field. If you'd typed an ISBN, it goes into the ISBN field instead.

## 2026-11-10 · Fix: typing a title in "Enter it yourself"

- **Typing a title no longer jumps to "Add a copy".** The "you already have this book" check used the search, which matches any title starting with what you've typed. So "B" matched *A Belated Bride*, the form switched to adding a copy, and the title box disappeared.
- **It now only speaks up for the whole title by the same author.** Even then, a title you're typing yourself stays a new book (**It's a different book** is selected). Tap **Add as another copy** if it really is the same book. A picked search result you already own still starts as a copy, as before.
- Tested at phone size in light and dark mode: typing "B", "Belated" and "Belated Bride". Nothing was saved.

## 2026-11-04 · Two unnamed books, covers under the cover, a second cover search

- **"romance, far left, blurry" is deleted.** It was a duplicate. Shelf photo Media (19) is blurry, but Media (20) shows the same shelf in focus: that spine is *Honor's Splendour* (Julie Garwood), next to *Outlander*, and both are already in the library.
- **The small pink "I'm the..." item is removed.** It's from shelf photo Media (27), top shelf of the black bookcase. You checked it, and it's a notebook, not a book.
- **Covers in quick edit.** The ✎ quick edit on the library list now starts with the cover: **This cover is right** for a best guess, and **Change cover** to take a photo or find another cover, without opening the book page.
- **Cover buttons now sit right under the cover on the book page.** No more scrolling past the description. A best-guess cover also gets a **This cover is right** button: one tap confirms it. Books with several copies still have a cover button on each copy.
- **A second cover search** (`scripts/covers/find_more_covers.py`) for the 249 books without a cover. It searched Open Library more loosely, then Apple Books, which covers ebooks, audiobooks and manga well. Title and author both had to match.
  - It found 214 matches. I checked every loose one and dropped 22 that were the wrong book or edition: a Nancy Drew "starter set" in place of 15 single volumes, a box set, a Spanish edition, and a graphic novel.
  - **134 covers saved** as best guesses (dashed), for you to keep with **This cover is right** or change. Books with no cover went from 249 to 114, then to 57 (below).
  - **57 more added with your OK.** You'd removed an earlier cover for each of these books, so the app held them back at first. You asked for them too, so I lifted the "removed by you" mark on just those books and saved the new covers as best guesses. None is the same image you removed. Books with no cover are now down to 57.
  - Google Books wasn't used: its free daily lookups had run out.

## 2026-11-04 · Phase 2, step 8: wrap-up (Phase 2 done)

- **28 more books classified.** These are the books in "Not classified yet". Most are ones the first pass couldn't identify, and a web search found them. They're in To check as Claude suggestions. 6 are left on purpose (listed in `docs/phase-2-review.md`).
- **Screen tour, signed in, at phone size in light and dark mode:** library and filters, book page, author page, To check, Fill in and Add a book. Three notes were out of date and are fixed. The book page now says whether dashed values are Claude's suggestions or from your shelf photos. The two series notes no longer promise "missing volumes after Phase 2", which Phase 2 didn't add.
- **Tested on a throwaway database.** I built a brand-new practice database on my computer from every database change and ran 34 checks. They cover privacy, the view-only link, your edits always winning, and no duplicate authors. All pass. The tests are saved in `scripts/db-tests/` so they can be re-run after any future change.
- **Checked the real library without changing anything.** No orphaned records and no duplicate authors. The code builds cleanly.
- **Claude cost:** $0 against an estimate of $20–40 plus a few dollars a month, because the work ran in our sessions.
- **The build plan is updated:** Phase 2 is marked done, with what changed from the original plan and what's still open.
- The review is in `docs/phase-2-review.md`.
- Deleted the leftover author "Fitzpatrick", who had no books (your OK).

## 2026-11-04 · Phase 2, step 7: add a book, smarter

- **Details fill in as you add.** Once you pick a search result, the app looks the book up on Open Library (and Google Books for anything missing). It fills in:
  - series and number, using your spelling if you already have the series
  - description, year first published and typical length
  - your copy's publisher and pages, when there's an ISBN

  Each value says where it came from and has a ✕ to clear it. Typing in a field makes the value yours. Whatever you keep counts as checked, so it won't come back in To check. The book's source stays on record.
- **Tidier titles.** When the series is found, the "(… Series, Book 1)" part is trimmed off the title.
- **Word estimate** for your copy, from its pages (or the typical length).
- **Add a copy** has a "Look up publisher and pages" button. **Enter it yourself** has "Look it up online".
- **"You already have this exact copy."** Scanning or typing an ISBN you own says so straight away, with a link to the book. The same goes for one on your Gone list.
- **Barcode from a photo.** "Camera won't focus? Use a photo instead" reads the ISBN from a picture.
- **No more duplicate authors.** Adding or editing a book treats "T. J. Klune", "TJ Klune" and "tj klune" as the same person. If you type a different spelling of an author you have, the form says so and offers your spelling.
- **"Not classified yet" filter** (under Classification): books with no genre yet. Right now that's 34 books. Ask in a Claude session to classify them.

## 2026-11-04 · Author lookups, batch 16: every read author done

- **Found in their own words:** Tillie Walden (Lesbian).
- **Nothing found:** the other 20 stay unknown. Thomas King said in 2025 that he has no Cherokee ancestry, so nothing is recorded for him.
- **Main characters:** Gideon the Ninth (lesbian necromancers).
- **Totals:** all 380 authors of books you've read are looked up. That gives 77 author values (11 confirmed so far), 26 main-character values and 6 own-voices books. All the unconfirmed ones are waiting in To check.

## 2026-11-04 · Author lookups, batch 15 (25 read authors)

- **Found in their own words:** Samra Habib (Queer, Woman) and Sonya Renee Taylor (Queer, Black).
- **Nothing found:** the other 23 stay unknown.
- **Main characters:**
  - We Have Always Been Here: Samra is queer, so this memoir gets an own-voices suggestion.
  - Special Topics in Being a Human: Bear is a trans parent.
- All are waiting in To check.

## 2026-11-04 · Duplicate authors merged, and author lookups batch 14

- **Merged three authors listed twice:** N.K. Jemisin, TJ Klune and V.E. Schwab each now have one page with all their books and values. The spellings "N. K. Jemisin", "T. J. Klune" and "V. E. Schwab" are gone. (`scripts/represent/merge_people.py`, safe to re-run.)
- **Batch 14, found in their own words:** V.E. Schwab (Queer, Gay), Nnedi Okorafor (Invisible disability) and S. A. Cosby (Black, Man).
- **Nothing found:** the other 22 stay unknown.
- **Main characters:** Light from Uncommon Stars (Katrina Nguyen is trans).
- All are waiting in To check.

## 2026-11-04 · Author lookups, batch 13 (25 read authors)

- **Found in their own words:** Marjane Satrapi (Iran), Mercury Stardust (Trans) and Nadia El-Fassi (half-Moroccan, half-Australian, from her author bio).
- **"N. K. Jemisin"** is a second spelling of N.K. Jemisin, so it got the same values as batch 01.
- **Nothing found:** the other 21 stay unknown.
- **Main characters:** Villain has a queer and neurodiverse cast.
- All are waiting in To check.

## 2026-11-04 · Author lookups, batch 12 (25 read authors)

- **Found in their own words:** Layla F. Saad ("East African, Arab, Black", British, Woman, from her author bio).
- **Nothing found:** the other 24 stay unknown.
- **Main characters:** Gender Queer (Maia is non-binary and asexual, from the description of this memoir).
- All are waiting in To check.

## 2026-11-04 · Author lookups, batch 11 (25 read authors)

- **Found in their own words:** Julie Murphy (Bisexual), Kate Stayman-London (Bisexual, from her author bio) and Jordan Peele (Black, Man).
- **Nothing found:** the other 22 stay unknown. "Jones et al." is a group credit.
- **Main characters:**
  - Fierce Femmes and Notorious Liars: the narrator is an Asian trans girl.
  - White Witch, Black Curse: Ivy is bisexual.
- All are waiting in To check.

## 2026-11-04 · Author lookups, batch 10 (25 read authors)

- **Found in their own words:** Gabrielle Zevin (half Jewish and half Korean) and Ijeoma Oluo (Black, Woman).
- **Nothing found:** the other 23 stay unknown. James S. A. Corey is a pen name shared by two writers.
- **Main characters:** My Brother's Husband (Mike, the widower of a gay man).
- All are waiting in To check.

## 2026-11-04 · Author lookups, batch 09 (25 read authors)

- **Found in their own words:** Francesca Ekwuyasi (Gay, Nigerian).
- **Nothing found:** the other 24 stay unknown. Catholic Bible Press and Disney aren't people.
- **Main characters:** Butter Honey Pig Bread (queer love, from the description).
- All are waiting in To check.

## 2026-11-04 · Author lookups, batch 08 (25 read authors)

- **Found in their own words:**
  - Caitlin Starling: Autistic, Queer.
  - Damon Suede: Gay, Man.
  - Colm Tóibín: Gay.
  - Cole McCade: Bisexual, Queer, and "Black, Asian and Native American".
- **Nothing found:** the other 21 stay unknown. "Chris Roberson et al." is a group credit.
- No new main characters from these descriptions.
- All are waiting in To check.

## 2026-11-04 · Author lookups, batch 07 (25 read authors)

- **Found in their own words:** Becky Albertalli (Bisexual), Becky Chambers (Queer), C. L. Polk (Non-binary) and Angie Thomas (Black).
- **Nothing found:** the other 21 stay unknown.
- **Main characters:**
  - The Hate U Give: Starr is Black, so it gets an own-voices suggestion.
  - Girl, Woman, Other: Black British characters.
  - Imogen, Obviously: Lili is queer.
  - Delilah Green Doesn't Care: Delilah is sapphic.
- All are waiting in To check.

## 2026-11-04 · Author lookups, batch 06 (25 read authors)

- **Found in their own words:**
  - Trista Mateer: Queer, Lesbian, Demisexual, Neurodivergent, from her own media kit.
  - Amal El-Mohtar: Lebanese heritage, Canadian-born.
- **Nothing found:** the other 23 stay unknown. "Zack Whedon et al." is a group credit, and 3dtotal is a publisher, not a person.
- No new main characters from these descriptions.
- All are waiting in To check.

## 2026-11-04 · Author lookups, batch 05 (25 read authors)

- **Found in their own words:** Rupi Kaur (Punjabi Sikh, Woman) and Robin McKinley (ME, from her own blog).
- **Nothing found:** the other 23 stay unknown. Erin Sterling is Rachel Hawkins' pen name.
- No new main characters from these descriptions.
- All are waiting in To check.

## 2026-11-04 · Author lookups, batch 04 (25 read authors)

- **Found in their own words:**
  - Casey McQuiston: Non-binary, Queer, Trans, ADHD.
  - Chloe Liese: Neurodivergent, Chronic conditions.
  - Lily Chu: Biracial.
  - Deanne Fitzpatrick: Woman, Newfoundland.
- **Nothing found:** the other 21 stay unknown.
- **Main characters:** Boyfriend Material (Luc and Oliver are gay) and A Lady for a Duke (a queer romance).
- All are waiting in To check.

## 2026-11-04 · Author lookups, batch 03 (25 read authors)

- **Found in their own words:**
  - C. S. Pacat: Queer, Genderqueer, Bisexual, and "wog", an Australian minority-ethnic identity. All are from Pacat's own posts.
  - Martha Wells: "non-neurotypical".
  - Jay Kristoff: Australian.
  - Grace Draven: Louisiana.
  - Julia Quinn: Jewish.
- **Nothing found:** the other 20 stay unknown. "Joss Whedon et al." is a group credit, so it isn't one person.
- No new main characters from these descriptions.
- All are waiting in To check.

## 2026-11-04 · Author lookups, batch 02 (25 read authors)

- Looked up the next 25 authors of books you've read, using the wider search.
- **Found in their own words:** Rachel Smythe (Woman, New Zealand) and J.K. Rowling (Woman).
- **Nothing found:** the other 23 stay unknown and are marked as looked up. Carolyn Keene is a house pen name used by many writers. For the manga creators, there's very little in English.
- **Main characters:** Grin and Beard It is tagged "Latina romance" in its description.
- All are waiting in To check.

## 2026-10-30 · Wider author lookups (batch 01, second pass)

- Lookups now go beyond author websites: blogs, interviews, podcast transcripts, award speeches and Goodreads Q&A answers. Still only the author's own words, with a link.
- **TJ Klune:** Asexual (his 2015 blog post) and ADHD (a library interview).
- **Talia Hibbert:** Fibromyalgia (her Goodreads answer) and Autistic (a podcast interview).
- **Sabaa Tahir:** Woman (her National Book Award speech).
- **How to Be a Normal Person:** Casey is asexual, from the description, which gives an own-voices suggestion.
- All are waiting in To check.

## 2026-10-30 · Phase 2, step 6: author pages and representation (first batch)

- **Author pages.** Tap an author's name on any book page to see every book of theirs you own (read status, series, copies) and what they've said publicly about who they are. Viewers of your share link see author pages too, but only values you've confirmed.
- **"In their own words".** Six categories: gender identity, 2SLGBTQIA+, race / ethnicity, disability, neurodivergence, nationality / region. A suggested value always has a link and the author's own words; anything else shows **Unknown**. The page also says when the author was last looked up. You can confirm, remove, or add a value yourself, with or without a link.
- **Book pages** have a new **Representation** section: each author's values (linked to their page), **own voices** (Yes / No / Clear), and the **main characters**, taken only from publisher descriptions or community representation lists, with the line that says it.
- **To check** has three new groups: Author identity, Character representation and Own voices. Each row shows the quote and the link. Rejecting a value is remembered, so it isn't suggested again.
- **New library filters:** each author category ("Author: 2SLGBTQIA+", including Unknown), own voices, and each main-character category.
- **First lookup: 10 authors of books you've read.** 6 values found for TJ Klune, Talia Hibbert, Helen Hoang, N.K. Jemisin and Sabaa Tahir. Nothing in the author's own words for Alisha Rai, Karen Rose, Lisa Kleypas or T. Kingfisher, and Ilona Andrews is a pen name shared by two writers, so those stay unknown. Also 5 character values on 4 books, and 3 own-voices suggestions (The Kiss Quotient, The Bride Test, Under the Whispering Door). All are waiting in To check.

## 2026-10-30 · Check covers counts your own photos

- **Check covers** now counts cover photos you added yourself. Before, it only looked at covers found online, so books with your photo stayed under "No cover yet" (that's why it was stuck at 313; it's now 280).
- Your own photos show on the "With a cover" tab, and tapping one doesn't offer "Wrong cover, remove". To change a photo, use the book page.

## 2026-10-27 · Phase 2, step 5: Claude suggestions for the whole library

- **Every book now has Claude suggestions waiting in To check**, apart from the ones listed below. In 12 more batches (02–13), 1,006 books got about 6,800 suggestions, so the library now has 3,605 list values and 3,408 story-field values from Claude. All are unconfirmed and labelled "Claude".
- **Coverage:** 1,031 of your 1,067 books have suggestions. Left out on purpose:
  - 5 books you'd already classified yourself (nothing of yours was touched)
  - 12 art, craft and colouring books (reference)
  - 4 titles that are still guesses from the shelf photos, plus the Holy Bible
  - 14 books I don't know well enough to suggest anything (e.g. *Spellfire*, *The Queen's Wing*, *Lord Mouse*). These are better done by hand.
- **How I judged:** your approved lists only, deeper levels only under their parent, and spice and story focus only for Romance or a romantic subplot. Spice is my least reliable field; where I wasn't fairly sure, I left it out. Manga volumes in a run share the same suggestions.
- **Quickest way through:** in To check, use **Confirm all** for fields you trust (e.g. Audience), then go **By book** for genres, tropes and spice.
- All batch files are kept in `data/suggestions/` (batch-01 to batch-13), and the tool is `scripts/suggest/apply_suggestions.py`.

## 2026-10-27 · Phase 2, step 5 (Option A): first 25 Claude suggestions

- **No extra cost:** you chose Option A. Claude suggestions are made in Claude Code sessions, under your existing Claude plan, instead of an in-app API. The Phase 2 plan is updated; the in-app API waits until you want one-tap suggestions or Ask your library.
- **First batch: 25 books you've read**, spread across your genres. 208 suggestions, all marked "Claude" and unconfirmed:
  - genres, subgenres, and supernatural beings and shifter types (e.g. *Magic Slays* → Urban fantasy → Shifters → Big cats, Wolves)
  - queer romance types (e.g. *Boyfriend Material* → Achillean)
  - tropes, audience, vibe, romantic subplot, spice and story focus
- **To check** now also lists audience, vibe, romantic subplot, spice and story focus, to confirm or reject. To change one, use Edit classification on the book page.
- **Safety rules** for every batch (`scripts/suggest/apply_suggestions.py`):
  - only values on your approved lists
  - nothing you set, confirmed or rejected is touched
  - a deeper level is only added under its parent
  - spice and story focus only for Romance or a romantic subplot
  - re-running a batch adds nothing

  Batches are kept in `data/suggestions/`.

## 2026-10-27 · Phase 2, step 4: To check

- **To check** (first in Tools): everything filled in for you that you haven't confirmed. Right now that's about 3,460 values:
  - 749 descriptions
  - 848 first-published years
  - 847 typical lengths
  - 738 word estimates
  - 11 series
  - 248 genres and 20 subgenres from your shelf photos
- **By field:** each field with its count and where the values came from, plus **Confirm all** (with an "Are you sure?" step) for a field you trust, such as years.
- **By book:** every book with something waiting, its values together.
- **On each value:**
  - **✓ Confirm** keeps it, along with its source.
  - **Edit** makes it yours (descriptions, numbers, publisher).
  - **✕ Reject** clears it for good: a later look-up never brings it back, and a rejected genre is never suggested again.
  - Series are changed with Edit details on the book page.
- Your imported titles, authors and read statuses aren't listed: they came from your own photos and you reviewed them during the import. Covers keep their own **Check covers** page.
- **Tested:**
  - 13 database checks (confirm, edit, reject, never brought back, confirm all leaves your values alone, privacy).
  - All earlier tests still pass, after one update: a viewer of the share link without a valid link now gets an empty answer rather than "permission denied", and still sees nothing.
  - A phone-width check in light and dark mode.

## 2026-10-27 · Google Books key found

- The app was looking for a key named `GOOGLE_BOOKS_API_KEY`, but yours in Vercel is `GOOGLE_BOOKS_KEY`, so Google Books was never used (every filled-in value so far came from Open Library). The app now accepts either name.

## 2026-10-27 · Fill in details keeps going when Open Library is slow

- If Open Library doesn't answer for a book, that book is set aside ("It'll be checked next time") and the run carries on, instead of stopping.
- If no book in a batch gets an answer, the run pauses with "Open Library isn't answering right now. Tap Carry on in a few minutes." Nothing is lost.
- Tested against today's slow Open Library: one book timed out and was set aside; the other five were filled in as usual.

## 2026-10-27 · Share link (view only)

- **Sharing** (in Tools): turn sharing on, copy the link, see what viewers see, reset the link (the old one stops working at once), or turn it off.
- **What viewers get, at /s/…:** "Alexandra's library" with:
  - the covers grid and table, search, filters and sorts
  - book pages, ratings and classification
  - "Does she own it?", which says "Alexandra owns it" rather than "You own it"
- **What viewers never get:**
  - loans, keepsake notes or the Gone list
  - "Needs review" flags or sources
  - any edit button or tool, or backups
- **Privacy is enforced by the database itself:**
  - Loans and keepsake notes can't be read at all through the link.
  - Copies on the Gone list are filtered out.
  - Viewers can only read, never write.
  - A wrong or turned-off link sees nothing.
  - Search engines are asked not to list the pages, and the link's address isn't passed on to other sites.
- Your own 19 cover photos stay private. Viewers see the Open Library cover or the colour card for those copies.
- Project rule 1 now allows this one view-only link (`CLAUDE.md`, `docs/build-plan.md`, `docs/sharing-plan.md`). Viewers will also see future dashboards and stats.
- **Tested:**
  - 15 privacy checks on a throwaway database.
  - Live checks that requests with no link, or a made-up one, return nothing.
  - A temporary test link on your real library (deleted afterwards): the library, a book page with a keepsake note (not shown) and "Does she own it?", at phone width in light and dark mode.

## 2026-10-27 · Merging, series check, print formats, author-series sort

- **Author sort keeps series together.** "Author A–Z, series in order" shows each author's series in reading order (series A–Z), then their books that aren't in a series. Ilona Andrews: Hidden Legacy 1–6, Kate Daniels 1–10, … Books without a series number go at the end of their series.
- **Merge duplicates.** On a book page: "Same book entered twice? Merge it into this one". Find the other entry, check, merge.
  - Its copies, credits, genres, tags, rating and details move over.
  - The kept entry's values win where both have one, and a field you cleared stays empty.
  - Read in either means read.
  - Each detail keeps its true source.
- **Possible duplicates** page: same title (bracketed notes like "(Hathaways)" ignored) and a shared author. It found one: Love in the Afternoon. Tap **Keep this one** on the entry to keep.
- **Series check** page:
  - 135 books by authors with series that aren't in a series, grouped by author. The series is pre-picked when the title names it, e.g. "Married By Morning (Hathaways)", with an option to tidy the title too.
  - The 69 series books with no number.
  - **Not in a series** confirms a standalone.

  Saved books leave the list.
- **Print formats** page: every print copy grouped by type, with covers; change one and it moves to the right group.
- **Fill in details:**
  - A **Test Google Books** button shows Google's actual answer.
  - Google errors now appear instead of being skipped silently. The first run found nothing from Google.
  - A new choice to re-check only the books still missing a description.
- The tools are grouped under **Tools** at the bottom of the library.
- **Tested:** 15 new database checks (merging and series), all earlier tests still pass, and a phone-width check in light and dark mode.

## 2026-10-29 · Phase 2, step 3: Fill in details from Open Library

- **Fill in details** (link at the bottom of your library) looks up each book on Open Library by title and author and fills in:
  - the description
  - the first published year
  - a typical length ("Typically 384 pages")
  - a word estimate for print and ebook copies
  - a series, only where the book has none (with your existing spelling of the series name)

  Copies with an ISBN also get their own publisher and page count.
- **Careful by design:**
  - A book is filled only when the title *and* an author surname match; otherwise it's skipped, not guessed.
  - Only empty fields are filled. Anything you set or cleared is never touched.
  - Everything arrives **unconfirmed**, and the book page says where it came from ("Open Library, not confirmed").
- **The run:** about 2 seconds a book. A progress bar, **Pause** and **Carry on**, even another day: books already checked are skipped. Each book shows what it got, or "No sure match. Skipped". You can check the already-checked books again later.
- **Google Books:** turns on automatically once you add the free key. It fills only what Open Library didn't have, and is credited as Google Books.
- **Book page:** shows "First published · Typically N pages" and the description, each with its source. Copy details from a lookup say "(Open Library, not confirmed)".
- **Tested:**
  - 9 database checks on the fill rules (never overwrite yours, unconfirmed, private).
  - A full run on six of your real books against live Open Library: 4 matched. Your own note on Devil in Winter stayed. Mars Vol. 4 and Dating & Dismemberment were skipped as uncertain.
  - A phone-width check in light and dark mode.

## 2026-10-29 · Phase 2, step 2: Classification on the book page

- **Classification** section on every book page. It shows audience, genre, subgenres and their deeper levels, tropes, subjects, vibe, romantic subplot, spice, story focus, reasons for reading, and the graphic-novel fields. Values from the shelf photos have a dashed outline until you confirm them.
- **Edit classification** opens one editor for everything:
  - Pick genres, and each genre's subgenres appear under it. Retelling sits under "Any genre".
  - Deeper levels appear as you go: Paranormal romance → **Supernatural beings** → Shifters → **Shifter type**; Queer romance → Sapphic / Achillean / Poly; Retelling → retelling type. Untick a level and everything under it goes too.
  - Tropes have a search box. Spice (with the Scoville Smut Scale descriptions) and story focus appear only for Romance or a romantic subplot. Choosing **Spice-led** ticks **Smut**; you can untick it.
  - **+ Add** in any group adds a new value to that list for all books.
  - **Save** confirms everything as set by you.
- **Your approved lists are loaded:** 200 values. The rough genres from the shelf photos are kept as "Rough genre". Clear-cut ones carried over as unconfirmed genres (249 links, e.g. Historical romance → Romance + Historical romance). A rough genre goes away once you set that book's genres.
- **Filters:** a group for every classification field, shown once at least one book uses it.
- **Spreadsheet download:** new columns for subgenres, tropes, audience, vibe, romantic subplot, spice, story focus, subjects, reasons and rough genre.
- **Tested:**
  - 13 database checks (lists loading, re-running safely, deeper levels, spice rules, privacy).
  - All earlier tests still pass.
  - The editor and filters at phone width in light and dark mode, using a copy of your real data.

## 2026-10-28 · Phase 2, step 1 done: starter lists approved

- You approved `docs/starter-lists.md` (rev. 3).
- **Smut** is a subgenre of Romance. **Romantasy** is called **Fantasy romance**.
- Some subgenres go deeper:
  - **Supernatural beings:** shifters, vampires, fae, witches/wizards/warlocks, deities, demons, ghosts and angels.
  - **Shifter type:** dragons, wolves, bears, big cats, various real animals and various mythological animals.
  - **Queer romance type:** Sapphic, Achillean and Poly.
  - **Retelling type:** Greek/Roman myths, Celtic/Norse myths, Grimm's fairy tales, other fairy tales & folklore, and classic literature.
- **Audience** (Adult / Young adult / Middle grade / Children's) is a new field, separate from genre.
- Lists grow as you categorize. The build plan (rev. 5) and the Phase 2 plan are updated to match.

## 2026-10-28 · Phase 2 plan approved; step 1 starter lists drafted

- Phase 2 (Enrichment) approved with your answers:
  - Claude API with a $60 first-month limit, then $10/month
  - Opus 5.5
  - author lookups as you go
  - a free Google Books key

  See `docs/phase-2-plan.md`.
- **Starter lists** drafted for your approval in `docs/starter-lists.md`: genres, subgenres, tropes, nonfiction types and subjects, reasons for reading, and graphic-novel lists. It also shows how your current rough genres from the shelf photos would change. No code yet.

## 2026-10-28 · Phase 1b, step 6: Wrap-up. Phase 1b is complete

- **Build plan updated** (`docs/build-plan.md`, rev. 3):
  - all four rating scales with your labels and descriptions
  - the Gone list and "Added by mistake"
  - editing, covers and adding books
  - a Phase 1b line in the build phases
  - open items brought up to date: manga runs split, digital books imported, 4 "needs checking" titles left
- **Grid tweak:** on the cover grid, the star rating now has its own line, so the label isn't cut off on your phone (e.g. "★ 4.50 Adored it").
- **Final checks:**
  - All the throwaway-database tests pass: add a book, edit details, Gone list, rating rules, saving ratings, quick edits.
  - The spreadsheet download, run on a copy of your real data: 1,068 books, 1,111 copies, your 6 ratings with labels.
  - Live database: every table is private (Row Level Security on), there's 1 login, and no books are left without a copy.
  - Phone-width check of the library, filters and sorts in light and dark mode, using a copy of your real data.

## 2026-10-28 · Phase 1b, step 5: Your rating scales

Your four scales from rating-scales.xlsx replace the old single star scale. You set them in the **Update** section of a book page, or the ✎ pop-up in your library.

- **Stars** (1.00–5.00): tap 1–5 stars, and the book gets that whole star. That star's quarters then appear underneath, each with its label and description (e.g. 3.00 Liked it, 3.25 Enjoyed it, 3.50 Really enjoyed it, 3.75 Almost loved it). Tap one to choose it. No slider. **Clear** removes the rating.
- **Writing quality** (optional, one tap): 1 Yikes, 2 Rough, 3 Fine, 4 Strong, 5 Masterful.
- **Would I recommend it?** (optional): No, Yes to everyone, or Yes to specific people.
  - These two appear once a book has stars. Clearing the stars clears them too.
  - Tap the chosen answer again to clear it.
- **Audio performance** (optional): shown only on audiobook copies, 1 Unlistenable → 5 Elevated the book, with a **Narration note**.
- **Where they show:** the label sits beside the stars everywhere (e.g. "★ 3.50 Really enjoyed it"). The book page shows each rating with its description.
- **Filters:** new groups for Stars (by whole star, or Not rated), Writing quality, Would I recommend it? and Audio performance.
- **Sorts:** Stars, Writing quality, Recommendation and Audio performance, highest first. Unrated books come last.
- **Spreadsheet download:** new columns for Stars, Stars label, Writing quality, Recommend, Audio performance and Narration note.
- The free-text "who I'd recommend it to" field is gone; the recommendation replaces it. Your 2 existing ratings (4.25 and 5.00) carry over unchanged.
- **Tested:**
  - 12 database checks (allowed values, stars needed for the extras, audio only on audiobooks, privacy).
  - 8 checks of the save logic.
  - A phone-width check in light and dark mode.

## 2026-10-27 · Phase 1b, step 4: Remove a copy, and the Gone list

- **Remove this copy** on every copy card of a book page gives two choices:
  - **I no longer own it:** tap Sold, Donated, Gave away, Lost or Other. The copy moves to your **Gone list**, with the date. Nothing is deleted.
  - **It was added by mistake:** for a copy you never had. After a "Delete it for good?" check, it's deleted, along with its cover photo. If it was the book's only copy, the whole book is deleted and you go back to your library.
- **A book with no copies left** drops out of your library, the "Do I own it?" lookup, Check covers and (later) stats. Its page still opens and says it's on your Gone list.
- **Undo:** each gone copy has an Undo button, on the book page (a new "Gone" section) and on the **Gone list** page (link at the bottom of your library).
- Adding a book you used to own says "On your Gone list" and adds it as a copy, so the book comes back with all its details.
- The spreadsheet download has a new **Gone** column (e.g. "Donated 2026-10-27").
- Tested against a throwaway database (10 checks: delete rules, privacy, last-copy handling), plus a phone-width check in light and dark.

## 2026-10-27 · Scan to add, and Add another / Finish

- **Scan the barcode:** the big button at the top of + Add opens your phone's back camera. Line up the barcode on the back of the book; when it reads the ISBN, the phone buzzes and Open Library is searched for that exact edition. It uses Chrome's built-in barcode reader, with the ZXing library as a backup in other browsers. Non-book barcodes and a blocked camera each get a clear message.
- **Or search by title, author or ISBN** in the box below it, as before.
- **After saving**, you stay on the Add page and choose:
  - **Add another book** (or **Add another copy**): opens a fresh, empty search.
  - **Finish**: back to your library (or **Back to the book** when adding a copy).
  - **Open its page**: to edit anything else.
- Going back no longer reopens a finished search. The duplicate check refreshes after each save, so adding the same book twice is still caught.

## 2026-10-27 · Phase 1b, step 3: Add a book and add a copy

- **+ Add** at the top of the library. Search Open Library by title, author or **ISBN** (the ISBN finds your exact edition, with its publisher and page count), pick the right result, check the details, and save. **Can't find it? Enter it yourself** opens a blank form.
- For your copy, choose:
  - **Format:** hardcover, trade paperback, mass-market, print (not sure), ebook or audiobook. Print copies live on your Bookshelf; ebooks and audiobooks say which app (Kobo, Audible, Libro.fm, Other).
  - Optionally: ISBN, pages, publisher, narrators (audiobooks), and **On loan to** if it's already lent out.
  - Whether to use the search result's cover.
- **No duplicates:** search results you already own say "In your library: …". Picking one offers **Add as another copy** (the default) or **It's a different book**.
- **+ Add a copy** on every book page adds a new format of a book you already have (e.g. the print edition of an ebook).
- Saving is all-or-nothing. Every value is marked "Set by you", and you land on the book's page afterwards. Tested against a throwaway database: 14 checks, all passing.

## 2026-10-26 · Needs review

- Books with something to fix are tagged **⚑ Needs review**: no cover, no author, or a title or author that was a guess from the shelf photos.
- A **⚑ 456 need review** button at the top of the library shows just those books with one tap (tap again to undo). The number goes down as you fix them.
- A new **Needs review** group in Filters: Anything to review, Missing cover, Missing author, Title or author is a guess, each with its count. Plus a **Needs review first** sort.
- The grid shows the flag; the table lists the reasons ("no cover, no author, guessed title").
- Counts checked against the database: 453 missing a cover, 8 missing an author, 11 guessed titles, 456 books in all.
- Books credited only to an artist, editor or translator now count as having an author.

## 2026-10-26 · Phase 1b, step 2: Change a cover

- Every copy on a book page now has **Add a cover** or **Change cover**, with three choices:
  - **Take or choose a photo:** your phone offers the camera or your photos. The app turns it the right way up, shrinks it, and saves it in your private Supabase folder. Only your account can add to that folder or see what's in it; other accounts and logged-out visitors are refused (tested).
  - **Find covers:** search Open Library (the book's title is filled in) and tap the cover that matches the edition you own. Other editions of the best match are included.
  - **Remove** the cover. A removed photo is deleted from storage.
- Your choice is marked "Set by you", so the cover finder never replaces it. Your own photos show first, in the grid, table, lookup and on the book page ("Your photo").
- Each copy card shows its own small cover, so a hardcover and an audiobook can have different ones.

## 2026-10-26 · Phase 1b, step 1: Edit details

- **Edit details** button on every book page: title, subtitle, the people on the book with their role (author, writer, artist, editor, translator) in the order you choose, series and number, book type, and narrators on each audiobook copy.
- Names and series you already have are suggested as you type, so "Amanda Quick" stays one person and "Kate Daniels" one series.
- Tick **"These details are right now"** to remove a book's "Needs checking" flag.
- Saving is all-or-nothing: if anything is wrong (e.g. an empty title), nothing changes and you see why. Your edits are marked "Set by you" so no later fill-in overwrites them. Tested against a throwaway database: 11 checks, all passing.

## 2026-10-26 · Phase 1 complete (step 14 demo)

- Walked through every screen with your real library at phone and desktop size, in light and dark mode, and re-ran the privacy, security and data checks. Everything passes. The full review and tidy-up list is in `docs/phase-1-review.md`.
- Small fix: on colour cards, the ✎ button no longer covers the author's name.

## 2026-10-26 · Phase 1, step 13: Phone app and safety nets

- **Add to Home Screen:** the app now has its own icon (three books on a terracotta shelf) and the name "Library", and opens full-screen like an app.
- **Download my library**, at the bottom of the home page:
  - **Spreadsheet (CSV):** one row per copy with title, authors, series, status, rating, genres, format, where it lives, edition, ISBN, narrators, loans and keepsake notes. Opens in Numbers or Excel.
  - **Full backup (JSON):** every table, for a complete restore.
  - Tested on your real library: 1,099 rows in the spreadsheet, and every table in the backup.
- **Daily check-in:** once a day, Vercel pings the database so the free Supabase plan never pauses it. The ping reads no data and only works with a private value (`CRON_SECRET`) that you set in Vercel.

## 2026-10-26 · Phase 1, step 12: Bookstore lookup

- A **Do I own it?** button at the top of the library opens one big search box, ready to type.
- Answers at a glance as you type: **✓ You own it**, **✓ You own books in this series**, or **✗ Not in your library**. Typing the first letters of each word is enough ("dream of y").
- Each match shows every copy you own ("Bookshelf + Kobo ebook + Kobo audiobook"), read status and loans. Books with no print copy are marked "No print copy yet".
- **Series:** the volumes you own in order, **missing volumes** in between, volumes with no print copy, and, once print types are set, which print type to buy to match your shelf (with any mismatches flagged). Prequels and novellas (#0, #1.5) are listed separately.
- Gaps count up to the highest volume you own. Later volumes appear once series details are filled in (Phase 2). Barcode scanning also comes in Phase 2.
- The home page header now wraps onto two rows on a phone, so all its buttons fit.

## 2026-10-26 · Phase 1, step 11: Quick edits

- A **✎** button on every cover and table row opens a quick-edit panel without leaving your list. The same panel is in the **Update** section of each book page.
- **Read / Unread** in one tap. Collections get a tick list of their stories or essays instead, and become Partly read or Read as you tick.
- **Rating** in quarter stars: tap a star or slide for quarters, with your label underneath (e.g. "4 · Loved it, but it's not for everyone"). Ratings show in the grid, the table and on the book page.
- **On loan to** (print copies only): type a name and tap Lend; tap **Returned** to clear it.
- **Keepsake notes** on any copy, and the **Reference** switch that leaves a book out of stats.
- **Print type** per Bookshelf copy, or in batches: tap **Select**, pick books (tip: filter by "Print (type not set)" first, or "Select all"), then tap Hardcover, Trade paperback or Mass-market. Ebooks and audiobooks are never changed.
- Every edit is saved straight away and marked **Set by you**, so no later fill-in can overwrite it. If saving fails, the change is undone and you see a message.
- Tested against a throwaway copy of the database: 10 checks, all passing.

## 2026-10-26 · Phase 1, step 10: Book page

- Tap any cover or table row to open the book's own page. **← Library** takes you back to the list as you left it, with search and filters kept.
- Shows a big cover (or colour card), title, authors, series with its number, read status, book type, and whether it's left out of stats. Any "Needs checking" note shows too.
- **Your copies:** one card per format, saying where it lives (Bookshelf, Kobo, Audible, Libro.fm), plus edition, ISBN, narrators, length, keepsake notes and loans when known.
- **Series:** every volume you own, in order, each one tappable. Tapping the series name shows the whole series in the library.
- **Sources:** small grey text under each value says where it came from ("From your photos and screenshots · not confirmed yet", "Open Library", "Set by you").
- A note lists what Phase 2 will fill in: subgenres, tropes, vibe, spice, story focus, publisher, length and representation.

## 2026-10-26 · No more bookcase locations

- At your request, the app no longer tracks which bookcase a book is on. Print copies now just say **Bookshelf**. Ebooks and audiobooks say which app they're in, e.g. "Kobo ebook", "Libro.fm audiobook".
- Removed the Shelf filter, Shelf sort and Shelf column, and deleted the bookcase names from the database. The "Where it lives" filter (Bookshelf, Kobo, Audible, Libro.fm) stays.
- The photo transcriptions in `data/import/` still mention bookcases, because that's where each photo was taken.

## 2026-10-26 · Phase 1, step 9: Sort and filter

- A search box on the home page that finds titles, authors and series as you type (accents don't matter).
- **Sort** by title (ignoring "The"/"A"), author surname, series order, shelf or read status.
- **Filters** panel: read status, format (including "Print, type not set" for step 11), rough genre, shelf, where it came from (shelf photos, Kobo, Audible, Libro.fm), series, on loan, keepsake, reference/left out of stats, and needs checking. Each choice shows how many books it has.
- Choices in one group widen the list (Romance *or* Fantasy). Choices across groups narrow it (Unread *and* Fantasy). Applied filters show as chips you can tap off one at a time.
- Filters live in the page address, so reloading or coming back keeps them.
- Tested with your real library: "Unread + Fantasy & paranormal + Pine bookcase · fantasy & literary" gives 20 books, matching a direct count.

## 2026-10-26 · Phase 1, step 8: Cover grid and table

- The home page now shows your whole library: 1,058 books, A to Z.
- **Covers** view: the cover (or colour card), title, author, "✓ Read" and the formats you own. 3 across on a phone, up to 7 on a big screen.
- **Table** view: title, series, author, read status, format and shelf. On a phone, author and format fold in under the title so nothing scrolls sideways.
- The app remembers which view you used last on each device. Checked at phone width and on desktop, in light and dark mode.

## 2026-10-26 · Phase 1, step 7: Best-guess covers

- Looked up every book on Open Library (free). **781 books now have a cover**, labelled "unconfirmed" until the copy has an ISBN. The 3 Libro.fm audiobooks found by ISBN are confirmed. 277 books show a warm colour card with the title and author instead.
- I dropped 12 matches that looked like the wrong book or edition (e.g. the Hobbit graphic novel matched the novel) rather than show a wrong cover.
- New **Check covers** page: tap a wrong cover to remove it. Removed covers are remembered, so a later lookup won't put them back.
- Google Books needs a free API key to fill the remaining gaps. Not set up yet.
- Fixed two mistakes from step 5: a fake book called "87" (a note of mine that slipped into the book list) is gone, and "Notes to Myself" now shows Hugh Prather as its author. Your library has 1,058 books.

## 2026-10-23 · Phase 1, step 6: Import review and save

- A "Check your import" screen for the 53 uncertain items. Choices save as you go.
- You decided all 53 and saved: **1,059 books and 1,100 copies** are now in your library (733 read, 326 unread), with 607 people, 193 series and rough genres from the shelf photos.
- 10 uncertain books were left out, including Mars Vol. 3. 11 are kept with a "check later" flag. Libro.fm: 15 read, 15 unread. "Burnout" is Read. The Janell Cannon picture book is one book.
- Saving is protected: an interrupted save resumes without duplicates, and a finished import can't run again and bring back books you've removed.

## 2026-10-23 · Phase 1, step 5: Reading your photos

- Read all 36 shelf photos, 32 Kobo ebook screenshots, 14 audiobook screenshots and the Libro.fm list. Your originals in `Books/` were only read, never changed.
- Found 1,069 titles and 1,110 copies (560 print, 375 ebooks, 175 audiobooks), including about 90 print books the earlier list missed.
- Split the manga runs into single volumes, fixed a dozen uncertain titles from the photos, and matched ebooks and audiobooks to print books you already own (35 titles in more than one format).
- 53 items are waiting for your review in step 6. Nothing is in the database yet. Details: `docs/import-summary.md`.

## 2026-10-23 · Phase 1, step 4: Login

- Real sign-in with email and password. Only actheroux@live.ca can get in, and there's exactly one account in Supabase.
- "Forgot your password?" emails a link to a "Choose a new password" page. Passwords need at least 10 characters. The email itself is Supabase's standard one; the free plan doesn't allow changing its wording.
- A Sign out button, and the sign-in page skips straight to your library when you're already signed in.
- Tested by you on your phone and laptop: sign-in works, a wrong password is refused, and sign out works.
- Dark-mode buttons now use dark text so they're easy to read.

## 2026-10-23 · Phase 1, step 3: Database

- Built the whole library database in Supabase: 14 tables covering titles, copies, series, people and credits, collection pieces, author identity, character representation, tags, reviews, field sources, saved reports and the import review list. There's also a private place for cover images.
- Every table is locked to your account. Tested live: a logged-out visitor is refused on all 14 tables and can't add anything. Supabase's security advisor finds no problems.
- Built-in rules: one title can hold several formats; ratings go in quarter stars; author identity can't be saved without a link to the author's own words; once you've set a value, AI fill-in can't overwrite it.
- Database changes are saved as "migrations" in `supabase/migrations/`, so they can be re-applied the same way every time.

## 2026-10-23 · Phase 1, step 2: Empty app online

- The app is live at https://home-library-mocha.vercel.app. Every page sends visitors to a private sign-in screen; the real sign-in form arrives in step 4.
- The code lives in a private GitHub repository (GoofyGoose2426/home-library). Your `Books/` photos and the private settings file (`.env.local`) stay on your Mac and are never uploaded.
- Only actheroux@live.ca will be let in, checked on every page, and sign-ups are switched off in Supabase.
- Warm cream and terracotta colours, with a dark mode, checked at phone width.
- Next.js was updated to 16.4.2 to fix three published security flaws in 16.4.0.

## 2026-10-23 · Phase 1, step 1: Accounts

- Approved the database design and the Phase 1 plan (`docs/phase-1-plan.md`).
- Created free GitHub, Supabase and Vercel accounts. The Supabase project `home-library` is in Canada (Central), and new sign-ups are switched off.
- Installed Node.js on the Mac so the app can be built and run.
- Decided that children's and YA novels count in read/unread stats.
