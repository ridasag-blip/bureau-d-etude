"use client";
import { useEffect, useRef } from "react";
import { tempsReelActif } from "@/lib/useTempsReel";

/**
 * Filet de sécurité : relance `charger` toutes les 30 s (onglet visible seulement)
 * et dès qu'on revient sur l'onglet, pour que les compteurs se mettent à jour sans actualiser la page.
 */
export function useRafraichissement(charger, actif = true, intervalle = 30000) {
  const ref = useRef(charger);
  ref.current = charger;
  const dernier = useRef(Date.now());
  useEffect(() => {
    if (!actif) return;
    const relancer = () => {
      if (document.visibilityState !== "visible") return;
      // Quand le « en direct » fonctionne, il suffit d'un filet de sécurité toutes les 2 min ;
      // revenir sur la fenêtre ne recharge pas si on vient de le faire.
      const ecart = tempsReelActif() ? 120000 : intervalle * 0.8;
      if (Date.now() - dernier.current < ecart) return;
      dernier.current = Date.now();
      ref.current?.();
    };
    const id = setInterval(relancer, intervalle);
    document.addEventListener("visibilitychange", relancer);
    window.addEventListener("focus", relancer);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", relancer);
      window.removeEventListener("focus", relancer);
    };
  }, [actif, intervalle]);
}
