"use client";
import { useEffect, useRef } from "react";

/** Événement interne : une page a rechargé ou modifié des dossiers (la barre de menu se met à jour). */
export const EVT_DOSSIERS = "hs:dossiers-maj";
export function signalerMajDossiers() {
  try {
    window.dispatchEvent(new Event(EVT_DOSSIERS));
  } catch {}
}

/**
 * Mise à jour en direct : dès qu'un dossier change dans Supabase (Realtime), `charger` est relancé
 * (regroupé sur 1 s). Nécessite la migration V32 (tables publiées pour Realtime) ; sans elle,
 * le rafraîchissement toutes les 20-30 s reste le filet de sécurité.
 */
// Canaux « en direct » réellement connectés (le rafraîchissement périodique peut alors ralentir)
let canauxConnectes = 0;
export const tempsReelActif = () => canauxConnectes > 0;

const ATTENTE_MS = 2000; // on attend que la rafale de changements se calme
const ECART_MIN_MS = 6000; // au plus un rechargement toutes les 6 s, même si l'équipe modifie beaucoup de dossiers

export function useTempsReel(supabase, tables, charger, actif = true) {
  const ref = useRef(charger);
  ref.current = charger;
  const cle = tables.join(",");
  useEffect(() => {
    if (!actif || !supabase?.channel) return;
    let minuterie;
    let canal;
    let connecte = false;
    let dernier = 0;
    const planifier = () => {
      clearTimeout(minuterie);
      const reste = Math.max(ATTENTE_MS, dernier + ECART_MIN_MS - Date.now());
      minuterie = setTimeout(() => {
        dernier = Date.now();
        ref.current?.();
      }, reste);
    };
    try {
      canal = supabase.channel(`direct-${cle}-${Math.random().toString(36).slice(2, 8)}`);
      for (const table of tables) {
        canal.on("postgres_changes", { event: "*", schema: "public", table }, planifier);
      }
      canal.subscribe((statut) => {
        const ok = statut === "SUBSCRIBED";
        if (ok !== connecte) {
          connecte = ok;
          canauxConnectes += ok ? 1 : -1;
        }
      });
    } catch {
      canal = null;
    }
    return () => {
      clearTimeout(minuterie);
      if (connecte) canauxConnectes--;
      try {
        if (canal) supabase.removeChannel(canal);
      } catch {}
    };
  }, [actif, cle]);
}
