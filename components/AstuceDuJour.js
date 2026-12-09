"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabaseClient";
import { jourISO } from "@/lib/jour";

// Conseils généraux, toujours disponibles (complétés par les vraies causes de retour du mois).
const GENERALES = [
  "Avant l'envoi au contrôle, relis la date de visite, la surface et la fiche CEE : ce sont les vérifications les plus rapides.",
  "Dossier en modification ? Ajoute une nouvelle version au lieu de recréer le dossier.",
  "Avant de commencer un dossier, jette un œil à la Bibliothèque des erreurs de sa fiche.",
  "Les retours passent en tête de ta file : traite-les en premier pour débloquer le contrôle.",
  "Une info manque ? Mets le dossier en pause : le chrono s'arrête le temps d'avoir la réponse.",
  "Une question sur un dossier ? Passe par la Messagerie pour en garder la trace.",
];

let cache = null; // une seule lecture par chargement de page

async function chargerRetours() {
  if (cache) return cache;
  const depuis = new Date(Date.now() - 45 * 864e5).toISOString();
  const { data } = await createClient()
    .from("dossier_retours")
    .select("cause, operation, created_at, bibliotheque, explication, annule")
    .gte("created_at", depuis)
    .order("created_at", { ascending: false })
    .limit(800);
  cache = (data || []).filter((r) => r.annule !== true);
  return cache;
}

function construire(retours) {
  const mois = jourISO(new Date()).slice(0, 7);
  const compte = {};
  for (const r of retours) if (r.cause && String(r.created_at || "").slice(0, 7) === mois) compte[r.cause] = (compte[r.cause] || 0) + 1;
  const rangs = ["1re", "2e", "3e"];
  const causes = Object.entries(compte)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([c, n], i) => `${rangs[i]} cause de retour ce mois : « ${c} » (${n} retour${n > 1 ? "s" : ""}). Vérifie ce point avant l'envoi au contrôle.`);
  const vus = new Set();
  const documentees = [];
  for (const r of retours) {
    const cle = `${r.cause}|${r.operation}`;
    if (!r.bibliotheque || !r.explication || vus.has(cle)) continue;
    vus.add(cle);
    documentees.push(`${r.operation ? r.operation + " — " : ""}${r.cause ? r.cause + " : " : ""}${r.explication}`);
    if (documentees.length >= 4) break;
  }
  return [...causes, ...documentees, ...GENERALES];
}

export default function AstuceDuJour() {
  const [retours, setRetours] = useState(null);
  const astuces = useMemo(() => construire(retours || []), [retours]);
  const jour = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 864e5);
  const [i, setI] = useState(null);

  useEffect(() => {
    chargerRetours().then(setRetours).catch(() => setRetours([]));
  }, []);
  useEffect(() => {
    if (retours === null) return;
    setI((v) => (v === null ? (retours.length ? 0 : jour % astuces.length) : v));
    const t = setInterval(() => setI((v) => ((v ?? 0) + 1) % astuces.length), 15000);
    return () => clearInterval(t);
  }, [retours, astuces.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const n = astuces.length;
  const k = (i ?? jour) % n;
  const points = Math.min(n, 6);

  return (
    <div className="astuce">
      <div className="astuce-tete">
        <span className="astuce-ampoule" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round">
            <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z" />
          </svg>
        </span>
        <b>Astuce du jour</b>
        <span className="astuce-num">
          {k + 1}/{n}
        </span>
      </div>
      <Link href="/erreurs" className="astuce-texte" title="Voir la bibliothèque des erreurs">
        {astuces[k]}
      </Link>
      <div className="astuce-points">
        {Array.from({ length: points }, (_, p) => (
          <button
            key={p}
            type="button"
            aria-label={`Astuce ${p + 1}`}
            className={k % points === p ? "actif" : ""}
            onClick={() => setI(Math.floor(k / points) * points + p < n ? Math.floor(k / points) * points + p : p)}
          />
        ))}
        <button type="button" className="astuce-suiv" aria-label="Astuce suivante" onClick={() => setI((k + 1) % n)}>
          ›
        </button>
      </div>
    </div>
  );
}
