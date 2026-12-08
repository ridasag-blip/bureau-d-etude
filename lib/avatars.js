"use client";
// Photos de profil (migration V37) : chargées une fois, partagées par tous les avatars de la page.
// Recherche par nom (nom complet ou nom d'ingénieur), sans tenir compte des majuscules ni des espaces.
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabaseClient";

const norm = (v) => String(v || "").trim().replace(/\s+/g, " ").toLowerCase();
let carte = null; // Map(nom normalisé → url)
let chargement = null;
const abonnes = new Set();

function publier() {
  abonnes.forEach((f) => f(carte));
}

export function chargerAvatars(forcer = false) {
  if (chargement && !forcer) return chargement;
  chargement = (async () => {
    try {
      const { data, error } = await createClient().rpc("fn_avatars");
      const m = new Map();
      if (!error) {
        for (const r of data || []) {
          if (!r.avatar_url) continue;
          if (r.nom) m.set(norm(r.nom), r.avatar_url);
          if (r.ingenieur_ref) m.set(norm(r.ingenieur_ref), r.avatar_url);
        }
      }
      carte = m;
    } catch {
      carte = new Map();
    }
    publier();
    return carte;
  })();
  return chargement;
}

/** URL de la photo d'une personne (ou null). */
export function useAvatar(nom) {
  const [m, setM] = useState(carte);
  useEffect(() => {
    abonnes.add(setM);
    if (!carte) chargerAvatars();
    return () => abonnes.delete(setM);
  }, []);
  return (m && nom && m.get(norm(nom))) || null;
}

/** Réduit une image à 256 px (carré, centré) et la renvoie en JPEG. */
export async function preparerPhoto(fichier) {
  const url = URL.createObjectURL(fichier);
  try {
    const img = await new Promise((ok, ko) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = ko;
      i.src = url;
    });
    const c = Math.min(img.width, img.height);
    const cv = document.createElement("canvas");
    cv.width = cv.height = 256;
    cv.getContext("2d").drawImage(img, (img.width - c) / 2, (img.height - c) / 2, c, c, 0, 0, 256, 256);
    return await new Promise((ok) => cv.toBlob(ok, "image/jpeg", 0.88));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Envoie la photo d'un compte et l'enregistre (la sienne, ou n'importe laquelle pour l'administrateur). */
export async function changerPhoto(userId, fichier) {
  const supabase = createClient();
  const blob = await preparerPhoto(fichier);
  const chemin = `${userId}/photo-${Date.now()}.jpg`;
  const { error } = await supabase.storage.from("avatars").upload(chemin, blob, { contentType: "image/jpeg", upsert: true });
  if (error) throw new Error(/bucket|not found/i.test(error.message) ? "Les photos demandent la migration V37 : exécutez-la dans Supabase." : error.message);
  const { data } = supabase.storage.from("avatars").getPublicUrl(chemin);
  const { error: e2 } = await supabase.rpc("fn_maj_avatar", { p_user: userId, p_url: data.publicUrl });
  if (e2) throw new Error(/fn_maj_avatar/.test(e2.message) ? "Les photos demandent la migration V37 : exécutez-la dans Supabase." : e2.message);
  await chargerAvatars(true);
  return data.publicUrl;
}

export async function retirerPhoto(userId) {
  const { error } = await createClient().rpc("fn_maj_avatar", { p_user: userId, p_url: null });
  if (error) throw new Error(error.message);
  await chargerAvatars(true);
}
