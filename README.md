# Devis Global

> **Regroupé dans [Roseau Gestion](https://github.com/didail84/gestion-affaires) depuis le 4 décembre 2026.** Les fonctions propres à Devis Global (fournisseurs les plus proches du chantier, prix lissés projetés avec la hausse prévue, comparaison des variantes, prix des lots importés) sont maintenant dans Roseau Gestion 1.4.0. Ce dépôt reste en lecture pour l'historique ; il n'y aura plus de nouvelle version.

Logiciel gratuit de la **suite Chantier** pour faire des **devis multi-activités** (phyto-épuration, bassins, bois, gabions, terrassement…) à l'en-tête de la **Compagnie des Forestiers**.

- **Devis par lots**, saisis à la main, choisis dans vos articles, ou **importés** depuis les autres logiciels (fichier `didail-lot`) ou depuis Excel.
- **Calcul complet** : coût de revient (fournitures + chute + main-d'œuvre + frais), coefficient ou prix imposé, remise, TVA 5,5 / 10 / 20 %, acompte, montant en lettres.
- **Variantes A, B, C** comparées, avec marge et coût de revient.
- **Fournisseurs** par catégorie : le plus proche du chantier, ou le moins cher transport compris.
- **Prix lissés** : moyenne des relevés de prix des 12 derniers mois, avec la hausse prévue jusqu'à la date des travaux.
- **Fournitures connues** : tout ce qui a déjà été acheté ou utilisé au moins une fois.
- **Suivi** brouillon → envoyé → accepté / refusé, relance automatique, puis **rentabilité** : devis comparé au réel.
- **PDF** pro et **Excel**. Tout le **socle 2.0** : sauvegardes automatiques, Ctrl+Z, recherche Ctrl+K, assistant IA, profils, code de verrouillage, mode démo…
- **Vos devis restent sur votre ordinateur** : pas de compte, pas d'abonnement.

## Installer

Dans **[Releases](https://github.com/didail84/devis-global/releases/latest)**, téléchargez dans *Assets* :

| Ordinateur | Fichier |
|---|---|
| Windows 10 ou 11 | `DevisGlobal-x.y.z-win-x64.exe` |
| Mac Intel (macOS 12 Monterey ou plus récent) | `DevisGlobal-x.y.z-mac-x64.dmg` |
| Mac Apple Silicon | `DevisGlobal-x.y.z-mac-arm64.dmg` |

**Windows** : double-clic sur le `.exe` ; si « Windows a protégé votre ordinateur » → *Informations complémentaires* → *Exécuter quand même*.
**Mac** : glisser *Devis Global* dans *Applications* ; la première fois, clic droit → *Ouvrir*. Si « endommagée » : `xattr -cr "/Applications/Devis Global.app"` dans le Terminal.

## Premiers réglages

1. **Réglages du devis** : raison sociale, adresse, SIRET, logo, taux horaire, coefficient, TVA par défaut, hausse prévue des prix.
2. **Fournisseurs** et **Articles et prix** (ou « Charger un exemple » au premier lancement pour découvrir).
3. Facultatif : clé Gemini pour l'assistant (Réglages communs › Assistant IA).

Les données sont dans le logiciel, avec une sauvegarde automatique dans `Documents/Didail/Sauvegardes/Devis_Global`.

## Pour les développeurs

`npm ci`, `npm start`, `npm test` (banc d'essai : un seul cas faux bloque la version). Voir `CAHIER.md`.
