# Devis Global — fiche projet

Logiciel de la **suite Chantier** (couleur verte). Dépôt : `didail84/devis-global`.
Version **1.0.0** — 4 décembre 2026. Liste validée par Didier le 4 décembre 2026 (« vas-y »).

## Liste validée

1. Devis multi-activités : un seul devis qui reprend des lots venant de Berge & Bois, PhytoQuant, Bassin Métré Pro, Gabion Calepin Pro, Relief3D ou saisis à la main.
2. En-tête Compagnie des Forestiers, export PDF et Excel.
3. Base fournisseurs par catégorie, distance au chantier, proposition du plus proche / du moins cher transport compris.
4. Base de prix lissés, hausse prévisionnelle réglable.
5. Historique des fournitures déjà achetées ou utilisées au moins une fois.
6. Choix du fournisseur par chantier, recherche de fournisseurs proches.
7. Variantes A/B/C avec marge, coût de revient, prix de vente.
8. Suivi du devis (brouillon, envoyé, accepté, refusé) et comparaison devis / réel.
9. Tout le socle 2.0.

## Choix techniques

- Electron 43.7.11 (même version que Berge & Bois), une seule page `app/index.html` qui sert aussi de page Claude.
- Moteur de calcul sans écran : `app/devis/calculs.js` (testable seul). Données : `app/devis/donnees.js`, clés `dg.*` du stockage (suivies par le socle : sauvegardes, Ctrl+Z, mode démo). Écrans : `app/devis/ecrans.js`. PDF : `app/devis/pdf.js` (jsPDF).
- **Calcul d’une ligne** : fournitures = qté × achat × (1 + chute) ; main-d’œuvre = qté × heures/u × taux horaire ; revient = (fournitures + MO) × (1 + frais généraux) ; PU HT = revient × coefficient ÷ qté, arrondi au centime (ou PU imposé) ; total = PU × qté.
- **TVA** par taux (5,5 / 10 / 20 %), remise répartie au prorata ; l’arrondi de répartition va sur la plus grosse base.
- **Prix lissé** : moyenne des relevés des 12 derniers mois pondérée par la récence (poids 12 → 1), projetée à la date des travaux avec la hausse annuelle prévue. Sans relevé récent : dernier prix connu.
- **Fournisseur** : coût rendu chantier = prix + distance à vol d’oiseau × 2 × €/km × voyages.
- **Adresses** : Base Adresse Nationale (api-adresse.data.gouv.fr, gratuite) ou coordonnées collées depuis Google Maps.
- **Échange avec les autres logiciels** : fichier JSON `{"format":"didail-lot","source":"PhytoQuant","titre":"…","lignes":[{"designation","unite","qte","achat" ou "pu","tva","heures"}]}`, ou tableau Excel/CSV (colonnes Désignation, Unité, Quantité, Prix achat ou PU, TVA, Lot, Heures).

## Contrôle qualité

Banc d’essai (`npm test`) : 68 cas du socle + 13 cas de Devis Global (249 contrôles) — valeurs recopiées à la main (TVA, montants en lettres, distances), devis bassin recalculé entièrement à la main, remise répartie, prix lissé, rentabilité, choix du fournisseur, import Excel, 200 devis tirés au hasard. Garde-fou pendant l’utilisation : chaque recalcul vérifie TTC = HT + TVA, somme des lots, bases de TVA, marge.
**À compléter** : 2 ou 3 vrais devis de Didier dans `app/qualite/cas-reels.js`.

## Reste à faire

- Ajouter l’export « didail-lot » dans PhytoQuant, Berge & Bois, Bassin Métré Pro, Gabion Calepin Pro et Relief3D (aujourd’hui : import par Excel/CSV ou saisie).
- Vrais devis de Didier pour le banc d’essai.
- Distances par la route (aujourd’hui à vol d’oiseau).

## Décision

- 2026-12-04 : Devis Global est **regroupé dans Roseau Gestion** (choix de Didier). Plus de nouvelle version ici.

## Historique

- 2026-12-09 — **1.0.1** : série de tests commune (socle 3.1) ; Socle commun mis à jour en 3.0 (Carrefour, réglages communs, liens entre logiciels)
- **1.0.0** (2026-12-04) : première version complète.

## Propriété (2026-12-11)
- Mention « © DIDIER BELTRAN — Toute reproduction et modification du logiciel est interdite. » en bas de la fenêtre (barre d'état) et dans « À propos » — socle 3.2.0 pour les logiciels JavaScript, étiquette permanente de la barre d'état pour les logiciels Python. Licence : tous droits réservés (fichier `LICENSE`, `"license": "UNLICENSED"`), validé par Didier le 11/12/2026.
