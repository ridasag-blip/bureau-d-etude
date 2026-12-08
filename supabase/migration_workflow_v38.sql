-- =====================================================================
-- Migration V38 — nature des versions ajoutées plus tard
-- À exécuter après V37, dans Supabase → SQL Editor.
--
-- Règle : une V2, V3… d'un dossier (même nom sans « -V2 », même client, même fiche)
-- enregistrée plus de 30 minutes après une version précédente est une MODIFICATION
-- (demande du client), même si elle a été saisie ou importée en « Nouveau dossier ».
-- Des versions enregistrées ensemble (même saisie, même import) restent « Nouveau dossier ».
--
-- 1. Fonctions de lecture du nom (numéro de version, nom sans version)
-- 2. Correction des dossiers déjà enregistrés (liste affichée avant la correction)
-- 3. Règle automatique pour les prochains dossiers (déclencheur)
-- =====================================================================

-- 1. Fonctions -----------------------------------------------------------

create or replace function fn_num_version(p_nom text)
returns int language sql immutable as $$
  select (regexp_match(coalesce(p_nom, ''), '(?:[\s_-]+\(?|\()\s*v\s*(\d{1,2})\s*\)?\s*$', 'i'))[1]::int
$$;

create or replace function fn_cle_dossier(p_nom text, p_client text, p_operation text)
returns text language sql immutable as $$
  select lower(regexp_replace(trim(regexp_replace(coalesce(p_nom, ''), '(?:[\s_-]+\(?|\()\s*v\s*(\d{1,2})\s*\)?\s*$', '', 'i')), '\s+', ' ', 'g'))
    || '|' || lower(regexp_replace(trim(coalesce(p_client, '')), '\s+', ' ', 'g'))
    || '|' || lower(regexp_replace(trim(coalesce(p_operation, '')), '\s+', ' ', 'g'))
$$;

-- 2. Correction des dossiers existants ------------------------------------

do $$
begin
  if not exists (select 1 from parametres_nature_production where libelle = 'Modification') then
    raise exception 'La nature « Modification » n''existe pas dans Paramètres → Natures : migration arrêtée.';
  end if;
end $$;

-- Aperçu des lignes qui vont passer en « Modification »
select d.id, d.nom_dossier, d.client, d.nom_operation, d.date, d.created_at
from dossiers d
where fn_num_version(d.nom_dossier) >= 2
  and coalesce(d.nature_prod, '') not ilike 'modif%'
  and exists (
    select 1 from dossiers p
    where p.id <> d.id
      and fn_cle_dossier(p.nom_dossier, p.client, p.nom_operation) = fn_cle_dossier(d.nom_dossier, d.client, d.nom_operation)
      and coalesce(fn_num_version(p.nom_dossier), 1) < fn_num_version(d.nom_dossier)
      and p.created_at < d.created_at - interval '30 minutes'
  )
order by d.created_at;

update dossiers d
set nature_prod = 'Modification'
where fn_num_version(d.nom_dossier) >= 2
  and coalesce(d.nature_prod, '') not ilike 'modif%'
  and exists (
    select 1 from dossiers p
    where p.id <> d.id
      and fn_cle_dossier(p.nom_dossier, p.client, p.nom_operation) = fn_cle_dossier(d.nom_dossier, d.client, d.nom_operation)
      and coalesce(fn_num_version(p.nom_dossier), 1) < fn_num_version(d.nom_dossier)
      and p.created_at < d.created_at - interval '30 minutes'
  );

-- 3. Règle automatique pour les prochains dossiers -------------------------

create or replace function fn_v38_nature_version()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v int := fn_num_version(new.nom_dossier);
begin
  if v is null or v < 2 or coalesce(new.nature_prod, '') ilike 'modif%' then
    return new;
  end if;
  if exists (
    select 1 from dossiers p
    where fn_cle_dossier(p.nom_dossier, p.client, p.nom_operation) = fn_cle_dossier(new.nom_dossier, new.client, new.nom_operation)
      and coalesce(fn_num_version(p.nom_dossier), 1) < v
      and p.created_at < coalesce(new.created_at, now()) - interval '30 minutes'
  ) and exists (select 1 from parametres_nature_production where libelle = 'Modification') then
    new.nature_prod := 'Modification';
  end if;
  return new;
end $$;

drop trigger if exists trg_v38_nature_version on dossiers;
create trigger trg_v38_nature_version
  before insert on dossiers
  for each row execute function fn_v38_nature_version();

notify pgrst, 'reload schema';
