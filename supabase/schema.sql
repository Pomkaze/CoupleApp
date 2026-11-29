-- =====================================================================
-- Application Couple : base de données Supabase
-- À copier-coller en entier dans Supabase > SQL Editor > New query > Run
-- =====================================================================

-- 🔒 CHIFFREMENT DE BOUT EN BOUT
-- Les colonnes "*_enc" et "payload" contiennent du texte CHIFFRÉ sur le
-- téléphone avec la clé secrète du groupe. Cette clé n'est jamais envoyée
-- ici : même l'administrateur Supabase ne peut pas lire le contenu.

-- Les groupes (un couple, un trouple, un polycule...)
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name_enc text not null,
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

-- Les membres d'un groupe (chaque téléphone = un utilisateur)
create table if not exists public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name_enc text not null,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

-- Tous les éléments partagés : dépenses, idées de date, to-do, courses,
-- événements du calendrier, idées cadeaux, tailles.
-- "kind" indique le type, "payload" contient le titre et les détails (chiffrés).
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  kind text not null, -- expense, date_idea, todo, shopping, shopping_list, event, gift, size, contact…
  payload text not null,
  done boolean not null default false,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists items_group_kind_idx on public.items (group_id, kind);

-- ---------------------------------------------------------------------
-- Sécurité : chacun ne voit QUE les données de ses groupes
-- ---------------------------------------------------------------------
create or replace function public.is_member(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from group_members where group_id = gid and user_id = auth.uid());
$$;

alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.items enable row level security;

drop policy if exists "voir mes groupes" on public.groups;
create policy "voir mes groupes" on public.groups
  for select using (public.is_member(id));

drop policy if exists "renommer mes groupes" on public.groups;
create policy "renommer mes groupes" on public.groups
  for update using (public.is_member(id));

drop policy if exists "voir les membres de mes groupes" on public.group_members;
create policy "voir les membres de mes groupes" on public.group_members
  for select using (public.is_member(group_id));

drop policy if exists "changer mon prénom" on public.group_members;
create policy "changer mon prénom" on public.group_members
  for update using (user_id = auth.uid());

drop policy if exists "quitter un groupe" on public.group_members;
create policy "quitter un groupe" on public.group_members
  for delete using (user_id = auth.uid());

drop policy if exists "lire les éléments" on public.items;
create policy "lire les éléments" on public.items
  for select using (public.is_member(group_id));

drop policy if exists "ajouter des éléments" on public.items;
create policy "ajouter des éléments" on public.items
  for insert with check (public.is_member(group_id));

drop policy if exists "modifier des éléments" on public.items;
create policy "modifier des éléments" on public.items
  for update using (public.is_member(group_id));

drop policy if exists "supprimer des éléments" on public.items;
create policy "supprimer des éléments" on public.items
  for delete using (public.is_member(group_id));

-- ---------------------------------------------------------------------
-- Créer un groupe : renvoie le groupe avec son code d'invitation
-- ---------------------------------------------------------------------
create or replace function public.create_group(group_name_enc text, my_name_enc text)
returns public.groups language plpgsql security definer set search_path = public as $$
declare
  g public.groups;
  code text;
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  loop
    -- 10 caractères faciles à lire (sans 0/O ni 1/I)
    code := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random()*32)::int, 1), '')
             from generate_series(1, 10));
    exit when not exists (select 1 from groups where invite_code = code);
  end loop;
  insert into groups (name_enc, invite_code) values (group_name_enc, code) returning * into g;
  insert into group_members (group_id, user_id, name_enc) values (g.id, auth.uid(), my_name_enc);
  return g;
end;
$$;

-- ---------------------------------------------------------------------
-- Rejoindre un groupe avec un code d'invitation
-- ---------------------------------------------------------------------
create or replace function public.join_group(code text, my_name_enc text)
returns public.groups language plpgsql security definer set search_path = public as $$
declare
  g public.groups;
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  select * into g from groups where invite_code = upper(trim(code));
  if g.id is null then raise exception 'Code invalide'; end if;
  insert into group_members (group_id, user_id, name_enc)
    values (g.id, auth.uid(), my_name_enc)
    on conflict (group_id, user_id) do update set name_enc = excluded.name_enc;
  return g;
end;
$$;

grant execute on function public.create_group(text, text) to authenticated;
-- Note : les utilisateurs "anonymes" de Supabase ont aussi le rôle authenticated.
grant execute on function public.join_group(text, text) to authenticated;

-- ---------------------------------------------------------------------
-- Synchronisation en temps réel entre les téléphones
-- ---------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'items') then
    alter publication supabase_realtime add table public.items;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'group_members') then
    alter publication supabase_realtime add table public.group_members;
  end if;
end $$;
