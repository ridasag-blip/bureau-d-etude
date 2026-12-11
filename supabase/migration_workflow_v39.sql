-- =====================================================================
-- Migration V39 — livrable transmis hors application
-- À exécuter après V38, dans Supabase → SQL Editor.
--
-- Quand l'ingénieur envoie un dossier au contrôle sans livrable déposé dans l'application,
-- il peut indiquer comment il l'a transmis (WhatsApp, Mail, « À déposer après », Autre : …).
-- La Qualité voit l'information sur le dossier.
-- =====================================================================

alter table dossiers add column if not exists livrable_hors_app text;

notify pgrst, 'reload schema';
