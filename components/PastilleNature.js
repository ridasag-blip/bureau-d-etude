/** Nature du dossier en couleur : bleu « Nouveau dossier », orange « Modification ». */
export const estModifNat = (n) => String(n || "").toLowerCase().startsWith("modif");

export default function PastilleNature({ nature, petite = false }) {
  if (!nature) return <span className="text-ink/40">—</span>;
  const modif = estModifNat(nature);
  return (
    <span className={`nature ${modif ? "nature-md" : "nature-nv"} ${petite ? "nature-sm" : ""}`}>
      {modif ? "↻" : "★"} {modif ? "Modification" : nature}
    </span>
  );
}

/** Couleur du bord gauche d'une ligne selon la nature. */
export const bordNature = (n) => ({ boxShadow: `inset 4px 0 0 ${estModifNat(n) ? "#F47A12" : "#1F5FE0"}` });
