-- "Read it already" on a wish (docs/wishlist-plan.md, approved 2026-12-23):
-- she has read the book (from the library, a friend...) and wants her own copy.
-- Covered by the wishes table's existing row security.
alter table public.wishes add column read_it boolean not null default false;
