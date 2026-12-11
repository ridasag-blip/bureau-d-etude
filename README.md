# Hill Solution — Qualité Bureau d'Études

App web remplaçant le classeur `QUALITE_suivi_prod.xlsx`. Stack : **Next.js 14 + Supabase + Vercel**, identité visuelle alignée sur le logo Hill Solution (bleu `#1F6FA8` / vert `#4E9F3D`).

## Version 3.46 — vérification avant envoi au contrôle

**Migration : exécuter `supabase/migration_workflow_v39.sql` (après V38).** Sans elle, l'envoi fonctionne et l'information reste dans les échanges, mais le badge n'apparaît pas à la Qualité.

- Mes dossiers : « Terminé, suivant », « Terminé, je m'arrête » et « Terminé, prendre le suivant » ouvrent une vérification avant l'envoi. **Rien n'est bloquant** : l'ingénieur voit les points d'attention puis envoie.
- Points vérifiés : livrable déposé, pièces reçues déposées, dernier retour du dossier (cause à corriger), fiche hors habilitation, bénéficiaire déjà présent sur la même fiche, 1re cause de retour de la fiche ce mois (lien vers la Bibliothèque).
- Livrable absent : l'ingénieur indique en un clic comment il l'a transmis — WhatsApp, Mail, « Je le dépose après » ou Autre (texte libre). L'information est ajoutée aux échanges du dossier.
- Qualité : badge vert « 📱 Livrable par WhatsApp » (ou mail…) sur la ligne du dossier à contrôler, et rappel en haut des fichiers dans le panneau de contrôle.

## Version 3.45 — ouverture des pages plus rapide

Aucune migration.

- Le profil et les listes des Paramètres sont gardés en mémoire pendant la session : changer de page via le menu s'affiche tout de suite (≈ 0,1 s au lieu de ≈ 0,9 s avec 200 ms de réseau), puis se met à jour en arrière-plan. Le cache est vidé à la déconnexion.
- Profil et listes lus en même temps (au lieu de l'un après l'autre) ; la session est lue sur le poste (le serveur a déjà vérifié la connexion).
- Le contrôle d'accès côté serveur ne tourne plus pour les préchargements des liens du menu (il continue à chaque ouverture réelle de page).
- Mesuré (200 ms de réseau simulé) : 1re ouverture de Saisie 2,1 s → 1,5 s ; actualisation (F5) 1,9 s → 0,6 s.

## Version 3.44 — Saisie plus rapide, envoi des fichiers plus rapide

Aucune migration.

- Fichiers des dossiers : on ne lit plus la liste de **tous** les fichiers de **tous** les dossiers à chaque ouverture (et toutes les 20 s) ; seules les lignes affichées demandent leurs fichiers (100 dossiers par requête, 4 en parallèle). Corrige aussi la limite de 1 000 lignes du serveur, qui pouvait cacher les fichiers des dossiers récents.
- Après un dépôt, seul le dossier concerné est relu.
- Envoi des fichiers : 3 fichiers à la fois au lieu d'un par un (3 fichiers ≈ 2,5 fois plus vite), progression affichée (« Envoi 2/5 »), un seul enregistrement en base pour tout l'envoi.
- « En direct » : quand l'équipe modifie beaucoup de dossiers, la page se recharge au plus toutes les 6 s (au lieu de chaque seconde). Quand le direct fonctionne, le rechargement de secours passe de 20 s à 2 min, et revenir sur la fenêtre ne recharge plus si c'est déjà fait.
- Saisie : « Dossiers en cours » affiche 150 lignes, puis « Afficher plus » (comme Qualité).

## Version 3.43 — performances

Aucune migration.

Mesuré avec 1 000 dossiers sur un poste ralenti (4×) :
- Qualité : l'animation de « À contrôler » faisait tourner le processeur en continu (≈ 57 % au repos) ; elle utilise maintenant la carte graphique (≈ 3 %), même rendu.
- Qualité : calcul ≈ 2 fois plus rapide (3,5 s → 1,7 s sur poste ralenti) — conversions de dates (Intl) remplacées par une fonction rapide partout (graphiques, séries, facturation, statistiques), mise en cache des dates affichées.
- Clic sur une étape (filtre) : ≈ 40 % plus rapide.
- Tableaux : plus d'ombre floue ni de filtre sur chaque ligne (Saisie, Qualité).

## Version 3.42 — Qualité : frise du circuit, « À contrôler » qui clignote, « Modif déjà faite »

Aucune migration.

- Qualité : les étapes sont regroupées en 3 blocs — **1 Circuit du dossier** en frise (En file → En production → À contrôler → En vérification Q), puis les autres statuts (Audité, Retour, Modif déjà faite, Annulé, En pause), puis **2 Vues** (Mes contrôles, Tous). Tout reste cliquable pour filtrer.
- « À contrôler » en rouge : tant qu'il reste des dossiers à contrôler, le rond pulse et un point rouge clignote (animation coupée si le poste demande moins d'animations).
- « En vérification Q » en cyan pour bien la distinguer.
- Le statut « Pas de modif à faire » s'affiche « **Modif déjà faite** » (tuile, badge, bouton et échange dans Mes dossiers). Le statut enregistré en base ne change pas.
- Menu de gauche : la vague au-dessus de l'astuce du jour est complète et remontée.

## Version 3.41 — espacement Saisie, nature des versions, pastilles de retour

**Migration : exécuter `supabase/migration_workflow_v38.sql` (après V37).**

