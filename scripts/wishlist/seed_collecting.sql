-- Alexandra's starting "I'm collecting" list (her notes, 2026-12-23).
-- Safe to re-run: skips any author or series already on the list.
with me as (select owner_id from public.titles limit 1),
goals(kind, name, author, formats, edition_note, note) as (values
  ('author', 'Karen Rose', null, '{ebook}'::public.copy_format[], null, 'Some in paperback too.'),
  ('series', 'Kate Daniels', 'Ilona Andrews', '{mass_market}'::public.copy_format[], 'Original covers', null),
  ('series', 'Hidden Legacy', 'Ilona Andrews', '{print_unknown}'::public.copy_format[], 'The original release, not the re-release', 'The re-release changed the books.'),
  ('author', 'Freya Marske', null, '{trade_paperback,mass_market}'::public.copy_format[], null, null),
  ('author', 'Everina Maxwell', null, '{hardcover}'::public.copy_format[], null, 'To match the rest of the set, all in hardcover.'),
  ('series', 'Beautiful', 'Christina Lauren', '{print_unknown}'::public.copy_format[], null, null),
  ('series', 'Wild Seasons', 'Christina Lauren', '{print_unknown}'::public.copy_format[], null, null)
)
insert into public.collecting (owner_id, kind, name, author, formats, edition_note, note)
select me.owner_id, g.kind, g.name, g.author, g.formats, g.edition_note, g.note
from goals g cross join me
where not exists (
  select 1 from public.collecting c where c.owner_id = me.owner_id and c.kind = g.kind and lower(c.name) = lower(g.name)
)
returning kind, name;
