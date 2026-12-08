"use client";
import Icon from "@/components/ui/Icon";

/**
 * Grandes cartes chiffrées (bleu, vert, orange, violet, cyan) : icône, chiffre, titre, précision,
 * pastille en haut à droite et dessin en relief à droite.
 * items : [{ label, valeur, note, ton, serie, actif, onClick, aide, couleur, split, icone }]
 * split : [{ label, valeur }]
 *   · nouveaux / modifs, retours internes / client : le total en gros, et une étiquette de couleur par partie
 *   · autre (ex. sans dossier / au total) : le premier chiffre en gros, le second en précision
 */
const FONDS = ["bleu", "vert", "orange", "violet", "cyan"];

// Couleur d'une étiquette selon ce qu'elle compte
function teintePart(label) {
  const l = String(label || "").toLowerCase();
  if (/nouveau/.test(l)) return "nv";
  if (/modif/.test(l)) return "md";
  if (/client/.test(l)) return "cl";
  if (/intern/.test(l)) return "ri";
  return null;
}
const SYMBOLE = { nv: "★", md: "↻", ri: "↺", cl: "👤" };

function iconePour(label, i) {
  const l = String(label || "").toLowerCase();
  if (/retour/.test(l)) return "undo";
  if (/ingénieur|ingenieur|équipe|equipe|connect/.test(l)) return "users";
  if (/délai|delai|temps/.test(l)) return "clock";
  if (/contrôler|controler|auditer|file/.test(l)) return "folder";
  if (/audit|valid|1er coup|traités|traites/.test(l)) return "checkCircle";
  if (/reçu|recu|aujourd|dossier/.test(l)) return "send";
  if (/score|objectif/.test(l)) return "target";
  if (/erreur/.test(l)) return "alert";
  return ["folder", "checkCircle", "undo", "chart", "alert"][i % 5];
}

// Dessins en relief (à droite de chaque carte)
const DESSINS = [
  // horloge
  <svg key="h" viewBox="0 0 80 80">
    <circle cx="40" cy="40" r="30" fill="#2C6FEA" />
    <circle cx="40" cy="40" r="24" fill="#F3F7FF" />
    <path d="M40 24v16l11 7" stroke="#1F5FE0" strokeWidth="5" fill="none" strokeLinecap="round" />
  </svg>,
  // barres
  <svg key="b" viewBox="0 0 80 80">
    <rect x="12" y="44" width="11" height="24" rx="3" fill="#B9F3CB" />
    <rect x="28" y="34" width="11" height="34" rx="3" fill="#8FE8AD" />
    <rect x="44" y="22" width="11" height="46" rx="3" fill="#5BDB86" />
    <rect x="60" y="10" width="11" height="58" rx="3" fill="#fff" />
  </svg>,
  // sablier
  <svg key="s" viewBox="0 0 80 80">
    <path d="M24 10h32v8c0 8-10 14-10 22s10 14 10 22v8H24v-8c0-8 10-14 10-22s-10-14-10-22z" fill="#FFE2B8" stroke="#fff" strokeWidth="4" />
    <path d="M30 62c2-6 8-8 10-10 2 2 8 4 10 10z" fill="#F57D12" />
    <rect x="20" y="6" width="40" height="7" rx="3" fill="#8A4A14" />
    <rect x="20" y="67" width="40" height="7" rx="3" fill="#8A4A14" />
  </svg>,
  // cible
  <svg key="c" viewBox="0 0 80 80">
    <circle cx="38" cy="42" r="30" fill="#fff" />
    <circle cx="38" cy="42" r="22" fill="#B48CFF" />
    <circle cx="38" cy="42" r="14" fill="#fff" />
    <circle cx="38" cy="42" r="7" fill="#6A24DA" />
    <path d="M38 42 66 14" stroke="#2B1B5A" strokeWidth="4" />
    <path d="M60 10l10-2-2 10z" fill="#FF5A5A" />
  </svg>,
  // utilisateurs
  <svg key="u" viewBox="0 0 80 80">
    <circle cx="30" cy="30" r="12" fill="#fff" />
    <circle cx="54" cy="34" r="9" fill="#C9F4FF" />
    <path d="M8 70c0-14 10-22 22-22s22 8 22 22z" fill="#fff" />
    <path d="M44 70c1-10 6-17 14-17s14 7 14 17z" fill="#C9F4FF" />
  </svg>,
];

const PASTILLE = { vert: "pastille-vert", rouge: "pastille-rouge", ambre: "pastille-ambre", neutre: "" };

export default function TuilesCockpit({ items, cinq = false }) {
  return (
    <div className={`tuiles-cockpit ${cinq ? "tuiles-cockpit-5" : ""}`}>
      {items.map((it, i) => {
        const Tag = it.onClick ? "button" : "div";
        const parts = it.split || null;
        const colorees = parts && parts.every((p) => teintePart(p.label));
        const nombres = parts ? parts.map((p) => Number(p.valeur)) : [];
        let valeur = it.valeur;
        let precision = it.precision || null;
        if (parts && colorees) valeur = nombres.every(Number.isFinite) ? nombres.reduce((a, b) => a + b, 0) : parts.map((p) => p.valeur).join(" · ");
        else if (parts) {
          valeur = parts[0].valeur;
          precision = `${parts[0].label}${parts[1] ? ` · ${parts[1].valeur} ${parts[1].label}` : ""}`;
        }
        return (
          <Tag
            key={it.label}
            onClick={it.onClick}
            title={it.aide}
            aria-pressed={it.onClick ? !!it.actif : undefined}
            className={`carte-kpi carte-${FONDS[i % FONDS.length]} ${it.actif && it.onClick ? "actif" : ""}`}
          >
            <span className="carte-icone" aria-hidden="true">
              <Icon name={it.icone || iconePour(it.label, i)} size={30} />
            </span>
            <span className="carte-texte">
              <b className={`carte-valeur${typeof valeur === "string" && !/^[\d\s/%,.—+-]+$/.test(valeur) ? " carte-valeur-texte" : ""}`} title={typeof valeur === "string" ? valeur : undefined}>{valeur}</b>
              <span className="carte-titre">{it.label}</span>
              {colorees ? (
                <span className="carte-parts">
                  {parts.map((p) => {
                    const t = teintePart(p.label);
                    return (
                      <span key={p.label} className={`part part-${t}`}>
                        {SYMBOLE[t]} {p.valeur} {p.label}
                      </span>
                    );
                  })}
                </span>
              ) : (
                precision && <span className="carte-precision">{precision}</span>
              )}
            </span>
            {it.note && <span className={`carte-note ${PASTILLE[it.ton] || ""}`}>{it.note}</span>}
            <span className="carte-dessin" aria-hidden="true">
              {DESSINS[i % DESSINS.length]}
            </span>
          </Tag>
        );
      })}
    </div>
  );
}
