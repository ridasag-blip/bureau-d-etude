"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Modal from "@/components/ui/Modal";
import Icon from "@/components/ui/Icon";

// Façons de transmettre un livrable hors de l'application
export const TRANSMISSIONS = [
  { cle: "WhatsApp", libelle: "Envoyé par WhatsApp", icone: "📱" },
  { cle: "Mail", libelle: "Envoyé par mail", icone: "✉️" },
  { cle: "À déposer après", libelle: "Je le dépose après", icone: "⏳" },
  { cle: "Autre", libelle: "Autre…", icone: "•" },
];

/** Pastille affichée à la Qualité quand le livrable a été transmis hors application. */
export function PastilleLivrableHorsApp({ valeur }) {
  if (!valeur) return null;
  const t = TRANSMISSIONS.find((x) => valeur === x.cle || valeur.startsWith(x.cle));
  const texte = valeur.startsWith("Autre") ? valeur.replace(/^Autre\s*:\s*/, "") || "autre moyen" : t?.cle === "À déposer après" ? "à déposer après" : `par ${valeur}`;
  return (
    <span className="pastille-livrable" title={`Livrable transmis hors application : ${valeur}`}>
      {t?.icone || "📎"} Livrable {texte}
    </span>
  );
}

/**
 * Vérification avant « Envoyer au contrôle ».
 * Aucun point n'est bloquant : l'ingénieur voit ce qui manque ou ce qui mérite attention, puis envoie.
 * onEnvoyer(livrableHorsApp) — livrableHorsApp vaut null si un livrable est déposé dans l'application.
 */
