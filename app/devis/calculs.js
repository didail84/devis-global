/*
 * Devis Global — moteur de calcul (sans écran, testable seul).
 * ------------------------------------------------------------------
 * Une ligne de devis :
 *   {designation, unite, qte, achat (prix d'achat HT unitaire), chute (%), heures (par unité),
 *    coef (coefficient de vente, facultatif), pv (prix de vente HT unitaire imposé, facultatif),
 *    tva (5.5 | 10 | 20), lot, source, fournisseurId}
 * Un devis : {lignes, lots, reglages:{tauxHoraire, coef, fraisPct, remisePct, tvaDefaut}}
 *
 * Toutes les sommes sont arrondies au centime ligne par ligne, comme sur une facture.
 */
(function (racine) {
  'use strict';
  var C = {};

  C.arr = function (x, d) { var f = Math.pow(10, d == null ? 2 : d); return Math.round((+x + Number.EPSILON) * f) / f; };
  C.num = function (v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    var s = String(v == null ? '' : v).replace(/\s| |€/g, '').replace(',', '.');
    var n = parseFloat(s); return isFinite(n) ? n : 0;
  };
  C.TVA = [0, 5.5, 10, 20];

  /* ---------- Ligne ---------- */
  C.ligne = function (l, reg) {
    reg = reg || {};
    var qte = C.num(l.qte), achat = C.num(l.achat), chute = C.num(l.chute) / 100, h = C.num(l.heures);
    var taux = C.num(l.tauxHoraire != null ? l.tauxHoraire : reg.tauxHoraire);
    var frais = C.num(reg.fraisPct) / 100;
    var fourniture = C.arr(qte * achat * (1 + chute));
    var mo = C.arr(qte * h * taux);
    var revient = C.arr((fourniture + mo) * (1 + frais));
    var coef = C.num(l.coef) || C.num(reg.coef) || 1;
    var puHT = l.pv != null && l.pv !== '' ? C.arr(C.num(l.pv)) : (qte ? C.arr(revient * coef / qte) : 0);
    var totalHT = C.arr(puHT * qte);
    var tva = l.tva != null && l.tva !== '' ? C.num(l.tva) : C.num(reg.tvaDefaut != null ? reg.tvaDefaut : 20);
    return {qte: qte, fourniture: fourniture, mo: mo, heures: C.arr(qte * h, 2), revient: revient, puHT: puHT, totalHT: totalHT,
      tva: tva, marge: C.arr(totalHT - revient), tauxMarge: totalHT ? C.arr((totalHT - revient) / totalHT * 100, 1) : 0};
  };

  /* ---------- Devis complet ---------- */
  C.devis = function (d) {
    var reg = d.reglages || {};
    var lignes = (d.lignes || []).map(function (l) { return Object.assign({}, l, {calc: C.ligne(l, reg)}); });
    var lots = {}, ordre = [];
    lignes.forEach(function (l) {
      var k = l.lot || 'Divers';
      if (!lots[k]) { lots[k] = {nom: k, ht: 0, revient: 0, heures: 0, lignes: 0}; ordre.push(k); }
      lots[k].ht = C.arr(lots[k].ht + l.calc.totalHT); lots[k].revient = C.arr(lots[k].revient + l.calc.revient);
      lots[k].heures = C.arr(lots[k].heures + l.calc.heures); lots[k].lignes++;
    });
    var brutHT = C.arr(lignes.reduce(function (s, l) { return s + l.calc.totalHT; }, 0));
    var remisePct = C.num(reg.remisePct);
    var remise = C.arr(brutHT * remisePct / 100);
    var netHT = C.arr(brutHT - remise);
    /* TVA par taux, la remise répartie au prorata */
    var parTaux = {};
    lignes.forEach(function (l) { var t = String(l.calc.tva); parTaux[t] = C.arr((parTaux[t] || 0) + l.calc.totalHT); });
    var tvas = Object.keys(parTaux).sort(function (a, b) { return +a - +b; }).map(function (t) {
      var base = brutHT ? C.arr(parTaux[t] * (1 - remisePct / 100)) : 0;
      return {taux: +t, base: base, montant: C.arr(base * +t / 100)};
    });
    /* l'arrondi de la répartition est reporté sur la plus grosse base */
    var sommeBases = C.arr(tvas.reduce(function (s, x) { return s + x.base; }, 0));
    if (tvas.length && sommeBases !== netHT) {
      var gros = tvas.reduce(function (a, b) { return b.base > a.base ? b : a; });
      gros.base = C.arr(gros.base + netHT - sommeBases); gros.montant = C.arr(gros.base * gros.taux / 100);
    }
    var tva = C.arr(tvas.reduce(function (s, x) { return s + x.montant; }, 0));
    var revient = C.arr(lignes.reduce(function (s, l) { return s + l.calc.revient; }, 0));
    var heures = C.arr(lignes.reduce(function (s, l) { return s + l.calc.heures; }, 0));
    return {
      lignes: lignes, lots: ordre.map(function (k) { return lots[k]; }),
      brutHT: brutHT, remise: remise, netHT: netHT, tvas: tvas, tva: tva, ttc: C.arr(netHT + tva),
      revient: revient, heures: heures, marge: C.arr(netHT - revient),
      tauxMarge: netHT ? C.arr((netHT - revient) / netHT * 100, 1) : 0,
      coefMoyen: revient ? C.arr(netHT / revient, 3) : 0,
      acompte: C.arr((netHT + tva) * C.num(reg.acomptePct) / 100)
    };
  };

  /* Coefficient ↔ taux de marge (sur prix de vente) */
  C.coefVersMarge = function (coef) { return coef ? C.arr((1 - 1 / coef) * 100, 2) : 0; };
  C.margeVersCoef = function (pct) { return pct < 100 ? C.arr(1 / (1 - pct / 100), 4) : 0; };

  /* ---------- Prix lissés ----------
     historique : [{date:'2025-03-01', prix: 12.4, fournisseurId}]
     → moyenne des 12 derniers mois pondérée par la récence (poids 1 à 12 mois : 12 → 1),
       projetée à la date du chantier avec la hausse annuelle prévue. */
  C.prixLisse = function (historique, opts) {
    opts = opts || {};
    var ref = opts.aujourdhui ? new Date(opts.aujourdhui) : new Date();
    var h = (historique || []).filter(function (x) { return C.num(x.prix) > 0 && x.date; });
    if (!h.length) return null;
    var poids = 0, somme = 0, recents = 0;
    h.forEach(function (x) {
      var mois = (ref - new Date(x.date)) / (30.4375 * 864e5);
      if (mois < 0) mois = 0;
      if (mois <= 12) { var p = 12 - Math.floor(mois); poids += p; somme += p * C.num(x.prix); recents++; }
    });
    var base;
    if (recents) base = somme / poids;
    else { var dernier = h.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; })[0]; base = C.num(dernier.prix); }
    var hausse = C.num(opts.hausseAnnuelle) / 100;
    var cible = opts.dateChantier ? new Date(opts.dateChantier) : ref;
    var annees = Math.max(0, (cible - ref) / (365.25 * 864e5));
    var projete = base * Math.pow(1 + hausse, annees);
    return {base: C.arr(base, 4), prix: C.arr(projete, 2), releves: h.length, recents: recents, annees: C.arr(annees, 2)};
  };

  /* ---------- Distances et fournisseurs ---------- */
  C.distanceKm = function (a, b) {
    if (!a || !b || a.lat == null || b.lat == null) return null;
    var R = 6371.0088, r = Math.PI / 180;
    var dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(x)));
  };
  /* Classe les fournisseurs d'une catégorie pour un chantier.
     Coût comparé = prix + transport (aller-retour × €/km × nombre de voyages). */
  C.choisirFournisseurs = function (fournisseurs, categorie, chantier, opts) {
    opts = opts || {};
    var ekm = C.num(opts.euroParKm != null ? opts.euroParKm : 0.6), voyages = C.num(opts.voyages || 1);
    return (fournisseurs || []).filter(function (f) { return !categorie || (f.categories || []).indexOf(categorie) >= 0; })
      .map(function (f) {
        var d = C.distanceKm(f, chantier);
        var prix = opts.prixParFournisseur ? opts.prixParFournisseur[f.id] : null;
        var transport = d == null ? null : C.arr(d * 2 * ekm * voyages);
        return {fournisseur: f, distance: d == null ? null : C.arr(d, 1), transport: transport, prix: prix == null ? null : prix,
          total: prix != null && transport != null ? C.arr(prix + transport) : null};
      })
      .sort(function (a, b) {
        if (a.total != null && b.total != null) return a.total - b.total;
        if (a.distance != null && b.distance != null) return a.distance - b.distance;
        return a.distance == null ? 1 : -1;
      });
  };

  /* ---------- Rentabilité : devis / réel ---------- */
  C.rentabilite = function (devis, reel) {
    var t = C.devis(devis);
    reel = reel || {};
    var achats = C.num(reel.achats), heures = C.num(reel.heures), taux = C.num(reel.tauxHoraire || (devis.reglages || {}).tauxHoraire);
    var autres = C.num(reel.autres);
    var factureHT = reel.factureHT != null && reel.factureHT !== '' ? C.num(reel.factureHT) : t.netHT;
    var coutReel = C.arr(achats + C.arr(heures * taux) + autres);
    var margeReelle = C.arr(factureHT - coutReel);
    return {
      prevu: {ht: t.netHT, revient: t.revient, marge: t.marge, taux: t.tauxMarge, heures: t.heures},
      reel: {ht: factureHT, cout: coutReel, marge: margeReelle, taux: factureHT ? C.arr(margeReelle / factureHT * 100, 1) : 0, heures: heures},
      ecart: {cout: C.arr(coutReel - t.revient), coutPct: t.revient ? C.arr((coutReel - t.revient) / t.revient * 100, 1) : 0,
        heures: C.arr(heures - t.heures), marge: C.arr(margeReelle - t.marge)}
    };
  };

  /* ---------- Numérotation ---------- */
  C.prochainNumero = function (existants, annee) {
    annee = annee || new Date().getFullYear();
    var max = 0, re = new RegExp('^D-' + annee + '-(\\d+)');
    (existants || []).forEach(function (n) { var m = re.exec(n || ''); if (m) max = Math.max(max, +m[1]); });
    return 'D-' + annee + '-' + String(max + 1).padStart(3, '0');
  };

  /* ---------- Montant en lettres (« Arrêté le présent devis à la somme de… ») ---------- */
  var U = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
  var D = {2: 'vingt', 3: 'trente', 4: 'quarante', 5: 'cinquante', 6: 'soixante'};
  function moinsDeCent(n, finale) {
    if (n <= 16) return U[n];
    if (n < 20) return 'dix-' + U[n - 10];
    var d = Math.floor(n / 10), u = n % 10;
    if (d === 7) return 'soixante' + (u === 1 ? '-et-onze' : '-' + moinsDeCent(10 + u));
    if (d === 8) return 'quatre-vingt' + (u === 0 ? (finale === false ? '' : 's') : '-' + U[u]);
    if (d === 9) return 'quatre-vingt-' + moinsDeCent(10 + u);
    return D[d] + (u === 0 ? '' : u === 1 ? '-et-un' : '-' + U[u]);
  }
  function moinsDeMille(n, finale) {
    var c = Math.floor(n / 100), r = n % 100, t = '';
    if (c) t = (c > 1 ? U[c] + '-cent' : 'cent') + (c > 1 && r === 0 && finale ? 's' : '');
    if (r) t += (t ? '-' : '') + moinsDeCent(r, finale);
    return t;
  }
  C.enLettres = function (n) {
    n = Math.floor(n);
    if (n === 0) return 'zéro';
    var parts = [], milliards = Math.floor(n / 1e9), millions = Math.floor(n / 1e6) % 1000, milliers = Math.floor(n / 1000) % 1000, reste = n % 1000;
    if (milliards) parts.push(moinsDeMille(milliards, true) + '-milliard' + (milliards > 1 ? 's' : ''));
    if (millions) parts.push(moinsDeMille(millions, true) + '-million' + (millions > 1 ? 's' : ''));
    if (milliers) parts.push(milliers === 1 ? 'mille' : moinsDeMille(milliers, false) + '-mille');
    if (reste) parts.push(moinsDeMille(reste, true));
    return parts.join('-');
  };
  C.euros = function (montant) {
    var m = C.arr(montant), e = Math.floor(m), c = Math.round((m - e) * 100);
    var t = C.enLettres(e) + (e >= 1e6 && e % 1e6 === 0 ? ' d’euros' : e > 1 ? ' euros' : ' euro');
    if (c) t += ' et ' + C.enLettres(c) + ' centime' + (c > 1 ? 's' : '');
    return t;
  };

  /* ---------- Formats ---------- */
  C.eur = function (v) { return (C.num(v)).toLocaleString('fr-FR', {minimumFractionDigits: 2, maximumFractionDigits: 2}) + ' €'; };

  /* ---------- Import de lots (autres logiciels, Excel) ----------
     JSON : {format:'didail-lot', source:'PhytoQuant', titre:'Filtre 1er étage', lignes:[{designation, unite, qte, pu|achat, tva}]}
     CSV (Excel français, « ; ») : colonnes reconnues : désignation, unité, quantité, prix (achat) ou PU (vente), TVA, lot */
  function cle(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, ''); }
  var COLS = {
    designation: ['designation', 'libelle', 'article', 'description', 'produit', 'nom'],
    unite: ['unite', 'u', 'un'],
    qte: ['quantite', 'qte', 'qt', 'nombre', 'nb'],
    achat: ['prixachat', 'achat', 'prixachatht', 'cout', 'coutunitaire', 'prix', 'prixunitaire'],
    pv: ['pu', 'puht', 'prixvente', 'prixventeht', 'pv', 'tarif'],
    tva: ['tva', 'tauxtva'],
    lot: ['lot', 'chapitre', 'section', 'poste'],
    heures: ['heures', 'h', 'tempsunitaire', 'mo']
  };
  C.lireCSV = function (texte) {
    texte = String(texte || '').replace(/^﻿/, '');
    var sep = (texte.split('\n')[0].match(/;/g) || []).length >= (texte.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
    var lignes = [], cur = [], champ = '', guil = false;
    for (var i = 0; i < texte.length; i++) {
      var ch = texte[i];
      if (guil) { if (ch === '"') { if (texte[i + 1] === '"') { champ += '"'; i++; } else guil = false; } else champ += ch; }
      else if (ch === '"') guil = true;
      else if (ch === sep) { cur.push(champ); champ = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && texte[i + 1] === '\n') i++; cur.push(champ); lignes.push(cur); cur = []; champ = ''; }
      else champ += ch;
    }
    if (champ || cur.length) { cur.push(champ); lignes.push(cur); }
    return lignes.filter(function (l) { return l.some(function (c) { return String(c).trim(); }); });
  };
  C.importer = function (texte, nomFichier) {
    var t = String(texte || '').trim();
    if (/^\{|^\[/.test(t)) {
      var o = JSON.parse(t), lots = Array.isArray(o) ? o : (o.lots || [o]);
      var res = [];
      lots.forEach(function (lot) {
        if (!lot.lignes) return;
        lot.lignes.forEach(function (l) {
          res.push({designation: l.designation || l.libelle || '', unite: l.unite || 'u', qte: C.num(l.qte != null ? l.qte : l.quantite),
            achat: l.achat != null ? C.num(l.achat) : (l.pu == null ? C.num(l.prix) : 0), pv: l.pu != null ? C.num(l.pu) : (l.pv != null ? C.num(l.pv) : null),
            tva: l.tva != null ? C.num(l.tva) : null, heures: C.num(l.heures), lot: lot.titre || lot.lot || l.lot || 'Divers', source: lot.source || o.source || nomFichier || 'import'});
        });
      });
      if (!res.length) throw new Error('Aucune ligne trouvée dans ce fichier');
      return res;
    }
    var rows = C.lireCSV(t);
    if (rows.length < 2) throw new Error('Fichier vide ou sans ligne de titres');
    var titres = rows[0].map(cle), idx = {};
    Object.keys(COLS).forEach(function (k) { idx[k] = titres.findIndex(function (x) { return COLS[k].indexOf(x) >= 0; }); });
    if (idx.designation < 0 || idx.qte < 0) throw new Error('Colonnes « Désignation » et « Quantité » introuvables (titres lus : ' + rows[0].join(', ') + ')');
    return rows.slice(1).map(function (r) {
      function v(k) { return idx[k] >= 0 ? r[idx[k]] : undefined; }
      return {designation: String(v('designation') || '').trim(), unite: String(v('unite') || 'u').trim(), qte: C.num(v('qte')),
        achat: idx.achat >= 0 ? C.num(v('achat')) : 0, pv: idx.pv >= 0 && String(v('pv') || '').trim() !== '' ? C.num(v('pv')) : null,
        tva: idx.tva >= 0 && String(v('tva') || '').trim() !== '' ? C.num(String(v('tva')).replace('%', '')) : null,
        heures: C.num(v('heures')), lot: String(v('lot') || nomFichier || 'Import').trim(), source: nomFichier || 'Excel'};
    }).filter(function (l) { return l.designation; });
  };

  /* ---------- Variantes ---------- */
  C.comparerVariantes = function (variantes) {
    return (variantes || []).map(function (v) { var t = C.devis(v); return {nom: v.nom, ht: t.netHT, ttc: t.ttc, marge: t.marge, taux: t.tauxMarge, heures: t.heures}; });
  };

  racine.DG_CALC = C;
  if (typeof module !== 'undefined' && module.exports) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
