"use client";
import { useEffect, useRef, useState } from "react";
import Icon from "@/components/ui/Icon";
import { deposerFichiers, telechargerFichier } from "@/components/FichiersDossier";

const COLS_FICHIERS = "id, dossier_id, categorie, nom_fichier, chemin, version, created_at";
const PAQUET_IDS = 100; // dossiers par requête
const EN_PARALLELE = 4; // requêtes simultanées

/** Exécute des tâches asynchrones, au plus n à la fois. */
async function parLots(taches, n) {
  const res = new Array(taches.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, taches.length) }, async () => {
      while (i < taches.length) {
        const k = i++;
        res[k] = await taches[k]();
      }
    })
  );
  return res;
}

/**
 * Index des fichiers des dossiers affichés.
 * Chaque cellule affichée demande les fichiers de son dossier (`demander`) ; les demandes sont regroupées
 * (100 dossiers par requête, 4 requêtes à la fois). Seules les lignes réellement affichées sont lues.
 * Après un dépôt, `rechargerDossier(id)` ne relit que ce dossier.
 */
export function useFichiers(supabase, actif = true) {
  const [parDossier, setParDossier] = useState({});
  const [indisponible, setIndisponible] = useState(false);
  const lus = useRef(new Set());
  const enAttente = useRef(new Set());
  const minuteur = useRef(null);
  const actifRef = useRef(actif);
  actifRef.current = actif;

  async function lire(liste) {
    const taches = [];
    for (let k = 0; k < liste.length; k += PAQUET_IDS) {
      const paquet = liste.slice(k, k + PAQUET_IDS);
      taches.push(() => supabase.from("dossier_fichiers").select(COLS_FICHIERS).in("dossier_id", paquet).order("created_at", { ascending: true }).limit(5000));
    }
    const res = await parLots(taches, EN_PARALLELE);
    if (res.some((r) => r?.error)) {
      setIndisponible(true);
      return null;
    }
    const m = {};
    for (const r of res) for (const f of r.data || []) (m[f.dossier_id] = m[f.dossier_id] || []).push(f);
    return m;
  }

  async function lireEtRanger(liste) {
    const m = await lire(liste);
    if (!m) return;
    setParDossier((avant) => {
      const n = { ...avant };
      for (const id of liste) n[id] = m[id] || [];
      return n;
    });
  }

  function vider() {
    minuteur.current = null;
    if (!actifRef.current) return;
    const liste = [...enAttente.current];
    enAttente.current.clear();
    if (liste.length) lireEtRanger(liste);
  }

  function demander(id) {
    if (!id || lus.current.has(id)) return;
    lus.current.add(id);
    enAttente.current.add(id);
    if (!minuteur.current) minuteur.current = setTimeout(vider, 40);
  }

  useEffect(() => {
    if (actif && enAttente.current.size && !minuteur.current) minuteur.current = setTimeout(vider, 0);
  }, [actif]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    parDossier,
    demander,
    recharger: () => lireEtRanger([...lus.current]),
    rechargerDossier: (id) => id && lireEtRanger([id]),
    indisponible,
  };
}

/**
 * Cellule « Fichiers » en fin de ligne :
 *  - Insérer : dépose une ou plusieurs pièces sans ouvrir le dossier
 *  - ⬇ N : télécharge tous les fichiers du dossier
 *  - pastille verte : l'ingénieur a déposé un livrable (clic = télécharger les livrables)
 */
export default function CelluleFichiers({ supabase, dossier, fichiers = [], auteur, onChange, desactive, sansInserer = false, demander }) {
  useEffect(() => {
    demander?.(dossier.id);
  }, [dossier.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const ref = useRef(null);
  const [etat, setEtat] = useState(null); // "envoi" | "telechargement"
  const [progres, setProgres] = useState("");
  const livrables = fichiers.filter((f) => f.categorie === "livrable");

  async function deposer(e) {
    const liste = [...(e.target.files || [])];
    e.target.value = "";
    if (!liste.length) return;
    setEtat("envoi");
    setProgres(liste.length > 1 ? `0/${liste.length}` : "");
    const erreurs = await deposerFichiers(supabase, dossier.id, liste, "piece", auteur, 1, (fait, total) => setProgres(total > 1 ? `${fait}/${total}` : ""));
    setEtat(null);
    setProgres("");
    if (erreurs.length) alert(erreurs.join("\n"));
    onChange?.(dossier.id);
  }

  async function toutTelecharger(liste) {
    setEtat("telechargement");
    const erreurs = [];
    for (const f of liste) {
      // eslint-disable-next-line no-await-in-loop
      const err = await telechargerFichier(supabase, f);
      if (err) erreurs.push(err);
    }
    setEtat(null);
    if (erreurs.length) alert(erreurs.join("\n"));
  }

  if (desactive || (sansInserer && !fichiers.length)) return <span className="block text-right text-ink/25 text-xs">—</span>;

  return (
    <div className="flex items-center gap-1 justify-end whitespace-nowrap">
      {fichiers.length > 0 && (
        <button
          className="btn-ghost btn-xs tabular"
          onClick={() => toutTelecharger(fichiers)}
          disabled={!!etat}
          title={fichiers.map((f) => (f.categorie === "livrable" ? `[livrable v${f.version}] ` : "") + f.nom_fichier).join("\n")}
          aria-label={`Télécharger les ${fichiers.length} fichier(s)`}
        >
          <Icon name="download" size={13} />
          {etat === "telechargement" ? "…" : fichiers.length}
        </button>
      )}
      {livrables.length > 0 && (
        <button
          className="w-2.5 h-2.5 rounded-full bg-isoGreen ring-2 ring-isoGreen-light"
          onClick={() => toutTelecharger(livrables)}
          title={`Livrable déposé par l'ingénieur (v${livrables[livrables.length - 1].version}) — cliquer pour télécharger`}
          aria-label="Télécharger le livrable"
        />
      )}
      {!sansInserer && (
        <>
          <button className="btn-secondary btn-xs" onClick={() => ref.current?.click()} disabled={!!etat} title="Joindre des fichiers au dossier">
            <Icon name="upload" size={13} />
            {etat === "envoi" ? `Envoi${progres ? " " + progres : "…"}` : "Insérer"}
          </button>
          <input ref={ref} type="file" multiple className="hidden" onChange={deposer} />
        </>
      )}
    </div>
  );
}
