-- Contents of a book: novels inside an omnibus get their own kind, and each
-- piece can name the part of the book it sits in ("Memoirs of Sherlock Holmes").
alter type public.piece_kind add value if not exists 'novel' before 'other';

alter table public.pieces
  add column if not exists part text check (btrim(part) <> '' and length(part) <= 200);
