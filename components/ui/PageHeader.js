import Icon from "@/components/ui/Icon";
import HorlogeDigitale from "@/components/HorlogeDigitale";

// Icône de la page, d'après son titre si elle n'est pas donnée
const ICONES = [
  [/saisie/i, "pencil"],
  [/qualit/i, "shield"],
  [/tableau de bord|dashboard/i, "dashboard"],
  [/export/i, "download"],
  [/factur/i, "receipt"],
  [/erreur/i, "alert"],
  [/messag/i, "message"],
  [/param/i, "settings"],
  [/dossier|bonjour/i, "folder"],
];

/**
 * En-tête de page : icône + titre + sous-titre à gauche ; actions puis barre du haut
 * (connectés, heure, recherche, profil — placée par la Navbar dans #barre-haut) à droite.
 * Les onglets et filtres (children) viennent en dessous.
 */
export default function PageHeader({ icone, titre, sousTitre, actions, children, horloge = true }) {
  const ic = icone || ICONES.find(([r]) => r.test(String(titre || "")))?.[1] || "file";
  return (
    <div className="hero-band entete">
      <div className="entete-photo" aria-hidden="true" />
      <div className="entete-ligne">
        <div className="entete-titre" data-icone={ic}>
          <span className="entete-icone" aria-hidden="true">
            <Icon name={ic} size={28} />
          </span>
          <div className="min-w-0">
            <h1 className="titre-page">{titre}</h1>
            {sousTitre && <p className="entete-sous-titre">{sousTitre}</p>}
            <span className="entete-trait" />
          </div>
        </div>
        <div className="entete-droite">
          {horloge && (
            <div className="lg:hidden horloge">
              <HorlogeDigitale sansLabel />
            </div>
          )}
          {actions}
          <div id="barre-haut" className="contents" />
        </div>
      </div>
      {children && <div className="w-full">{children}</div>}
    </div>
  );
}

/** Titre de section à l'intérieur d'une page. */
export function SectionTitle({ icone, titre, compteur, ton = "neutral", actions, onClick, replie }) {
  const Tag = onClick ? "button" : "div";
  const ton_ = { neutral: "badge-neutral", gold: "badge-gold", red: "badge-red", brand: "badge-brand", green: "badge-green" }[ton];
  return (
    <div className="flex items-center justify-between gap-3 mb-3">
      <Tag onClick={onClick} className={`flex items-center gap-2 text-[15px] font-bold ${onClick ? "hover:text-brand-600" : ""}`}>
        {onClick && (
          <Icon name="chevronRight" size={16} className={`text-ink/40 transition-transform ${replie ? "" : "rotate-90"}`} />
        )}
        {icone && <Icon name={icone} size={17} className="text-ink/45" />}
        {titre}
        {compteur !== undefined && <span className={`badge ${ton_}`}>{compteur}</span>}
      </Tag>
      {actions}
    </div>
  );
}
