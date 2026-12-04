/*
 * Devis Global — données (enregistrées dans le stockage de l'appli, clés « dg.* »,
 * donc suivies par le socle : sauvegardes, Ctrl+Z, mode démo).
 */
(function () {
  'use strict';
  var C = window.DG_CALC;
  var K = {devis: 'dg.devis', fournisseurs: 'dg.fournisseurs', articles: 'dg.articles', achats: 'dg.achats', reglages: 'dg.reglages'};

  var REGLAGES_DEFAUT = {
    entreprise: 'Compagnie des Forestiers', service: 'Ressource en eau — phyto-épuration, bassins, aménagements',
    adresse: '', cpVille: '', tel: '', email: '', siret: '', tvaIntra: '', logo: '',
    tauxHoraire: 45, coef: 1.3, fraisPct: 0, tvaDefaut: 20, acomptePct: 30, validiteJours: 90, hausseAnnuelle: 3, euroParKm: 0.6,
    conditions: 'Acompte de 30 % à la commande, solde à réception des travaux. Paiement à 30 jours.',
    mentions: 'Devis gratuit. Les prix s’entendent hors aléas de terrain non visibles lors de la visite. Assurance décennale : à compléter.',
    relanceJours: 15,
    categories: ['bâche', 'géotextile', 'granulats', 'bois', 'gabions', 'plantes', 'tuyaux PVC', 'pompes', 'béton', 'location matériel', 'divers']
  };

  function lire(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function ecrire(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
  function id() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  var D = {K: K, id: id};
  D.reglages = function () { return Object.assign({}, REGLAGES_DEFAUT, lire(K.reglages, {})); };
  D.reglerTout = function (r) { ecrire(K.reglages, Object.assign(D.reglages(), r)); };

  /* ---------- Devis ---------- */
  D.tousDevis = function () { return lire(K.devis, []); };
  D.devis = function (i) { return D.tousDevis().find(function (d) { return d.id === i; }) || null; };
  D.enregistrerDevis = function (d, libelle) {
    var l = D.tousDevis(), i = l.findIndex(function (x) { return x.id === d.id; });
    d.modifie = new Date().toISOString();
    if (i >= 0) l[i] = d; else l.unshift(d);
    ecrire(K.devis, l);
    return d;
  };
  D.supprimerDevis = function (i) { ecrire(K.devis, D.tousDevis().filter(function (d) { return d.id !== i; })); };
  D.nouveauDevis = function (base) {
    var r = D.reglages();
    var d = Object.assign({
      id: id(), numero: C.prochainNumero(D.tousDevis().map(function (x) { return x.numero; })), titre: 'Nouveau devis',
      client: {nom: '', adresse: '', cpVille: '', tel: '', email: ''}, chantier: {nom: '', adresse: '', lat: null, lon: null},
      date: new Date().toISOString().slice(0, 10), dateTravaux: '', statut: 'brouillon', historique: [{quand: new Date().toISOString(), quoi: 'créé'}],
      variantes: [{nom: 'A', lignes: [], reglages: {tauxHoraire: r.tauxHoraire, coef: r.coef, fraisPct: r.fraisPct, remisePct: 0, tvaDefaut: r.tvaDefaut, acomptePct: r.acomptePct}}],
      varianteRetenue: 0, reel: {achats: '', heures: '', autres: '', factureHT: ''}, notes: ''
    }, base || {});
    return d;
  };
  D.dupliquer = function (d) {
    var c = JSON.parse(JSON.stringify(d));
    c.id = id(); c.numero = C.prochainNumero(D.tousDevis().map(function (x) { return x.numero; }));
    c.titre = d.titre + ' (copie)'; c.statut = 'brouillon'; c.date = new Date().toISOString().slice(0, 10);
    c.historique = [{quand: new Date().toISOString(), quoi: 'copié de ' + d.numero}]; c.reel = {achats: '', heures: '', autres: '', factureHT: ''};
    return D.enregistrerDevis(c);
  };
  D.variante = function (d) { return d.variantes[Math.min(d.varianteRetenue || 0, d.variantes.length - 1)]; };
  D.totaux = function (d, v) { return C.devis(v || D.variante(d)); };
  D.changerStatut = function (d, statut) {
    d.statut = statut; d.historique = d.historique || [];
    d.historique.push({quand: new Date().toISOString(), quoi: statut});
    if (statut === 'envoye') d.dateEnvoi = new Date().toISOString().slice(0, 10);
    if (statut === 'accepte') { d.dateAccord = new Date().toISOString().slice(0, 10); D.noterAchatsDuDevis(d); }
    return D.enregistrerDevis(d);
  };

  /* ---------- Fournisseurs ---------- */
  D.fournisseurs = function () { return lire(K.fournisseurs, []); };
  D.fournisseur = function (i) { return D.fournisseurs().find(function (f) { return f.id === i; }) || null; };
  D.enregistrerFournisseur = function (f) {
    var l = D.fournisseurs(), i = l.findIndex(function (x) { return x.id === f.id; });
    if (!f.id) f.id = id();
    if (i >= 0) l[i] = f; else l.push(f);
    ecrire(K.fournisseurs, l); return f;
  };
  D.supprimerFournisseur = function (i) { ecrire(K.fournisseurs, D.fournisseurs().filter(function (f) { return f.id !== i; })); };

  /* ---------- Articles et relevés de prix ---------- */
  D.articles = function () { return lire(K.articles, []); };
  D.article = function (i) { return D.articles().find(function (a) { return a.id === i; }) || null; };
  D.enregistrerArticle = function (a) {
    var l = D.articles(), i = l.findIndex(function (x) { return x.id === a.id; });
    if (!a.id) a.id = id();
    a.releves = a.releves || [];
    if (i >= 0) l[i] = a; else l.push(a);
    ecrire(K.articles, l); return a;
  };
  D.supprimerArticle = function (i) { ecrire(K.articles, D.articles().filter(function (a) { return a.id !== i; })); };
  D.prixLisse = function (a, dateChantier) {
    var r = D.reglages();
    return C.prixLisse(a.releves, {hausseAnnuelle: r.hausseAnnuelle, dateChantier: dateChantier || null});
  };
  /* Meilleur prix récent par fournisseur pour un article */
  D.prixParFournisseur = function (a) {
    var o = {};
    (a.releves || []).slice().sort(function (x, y) { return x.date < y.date ? -1 : 1; }).forEach(function (r) { if (r.fournisseurId) o[r.fournisseurId] = C.num(r.prix); });
    return o;
  };

  /* ---------- Historique des fournitures (achetées ou utilisées au moins une fois) ---------- */
  D.achats = function () { return lire(K.achats, []); };
  D.ajouterAchat = function (a) { var l = D.achats(); a.id = a.id || id(); l.unshift(a); ecrire(K.achats, l); return a; };
  D.supprimerAchat = function (i) { ecrire(K.achats, D.achats().filter(function (a) { return a.id !== i; })); };
  D.noterAchatsDuDevis = function (d) {
    var v = D.variante(d), l = D.achats();
    v.lignes.forEach(function (x) {
      if (!x.designation || !C.num(x.achat)) return;
      l.unshift({id: id(), date: new Date().toISOString().slice(0, 10), designation: x.designation, unite: x.unite || 'u', qte: C.num(x.qte),
        prix: C.num(x.achat), fournisseurId: x.fournisseurId || '', devis: d.numero, chantier: d.chantier.nom || d.titre, source: 'devis accepté'});
    });
    ecrire(K.achats, l);
  };
  /* Regroupé par fourniture : nombre de fois, dernier prix, dernier fournisseur */
  D.fournituresConnues = function () {
    var g = {};
    D.achats().forEach(function (a) {
      var k = window.Socle ? Socle.u.norm(a.designation) : a.designation.toLowerCase();
      if (!g[k]) g[k] = {designation: a.designation, unite: a.unite, fois: 0, qte: 0, dernierPrix: a.prix, derniereDate: a.date, fournisseurId: a.fournisseurId, chantiers: []};
      var x = g[k]; x.fois++; x.qte = C.arr(x.qte + C.num(a.qte), 3);
      if (a.date >= x.derniereDate) { x.derniereDate = a.date; x.dernierPrix = a.prix; x.fournisseurId = a.fournisseurId || x.fournisseurId; }
      if (a.chantier && x.chantiers.indexOf(a.chantier) < 0) x.chantiers.push(a.chantier);
    });
    return Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return a.designation.localeCompare(b.designation, 'fr'); });
  };

  /* ---------- Adresses → coordonnées (Base Adresse Nationale, gratuite) ---------- */
  D.geocoder = async function (adresse) {
    if (!adresse || !adresse.trim()) throw new Error('Adresse vide');
    var url = 'https://api-adresse.data.gouv.fr/search/?limit=1&q=' + encodeURIComponent(adresse);
    var r = await fetch(url);
    if (!r.ok) throw new Error('Service d’adresses indisponible (' + r.status + ')');
    var j = await r.json(), f = j.features && j.features[0];
    if (!f) throw new Error('Adresse introuvable');
    return {lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0], label: f.properties.label, score: f.properties.score};
  };

  /* ---------- Exemple (pour découvrir le logiciel) ---------- */
  D.chargerExemple = function () {
    var f1 = D.enregistrerFournisseur({nom: 'Aquaterra Matériaux', categories: ['bâche', 'géotextile', 'pompes'], adresse: 'Avignon', lat: 43.9493, lon: 4.8055, tel: '', email: '', remarque: 'exemple'});
    var f2 = D.enregistrerFournisseur({nom: 'Négoce du Sud', categories: ['bâche', 'granulats', 'gabions'], adresse: 'Marseille', lat: 43.2965, lon: 5.3698, tel: '', email: '', remarque: 'exemple'});
    var f3 = D.enregistrerFournisseur({nom: 'Pépinière du Luberon', categories: ['plantes'], adresse: 'Apt', lat: 43.8764, lon: 5.3964, tel: '', email: '', remarque: 'exemple'});
    var auj = new Date(), m = function (n) { var d = new Date(auj); d.setMonth(d.getMonth() - n); return d.toISOString().slice(0, 10); };
    D.enregistrerArticle({ref: 'EPDM-102', designation: 'Bâche EPDM 1,02 mm', unite: 'm²', categorie: 'bâche', releves: [{date: m(1), prix: 9.80, fournisseurId: f1.id}, {date: m(5), prix: 9.40, fournisseurId: f2.id}, {date: m(14), prix: 8.90, fournisseurId: f1.id}]});
    D.enregistrerArticle({ref: 'GEO-300', designation: 'Géotextile 300 g/m²', unite: 'm²', categorie: 'géotextile', releves: [{date: m(2), prix: 1.15, fournisseurId: f1.id}]});
    D.enregistrerArticle({ref: 'GAB-211', designation: 'Gabion 2 × 1 × 1 galvanisé', unite: 'u', categorie: 'gabions', releves: [{date: m(3), prix: 48.50, fournisseurId: f2.id}]});
    D.enregistrerArticle({ref: 'PL-GOD', designation: 'Plantes aquatiques (godets)', unite: 'u', categorie: 'plantes', releves: [{date: m(1), prix: 4.20, fournisseurId: f3.id}]});
    var ex = window.DG_DEVIS_EXEMPLE();
    var d = D.nouveauDevis({titre: 'Bassin d’agrément — exemple', client: {nom: 'M. et Mme Exemple', adresse: '1 chemin des Vignes', cpVille: '84220 Gordes', tel: '', email: ''},
      chantier: {nom: 'Bassin Gordes (exemple)', adresse: 'Gordes', lat: 43.9116, lon: 5.2003}});
    d.variantes = [Object.assign({nom: 'A'}, {lignes: ex.lignes, reglages: Object.assign({acomptePct: 30}, ex.reglages)}),
      {nom: 'B — sans plantes', lignes: ex.lignes.slice(0, 3), reglages: Object.assign({acomptePct: 30}, ex.reglages)}];
    D.enregistrerDevis(d);
    return d;
  };

  window.DG = D;
})();
