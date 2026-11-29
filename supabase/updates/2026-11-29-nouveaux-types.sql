-- Mise à jour du 29/11/2026 : autorise de nouveaux types d'éléments
-- (listes de courses, contacts…) sans avoir à retoucher la base à chaque fois.
-- À copier-coller dans Supabase > SQL Editor > New query > Run (une seule fois).
alter table public.items drop constraint if exists items_kind_check;
