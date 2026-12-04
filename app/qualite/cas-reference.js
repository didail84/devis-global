/*
 * Devis Global — cas de référence du contrôle qualité
 * ------------------------------------------------------------------
 *  A. Valeurs recopiées à la main (taux de TVA, montants en lettres, distances connues).
 *  B. Double calcul : un devis complet refait ici ligne par ligne, à la main, sans le moteur.
 *  C. Cohérence : sur 200 devis tirés au hasard, les totaux se recoupent toujours.
 *  D. Devis réels de Didier (dans cas-reels.js, à compléter).
 */
(function () {
  'use strict';
  var Q = window.Qualite, C = window.DG_CALC;
  if (!Q || !C) return;

  Q.config({
    logiciel: 'Devis Global',
    version: (window.QUALITE_JOURNAL && window.QUALITE_JOURNAL[0] && window.QUALITE_JOURNAL[0].version) || '1.0.0',
    depot: 'didail84/devis-global',
    couleur: '#1F7A52',
    sources: [
      {nom: 'Taux de TVA (20 %, 10 %, 5,5 %)', type: 'verifie', origine: 'Code général des impôts, art. 278 à 279-0 bis — service-public.fr', verifieLe: '2026-12-04', revoirApres: 365},
      {nom: 'Mentions obligatoires d’un devis', type: 'source', origine: 'Arrêté du 24 janvier 2017 (travaux de dépannage, réparation, entretien) — rappel dans Réglages', verifieLe: '2026-12-04', revoirApres: 365},
      {nom: 'Prix d’achat des fournitures', type: 'a-confirmer', origine: 'Saisis par Didier dans « Articles et prix » (relevés fournisseurs)', verifieLe: '2026-12-04', revoirApres: 90},
      {nom: 'Coordonnées des chantiers et fournisseurs', type: 'source', origine: 'Base Adresse Nationale (api-adresse.data.gouv.fr) ou saisie manuelle', verifieLe: '2026-12-04', revoirApres: 365}
    ],
    journal: window.QUALITE_JOURNAL || [],
    exempleErreur: 'Ex. : devis du bassin de Gordes, le total TTC ne correspond pas à HT + TVA…'
  });

  /* ================= A. VALEURS RECOPIÉES À LA MAIN ================= */
  Q.cas('Taux de TVA proposés', function (t) {
    [5.5, 10, 20].forEach(function (x) { t.vrai(C.TVA.indexOf(x) >= 0, 'taux ' + x + ' % absent'); });
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('Montants en lettres', function (t) {
    t.egal(C.euros(21), 'vingt-et-un euros');
    t.egal(C.euros(71), 'soixante-et-onze euros');
    t.egal(C.euros(80), 'quatre-vingts euros');
    t.egal(C.euros(200), 'deux-cents euros');
    t.egal(C.euros(1980), 'mille-neuf-cent-quatre-vingts euros');
    t.egal(C.euros(80000), 'quatre-vingt-mille euros');
    t.egal(C.euros(96500.5), 'quatre-vingt-seize-mille-cinq-cents euros et cinquante centimes');
    t.egal(C.euros(13721.08), 'treize-mille-sept-cent-vingt-et-un euros et huit centimes');
    t.egal(C.euros(2000000), 'deux-millions d’euros');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('Distances à vol d’oiseau', function (t) {
    /* Paris–Marseille ≈ 661 km, Paris–Lyon ≈ 392 km (distances orthodromiques publiées) */
    t.proche(C.distanceKm({lat: 48.8566, lon: 2.3522}, {lat: 43.2965, lon: 5.3698}), 661, 0.01, 'Paris–Marseille');
    t.proche(C.distanceKm({lat: 48.8566, lon: 2.3522}, {lat: 45.7640, lon: 4.8357}), 392, 0.01, 'Paris–Lyon');
    t.egal(C.distanceKm({lat: 1, lon: 1}, {lat: null}), null, 'coordonnées manquantes');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('Coefficient et taux de marge', function (t) {
    t.proche(C.coefVersMarge(1.35), 25.93, 0.001, 'coef 1,35 → marge %');
    t.proche(C.margeVersCoef(30), 1.4286, 0.0001, 'marge 30 % → coef');
    t.proche(C.coefVersMarge(C.margeVersCoef(22)), 22, 0.001, 'aller-retour');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('Numérotation des devis', function (t) {
    t.egal(C.prochainNumero(['D-2026-001', 'D-2026-007', 'D-2025-050'], 2026), 'D-2026-008');
    t.egal(C.prochainNumero([], 2027), 'D-2027-001');
  }, {groupe: 'A. Valeurs de référence'});

  /* ================= B. DOUBLE CALCUL ================= */
  /* Bassin d'agrément — calcul fait à la main :
     Bâche EPDM 120 m² × 9,80 € × 1,10 (chute) = 1 293,60 ; MO 120 × 0,05 h × 45 € = 270,00 ; revient 1 563,60 ;
       × 1,35 = 2 110,86 → PU 17,59 → total 2 110,80
     Géotextile 240 m² × 1,15 × 1,05 = 289,80 ; MO 216,00 ; revient 505,80 ; × 1,35 = 682,83 → PU 2,85 → 684,00
     Pompe : PU imposé 890,00 ; revient 520 + 3 h × 45 = 655,00
     Plantes (TVA 10 %) 30 × 4,20 = 126,00 ; MO 30 × 0,25 × 45 = 337,50 ; revient 463,50 ; × 1,35 = 625,725 → PU 20,86 → 625,80
     HT 4 310,60 ; TVA 20 % sur 3 684,80 = 736,96 ; TVA 10 % sur 625,80 = 62,58 ; TTC 5 110,14
     Revient 3 187,90 ; marge 1 122,70 (26,0 %) ; heures 21,3 */
  window.DG_DEVIS_EXEMPLE = function () {
    return {
      nom: 'Bassin d’agrément (exemple)',
      reglages: {tauxHoraire: 45, coef: 1.35, fraisPct: 0, remisePct: 0, tvaDefaut: 20},
      lignes: [
        {lot: 'Étanchéité', designation: 'Bâche EPDM 1,02 mm', unite: 'm²', qte: 120, achat: 9.80, chute: 10, heures: 0.05},
        {lot: 'Étanchéité', designation: 'Géotextile 300 g/m²', unite: 'm²', qte: 240, achat: 1.15, chute: 5, heures: 0.02},
        {lot: 'Filtration', designation: 'Pompe de filtration', unite: 'u', qte: 1, achat: 520, heures: 3, pv: 890},
        {lot: 'Plantations', designation: 'Plantes aquatiques (godets)', unite: 'u', qte: 30, achat: 4.20, heures: 0.25, tva: 10}
      ]
    };
  };
  Q.cas('Devis bassin recalculé à la main', function (t) {
    var r = C.devis(window.DG_DEVIS_EXEMPLE());
    var pu = r.lignes.map(function (l) { return l.calc.puHT; });
    t.egal(pu, [17.59, 2.85, 890, 20.86], 'prix unitaires HT');
    t.egal(r.brutHT, 4310.60, 'total HT');
    t.egal(r.tvas.map(function (x) { return [x.taux, x.base, x.montant]; }), [[10, 625.80, 62.58], [20, 3684.80, 736.96]], 'TVA par taux');
    t.egal(r.ttc, 5110.14, 'TTC');
    t.egal(r.revient, 3187.90, 'coût de revient');
    t.egal(r.marge, 1122.70, 'marge');
    t.egal(r.tauxMarge, 26.0, 'taux de marge');
    t.egal(r.heures, 21.3, 'heures');
    t.egal(r.lots.map(function (l) { return [l.nom, l.ht]; }), [['Étanchéité', 2794.80], ['Filtration', 890], ['Plantations', 625.80]], 'sous-totaux par lot');
  }, {groupe: 'B. Double calcul'});

  Q.cas('Remise de 5 % répartie sur les taux de TVA', function (t) {
    var d = window.DG_DEVIS_EXEMPLE(); d.reglages.remisePct = 5;
    var r = C.devis(d);
    /* à la main : remise 215,53 ; net 4 095,07 ; bases 3 500,56 (20 %) + 594,51 (10 %) ; TVA 700,11 + 59,45 ; TTC 4 854,63 */
    t.egal([r.remise, r.netHT], [215.53, 4095.07], 'remise et net HT');
    t.egal(r.tvas.map(function (x) { return [x.base, x.montant]; }), [[594.51, 59.45], [3500.56, 700.11]], 'bases et TVA');
    t.egal(r.ttc, 4854.63, 'TTC');
  }, {groupe: 'B. Double calcul'});

  Q.cas('Prix lissé avec hausse prévue', function (t) {
    /* à la main : relevés 10 € (il y a 1 mois, poids 12) et 9 € (il y a 6 mois, poids 6) ; le relevé de 23 mois est ignoré.
       Moyenne (12×10 + 6×9) / 18 = 9,6667 ; chantier dans 182 jours avec +3 %/an : × 1,03^(182/365,25) = 9,81 */
    var r = C.prixLisse([{date: '2026-11-01', prix: 10}, {date: '2026-06-01', prix: 9}, {date: '2025-01-01', prix: 8}],
      {aujourdhui: '2026-12-01', hausseAnnuelle: 3, dateChantier: '2027-06-01'});
    t.proche(r.base, 9.6667, 0.0001, 'moyenne pondérée');
    t.egal(r.prix, 9.81, 'prix projeté');
    t.egal(r.recents, 2, 'relevés de moins de 12 mois');
    t.egal(C.prixLisse([{date: '2023-01-01', prix: 7}], {aujourdhui: '2026-12-01'}).prix, 7, 'seulement un vieux relevé');
    t.egal(C.prixLisse([], {}), null, 'aucun relevé');
  }, {groupe: 'B. Double calcul'});

  Q.cas('Rentabilité devis / réel', function (t) {
    /* à la main : coût réel 2 650 + 26 h × 45 + 120 = 3 940,00 ; marge 4 310,60 − 3 940 = 370,60 (8,6 %) ; dépassement 752,10 */
    var r = C.rentabilite(window.DG_DEVIS_EXEMPLE(), {achats: 2650, heures: 26, autres: 120});
    t.egal([r.reel.cout, r.reel.marge, r.reel.taux, r.ecart.cout, r.ecart.heures], [3940, 370.6, 8.6, 752.1, 4.7]);
  }, {groupe: 'B. Double calcul'});

  Q.cas('Fournisseur le moins cher transport compris', function (t) {
    var chantier = {lat: 43.8764, lon: 5.3964}; /* Apt */
    var fs = [
      {id: 'loin', nom: 'Loin mais pas cher', lat: 43.2965, lon: 5.3698, categories: ['bâche']},   /* Marseille ≈ 64 km */
      {id: 'pres', nom: 'Proche', lat: 43.9493, lon: 4.8055, categories: ['bâche']},               /* Avignon ≈ 48 km */
      {id: 'autre', nom: 'Autre catégorie', lat: 43.88, lon: 5.40, categories: ['bois']}
    ];
    var r = C.choisirFournisseurs(fs, 'bâche', chantier, {euroParKm: 0.6, prixParFournisseur: {loin: 1000, pres: 1030}});
    t.egal(r.length, 2, 'catégorie filtrée');
    /* Marseille : 1000 + 64,5 × 2 × 0,6 ≈ 1077 ; Avignon : 1030 + 48,1 × 2 × 0,6 ≈ 1088 → Marseille gagne de peu */
    t.egal(r[0].fournisseur.id, 'loin', 'le moins cher rendu chantier');
    t.entre(r[0].distance, 63, 66, 'distance Apt–Marseille');
    t.entre(r[1].distance, 46, 50, 'distance Apt–Avignon');
  }, {groupe: 'B. Double calcul'});

  Q.cas('Import d’un fichier Excel (CSV français)', function (t) {
    var csv = '﻿Désignation;Unité;Quantité;Prix achat;TVA;Lot\r\n"Gabion 2×1×1 ""galva""";u;12;48,50;20 %;Soutènement\r\nGalets 80/120;t;14,5;32;;Soutènement\r\n;;;;;\r\n';
    var l = C.importer(csv, 'gabions.csv');
    t.egal(l.length, 2, 'lignes lues');
    t.egal([l[0].designation, l[0].qte, l[0].achat, l[0].tva, l[0].lot], ['Gabion 2×1×1 "galva"', 12, 48.5, 20, 'Soutènement']);
    t.egal([l[1].qte, l[1].tva], [14.5, null], 'virgule décimale et TVA par défaut');
    var j = C.importer(JSON.stringify({format: 'didail-lot', source: 'PhytoQuant', titre: 'Filtre vertical', lignes: [{designation: 'Gravier 2/6', unite: 't', qte: 18, achat: 41}]}));
    t.egal([j[0].lot, j[0].source, j[0].qte], ['Filtre vertical', 'PhytoQuant', 18], 'lot venant d’un autre logiciel');
  }, {groupe: 'B. Double calcul'});

  /* ================= C. COHÉRENCE ================= */
  window.DG_ANOMALIES = function (r) {
    var pb = [];
    if (Math.abs(C.arr(r.netHT + r.tva) - r.ttc) > 0.005) pb.push('TTC ≠ HT + TVA');
    if (Math.abs(C.arr(r.lots.reduce(function (s, l) { return s + l.ht; }, 0)) - r.brutHT) > 0.005) pb.push('somme des lots ≠ total HT');
    if (Math.abs(C.arr(r.tvas.reduce(function (s, x) { return s + x.base; }, 0)) - r.netHT) > 0.005 && r.tvas.length) pb.push('bases de TVA ≠ net HT');
    if (Math.abs(C.arr(r.netHT - r.revient) - r.marge) > 0.005) pb.push('marge ≠ HT − revient');
    if (r.ttc < 0 || r.netHT < 0) pb.push('montant négatif');
    r.lignes.forEach(function (l) { if (!isFinite(l.calc.totalHT)) pb.push('ligne « ' + l.designation + ' » incalculable'); });
    return pb;
  };
  Q.cas('200 devis au hasard : totaux toujours cohérents', function (t) {
    var graine = 7; function h() { graine = (graine * 16807) % 2147483647; return graine / 2147483647; }
    for (var i = 0; i < 200; i++) {
      var n = 1 + Math.floor(h() * 25), lignes = [];
      for (var k = 0; k < n; k++) lignes.push({lot: 'Lot ' + Math.floor(h() * 4), designation: 'Article ' + k, qte: Math.round(h() * 500 * 100) / 100,
        achat: Math.round(h() * 300 * 100) / 100, chute: Math.floor(h() * 15), heures: Math.round(h() * 2 * 100) / 100,
        tva: [5.5, 10, 20][Math.floor(h() * 3)], pv: h() < 0.15 ? Math.round(h() * 900 * 100) / 100 : null});
      var r = C.devis({lignes: lignes, reglages: {tauxHoraire: 30 + Math.floor(h() * 30), coef: 1 + h(), fraisPct: Math.floor(h() * 10), remisePct: Math.floor(h() * 12)}});
      var pb = window.DG_ANOMALIES(r);
      if (pb.length) t.vrai(false, 'devis n° ' + i + ' : ' + pb.join(' ; '));
      t.vrai(true);
    }
  }, {groupe: 'C. Cohérence'});

  Q.cas('Devis vide ou incomplet sans erreur', function (t) {
    var r = C.devis({lignes: []});
    t.egal([r.brutHT, r.ttc, r.tauxMarge], [0, 0, 0]);
    var r2 = C.devis({lignes: [{designation: 'Sans rien'}]});
    t.egal(r2.ttc, 0, 'ligne vide');
    t.egal(C.num('1 234,50 €'), 1234.5, 'nombre écrit à la française');
  }, {groupe: 'C. Cohérence'});

  /* ================= D. DEVIS RÉELS ================= */
  (window.DG_CAS_REELS || []).forEach(function (c) {
    Q.cas('Devis réel — ' + c.nom, function (t) {
      var r = C.devis(c.devis);
      t.vrai(window.DG_ANOMALIES(r).length === 0, window.DG_ANOMALIES(r).join(' ; '));
      if (c.attendu.ht != null) t.proche(r.netHT, c.attendu.ht, c.tolerance || 0.005, 'total HT');
      if (c.attendu.ttc != null) t.proche(r.ttc, c.attendu.ttc, c.tolerance || 0.005, 'total TTC');
    }, {groupe: 'D. Devis réels'});
  });
})();
