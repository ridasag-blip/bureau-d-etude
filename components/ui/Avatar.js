"use client";
import { initiales } from "@/lib/constants";
import { useAvatar } from "@/lib/avatars";

// Dégradés des initiales (aux couleurs des cartes)
const TEINTES = [
  ["#3B7BFF", "#1747C8"],
  ["#34C76A", "#0E8A3A"],
  ["#FFA040", "#E86A05"],
  ["#A66BFF", "#5A1CC8"],
  ["#45D3F5", "#0A8CC0"],
  ["#FF7A75", "#C6302B"],
];

function teinte(nom = "") {
  let h = 0;
  for (const c of nom) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TEINTES[h % TEINTES.length];
}

/**
 * Avatar d'une personne : sa photo (Paramètres → Comptes, ou son menu en haut à droite), sinon ses initiales.
 * enLigne : true → point vert, false → grisé, undefined → rien.
 */
export default function Avatar({ nom, taille = 28, enLigne, url }) {
  const photo = useAvatar(nom);
  const src = url || photo;
  const [a, b] = teinte(nom);
  return (
    <span
      className="relative inline-flex shrink-0 rounded-full"
      style={{ width: taille, height: taille, boxShadow: "0 0 0 2px #fff, 0 2px 6px rgba(14,35,87,.18)", filter: enLigne === false ? "grayscale(.75)" : undefined, opacity: enLigne === false ? 0.75 : 1 }}
      aria-hidden
    >
      {src ? (
        <img src={src} alt="" className="w-full h-full rounded-full object-cover" loading="lazy" />
      ) : (
        <span
          className="w-full h-full rounded-full inline-flex items-center justify-center font-bold text-white"
          style={{ fontSize: Math.round(taille * 0.38), background: `linear-gradient(145deg, ${a}, ${b})` }}
        >
          {initiales(nom)}
        </span>
      )}
      {enLigne === true && (
        <span
          className="absolute rounded-full bg-[#2ED47A] border-2 border-white"
          style={{ width: Math.max(8, taille * 0.3), height: Math.max(8, taille * 0.3), right: -1, bottom: -1 }}
        />
      )}
    </span>
  );
}