- Saisie : le panneau « Ingénieurs » prend la hauteur de la file d'attente (il défile à l'intérieur) ; les « Dossiers en cours » remontent juste en dessous.
- Nature des versions : une V2, V3… enregistrée plus de 30 min après une version précédente du même dossier (même nom sans « -V2 », même client, même fiche) est une **Modification** (demande du client), même si elle a été importée en « Nouveau dossier ». Des versions enregistrées ensemble restent « Nouveau dossier ». La V38 corrige les dossiers déjà enregistrés (la liste corrigée s'affiche dans le SQL Editor) et applique la règle automatiquement aux prochains dossiers. Les statistiques et la facturation suivent.
- Ligne regroupée d'un dossier : la nature affichée est celle de son passage le plus récent.
- Qualité : « ↺ N retours internes » (rouge) et « 👤 retour client » (violet) au lieu de « N retours ».
- Qualité : la colonne d'actions n'est plus coupée avec le nouveau menu (panneau de droite plus étroit sous 1900 px).

## Version 3.40 — nouveau menu latéral et « Astuce du jour »

Aucune migration (la V37 de la v3.39 reste nécessaire si elle n'a pas encore été exécutée).

- Menu de gauche clair : logo Hill Solution en couleur, carte profil (photo, nom, rôle, menu « Changer ma photo » / déconnexion), lien actif en pastille bleue, badges rouges.
- Le profil est désormais dans le menu de gauche (retiré de la barre du haut sur ordinateur ; inchangé sur téléphone).
- Bas du menu : « Astuce du jour » — les 3 premières causes de retour du mois, les erreurs documentées de la bibliothèque, puis des conseils généraux. Change toutes les 15 s, points cliquables, clic → Bibliothèque des erreurs.
- Slogan « Ensemble pour une énergie durable ».
- Bouton « « » : replie le menu (icônes seules), choix mémorisé sur le poste.
- Petits écrans : l'astuce se masque sous 900 px de hauteur, le bas du menu sous 720 px.

## Version 3.39 — nouveau design, photos des utilisateurs, connectés

**Migration : exécuter `supabase/migration_workflow_v37.sql` (après V36).**

- Nouveau design (mêmes pages, mêmes sections, mêmes chiffres) : menu latéral bleu nuit avec photo « audit énergétique » et slogan, en-tête avec icône de page et bandeau photo, cartes chiffres en couleur, tableaux à en-tête bleu nuit, police Inter.
- Chiffres partagés affichés en pastilles : ★ nouveaux, ↻ modifs, ↺ retours internes (rouge), 👤 retours client (violet).
- Qualité : étapes en tuiles colorées ; la tuile Retour montre retours internes / retours client.
- Nature : « ★ Nouveau dossier » (bleu) ou « ↻ Modification » (orange), ligne teintée selon la nature. Le retour reste un statut.
- Photos : chaque utilisateur change sa photo (menu en haut à droite → « Changer ma photo ») ; l'admin peut changer la photo de n'importe quel compte (Paramètres → Comptes, clic sur l'avatar). Sans photo : initiales en couleur. Stockage Supabase `avatars`.
- Admin : encadré « N connectés · sur X comptes » avec la liste des personnes actives (5 dernières minutes).
- Horloge et recherche se masquent sur les écrans plus étroits.

## Version 3.38 — compte « Visualisation » (lecture seule)

- Nouveau rôle **Visualisation** (Paramètres → Comptes, ou import avec le rôle « Visualisation ») : voit la Saisie, la Qualité, le Dashboard (statistiques, rapport), les Erreurs, l'Export et les **factures enregistrées** ; pas les Paramètres ni « Mes dossiers ».
- Aucune action possible : boutons et zones de saisie masqués (bandeau « Mode visualisation » en haut), et la base refuse toute création, modification ou suppression, fichiers compris (politiques restrictives).
- Messagerie : la page reste vide (en-tête seulement) ; le compte n'apparaît pas dans l'annuaire.
- Arrive sur le Dashboard à la connexion.
- Migration **V36**.

## Version 3.37 — dossiers en plusieurs versions (V1, V2…)

- Reconnus de deux façons : une ligne par version avec un suffixe dans le nom (« …num 5-v1 », « …-v2 », « V2 », « _V2 », « (V2) »), même client et même fiche ; ou une seule ligne avec **Nombre de versions** (Saisie, import Excel colonne « Versions », Mes dossiers, Qualité).
- **Une seule ligne** dans les listes avec la pastille violette « 2 versions · V1 + V2 », filtre « Multi-versions ».
- **Qualité** : bloc « Versions de ce dossier » (statut, ingénieur, temps de chaque version, temps par version) ; « Je contrôle (V1 + V2) » et « Valider V1 + V2 » traitent toutes les versions d'un coup (ou une seule).
- **Délai** multiplié par le nombre de versions (Mes dossiers : « 16 h (8 h × 2 versions) », Production en ce moment).
- **Statistiques** : 1 dossier audité par dossier multi-versions, colonnes « dont multi-versions » et « Temps / version ».
- **Facturation** : 1 dossier (quantité 1, « · 2 versions » sur la facture détaillée) ; si une version est déjà facturée, les autres ne sont plus proposées. Par défaut, seuls les nouveaux dossiers sont facturés.
- **Ajouter une version** (Saisie, fiche du dossier) : nouvelle ligne « …-v3 » avec les mêmes informations, nature Modification, date de réception mise en valeur à vérifier. Une saisie avec un nom déjà existant affiche « Doublon : voulez-vous faire une autre version de ce dossier ? ». Une version ajoutée plus tard en Modification compte comme une modif (pas facturée).
- Migration **V35** (`nb_versions`).

## Version 3.36 — un dossier, une ligne : passages regroupés

- Un dossier revenu en modification (par la Saisie ou un import) a une ligne par passage. Les listes Qualité, Saisie (dossiers en cours) et la recherche affichent maintenant **une seule ligne par dossier** (même nom, même client, même fiche CEE ; sans tenir compte des majuscules ni des espaces) : le passage en cours, sinon le plus récent, avec la pastille « X passages · Y ingénieurs ».
- La case « Voir chaque passage » réaffiche le détail ligne par ligne.
- **Historique complet** (pastille, bouton Historique, recherche) : tous les passages dans une seule frise (création, chaque modif, ingénieur, retours internes, audits, échanges) et les pièces / livrables de chaque passage.
- **Export Excel** : feuille « Dossiers » (une ligne par dossier, nombre de passages, ingénieurs) + feuille « Détail des passages ».
- Affichage seulement : aucune donnée modifiée, statistiques toujours comptées par passage. Pas de migration.

## Version 3.35 — un compte Qualité peut aussi traiter des dossiers

- Paramètres → Comptes : case « Traite aussi des dossiers » sur un compte Qualité. La personne est ajoutée à la liste des ingénieurs, voit « Mes dossiers », peut recevoir des dossiers (Saisie, « Réassigner à ») ou prendre le suivant selon ses habilitations, et sa connexion est visible comme celle d'un ingénieur.
- Elle garde tous ses droits Qualité (elle peut aussi auditer ses propres dossiers).
- Sa production compte dans Production par ingénieur et Statistiques agents, avec la mention « Qualité » ; ses contrôles restent dans « Mes contrôles ».
- Migration V34 : colonne profiles.traite_dossiers, listes d'attribution et présence.

## Version 3.34 — production, erreurs et score qualité + quantité

- **Calcul commun** (lib/production.js) pour la Vue d'ensemble, la Production par ingénieur et les Statistiques agents.
- **Production** : dossiers et modifs audités, comptés une seule fois le jour de l'audit, même après plusieurs retours internes ; chaque retour client traité = une modif de plus. Une modif compte comme un dossier.
- **Erreurs** : chaque retour interne (avant ou après audit) compte, imputé à l'ingénieur qui a fait le travail (ingénieur de modif pour une modif). Retours levés exclus. Historique conservé.
- **Vue d'ensemble** : tuiles Reçus (nouveaux / modifs), Audités (nouveaux / modifs), Retours internes (taux), Validés du 1er coup, Retours client.
- **Production par ingénieur / Statistiques agents** : Nouveaux audités, Modifs auditées, Total audité, Retours internes, Dossiers avec retour, 1er coup %, Retours client, Temps moyen.
- **Score /100** = Qualité /50 (50 × (1 − retours internes ÷ dossiers audités), chaque retour pénalise) + Quantité /50 (par rapport à l'objectif s'il est saisi, sinon au meilleur total de l'équipe).

## Version 3.33 — date de dernière modification, comptage des retours, statistiques agents

- **Date de dernière modification** : un dossier revenu en retour (interne ou client) apparaît dans les listes, la recherche, le filtre Date et l'export à la date de son dernier retour (mention « modifié », date de création en info-bulle et dans l'historique).
- **Vue d'ensemble / Production par ingénieur** : chaque retour client compte comme une nouvelle modification (à la date du retour, pour l'ingénieur qui la traite). Les retours internes et client sont inclus (« dont ») : total = nouveaux dossiers + modifications.
- **Statistiques agents** : un dossier compte le jour où il est traité (audité, ou corrigé et validé par l'ingénieur) ; chaque retour client traité = une modif ; une revérification après retour interne ne compte pas deux fois ; retours comptés le jour où ils sont faits, sans tenir compte des majuscules ; modif attribuée à l'ingénieur de modif ; « Délai moy. » remplacé par le temps moyen de traitement (pauses exclues).
- **Migration V33** : remplit la date de dernière modification pour les retours déjà enregistrés.

## Version 3.32 — tuile « Retours à traiter »

- Saisie : la tuile « Retours à reprendre » devient « Retours à traiter » : retours pas encore traités ou en cours de traitement (dans la file, à faire, en cours, en pause, en attente d'info), découpés retours internes / retours client.

## Version 3.31 — chiffres de la Saisie, « Audités » au sens du statut, accès Export / Facturation

- **Saisie** : « Dossiers à auditer » coupé en nouveaux / modifs ; nouvelle tuile « Retours à reprendre » (retours internes / retours client, dans la file ou attribués mais pas commencés) ; « Ingénieurs sans dossier » avec le total.
- **Audités** (Qualité « Audités aujourd'hui », tableau de bord) : nombre de dossiers dont la qualification est « Audité », audités par la Qualité sur la période, chacun compté une fois. Les validations faites par l'ingénieur lui-même ne comptent pas. Les revérifications restent visibles dans « Mes contrôles ».
- **Export et Facturation** : réservés à l'administrateur principal (masqués et bloqués pour les comptes Admin « Responsable »).
- Libellé « Fiche CEE » retiré devant les filtres ; phrase du sous-titre retirée sur le tableau de bord.

## Version 3.30 — filtre fiche en Saisie, audits et vérifications par contrôleur

- **Saisie** : filtre Fiche CEE sur la barre de chiffres ; 5e tuile « Ingénieurs sans dossier » avec le nombre total d'ingénieurs (ou habilités sur la fiche choisie).
- **Audités aujourd'hui** (Qualité, tableau de bord) : seuls les audits faits par la Qualité comptent ; les dossiers « corrigés et validés par l'ingénieur » ne sont plus comptés comme audits.
- **Mes contrôles** (page Qualité, en bas à droite) : un compte Qualité ne voit que ses propres chiffres, aujourd'hui et ce mois : dossiers audités et vérifications (chaque contrôle, y compris ceux qui finissent en retour interne ; un dossier revérifié compte à chaque fois). L'admin voit le tableau de tous les contrôleurs.

## Version 3.29 — « Lever le retour et valider »

- Qualité : le bouton « Corriger : annuler ce retour interne (erreur Qualité) » devient « Lever le retour et valider » (retour levé après une 2e vérification). Le retour reste dans l'historique, marqué « levé », et ne compte plus dans les statistiques de l'ingénieur ni dans le taux du premier coup. Pas de nouvelle migration.

## Version 3.28 — pas de modif pour tous les dossiers, correction des retours, mise à jour en direct

- **Ingénieur** : « Pas de modif à faire » est proposé sur tout dossier (nouveau dossier, modification ou retour) quand, après consultation, il n'y a rien à modifier. Explication obligatoire.
- **Qualité** : « Corriger : annuler ce retour interne (erreur Qualité) » est disponible tant que le dossier a un retour interne (avant ou après audit, chez l'ingénieur, à contrôler ou déjà audité).
- **Mise à jour en direct** : la barre de compteurs de la page Qualité et la pastille du menu se mettent à jour sans actualiser (Realtime + toutes les 20 s).
- **Qualité** : la tuile « Premier coup » est remplacée par « Délai moyen de traitement » (ingénieurs, pauses exclues, 30 jours).
- **Saisie** : tuiles « Dossiers à auditer », « Dossiers d'aujourd'hui » (nouveaux / modifications ajoutés aujourd'hui), « Nouveaux à auditer », « Modifs à auditer ».
- **Vérifications** : chaque audit compte, même si un dossier revient (retour client) et est vérifié plusieurs fois (Qualité, tableau de bord, Production en ce moment).
- **Migration V32** à exécuter : types d'événements manquants (pause, pas de modif, retour annulé, validation ingénieur étaient refusés par la base) et Realtime sur la table dossiers.

## Version 3.27 — tableau de bord revu, production en ce moment, facturation

- **Tableau de bord, Vue d'ensemble** : 5 tuiles (Nouveaux dossiers, Modifications, Audités, Retours internes, Retours client), filtre Aujourd'hui / Jour (calendrier) / Mois / Année et filtre par fiche CEE dans le bandeau ; « Production par ingénieur » avec son propre filtre ; volume par client. La section « Par fiche CEE » est retirée.
- **Nouvel onglet « Production en ce moment »** : compteurs en direct, tableau des ingénieurs (état, dossier, fiche, client, temps / délai, envoyés du jour), tableau du service qualité, fil d'activité du jour ; rafraîchi toutes les 30 s.
- **Nouvelle page Facturation** (Admin) : facture mensuelle par client à partir des nouveaux dossiers (modifications en option), modèle simple (comme FA2610-0002) ou détaillé (avec le nom des dossiers), numérotation automatique FAAAMM-0001, impression / PDF, historique, annulation avec motif, paramètres (émetteur, banque, mentions, clients, tarifs par fiche).
- **Migration V31** à exécuter : tables `facturation_parametres` et `factures`.

## Version 3.26 — annuler un retour interne, compteurs à jour, dépôt corrigé

**Migration à exécuter :** `migration_workflow_v30.sql` (après la V29).

- **Annuler ce retour (erreur Qualité)** : sur un dossier en retour interne, le service Qualité indique un motif (obligatoire)
  et le dossier passe Audité. Le retour reste dans l'historique, marqué « annulé », et ne compte plus dans les statistiques
  (retours, premier coup, bibliothèque des erreurs). L'ingénieur est prévenu dans les échanges du dossier.
- **Compteurs à jour sans actualiser** : Qualité, Saisie, Mes dossiers et Tableau de bord se rechargent toutes les 30 s
  et dès qu'on revient sur l'onglet.
- **Mes dossiers** : un nom de fichier très long ne fait plus déborder le bloc des livrables sur la colonne voisine
  (le bouton Déposer reste visible ; nom complet au survol).

## Version 3.25 — modèle « Cockpit », chrono arrêté pendant la pause

**Migration à exécuter :** `migration_workflow_v29.sql` (après la V28).

- **Nouveau modèle graphique (Bleu Hill)** sur toutes les pages : bandeau bleu sous la barre (titre, résumé, actions),
  4 cartes chiffrées avec tendance et mini graphique des 7 derniers jours, contenu en dessous.
  - Qualité : sans dossier ouvert, la colonne de droite montre les envois au contrôle du jour par heure,
    les causes de retour du mois et les contrôles par contrôleur.
  - Paramètres : les rubriques passent dans un menu à gauche. Tableau de bord : onglets dans le bandeau.
- **Pause = chrono arrêté** : quand l'ingénieur met un dossier en pause (ou en attente d'info), son temps de traitement
  s'arrête ; à la reprise, il repart du temps déjà passé. Le temps moyen par dossier exclut les pauses.
- **Erreurs** : la partie de droite (explications par fiche) est retirée ; la page montre les chiffres et les causes.
  Les explications restent visibles par l'ingénieur sur son dossier en cours (« Erreurs fréquentes »).

## Version 3.24 — nouveau style graphique (Bleu Hill conservé)

**Aucune migration.** Seul l'affichage change : mêmes données, mêmes réglages, mêmes actions.

- Police unique **Archivo** (titres larges, chiffres et noms de dossiers étroits), libellés sans majuscules forcées.
- **Qualité** : bande du circuit (File → Production → À contrôler → Vérification → Audités, puis Retours, Pas de modif,
  Annulés, Mes contrôles, Tous), recherche + fiches + période sur une ligne, tableau à gauche et dossier ouvert à droite
  (pièces, échanges, bénéficiaire, décision, réassignation, mise de côté, suppression).
- **Saisie** : file d'attente avec le choix Automatique / Manuelle, panneau « Ingénieurs » (connecté, libre, charge),
  filtres actifs en pastilles au-dessus des dossiers en cours.
- **Mes dossiers** : fiche du dossier en cours (parcours, pièces, échanges, erreurs fréquentes), colonne « Qui t'attendent »,
  chiffres du jour en haut.
- **Tableau de bord** : bande de chiffres clés, « L'atelier en ce moment » (connexion, temps passé / délai, envois du jour).
- Les autres pages (Erreurs, Messagerie, Paramètres, Export…) prennent le même style.

## Version 3.23 — dossier réassigné, « Pas de modif à faire », échanges Qualité ↔ ingénieur

**Migration à exécuter :** `migration_workflow_v28.sql`.

- **Dossier réassigné** : le nouvel ingénieur voit le dossier (ingénieur ou ingénieur de modif, majuscules ignorées)
  et peut déposer ses livrables. Chaque dossier de ses listes a un bouton « Ouvrir » : pièces, dépôt, échanges,
  et « Commencer ce dossier ». La Qualité peut aussi réassigner un dossier en cours.
- **Pas de modif à faire** : sur un dossier en retour, l'ingénieur indique que la modification est déjà faite
  (explication obligatoire). Nouvelle tuile « Pas de modif » dans Qualité ; un nouveau retour reste possible.
- **Échanges** : message pour l'ingénieur à l'attribution (Saisie, Qualité) et à la création ; les remarques de retour
  et le commentaire de l'ingénieur à l'envoi arrivent dans le même fil, visible des deux côtés.
  Pastille rouge quand un message attend une réponse.

## Version 3.22 — suppression des dépôts par l'ingénieur, tableau de bord réorganisé

**Migration à exécuter :** `migration_workflow_v27.sql`.

- **Mes dossiers** : l'ingénieur peut supprimer ses propres livrables (×) tant que le dossier est en cours chez lui,
  ou envoyé au contrôle mais pas encore pris par la Qualité. Les pièces reçues restent protégées.
- **Tableau de bord** : l'encadré « Dossiers par agent » est remplacé par un filtre ingénieur dans
  « Charge actuelle par ingénieur » (clic sur un nom ou choix dans la liste → tous ses dossiers, recherche, export).
- Les accès aux graphiques (Évolution mensuelle, Par opération, Par client, Nouveaux vs Modifs) sont remontés en haut.

## Version 3.21.2 — Paramètres → Listes : lecture plus robuste

- Si la base refuse la lecture complète d'une liste, l'application relit seulement les colonnes utiles ;
  en cas d'échec, l'erreur exacte s'affiche au lieu de « Liste vide ».

## Version 3.21.1 — correctif « Liste vide » dans Paramètres

**Migration à exécuter :** `migration_workflow_v26.sql`.

- Si la sécurité RLS a été activée sur les tables de listes sans règle de lecture, l'application ne voyait plus
  les ingénieurs, le service qualité, etc. (« Liste vide », listes déroulantes vides, « Audité par » vide).
  La V26 rétablit la lecture pour les utilisateurs connectés et l'écriture pour l'admin et la Qualité. Aucune donnée
  n'est modifiée. Le script affiche à la fin le nombre réel de lignes de chaque liste.

## Version 3.21 — colonne Client, filtre Date, messagerie sans discussions vides, listes depuis les comptes

**Migration à exécuter :** `migration_workflow_v25.sql`.

- **Colonne Client** dans les tableaux de Saisie (file d'attente et dossiers en cours, avec filtre) et de Qualité ;
  le client est aussi pris en compte dans la recherche.
- **Saisie → Dossiers en cours** : filtre façon Excel sur la colonne **Date** (comme Fiche et Ingénieur).
- **Messagerie (admin)** : les discussions privées ou RH ouvertes mais sans aucun message ne sont plus affichées.
- **Paramètres → Comptes → « Remplir les listes depuis les comptes »** : ajoute (ou réactive) chaque compte Ingénieur dans
  la liste Ingénieurs et chaque compte Qualité dans la liste Service qualité. Rien n'est supprimé.
- Couleurs : Bleu Hill conservé.

## Version 3.20 — distribution de la file automatique ou manuelle

**Migration à exécuter :** `migration_workflow_v24.sql`.

- **Saisie → File d'attente → Distribution « Automatique / Manuelle »** (réglage commun à toute l'équipe) :
  - *Automatique* : plus de choix dossier par dossier ; les ingénieurs reçoivent les dossiers avec « Prendre le suivant » ;
    bouton « Tout attribuer maintenant » pour répartir toute la file d'un coup entre les ingénieurs disponibles.
  - *Manuelle* : on choisit l'ingénieur de chaque dossier ; les ingénieurs ne prennent plus eux-mêmes dans la file.
- Les personnes de la Qualité, les Responsables et l'admin sont retirés des listes d'ingénieurs à qui attribuer un dossier
  (Saisie, nouveau dossier, Qualité, attribution automatique, liste Ingénieurs, charge du tableau de bord).
  Les statistiques et l'historique gardent tous les noms.

## Version 3.19 — Bleu Hill, validation par l'ingénieur après retour, pause et dossier urgent

**Migration à exécuter :** `migration_workflow_v23.sql`.

- **Couleurs** : barre du haut au bleu du logo (Bleu Hill), fond de page légèrement bleuté. Boutons inchangés.
- **Après un retour** : dans Mes dossiers, l'ingénieur qui a corrigé un dossier revenu en retour clique
  « Corrigé — je valide » : le dossier passe Audité sans repasser par le contrôle (« Audité par » = la personne de la
  Qualité qui l'avait contrôlé). Tracé dans l'historique et signalé dans Qualité (« corrigé et validé par l'ingénieur »).
  Réglage admin dans Paramètres → Config SLA (activé par défaut).
- **Pause** : bouton « Pause » sur le dossier en cours ; section « En pause » avec « Reprendre ».
- **Dossier urgent** : si un dossier prioritaire (flamme) est attribué à un ingénieur qui a déjà un dossier en cours,
  un bandeau rouge lui propose « Mettre … en pause et commencer l'urgent » (un clic).

## Version 3.18 — les Responsables peuvent valider

- Un compte Responsable peut **Valider** un dossier dans Qualité : il est enregistré « Audité par » à son propre nom
  (sans liste à choisir).
- Son nom est enregistré **désactivé** dans la liste Service qualité (nécessaire en base) : il n'apparaît donc pas
  dans l'équipe Qualité ni dans les listes de choix.
- « Audité par » reprend toujours l'orthographe exacte enregistrée (majuscules comprises).

## Version 3.17 — suppression d'un dossier avec traçabilité

**Migration à exécuter :** `migration_workflow_v22.sql`.

- Bouton **Supprimer le dossier** (Qualité → Traiter, et fiche du dossier dans Saisie), visible uniquement pour l'admin
  et les Responsables. Motif obligatoire.
- Avant suppression, une copie complète est archivée (dossier, historique, retours, commentaires, liste des fichiers ;
  les fichiers restent dans le stockage).
- **Paramètres → Dossiers supprimés** (admin uniquement, invisible pour les Responsables) : qui, quand, motif, contenu
  du dossier, export Excel et **Restaurer**. Ce journal ne peut être ni modifié ni effacé.

## Version 3.16.2 — liaison RH : diagnostic

- « Tester la connexion et envoyer un e-mail de test » enregistre d'abord l'adresse RH, puis teste séparément
  l'envoi (SMTP) et la lecture (IMAP) de la boîte et affiche la cause exacte en cas d'échec.
- Messages d'erreur explicites (mot de passe refusé, serveur introuvable, port fermé, certificat).
- « dernière relève il y a -1 min » corrigé (« à l'instant »).

## Version 3.16.1 — « Audité par » rempli automatiquement

- Qualité → Valider : « Audité par » reprend automatiquement la personne qui a le dossier « en contrôle »
  (l'admin peut changer, dossier par dossier). Un compte Qualité est toujours enregistré à son propre nom.
- Si ce nom n'est pas encore dans la liste Service qualité, il y est ajouté automatiquement au moment de valider.

## Version 3.16 — ingénieurs connectés, Mes contrôles, modification avant contrôle

**Migration à exécuter :** `migration_workflow_v21.sql` (après la V20).

- **Saisie → Ingénieurs** : point de connexion (en ligne / absent / vu il y a…), filtres « Connectés » et
  « Libres et connectés ». Messagerie → panneau Équipe : « libre » / « occupé » pour chaque ingénieur.
- **Qualité** : tuile « Mes contrôles » = les dossiers que la personne connectée a pris en charge ou audités.
- **Mes dossiers** (ingénieur) : un dossier envoyé au contrôle mais pas encore pris par la Qualité peut être
  **modifié** (bénéficiaire, livrables) ou **récupéré** (repasse en cours chez lui). Dès que la Qualité clique
  « Je contrôle », il n'est plus modifiable.
- **Saisie → Dossiers en cours** : plus de bouton « Insérer » (le téléchargement des fichiers reste).
- **Qualité** : l'étiquette « hors fiche habituelle » disparaît dès que l'ingénieur est habilité sur la fiche.

## Version 3.15 — Messagerie : équipes, présence, liaison RH par e-mail

**Migrations à exécuter, dans l'ordre :** `migration_workflow_v19.sql` (si pas encore fait) puis `migration_workflow_v20.sql`.

- « Tchat » devient **Messagerie** (l'ancienne adresse /tchat redirige).
- **Panneau Équipe** (à droite) : Responsables / Qualité / Ingénieurs avec présence — en ligne, absent, « vu il y a… ».
  Un clic ouvre un message privé. L'admin n'y apparaît jamais.
- **Équipes de messagerie** (Réglages → Équipes) : « voit tout le monde » ou « voit seulement son équipe » (+ Responsables,
  Qualité, canal Général). Une personne peut être dans plusieurs équipes. Chaque équipe a son groupe de discussion.
- **Liaison RH** (Réglages → Liaison RH) : bouton « Contacter les RH » pour chacun ; le message part par e-mail au RH ;
  le RH répond depuis Gmail (« Répondre ») et la réponse revient dans la messagerie. Pour écrire en premier, le RH envoie
  un e-mail à l'adresse de la messagerie avec l'objet « Nom — sujet » (ou « Tous — sujet » pour le canal Général).

### Mise en route de la liaison RH
1. Boîte `messagerie.qualite@hill-solution.fr` créée sur le serveur de messagerie de l'entreprise, avec accès **SMTP et IMAP**.
2. Variables à ajouter dans Vercel (Settings → Environment Variables), puis redéployer :
   - `SMTP_HOST` (ex. mail.hill-solution.fr), `SMTP_PORT` (465 ou 587)
   - `SMTP_USER` = messagerie.qualite@hill-solution.fr, `SMTP_PASS` = mot de passe de la boîte
   - `IMAP_HOST` (si différent de SMTP_HOST), `IMAP_PORT` (993)
   - `MESSAGERIE_SYNC_CLE` = une longue phrase secrète au choix (pour la relève automatique)
3. Messagerie → Réglages → Liaison RH : cocher la liaison, adresse `rh.hillsolution@gmail.com`, Enregistrer,
   puis « Envoyer un e-mail de test » et « Relever les e-mails maintenant ».
4. Facultatif : `supabase/messagerie_releve_auto.sql` pour relever les e-mails chaque minute même si personne n'a la
   Messagerie ouverte (sinon la relève se fait toutes les minutes tant que quelqu'un l'a ouverte).

## Version 3.14 — accès réservés à l'admin, activation des comptes

Aucune migration à exécuter.

- **Réservé à l'admin (et aux Responsables)** : page Export, et dans Paramètres les onglets Comptes, Listes déroulantes,
  Journal d'audit, Sauvegardes, Données. La Qualité garde Habilitations, Équipes clients, Statuts, Objectifs, Config SLA.
- **Comptes** : « Générer les comptes ingénieurs » (uniquement les ingénieurs actifs sans compte — à relancer quand un
  nouvel ingénieur arrive) et « Générer Qualité / Responsable » sont séparés.
- **Désactiver / Réactiver** n'importe quel compte (sauf le sien) : la personne ne peut plus se connecter et est déconnectée
  dès sa prochaine page.
- **Mon mot de passe** : l'admin connecté change son propre mot de passe (nouveau + confirmation).

## Version 3.14 — tchat, fin du code PIN, accès réservés à l'admin

**Migration à exécuter :** `migration_workflow_v19.sql` (après la V18).

- **Tchat** (menu « Tchat », pour tout le monde) : canal public « Général », canaux et groupes créés par l'admin ou les
  Responsables, messages privés en tête-à-tête, pièces jointes, badge de messages non lus, temps réel.
  Aucun message ne peut être modifié ni supprimé ; tout est conservé.
- **Admin (hors Responsables)** : invisible dans l'annuaire, lit toutes les conversations (y compris privées) en lecture
  seule, recherche un mot dans tous les messages. « Réglages du tchat » : tchat public on/off, tchat privé on/off,
  autoriser les utilisateurs à créer des groupes, couper / rétablir le tchat d'une personne.
  Mention affichée aux participants : « Les échanges de ce tchat sont conservés et accessibles à l'administration. »
- **Fin du code PIN** : chaque ingénieur se connecte avec son propre compte. Un compte ingénieur non lié à un nom
  affiche un message et ne voit aucun dossier. Les champs PIN ont disparu des Paramètres.
- **Réservé à l'admin (et aux Responsables)** : page Export ; dans Paramètres, Comptes, Listes déroulantes,
  Journal d'audit, Sauvegardes, Données.
- **Comptes** : « Générer les comptes ingénieurs » (ceux qui n'ont pas encore de compte) séparé de « Générer Qualité /
  Responsable » ; **Désactiver / Réactiver** n'importe quel compte ; carte **Mon mot de passe** pour l'admin.

## Version 3.13 — rapport qualité, dossiers par agent, comptes personnels

**Migrations à exécuter (Supabase → SQL Editor → Run), dans l'ordre :** `migration_workflow_v17.sql` puis
`migration_workflow_v18.sql` (et V11 à V16 si elles n'ont pas encore été passées).

- **Tableau de bord → onglet « Rapport qualité »** : même présentation que le rapport PDF mensuel (en-tête, méthodologie,
  par opération : indicateurs clés, détail par ingénieur avec une colonne par cause, classement coloré, Pareto).
  Période = date de production (un mois ou dates libres) ; seuls les dossiers audités comptent ; un dossier de
  modification compte pour l'ingénieur de modif ; le taux moyen simple exclut les ingénieurs sous le minimum de dossiers.
  En choisissant un ingénieur : détail par opération comparé à l'équipe, son Pareto et la liste de ses dossiers.
  Boutons **Excel** et **Imprimer / PDF**.
- **Vue d'ensemble → « Dossiers par agent »** : choisir un agent pour voir tous ses dossiers (statut, retours, audité par), avec export.
- **Paramètres → Config SLA** : seuils de la grille (10 / 30 / 50 %), minimum de dossiers, « Rédigé par » et « Diffusion ».
  Les colonnes de causes = la liste « Causes de retour interne ».
- **Paramètres → Comptes** : « Générer les comptes » crée un compte par ingénieur + 4 Qualité + 2 Responsable (nombres
  modifiables), avec identifiants et mots de passe générés, modifiables avant validation, puis téléchargés en Excel.
  Les mots de passe restent consultables (œil) par l'admin, export / import Excel, bouton « Renommer ».
  Responsable = mêmes droits que l'admin. Un ingénieur avec son compte arrive directement sur ses dossiers, sans PIN
  (le compte partagé + PIN fonctionne toujours).
  ⚠️ Nécessite `SUPABASE_SERVICE_ROLE_KEY` = clé **service_role** dans Vercel.

## Version 3.12 — la feuille Production s'importe telle quelle

**À faire une fois :** Supabase → SQL Editor → exécuter `supabase/migration_workflow_v16.sql`, puis `notify pgrst, 'reload schema';`
(la V15 n'est plus nécessaire pour l'import).

- **Lecture** : ligne d'entête trouvée automatiquement (titres de groupe au-dessus, colonnes vides acceptées) ;
  intitulés « Nom de l'opération », « Cause de retour interne / client », « Date retour client », « Date nouvelle modification ».
- **Fiches abrégées** : « 174 » ou « TH-174 » → BAR-TH-174.
- **Noms** : une seule orthographe par personne pour Ingénieur / Ingénieur de modif / Validé par
  (majuscules ignorées, une lettre d'écart rapprochée : « mariem nechi » → Meriem Nechi) ; nouveaux noms mis en forme.
- **Service qualité** : les nouveaux noms « Validé par » sont cochés (membres actifs) ; décocher ceux qui ne font pas partie
  de la qualité (enregistrés désactivés). « Autre » est désactivé d'office.
- **Causes de retour** absentes : ajoutées à la liste (interne / client).
- **Date de modification** (nouveau champ) et **Date retour client** : reprises du fichier, modifiables, exportées.
- **« Modif n/N »** : un même dossier modifié plusieurs fois (une ligne par modification) est repéré dans Saisie et Qualité.

## Version 3.11 — import de la production (dossiers déjà traités)

**À faire une fois :** Supabase → SQL Editor → exécuter `supabase/migration_workflow_v15.sql`, puis `notify pgrst, 'reload schema';`.

- **Import** : choix de l'onglet (« Production » par défaut s'il existe) et du type :
  « À traiter » (file d'attente, ou assigné à l'ingénieur du fichier) ou « Déjà traités (production) ».
- **Production** : reprend Statut / État (Audité, En cours, À contrôler, Retour interne / client / qualité, En pause, Annulé…),
  Ingénieur, Ingénieur de modif, Retour interne + cause, Retour client + cause, Validé par, date de vérification.
  Statut vide → Audité. Ingénieur ou « Validé par » vide → « Autre » (à corriger ensuite).
- **Listes** : les ingénieurs et les noms « Validé par » absents sont ajoutés automatiquement (Ingénieurs / Service qualité),
  sans doublon de majuscules ou d'accents.
- **Ingénieur de modif** : modifiable dans « Modifier les informations », affiché sous l'ingénieur, exporté.

## Version 3.10 — listes et statuts modifiables, filtre date dans Saisie

**À faire une fois :** Supabase → SQL Editor → exécuter `supabase/migration_workflow_v14.sql`, puis `notify pgrst, 'reload schema';`.

- **Listes déroulantes** : ajout / désactivation / réactivation / **suppression** passent par une fonction de la base
  (`fn_parametre_liste`) qui contrôle le rôle — plus de blocage silencieux. Une valeur utilisée par des dossiers
  ne se supprime pas (message) : la désactiver.
- **Statuts** : on peut ajouter des statuts (servent à « Mettre de côté » dans Qualité, tuile dédiée) et les supprimer ;
  les statuts du circuit restent fixes (renommables, couleur modifiable).
- **Saisie** : filtre Date (Tout, Aujourd'hui, Un jour, Un mois) sur les deux tableaux.

## Version 3.9 — suppression fiable, filtres façon Excel, import tolérant

**À faire une fois :** Supabase → SQL Editor → exécuter `supabase/migration_workflow_v13.sql`, puis `notify pgrst, 'reload schema';`.

- **Données** (admin) : la suppression passe par une fonction de la base (plus besoin de la clé service_role).
- **Comptes / purge** : si la variable Vercel `SUPABASE_SERVICE_ROLE_KEY` n'est pas la clé « service_role », l'app l'indique clairement.
- **Paramètres** : un ajout ou une désactivation dans les listes s'applique tout de suite partout ; bouton « Réactiver ».
- **Qualité** : statuts en tuiles avec leur nombre, carte Opération / Date / Recherche, bouton « Réinitialiser les filtres ».
- **Saisie** : filtres façon Excel dans les en-têtes Statut, Ingénieur, Fiche (et Fiche de la file d'attente).
- **Import** : les lignes incomplètes sont importées quand même (badge « À compléter ») ; la fiche CEE peut être vide
  (le dossier n'est distribué qu'une fois la fiche renseignée).
- **Connexion** : logo en haut du panneau, au-dessus des montagnes.

## Version 3.8 — équipes clients, comptes Qualité nominatifs, 3 types de retour

**À faire une fois :** Supabase → SQL Editor → exécuter `supabase/migration_workflow_v12.sql`, puis `notify pgrst, 'reload schema';`.
Ensuite, dans Paramètres → Comptes, créer **un compte par personne du service Qualité** (rôle Qualité).

- **Équipes clients** (Paramètres) : les dossiers d'un client qui a une équipe ne vont qu'à ses ingénieurs
  (Auto et « Terminé → suivant ») et attendent dans la file sinon. Sans équipe, rien ne change.
- **Saisie** : bouton « Ingénieurs » (libres / occupés, dossier en cours, à faire, retours) ; titre « File d'attente ».
- **Qualité** : filtre Date (Tout, Aujourd'hui, Jour, Mois) ; filtres « Annulé » et « En pause » ;
  « Mettre de côté » = En pause ou Annuler. Retours : **Retour interne** (pendant la vérification),
  **Retour qualité** (erreur découverte chez le client), **Retour modif client** — affichés comme statut.
- **Comptes** : Admin et Qualité ont chacun leur identifiant + mot de passe (plus de code PIN) ; les ingénieurs gardent
  le compte partagé + PIN. Le service Qualité accède à Paramètres sans Comptes, Journal d'audit, Sauvegardes, Données,
  ni les listes Ingénieurs / Clients / Service qualité (ex-« Validateurs »).
- **Statuts** : la liste « États » quitte les listes déroulantes ; l'onglet Statuts permet de renommer et colorer.
- **Données** (admin) : suppression de tous les dossiers ou des dossiers avant une date, avec sauvegarde automatique avant.

## Version 3.7 — retours typés, filtre par opération, coordonnées complétées par l'ingénieur

**À faire une fois :** Supabase → SQL Editor → exécuter `supabase/migration_workflow_v11.sql`, puis `notify pgrst, 'reload schema';`.

- **Ingénieur** : « Dossiers en retour » (avec Retour interne / Retour client) puis « À faire » ; l'ingénieur peut
  compléter les coordonnées du bénéficiaire de son dossier en cours.
- **Nouveau champ « Responsable »** (personne à contacter) : saisie, modification, import/export Excel.
- **Qualité** : 2ᵉ rangée de filtres par opération (combinable avec le statut) ; « Insérer » retiré de la ligne
  (dépôt via « Traiter ») ; chaque dossier en retour affiche « Retour interne » ou « Retour client ».

## Version 3.6 — Bleu nuit, filtres Qualité, fichiers sur la ligne

Aucun script SQL nouveau (la V10 doit être passée).

- **Barre du haut** : Bleu nuit (#0F2742), logo sur fond blanc ; marges réduites, tableaux plus larges.
- **Libellés** : « Assigné » → « À faire », « Validé » → « Audité », « En cours de vérification » → « En vérification Q ».
- **Qualité** : filtres En file · En production · À contrôler · En vérification Q · Retour · Audité · Annulé / Suspendu.
  Bouton **« Je contrôle »** (le dossier passe en vérification à ton nom ; « Remettre à contrôler » pour le libérer).
  Un dossier renvoyé pour correction apparaît uniquement dans « Retour ». Bouton **Exporter** (Excel, tous les dossiers).
- **Colonne Fichiers** (Qualité et les deux tableaux de Saisie) : Insérer, ⬇ N pour tout télécharger,
  pastille verte = livrable déposé par l'ingénieur. Sans ouvrir le dossier.
- **Saisie** : le 2ᵉ tableau s'appelle « Dossiers en cours ».

## Version 3.5 — Qualité en un tableau, couleurs des statuts, pièces jointes

**À faire une fois :** Supabase → SQL Editor → exécuter `supabase/migration_workflow_v10.sql`, puis `notify pgrst, 'reload schema';`.
Pour la purge automatique, la variable `SUPABASE_SERVICE_ROLE_KEY` doit exister dans Vercel (option : `CRON_SECRET`).

- **Qualité** : un seul tableau, du dossier le plus récent au plus ancien, statut sur chaque ligne,
  pastilles de filtre par statut (avec compteur). « Traiter » ouvre les actions sous la ligne.
- **Couleurs des statuts** : Paramètres → Statuts. La couleur choisie s'applique partout.
- **Pièces jointes** : la Qualité dépose une ou plusieurs pièces sur un dossier (Saisie et Qualité) ;
  l'ingénieur les télécharge depuis son dossier en cours et dépose son livrable (facultatif, versions v1, v2…).
  50 Mo max par fichier. Stockage privé Supabase (bucket `dossiers-fichiers`).
- **Conservation** : les fichiers des dossiers validés ou annulés sont supprimés après 90 jours
  (réglable dans Paramètres → Config SLA, bouton « Purger maintenant »). Purge automatique chaque nuit (`vercel.json`).

## Version 3.4 — file d'attente et attribution automatique

- **Saisie** = 2 tableaux : la **file d'attente** (dossiers non attribués : Auto / Assigner, Importer Excel, Exporter)
  et **tous les autres dossiers** (statut en fin de ligne, recherche). Objectif du jour conservé.
- **Ingénieur** : « Terminé → suivant » envoie au contrôle et donne automatiquement le dossier suivant ;
  « Terminé, je m'arrête » envoie au contrôle sans en prendre un nouveau (pause, fin de journée).
- **Attribution automatique** (Saisie et Qualité) : à l'ingénieur habilité le plus disponible — libre d'abord,
  puis le moins de dossiers en attente, puis le moins de dossiers du jour.
- **Import Excel** : alimente uniquement la file. **Export** de la file au même format (réimportable).

## Version 3.2

- **Import de dossiers** (page Saisie → « Importer un fichier ») : Excel ou CSV, modèle téléchargeable, aperçu
  ligne par ligne avant enregistrement. Colonne « Ingénieur » vide → dossier dans la file (dispatch automatique) ;
  remplie → assigné à cet ingénieur (dispatch manuel).
- **Modification d'un dossier** (Admin / Qualité) : clic sur une ligne dans Saisie → « Modifier les informations »
  (dossier + bénéficiaire : nom/raison sociale, SIRET, adresse, e-mail, téléphone).
- Supprimés : point du matin, page Bénéficiaires, import de la page Export (remplacé par celui de Saisie).

## Version 3.1 — navigation

- **Saisie** est la page d'accueil (Admin/Qualité), avec le **point du matin** en haut.
- **Statistiques** devient l'onglet « Statistiques agents » du **Dashboard** (l'ancienne adresse redirige).
- Menu : Saisie · Qualité · Dashboard · Export · Erreurs · Bénéficiaires · Paramètres.
- Une seule horloge, dans l'en-tête de chaque page. Connexion : grand logo seul.
- Menu du nom (admin) : accès direct à **Paramètres** et **Vue ingénieur** (aperçu de l'écran d'un ingénieur, sans code).

## Version 3 — file de travail, bénéficiaires, bibliothèque des erreurs

**À faire une fois, AVANT de déployer ce code** : Supabase → SQL Editor → coller
`supabase/migration_workflow_v9.sql` → Run. Le script est additif (aucune donnée supprimée).

Ce qui change :
- **Circuit simplifié** : Dans la file → Assigné → En cours → À contrôler → Validé (+ « En attente d'info »).
  Les étapes « Accepter » et « Prendre en charge » disparaissent. Les libellés existants en base sont conservés
  (« Encours », « Audité »…), seul l'affichage change.
- **File commune** : la Qualité crée les dossiers dans la file (ou les assigne à la main). L'ingénieur clique
  « Prendre le suivant » : ses retours d'abord, puis ses dossiers assignés, puis la file de ses fiches habilitées
  (prioritaires puis plus anciens). **Un seul dossier en cours à la fois.** Attribution atomique côté base
  (`fn_prendre_suivant`) : deux ingénieurs ne peuvent jamais obtenir le même dossier.
- **Habilitations** ingénieur × fiche CEE : Paramètres → Habilitations (au départ, tout le monde est habilité partout).
- **Fiche bénéficiaire** sur chaque dossier : nom / raison sociale, SIRET (optionnel, clé vérifiée), adresse,
  e-mail, téléphone. Alerte doublon si une adresse très proche existe déjà sur la même fiche CEE.
- **Retours détaillés** (table `dossier_retours`) : un enregistrement par retour, avec cause et remarque.
  Les statistiques comptent chaque retour, et la productivité ne compte que les dossiers validés.
- **Bibliothèque des erreurs** (page « Erreurs », tous les rôles) + rappel des 3 erreurs fréquentes de la fiche
  sur la carte du dossier en cours de l'ingénieur.
- **Point du matin** en haut du tableau de bord.
- **Page Bénéficiaires** (admin uniquement) : remplace la page Rapport (PDF supprimé). Regroupement automatique par
  SIRET / téléphone / e-mail, fusion ou séparation manuelle, export Excel.
- « Annuler » retire aussi l'événement de l'historique ; « Mettre de côté » (suspendu, pause, annulé) exige un motif.

## Refonte graphique (v2)

- **Design system unique** : couleurs, boutons, champs, tableaux, badges définis une seule fois (`tailwind.config.js` + `app/globals.css`).
- **Référentiel unique des états et événements** (`lib/constants.js` → `ETATS`, `EVENEMENTS`) : un même statut a la même couleur et le même libellé sur toutes les pages.
- **Composants partagés** dans `components/ui/` : icônes, badge de statut, fenêtre modale, en-tête de page, avatar, bandeau « Annuler », écrans de chargement.
- **Logo recadré** (`public/logo-hillsolution-h.png`) + favicon (`public/icon.png`).
- Corrections : logo cassé sur l'écran de connexion (middleware), perte de focus du champ commentaire (Mes dossiers), objectifs du jour qui ne s'affichaient pas à l'ouverture, dossiers « pas encore acceptés » listés comme traités.

## 1. Créer le projet Supabase

1. Va sur [supabase.com](https://supabase.com) → New Project.
2. Une fois créé, ouvre **SQL Editor** → colle le contenu de `supabase/schema.sql` → Run.
   Cela crée toutes les tables (dossiers, paramètres, objectifs, commentaires, journal d'audit, sauvegardes), les règles de sécurité (RLS) par rôle, et les données de référence de départ (états, opérations, causes de retour...).
3. Va dans **Authentication → Users** → crée un compte pour chaque utilisateur (email + mot de passe).
4. Va dans **Table editor → profiles** → ajoute une ligne par utilisateur créé :
   - `id` = l'UUID de l'utilisateur (visible dans Authentication → Users)
   - `nom_complet` = son nom
   - `role` = `admin`, `ingenieur` ou `qualite`
   - `ingenieur_ref` = pour un rôle `ingenieur`, le nom exact utilisé dans la liste "Ingénieurs" des Paramètres (ex: "fatma") — sert à filtrer ce qu'il voit.
5. (Optionnel) Dans **Database → Cron Jobs**, active la sauvegarde automatique hebdomadaire :
   ```sql
   select cron.schedule('backup_hebdo', '0 3 * * 1', 'select fn_backup_hebdomadaire();');
   ```
6. Récupère tes clés dans **Project Settings → API** : `Project URL` et `anon public key`.

## 2. Configurer l'app

Copie `.env.local.example` en `.env.local` et remplis avec tes clés Supabase.

## 3. Déploiement (même méthode que ton CRM)

1. Crée un nouveau repo GitHub (ex: `isobat-qualite-app`).
2. Uploade tous les fichiers de ce zip via l'interface web GitHub ("Add file → Upload files") — attention à bien recréer les sous-dossiers `app/`, `components/`, `lib/`, `supabase/`.
3. Sur [vercel.com](https://vercel.com) → New Project → importe le repo.
4. Dans les paramètres du projet Vercel → **Environment Variables**, ajoute les 2 variables du `.env.local`.
5. Deploy.

⚠️ Comme pour ton CRM : après chaque mise à jour de fichiers sur GitHub, vide le cache du navigateur / attends la fin du build Vercel avant de tester (délai possible de propagation cache).

## 3bis. Mise à jour vers le cycle en 3 étapes (si l'app tournait déjà)

Si ton projet Supabase a déjà le schéma initial, exécute en plus **`supabase/migration_workflow_v2.sql`**
dans SQL Editor (Run) — sans danger, n'écrase aucune donnée. Sur un projet neuf, `schema.sql` suffit,
il contient déjà tout.

Ce script ajoute :
- Le suivi des 3 étapes : **Saisie/Dispatching** → **Vérification qualité** → **Retours post-audit**
- Deux nouvelles pages : `/verification` (file d'attente qualité) et `/retours` (dossiers déjà audités
  qui reviennent — faute interne découverte après coup ou modification demandée par le client)
- Un historique complet par dossier (`dossier_evenements`) — frise chronologique visible dans Saisie
- Un seuil d'alerte SLA configurable (Paramètres → Config SLA), par défaut 1h entre assignation et
  1ère vérification
- Le score Qualité ne pénalise plus que les fautes internes imputables — une modification demandée
  par le client n'impacte plus le score de l'ingénieur

## 3ter. Cycle enrichi (soumission + prise en charge + compte partagé ingénieurs)

Si tu as déjà exécuté `migration_workflow_v2.sql`, exécute maintenant **`supabase/migration_workflow_v3.sql`**
dans SQL Editor (Run) — sans danger, additif uniquement. Sur un projet neuf, `schema.sql` suffit.

Ce script ajoute :
- **`date_soumission`** : horodatage du moment où l'ingénieur clique "Envoyer pour vérification"
  (le SLA se mesure depuis ce moment-là, pas depuis l'assignation initiale)
- **`pris_en_charge_par`** / **`date_prise_en_charge`** : la Qualité "prend en charge" un dossier
  avant de le traiter, pour éviter que deux personnes le traitent en même temps
- **Deux nouveaux états** : `En attente de vérification` et `En cours de vérification`
- **PIN par ingénieur** (`parametres_ingenieurs.pin`) : les ingénieurs partagent un seul compte de
  connexion, puis choisissent leur nom + code personnel à 4 chiffres pour accéder à leur espace
  "Mes dossiers" — à définir dans Paramètres → Ingénieurs (modifiable à tout moment par l'Admin,
  utile en cas d'oubli)

### Nouvelles pages
- **`/mes-dossiers`** (rôle Ingénieur) : écran "Qui es-tu ?" (nom + PIN) puis 2 tableaux — "À traiter
  aujourd'hui" (avec cause + commentaires des retours affichés directement) et "Tous mes dossiers
  traités". Remplace l'accès au Dashboard pour ce rôle.
- **`/qualite`** (Admin/Qualité) : remplace les anciennes pages Vérification + Retours, fusionnées en
  une seule liste filtrable par statut, avec actions contextuelles (Prendre en charge / Valider /
  Retour interne / Retour client selon l'état du dossier).

### Dashboard (Admin/Qualité uniquement désormais)
Ajout de deux widgets "Charge actuelle" détaillés par nom de dossier + opération (un pour les
ingénieurs, un pour la Qualité), et distinction claire entre les 2 nouveaux statuts intermédiaires.

## 3quater. Connexion par nom d'utilisateur (pas d'email visible) + comptes partagés Admin/Qualité

Exécute **`supabase/migration_workflow_v5.sql`** puis **`supabase/migration_workflow_v6.sql`** (dans cet ordre) dans SQL Editor.

**Comment créer les comptes maintenant** : dans Supabase → Authentication → Users, crée toujours un email technique, mais choisis un format cohérent avec un nom d'utilisateur simple devant :
- `ingenieurs@hillsolution.local` → la personne tape juste `ingenieurs` à l'écran de connexion
- `qualite@hillsolution.local` → tape `qualite`
- `admin@hillsolution.local` → tape `admin`

L'app ajoute automatiquement `@hillsolution.local` avant d'envoyer la requête à Supabase — personne ne voit jamais d'email à l'écran.

**Comptes partagés + nom + PIN (6 chiffres)** : comme pour les ingénieurs, Admin et Qualité utilisent maintenant un compte de connexion partagé, puis choisissent leur nom + code PIN (liste "Validateurs" dans Paramètres, avec le champ PIN à côté de chaque nom) sur toutes les pages sauf Paramètres (qui reste protégée par rôle uniquement, sans sélection de nom).

## 4. Fonctionnalités incluses

| Page | Contenu |
|---|---|
| **Dashboard** | KPI cards filtrables, alertes qualité (dossiers bloqués, dossiers à risque), tâches du jour, top causes de retour |
| **Saisie** | Formulaire de saisie quotidienne avec détection de doublon en direct, validation obligatoire ("Audité" → "Validé par" requis), fil de commentaires par dossier |
| **Statistiques** | Score Qualité/Productivité/Global par ingénieur (mêmes formules que l'Excel), classement, délai moyen de traitement, dossiers à risque |
| **Export** | Export Excel filtré, import en masse depuis un fichier Excel |
| **Rapport** | Génération PDF automatique (KPIs + scores + top causes) en un clic |
| **Paramètres** (Admin) | Gestion des listes déroulantes, objectifs par ingénieur, journal d'audit, sauvegardes manuelles/automatiques |

## 5. Rôles

- **Admin** : accès total + Paramètres
- **Qualité** : Dashboard, Saisie, Statistiques, Export, Rapport (pas Paramètres)
- **Ingénieur** : Dashboard (ses dossiers), Saisie (ses dossiers uniquement, `ingenieur` pré-rempli)

## 6. Points volontairement laissés simples pour V1

- **Alertes email** : la vue `v_alertes_encours_vieux` existe côté base ; brancher un envoi d'email (ex: via Resend + Supabase Edge Function) est une itération suivante.
- **Objectifs** : gardés en valeur fixe unique par ingénieur (comme l'Excel), pas mensualisés — comme demandé.
- **Retour dossier** : un seul retour interne / un seul retour client par dossier (comme l'Excel), pas d'historique multi-retours.

Dis-moi ce qui doit être ajusté après le premier test !
