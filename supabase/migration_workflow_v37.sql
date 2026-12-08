-- ============================================================
-- Migration V37 — Photos de profil et utilisateurs connectés
--   · profiles.avatar_url : photo de chaque utilisateur (sinon ses initiales s'affichent)
--   · Stockage « avatars » (lecture publique, photos de 2 Mo maximum)
--   · Chacun change sa propre photo ; l'administrateur peut changer celle de tout le monde
--   · fn_avatars() : photos de tous les utilisateurs, pour les afficher partout dans l'application
--   · fn_connectes() : utilisateurs connectés (administrateur seulement)
-- À exécuter UNE fois dans Supabase → SQL Editor → Run (après la V36). Additif.
-- ============================================================

alter table profiles add column if not exists avatar_url text;

-- 1. Stockage des photos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Dossier de chaque utilisateur : avatars/<id du compte>/…
drop policy if exists "v37_avatars_lecture" on storage.objects;
create policy "v37_avatars_lecture" on storage.objects for select using (bucket_id = 'avatars');

drop policy if exists "v37_avatars_ajout" on storage.objects;
create policy "v37_avatars_ajout" on storage.objects for insert to authenticated with check (
  bucket_id = 'avatars' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  )
);
drop policy if exists "v37_avatars_modif" on storage.objects;
create policy "v37_avatars_modif" on storage.objects for update to authenticated using (
  bucket_id = 'avatars' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  )
);
drop policy if exists "v37_avatars_suppr" on storage.objects;
create policy "v37_avatars_suppr" on storage.objects for delete to authenticated using (
  bucket_id = 'avatars' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  )
);

-- La V36 interdit l'écriture au compte Visualisation sur tous les fichiers « dossiers » seulement :
-- il peut donc lui aussi mettre sa photo.

-- 2. Enregistrer la photo d'un compte (le sien, ou n'importe lequel pour l'administrateur)
create or replace function fn_maj_avatar(p_user uuid, p_url text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_user is distinct from auth.uid()
     and not exists (select 1 from profiles where id = auth.uid() and role = 'admin') then
    raise exception 'non_autorise';
  end if;
  update profiles set avatar_url = nullif(trim(coalesce(p_url, '')), '') where id = p_user;
end;
$$;
grant execute on function fn_maj_avatar(uuid, text) to authenticated;

-- 3. Photos de tous les utilisateurs (par nom, pour les listes d'ingénieurs, de contrôleurs…)
create or replace function fn_avatars()
returns table (nom text, ingenieur_ref text, avatar_url text)
language sql stable security definer set search_path = public as $$
  select p.nom_complet, p.ingenieur_ref, p.avatar_url
  from profiles p
  where p.avatar_url is not null
    and exists (select 1 from profiles moi where moi.id = auth.uid());
$$;
grant execute on function fn_avatars() to authenticated;

-- 4. Utilisateurs connectés (activité dans les 5 dernières minutes) — administrateur seulement
create or replace function fn_connectes()
returns table (id uuid, nom text, role text, avatar_url text, derniere_activite timestamptz, presence_active boolean, total_comptes integer)
language sql stable security definer set search_path = public as $$
  select p.id, coalesce(nullif(p.nom_complet, ''), p.ingenieur_ref, 'Sans nom'), p.role::text, p.avatar_url,
         p.derniere_activite, p.presence_active,
         (select count(*)::int from profiles)
  from profiles p
  where exists (select 1 from profiles moi where moi.id = auth.uid() and moi.role = 'admin')
    and p.derniere_activite > now() - interval '5 minutes'
  order by p.derniere_activite desc;
$$;
grant execute on function fn_connectes() to authenticated;

notify pgrst, 'reload schema';