export default function VerificationEnvoi({ supabase, dossier, onAnnuler, onEnvoyer }) {
  const [infos, setInfos] = useState(null);
  const [transmission, setTransmission] = useState(dossier.livrable_hors_app?.startsWith("Autre") ? "Autre" : dossier.livrable_hors_app || null);
  const [autre, setAutre] = useState(dossier.livrable_hors_app?.startsWith("Autre") ? dossier.livrable_hors_app.replace(/^Autre\s*:\s*/, "") : "");
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    let annule = false;
    (async () => {
      const debutMois = new Date();
      debutMois.setDate(1);
      debutMois.setHours(0, 0, 0, 0);
      const benef = (dossier.beneficiaire_nom || "").trim();
      const [fic, retoursFiche, retoursDossier, doublons] = await Promise.all([
        supabase.from("dossier_fichiers").select("categorie, nom_fichier").eq("dossier_id", dossier.id),
        dossier.nom_operation
          ? supabase.from("dossier_retours").select("cause").eq("operation", dossier.nom_operation).gte("created_at", debutMois.toISOString()).limit(2000)
          : Promise.resolve({ data: [] }),
        supabase.from("dossier_retours").select("cause, commentaire, explication, type, created_at").eq("dossier_id", dossier.id).order("created_at", { ascending: false }).limit(1),
        benef.length >= 4 && dossier.nom_operation
          ? supabase.from("dossiers").select("id, nom_dossier, client, date").ilike("beneficiaire_nom", benef.replace(/[\\%_]/g, (c) => "\\" + c)).eq("nom_operation", dossier.nom_operation).neq("id", dossier.id).limit(3)
          : Promise.resolve({ data: [] }),
      ]);
      if (annule) return;
      const fichiers = fic.data || [];
      const compte = {};
      for (const r of retoursFiche.data || []) if (r.cause) compte[r.cause] = (compte[r.cause] || 0) + 1;
      const top = Object.entries(compte).sort((a, b) => b[1] - a[1])[0];
      setInfos({
        livrables: fichiers.filter((f) => f.categorie === "livrable"),
        pieces: fichiers.filter((f) => f.categorie === "piece"),
        topCause: top ? { cause: top[0], n: top[1] } : null,
        dernierRetour: (dossier.a_corriger || dossier.nb_retours > 0) && !retoursDossier.error ? (retoursDossier.data || [])[0] : null,
        doublons: doublons.error ? [] : doublons.data || [],
      });
    })();
    return () => {
      annule = true;
    };
  }, [dossier.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const attention = [];
  const conformes = [];
  if (infos) {
    if (infos.livrables.length) conformes.push({ titre: "Livrable déposé", detail: infos.livrables.map((f) => f.nom_fichier).slice(0, 2).join(", ") });
    else attention.push({ cle: "livrable", titre: "Aucun livrable déposé dans l'application", detail: "Si tu l'as transmis autrement, indique comment : la Qualité le verra sur le dossier." });

    if (infos.pieces.length) conformes.push({ titre: "Pièces reçues présentes", detail: `${infos.pieces.length} fichier(s)` });
    else attention.push({ titre: "Aucune pièce reçue déposée", detail: "La Qualité n'aura pas les pièces du client dans l'application." });

    if (infos.dernierRetour)
      attention.push({
        titre: `Dernier retour ${infos.dernierRetour.type === "client" ? "client" : "interne"} : « ${infos.dernierRetour.cause} »`,
        detail: infos.dernierRetour.commentaire || infos.dernierRetour.explication || "Vérifie que ce point est bien corrigé avant de renvoyer.",
      });

    if (dossier.hors_habilitation) attention.push({ titre: "Fiche hors de tes habilitations", detail: `Tu n'es pas habilité(e) sur ${dossier.nom_operation} : la Qualité y fera attention.` });
    else if (dossier.nom_operation) conformes.push({ titre: "Fiche CEE renseignée", detail: dossier.nom_operation });

    if (infos.doublons.length)
      attention.push({
        titre: "Bénéficiaire déjà présent sur cette fiche",
        detail: infos.doublons.map((x) => `${x.nom_dossier}${x.client ? ` (${x.client})` : ""}`).join(" · "),
      });

    if (infos.topCause && infos.topCause.n >= 2)
      attention.push({
        titre: `1re cause de retour sur ${dossier.nom_operation} ce mois : « ${infos.topCause.cause} » (${infos.topCause.n} retours)`,
        detail: "Vérifie ce point avant l'envoi.",
        lien: "/erreurs",
      });
  }

  const sansLivrable = infos && !infos.livrables.length;
  const valeurTransmission = !sansLivrable || !transmission ? null : transmission === "Autre" ? `Autre : ${autre.trim() || "non précisé"}` : transmission;

  async function envoyer() {
    setEnvoi(true);
    await onEnvoyer(valeurTransmission);
    setEnvoi(false);
  }

  return (
    <Modal
      titre="Vérification avant envoi au contrôle"
      sousTitre={[dossier.nom_dossier, dossier.nom_operation, dossier.client && `client ${dossier.client}`].filter(Boolean).join(" · ")}
      onFermer={onAnnuler}
      taille="lg"
      pied={
        <div className="flex items-center gap-2">
          <span className="text-xs text-ink/55 flex-1 min-w-0">Les points d'attention n'empêchent pas l'envoi.</span>
          <button className="btn-secondary" onClick={onAnnuler}>
            Retour au dossier
          </button>
          <button className="btn-primary" onClick={envoyer} disabled={!infos || envoi}>
            <Icon name="send" size={15} />
            {envoi ? "Envoi…" : "Envoyer au contrôle"}
          </button>
        </div>
      }
    >
      {!infos ? (
        <p className="text-sm text-ink/55 py-6 text-center">Vérification en cours…</p>
      ) : (
        <div className="verif">
          <div className="flex flex-wrap gap-2 mb-3">
            <span className="verif-bilan ok">✓ {conformes.length} conforme(s)</span>
            {attention.length > 0 && <span className="verif-bilan av">! {attention.length} point(s) d'attention</span>}
          </div>
          {attention.length > 0 && <div className="verif-groupe">Points d'attention</div>}
          {attention.map((a, i) => (
            <div key={i} className="verif-ligne av">
              <span className="verif-ic">!</span>
              <div className="flex-1 min-w-0">
                <b>{a.titre}</b>
                <small>{a.detail}</small>
                {a.cle === "livrable" && (
                  <>
                    <div className="verif-choix" role="radiogroup" aria-label="Comment le livrable a été transmis">
                      {TRANSMISSIONS.map((t) => (
                        <button key={t.cle} type="button" role="radio" aria-checked={transmission === t.cle} className={transmission === t.cle ? "sel" : ""} onClick={() => setTransmission(transmission === t.cle ? null : t.cle)}>
                          <i />
                          {t.icone} {t.libelle}
                        </button>
                      ))}
                    </div>
                    {transmission === "Autre" && <input className="input mt-2 h-9 text-sm" placeholder="Comment ? (ex. clé USB, Drive…)" value={autre} onChange={(e) => setAutre(e.target.value)} autoFocus />}
                  </>
                )}
              </div>
              {a.lien && (
                <Link href={a.lien} className="verif-lien" target="_blank">
                  Bibliothèque →
                </Link>
              )}
            </div>
          ))}
          {conformes.length > 0 && <div className="verif-groupe">Conforme</div>}
          {conformes.map((c, i) => (
            <div key={i} className="verif-ligne ok">
              <span className="verif-ic">✓</span>
              <div className="flex-1 min-w-0">
                <b>{c.titre}</b>
                {c.detail && <small>{c.detail}</small>}
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
