/*
 * Devis Global — écrans et branchement du socle 2.0.
 */
(function () {
  'use strict';
  var C = window.DG_CALC, D = window.DG, S = window.Socle, Q = window.Qualite;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var e = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
  var eur = C.eur;
  var nf = function (v, d) { return (+v || 0).toLocaleString('fr-FR', {minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d}); };
  var dateFr = function (iso) { if (!iso) return ''; var p = String(iso).slice(0, 10).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; };
  var toast = function (m, t) { if (S) S.notifications.toast(m, t); };
  var STATUTS = {brouillon: 'Brouillon', envoye: 'Envoyé', accepte: 'Accepté', refuse: 'Refusé'};

  var I = function (p) { return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; };
  var NAV = [
    {id: 'accueil', nom: 'Tableau de bord', g: 'p', ico: I('<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>')},
    {id: 'devis', nom: 'Devis', g: 'p', ico: I('<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h7M9 16h5"/>'), n: function () { return D.tousDevis().filter(function (d) { return d.statut === 'brouillon' || d.statut === 'envoye'; }).length; }},
    {id: 'fournisseurs', nom: 'Fournisseurs', g: 'p', ico: I('<path d="M3 21V9l9-5 9 5v12"/><path d="M9 21v-6h6v6"/>'), n: function () { return D.fournisseurs().length; }},
    {id: 'articles', nom: 'Articles et prix', g: 'p', ico: I('<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>'), n: function () { return D.articles().length; }},
    {id: 'achats', nom: 'Fournitures connues', g: 'p', ico: I('<path d="M3 7h18M3 12h18M3 17h12"/>')},
    {id: 'rentabilite', nom: 'Rentabilité', g: 'p', ico: I('<path d="M3 20h18M6 16l4-5 3 3 5-7"/>')},
    {id: 'import', nom: 'Importer un lot', g: 'o', ico: I('<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>')},
    {id: 'reglages', nom: 'Réglages du devis', g: 'o', ico: I('<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>')}
  ];
  var etat = {ecran: 'accueil', arg: null, devisOuvert: null, tri: {}, filtre: ''};

  /* ---------- Navigation ---------- */
  function dessinerNav() {
    ['p', 'o'].forEach(function (g) {
      $(g === 'p' ? '#nav-principal' : '#nav-outils').innerHTML = NAV.filter(function (x) { return x.g === g; }).map(function (x) {
        var n = x.n ? x.n() : 0;
        return '<button class="nav' + (etat.ecran === x.id || (x.id === 'devis' && etat.ecran === 'editeur') ? ' on' : '') + '" data-nav="' + x.id + '" data-ecran="' + x.id + '">' + x.ico + '<span>' + x.nom + '</span>' + (n ? '<i class="n">' + n + '</i>' : '') + '</button>';
      }).join('');
    });
    $$('[data-nav]').forEach(function (b) { b.onclick = function () { aller(b.dataset.nav); }; });
  }
  function aller(ecran, arg) {
    fermerDetail();
    etat.ecran = ecran; etat.arg = arg == null ? null : arg; etat.filtre = '';
    if (ecran !== 'editeur') etat.devisOuvert = null;
    dessiner();
    $('#corps').scrollTop = 0;
    if (S) S.usage.noter('ecran:' + ecran);
  }
  function dessiner() {
    dessinerNav();
    var f = ECRANS[etat.ecran] || ECRANS.accueil;
    try { f($('#corps')); } catch (err) { $('#corps').innerHTML = '<div class="carte bad">Erreur d’affichage : ' + e(err.message) + '</div>'; if (S) S.plantages.noter(err, 'écran ' + etat.ecran); }
  }
  function titre(t) { $('#titre').textContent = t; document.title = t + ' — Devis Global'; }

  /* ---------- Panneau de détail ---------- */
  function ouvrirDetail(t, html, boutons, apres) {
    $('#detail').innerHTML = '<aside class="detail" role="dialog"><header><h3>' + e(t) + '</h3><button class="btn mini" data-x>✕</button></header><div class="c">' + html + '</div>' +
      (boutons ? '<footer>' + boutons + '</footer>' : '') + '</aside>';
    $('#detail [data-x]').onclick = fermerDetail;
    if (apres) apres($('#detail .detail'));
  }
  function fermerDetail() { $('#detail').innerHTML = ''; }

  /* ---------- Tableaux triables ---------- */
  function trier(liste, cle, cles) {
    var t = etat.tri[cle]; if (!t) return liste;
    var f = cles[t.col]; if (!f) return liste;
    return liste.slice().sort(function (a, b) { var x = f(a), y = f(b); var r = typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'fr'); return t.sens * r; });
  }
  function brancherTri(racine, cle) {
    $$('th[data-col]', racine).forEach(function (th) {
      var t = etat.tri[cle]; if (t && t.col === th.dataset.col) th.textContent += t.sens > 0 ? ' ▲' : ' ▼';
      th.onclick = function () { var t2 = etat.tri[cle]; etat.tri[cle] = {col: th.dataset.col, sens: t2 && t2.col === th.dataset.col ? -t2.sens : 1}; dessiner(); };
    });
  }
  function filtrer(liste, champs) {
    var q = S ? S.u.norm(etat.filtre) : etat.filtre.toLowerCase(); if (!q) return liste;
    return liste.filter(function (x) { return (S ? S.u.norm(champs(x)) : champs(x).toLowerCase()).indexOf(q) >= 0; });
  }
  function brancherFiltre(racine) {
    var f = $('.filtre', racine); if (!f) return;
    f.value = etat.filtre;
    f.oninput = function () { etat.filtre = f.value; var pos = f.selectionStart; dessiner(); var g = $('.filtre'); g.focus(); g.setSelectionRange(pos, pos); };
  }

  /* =================================================================== */
  var ECRANS = {};

  /* ---------- Tableau de bord ---------- */
  ECRANS.accueil = function (c) {
    titre('Tableau de bord');
    var l = D.tousDevis();
    if (!l.length && !D.fournisseurs().length) {
      c.innerHTML = '<div class="carte vide"><b>Bienvenue dans Devis Global</b>Créez votre premier devis, ou chargez un exemple pour découvrir le logiciel.<p><button class="btn prim" id="go-new">+ Nouveau devis</button> <button class="btn" id="go-ex">Charger un exemple</button></p>' +
        '<p class="unite">Pensez à remplir l’en-tête de l’entreprise dans « Réglages du devis ».</p></div>';
      $('#go-new').onclick = nouveauDevis;
      $('#go-ex').onclick = function () { var d = D.chargerExemple(); toast('Exemple chargé : fournisseurs, articles et un devis', 'ok'); ouvrirDevis(d.id); };
      return;
    }
    var enCours = l.filter(function (d) { return d.statut === 'brouillon' || d.statut === 'envoye'; });
    var envoyes = l.filter(function (d) { return d.statut === 'envoye'; });
    var acc = l.filter(function (d) { return d.statut === 'accepte'; }), ref = l.filter(function (d) { return d.statut === 'refuse'; });
    var montantAttente = C.arr(envoyes.reduce(function (s, d) { return s + D.totaux(d).netHT; }, 0));
    var tauxAcc = acc.length + ref.length ? Math.round(acc.length / (acc.length + ref.length) * 100) : null;
    var margeMoy = acc.length ? C.arr(acc.reduce(function (s, d) { return s + D.totaux(d).tauxMarge; }, 0) / acc.length, 1) : null;
    var caAcc = C.arr(acc.reduce(function (s, d) { return s + D.totaux(d).netHT; }, 0));
    c.innerHTML = '<div class="kpis">' +
      '<div class="kpi"><span>Devis en cours</span><b>' + enCours.length + '</b><span>' + envoyes.length + ' envoyé(s)</span></div>' +
      '<div class="kpi"><span>En attente de réponse</span><b>' + eur(montantAttente) + '</b><span>HT</span></div>' +
      '<div class="kpi"><span>Taux d’acceptation</span><b>' + (tauxAcc == null ? '—' : tauxAcc + ' %') + '</b><span>' + acc.length + ' accepté(s), ' + ref.length + ' refusé(s)</span></div>' +
      '<div class="kpi"><span>Devis acceptés</span><b>' + eur(caAcc) + '</b><span>HT · marge moyenne ' + (margeMoy == null ? '—' : nf(margeMoy, 1) + ' %') + '</span></div></div>' +
      '<div class="grille"><div class="carte" id="alertes-jour"></div><div class="carte"><h2>Derniers devis<span class="esp"></span><button class="btn mini" id="tous">Tous les devis</button></h2>' + tableDevis(l.slice(0, 8), false) + '</div></div>';
    if (S) S.alertes.bloc($('#alertes-jour')); else $('#alertes-jour').innerHTML = '';
    $('#tous').onclick = function () { aller('devis'); };
    brancherLignesDevis(c);
  };

  /* ---------- Liste des devis ---------- */
  function tableDevis(l, avecTri) {
    if (!l.length) return '<p class="vide">Aucun devis.</p>';
    return '<table class="t"><thead><tr><th data-col="numero">N°</th><th data-col="titre">Objet</th><th data-col="client">Client</th><th data-col="date">Date</th><th data-col="statut">Statut</th><th class="num" data-col="ht">Total HT</th><th class="num" data-col="marge">Marge</th></tr></thead><tbody>' +
      l.map(function (d) {
        var t = D.totaux(d);
        return '<tr class="cl" data-devis="' + e(d.id) + '"><td><b>' + e(d.numero) + '</b></td><td>' + e(d.titre) + (d.variantes.length > 1 ? ' <span class="badge-src">' + d.variantes.length + ' variantes</span>' : '') + '</td><td>' + e(d.client.nom) + '</td><td>' + dateFr(d.date) + '</td>' +
          '<td><span class="etq e-' + d.statut + '">' + STATUTS[d.statut] + '</span></td><td class="num">' + eur(t.netHT) + '</td><td class="num ' + (t.tauxMarge < 15 ? 'warn' : '') + '">' + nf(t.tauxMarge, 1) + ' %</td></tr>';
      }).join('') + '</tbody></table>';
  }
  function brancherLignesDevis(c) { $$('[data-devis]', c).forEach(function (tr) { tr.onclick = function () { ouvrirDevis(tr.dataset.devis); }; }); }

  ECRANS.devis = function (c) {
    titre('Devis');
    var st = etat.arg || 'tous';
    var l = D.tousDevis().filter(function (d) { return st === 'tous' || d.statut === st; });
    l = filtrer(l, function (d) { return [d.numero, d.titre, d.client.nom, d.chantier.nom].join(' '); });
    l = trier(l, 'devis', {numero: function (d) { return d.numero; }, titre: function (d) { return d.titre; }, client: function (d) { return d.client.nom; }, date: function (d) { return d.date; },
      statut: function (d) { return d.statut; }, ht: function (d) { return D.totaux(d).netHT; }, marge: function (d) { return D.totaux(d).tauxMarge; }});
    c.innerHTML = '<div class="barre-outils"><input class="filtre" placeholder="Filtrer (n°, objet, client, chantier)…"><div class="onglets" style="margin:0">' +
      [['tous', 'Tous']].concat(Object.keys(STATUTS).map(function (k) { return [k, STATUTS[k]]; })).map(function (o) { return '<button data-st="' + o[0] + '" class="' + (st === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') +
      '</div><span style="flex:1"></span><button class="btn" id="exp-liste">Exporter la liste (Excel)</button></div><div class="carte">' + tableDevis(l, true) + '</div>';
    $$('[data-st]', c).forEach(function (b) { b.onclick = function () { etat.arg = b.dataset.st; dessiner(); }; });
    brancherFiltre(c); brancherTri(c, 'devis'); brancherLignesDevis(c);
    $('#exp-liste').onclick = exporterListe;
  };
  function exporterListe() {
    var lignes = D.tousDevis().map(function (d) { var t = D.totaux(d); return {numero: d.numero, objet: d.titre, client: d.client.nom, chantier: d.chantier.nom, date: d.date, statut: STATUTS[d.statut], ht: t.netHT, tva: t.tva, ttc: t.ttc, revient: t.revient, marge: t.marge, taux: t.tauxMarge}; });
    S.exports.exporterExcel('Devis Global - liste des devis', {'Devis': {lignes: lignes, colonnes: [{cle: 'numero', titre: 'N°'}, {cle: 'objet', titre: 'Objet'}, {cle: 'client', titre: 'Client'}, {cle: 'chantier', titre: 'Chantier'}, {cle: 'date', titre: 'Date'}, {cle: 'statut', titre: 'Statut'}, {cle: 'ht', titre: 'Total HT'}, {cle: 'tva', titre: 'TVA'}, {cle: 'ttc', titre: 'TTC'}, {cle: 'revient', titre: 'Coût de revient'}, {cle: 'marge', titre: 'Marge'}, {cle: 'taux', titre: 'Marge %'}]}});
  }

  /* ---------- Éditeur de devis ---------- */
  function nouveauDevis() { var d = D.enregistrerDevis(D.nouveauDevis()); ouvrirDevis(d.id); setTimeout(function () { var x = $('#f-titre'); if (x) { x.focus(); x.select(); } }, 50); }
  function ouvrirDevis(id) { etat.devisOuvert = id; etat.varianteVue = null; aller('editeur', id); etat.devisOuvert = id; }
  var minuteur = null;
  function sauverPlusTard(d) { clearTimeout(minuteur); minuteur = setTimeout(function () { D.enregistrerDevis(d); enregistrerDansBase(d); }, 600); }
  function enregistrerDansBase(d) {
    if (!S || !S.base) return;
    S.base.charger().then(function (b) {
      if (d.client.nom && !b.client.some(function (x) { return S.u.norm(x.nom) === S.u.norm(d.client.nom); })) S.base.enregistrer('client', {nom: d.client.nom, adresse: d.client.adresse, ville: d.client.cpVille, tel: d.client.tel, email: d.client.email, source: 'Devis Global'}, true);
      if (d.chantier.nom && !b.chantier.some(function (x) { return S.u.norm(x.nom) === S.u.norm(d.chantier.nom); })) S.base.enregistrer('chantier', {nom: d.chantier.nom, adresse: d.chantier.adresse, lat: d.chantier.lat, lon: d.chantier.lon, source: 'Devis Global'}, true);
    }).catch(function () {});
  }

  ECRANS.editeur = function (c) {
    var d = D.devis(etat.arg);
    if (!d) { aller('devis'); return; }
    etat.devisOuvert = d.id;
    titre(d.numero + ' — ' + (d.titre || 'Devis'));
    var vi = etat.varianteVue == null ? (d.varianteRetenue || 0) : etat.varianteVue;
    if (vi >= d.variantes.length) vi = 0;
    var v = d.variantes[vi], r = v.reglages;
    var fs = D.fournisseurs();
    var lotsConnus = [];
    d.variantes.forEach(function (x) { x.lignes.forEach(function (l) { if (l.lot && lotsConnus.indexOf(l.lot) < 0) lotsConnus.push(l.lot); }); });
    var verrou = d.statut === 'accepte' || d.statut === 'refuse';

    c.innerHTML =
      '<div class="barre-outils"><button class="btn" id="retour">← Devis</button><span class="etq e-' + d.statut + '">' + STATUTS[d.statut] + '</span><span style="flex:1"></span>' +
      (d.statut === 'brouillon' ? '<button class="btn" data-statut="envoye">Marquer envoyé</button>' : '') +
      (d.statut === 'envoye' ? '<button class="btn" data-statut="accepte">✓ Accepté</button><button class="btn" data-statut="refuse">✗ Refusé</button>' : '') +
      (verrou ? '<button class="btn" data-statut="brouillon">Repasser en brouillon</button>' : '') +
      '<button class="btn" id="b-dup">Dupliquer</button><button class="btn" id="b-xls">Excel</button><button class="btn prim" id="b-pdf">PDF du devis</button><button class="btn dang" id="b-sup" title="Mettre à la corbeille">🗑</button></div>' +
      (verrou ? '<div class="carte" style="border-color:var(--warn)">Ce devis est <b>' + STATUTS[d.statut].toLowerCase() + '</b> : les lignes sont protégées. Repassez-le en brouillon pour les modifier.</div>' : '') +
      '<div class="carte"><div class="form">' +
      '<label class="large">Objet du devis<input id="f-titre" data-f="titre" value="' + e(d.titre) + '"></label>' +
      '<label>Date<input type="date" data-f="date" value="' + e(d.date) + '"></label><label>Travaux prévus le<input type="date" data-f="dateTravaux" value="' + e(d.dateTravaux) + '"></label>' +
      '<label>Client<input data-f="client.nom" list="dl-clients" value="' + e(d.client.nom) + '"></label><label>Adresse du client<input data-f="client.adresse" value="' + e(d.client.adresse) + '"></label>' +
      '<label>Code postal et ville<input data-f="client.cpVille" value="' + e(d.client.cpVille) + '"></label><label>Téléphone<input data-f="client.tel" value="' + e(d.client.tel) + '"></label><label>E-mail<input data-f="client.email" value="' + e(d.client.email) + '"></label>' +
      '<label>Chantier<input data-f="chantier.nom" list="dl-chantiers" value="' + e(d.chantier.nom) + '"></label><label>Adresse du chantier<input data-f="chantier.adresse" value="' + e(d.chantier.adresse) + '"></label>' +
      '<label>Position du chantier<span style="display:flex;gap:6px;align-items:center"><button class="btn mini" id="b-geo">📍 Localiser</button><span class="unite" id="coord">' + (d.chantier.lat != null ? nf(d.chantier.lat, 4) + ', ' + nf(d.chantier.lon, 4) : 'non localisé') + '</span></span></label>' +
      '</div><datalist id="dl-clients"></datalist><datalist id="dl-chantiers"></datalist></div>' +
      '<div class="onglets" id="variantes">' + d.variantes.map(function (x, i) { return '<button data-v="' + i + '" class="' + (i === vi ? 'on' : '') + '">Variante ' + e(x.nom) + (i === (d.varianteRetenue || 0) ? ' ★' : '') + '</button>'; }).join('') +
      (verrou ? '' : '<button id="v-plus">+ Variante</button>') + (d.variantes.length > 1 ? '<button id="v-comp">Comparer</button>' : '') + '</div>' +
      '<div class="edit"><div>' +
      '<div class="carte"><h2>Réglages de la variante ' + e(v.nom) + '<span class="esp"></span>' + (vi !== (d.varianteRetenue || 0) ? '<button class="btn mini" id="v-ret">★ Retenir cette variante</button>' : '<span class="unite">★ variante retenue (PDF, totaux)</span>') +
      (d.variantes.length > 1 && !verrou ? ' <button class="btn mini" id="v-ren">Renommer</button> <button class="btn mini dang" id="v-sup">Supprimer</button>' : '') + '</h2><div class="form">' +
      '<label>Taux horaire<span><input class="n" type="number" step="0.5" data-r="tauxHoraire" value="' + e(r.tauxHoraire) + '"> <span class="unite">€/h</span></span></label>' +
      '<label>Coefficient de vente<span><input type="number" step="0.01" data-r="coef" value="' + e(r.coef) + '"> <span class="unite" id="eq-marge">= ' + nf(C.coefVersMarge(r.coef), 1) + ' % de marge</span></span></label>' +
      '<label>Frais généraux<span><input type="number" step="0.5" data-r="fraisPct" value="' + e(r.fraisPct || 0) + '"> <span class="unite">% du coût</span></span></label>' +
      '<label>Remise<span><input type="number" step="0.5" data-r="remisePct" value="' + e(r.remisePct || 0) + '"> <span class="unite">%</span></span></label>' +
      '<label>TVA par défaut<select data-r="tvaDefaut">' + C.TVA.map(function (x) { return '<option value="' + x + '"' + (+r.tvaDefaut === x ? ' selected' : '') + '>' + nf(x, x % 1 ? 1 : 0) + ' %</option>'; }).join('') + '</select></label>' +
      '<label>Acompte<span><input type="number" step="5" data-r="acomptePct" value="' + e(r.acomptePct || 0) + '"> <span class="unite">%</span></span></label>' +
      '</div></div>' +
      '<div class="carte" style="overflow:auto"><h2>Lignes du devis<span class="esp"></span>' + (verrou ? '' : '<button class="btn mini" id="l-plus">+ Ligne</button><button class="btn mini" id="l-cat">+ Depuis les articles</button><label class="btn mini">Importer un lot…<input type="file" id="l-imp" accept=".json,.csv,.txt" hidden></label>') + '</h2>' +
      '<datalist id="dl-lots">' + lotsConnus.map(function (x) { return '<option value="' + e(x) + '">'; }).join('') + '</datalist>' +
      '<table class="t" id="lignes"><thead><tr><th>Lot</th><th style="min-width:200px">Désignation</th><th>Unité</th><th class="num">Qté</th><th class="num" title="Prix d’achat HT unitaire">Achat</th><th class="num" title="Chute / perte">Chute %</th><th class="num" title="Heures de main-d’œuvre par unité">h/u</th><th class="num" title="Coefficient propre à la ligne (vide = coefficient de la variante)">Coef</th><th class="num" title="Prix de vente imposé (vide = calculé)">PU imposé</th><th>TVA</th><th>Fournisseur</th><th class="num">PU HT</th><th class="num">Total HT</th><th class="num">Marge</th><th></th></tr></thead><tbody>' +
      (v.lignes.length ? v.lignes.map(function (l, i) {
        var dis = verrou ? ' disabled' : '';
        return '<tr data-i="' + i + '"><td><input list="dl-lots" data-k="lot" value="' + e(l.lot) + '" style="min-width:120px"' + dis + '></td>' +
          '<td><input data-k="designation" value="' + e(l.designation) + '"' + dis + '>' + (l.source && l.source !== 'saisie' ? '<span class="badge-src">' + e(l.source) + '</span>' : '') + '</td>' +
          '<td><input data-k="unite" value="' + e(l.unite || '') + '" style="width:48px"' + dis + '></td>' +
          ['qte', 'achat', 'chute', 'heures', 'coef', 'pv'].map(function (k) { return '<td><input class="n" data-k="' + k + '" value="' + e(l[k] == null ? '' : String(l[k]).replace('.', ',')) + '" style="width:' + (k === 'chute' || k === 'heures' || k === 'coef' ? 52 : 74) + 'px"' + dis + '></td>'; }).join('') +
          '<td><select data-k="tva"' + dis + '><option value="">défaut</option>' + C.TVA.map(function (x) { return '<option value="' + x + '"' + (l.tva !== '' && l.tva != null && +l.tva === x ? ' selected' : '') + '>' + nf(x, x % 1 ? 1 : 0) + ' %</option>'; }).join('') + '</select></td>' +
          '<td><select data-k="fournisseurId" style="min-width:110px"' + dis + '><option value=""></option>' + fs.map(function (f) { return '<option value="' + e(f.id) + '"' + (l.fournisseurId === f.id ? ' selected' : '') + '>' + e(f.nom) + '</option>'; }).join('') + '</select></td>' +
          '<td class="num" data-c="pu"></td><td class="num" data-c="tot"></td><td class="num" data-c="mg"></td>' +
          '<td style="white-space:nowrap">' + (verrou ? '' : '<button class="btn mini" data-act="four" title="Fournisseurs proches">🚚</button> <button class="btn mini" data-act="dup" title="Dupliquer">⧉</button> <button class="btn mini" data-act="haut" title="Monter">↑</button> <button class="btn mini dang" data-act="sup" title="Supprimer">✕</button>') + '</td></tr>';
      }).join('') : '<tr><td colspan="15" class="vide"><b>Aucune ligne</b>Ajoutez une ligne, choisissez dans vos articles ou importez un lot d’un autre logiciel.</td></tr>') +
      '</tbody></table></div>' +
      (d.statut === 'accepte' ? '<div class="carte" id="reel"><h2>Réel du chantier (rentabilité)</h2><div class="form">' +
        '<label>Achats réels HT<span><input type="number" step="0.01" data-reel="achats" value="' + e(d.reel.achats) + '"> €</span></label>' +
        '<label>Heures réelles<span><input type="number" step="0.5" data-reel="heures" value="' + e(d.reel.heures) + '"> h</span></label>' +
        '<label>Autres frais (location, transport…)<span><input type="number" step="0.01" data-reel="autres" value="' + e(d.reel.autres) + '"> €</span></label>' +
        '<label>Facturé HT (vide = devis)<span><input type="number" step="0.01" data-reel="factureHT" value="' + e(d.reel.factureHT) + '"> €</span></label>' +
        '</div><div id="rent" style="margin-top:12px"></div></div>' : '') +
      '<div class="carte"><h2>Notes internes</h2><textarea data-f="notes" rows="3" style="width:100%;border:1px solid var(--line);border-radius:7px;padding:8px;background:var(--surface)">' + e(d.notes) + '</textarea>' +
      '<p class="unite">Historique : ' + (d.historique || []).map(function (h) { return dateFr(h.quand) + ' ' + e(h.quoi); }).join(' · ') + '</p></div>' +
      '</div><div class="totaux"><div class="carte" id="tot"></div><div class="carte" id="sugg" hidden></div></div></div>';

    /* datalists depuis la base commune */
    if (S && S.base) S.base.charger().then(function (b) {
      $('#dl-clients').innerHTML = b.client.map(function (x) { return '<option value="' + e(x.nom) + '">'; }).join('');
      $('#dl-chantiers').innerHTML = b.chantier.map(function (x) { return '<option value="' + e(x.nom) + '">'; }).join('');
    }).catch(function () {});

    /* Champs du devis */
    $$('[data-f]', c).forEach(function (inp) {
      inp.oninput = function () {
        var p = inp.dataset.f.split('.');
        if (p.length === 2) d[p[0]][p[1]] = inp.value; else d[p[0]] = inp.value;
        if (inp.dataset.f === 'titre') titre(d.numero + ' — ' + inp.value);
        sauverPlusTard(d);
      };
    });
    $('[data-f="chantier.nom"]', c).onchange = function () {
      if (!S || !S.base) return;
      S.base.liste('chantier').then(function (l) {
        var x = l.find(function (y) { return S.u.norm(y.nom) === S.u.norm(d.chantier.nom); });
        if (x && x.lat != null && d.chantier.lat == null) { d.chantier.lat = x.lat; d.chantier.lon = x.lon; d.chantier.adresse = d.chantier.adresse || x.adresse || ''; D.enregistrerDevis(d); dessiner(); }
      });
    };
    $('[data-f="client.nom"]', c).onchange = function () {
      if (!S || !S.base) return;
      S.base.liste('client').then(function (l) {
        var x = l.find(function (y) { return S.u.norm(y.nom) === S.u.norm(d.client.nom); });
        if (x) { d.client.adresse = d.client.adresse || x.adresse || ''; d.client.cpVille = d.client.cpVille || x.ville || ''; d.client.tel = d.client.tel || x.tel || ''; d.client.email = d.client.email || x.email || ''; D.enregistrerDevis(d); dessiner(); }
      });
    };
    $('#b-geo').onclick = function () {
      var a = [d.chantier.adresse, d.chantier.nom].filter(Boolean).join(' ');
      D.geocoder(a).then(function (g) { d.chantier.lat = g.lat; d.chantier.lon = g.lon; D.enregistrerDevis(d); toast('Chantier localisé : ' + g.label, 'ok'); dessiner(); })
        .catch(function (err) {
          var s = window.prompt('Localisation automatique impossible (' + err.message + ').\nCollez les coordonnées « latitude, longitude » (clic droit dans Google Maps) :', '');
          var m = s && /(-?\d+[.,]\d+)\s*[,; ]\s*(-?\d+[.,]\d+)/.exec(s);
          if (m) { d.chantier.lat = C.num(m[1]); d.chantier.lon = C.num(m[2]); D.enregistrerDevis(d); dessiner(); }
        });
    };

    /* Statut et actions */
    $('#retour').onclick = function () { aller('devis'); };
    $$('[data-statut]', c).forEach(function (b) { b.onclick = function () {
      D.enregistrerDevis(d); D.changerStatut(d, b.dataset.statut);
      if (b.dataset.statut === 'envoye' && S) S.badges.gagner('devis-envoye', 5, 'Devis ' + d.numero + ' envoyé');
      if (b.dataset.statut === 'accepte') toast('Devis accepté : les fournitures sont ajoutées aux fournitures connues', 'ok');
      dessiner();
    }; });
    $('#b-dup').onclick = function () { var x = D.dupliquer(d); toast('Copie créée : ' + x.numero, 'ok'); ouvrirDevis(x.id); };
    $('#b-pdf').onclick = function () { D.enregistrerDevis(d); try { DG_PDF_TELECHARGER(d); } catch (err) { toast(err.message, 'bad'); } };
    $('#b-xls').onclick = function () { exporterDevisExcel(d); };
    $('#b-sup').onclick = function () {
      S.ui.confirmer('Mettre le devis ' + d.numero + ' à la corbeille ? (récupérable 30 jours)', function () {
        D.supprimerDevis(d.id); S.corbeille.jeter('devis', d, d.numero + ' ' + d.titre, function (o) { D.enregistrerDevis(o); dessiner(); }); aller('devis');
      });
    };

    /* Variantes */
    $$('[data-v]', c).forEach(function (b) { b.onclick = function () { etat.varianteVue = +b.dataset.v; dessiner(); }; });
    if ($('#v-plus')) $('#v-plus').onclick = function () {
      var lettre = String.fromCharCode(65 + d.variantes.length);
      d.variantes.push({nom: lettre, lignes: JSON.parse(JSON.stringify(v.lignes)), reglages: Object.assign({}, v.reglages)});
      etat.varianteVue = d.variantes.length - 1; D.enregistrerDevis(d); toast('Variante ' + lettre + ' créée (copie de ' + v.nom + ')', 'ok'); dessiner();
    };
    if ($('#v-ret')) $('#v-ret').onclick = function () { d.varianteRetenue = vi; D.enregistrerDevis(d); dessiner(); };
    if ($('#v-ren')) $('#v-ren').onclick = function () { var n = window.prompt('Nom de la variante :', v.nom); if (n) { v.nom = n.trim(); D.enregistrerDevis(d); dessiner(); } };
    if ($('#v-sup')) $('#v-sup').onclick = function () {
      S.ui.confirmer('Supprimer la variante ' + v.nom + ' ?', function () { d.variantes.splice(vi, 1); d.varianteRetenue = 0; etat.varianteVue = 0; D.enregistrerDevis(d); dessiner(); });
    };
    if ($('#v-comp')) $('#v-comp').onclick = function () {
      var comp = C.comparerVariantes(d.variantes);
      ouvrirDetail('Comparer les variantes', '<table class="t"><thead><tr><th>Variante</th><th class="num">HT</th><th class="num">TTC</th><th class="num">Marge</th><th class="num">Heures</th></tr></thead><tbody>' +
        comp.map(function (x, i) { return '<tr><td>' + e(x.nom) + (i === (d.varianteRetenue || 0) ? ' ★' : '') + '</td><td class="num">' + eur(x.ht) + '</td><td class="num">' + eur(x.ttc) + '</td><td class="num">' + eur(x.marge) + '<br><span class="unite">' + nf(x.taux, 1) + ' %</span></td><td class="num">' + nf(x.heures, 1) + '</td></tr>'; }).join('') +
        '</tbody></table><p class="unite">Chaque variante peut être exportée en PDF séparément : ouvrez-la puis « PDF du devis » en la retenant, ou utilisez le bouton ci-dessous.</p>',
        d.variantes.map(function (x, i) { return '<button class="btn mini" data-pdfv="' + i + '">PDF ' + e(x.nom) + '</button>'; }).join(''),
        function (p) { $$('[data-pdfv]', p).forEach(function (b) { b.onclick = function () { DG_PDF_TELECHARGER(d, d.variantes[+b.dataset.pdfv]); }; }); });
    };

    /* Réglages de la variante */
    $$('[data-r]', c).forEach(function (inp) {
      inp.oninput = inp.onchange = function () { r[inp.dataset.r] = C.num(inp.value); if (inp.dataset.r === 'coef') $('#eq-marge').textContent = '= ' + nf(C.coefVersMarge(r.coef), 1) + ' % de marge'; majCalc(); sauverPlusTard(d); };
    });

    /* Lignes */
    $$('#lignes tr[data-i]', c).forEach(function (tr) {
      var i = +tr.dataset.i, l = v.lignes[i];
      $$('[data-k]', tr).forEach(function (inp) {
        inp.oninput = inp.onchange = function () {
          var k = inp.dataset.k;
          if (['qte', 'achat', 'chute', 'heures'].indexOf(k) >= 0) l[k] = C.num(inp.value);
          else if (k === 'coef' || k === 'pv' || k === 'tva') l[k] = inp.value.trim() === '' ? (k === 'tva' ? '' : null) : C.num(inp.value);
          else l[k] = inp.value;
          majCalc(); sauverPlusTard(d);
        };
      });
      $$('[data-act]', tr).forEach(function (b) { b.onclick = function () {
        var a = b.dataset.act;
        if (a === 'sup') { var x = v.lignes.splice(i, 1)[0]; D.enregistrerDevis(d); dessiner(); toast('Ligne « ' + (x.designation || '') + ' » supprimée — Ctrl+Z pour annuler', 'info'); }
        if (a === 'dup') { v.lignes.splice(i + 1, 0, JSON.parse(JSON.stringify(l))); D.enregistrerDevis(d); dessiner(); }
        if (a === 'haut' && i > 0) { v.lignes.splice(i - 1, 0, v.lignes.splice(i, 1)[0]); D.enregistrerDevis(d); dessiner(); }
        if (a === 'four') panneauFournisseurs(d, l, function () { D.enregistrerDevis(d); dessiner(); });
      }; });
    });
    if ($('#l-plus')) $('#l-plus').onclick = function () {
      var der = v.lignes[v.lignes.length - 1];
      v.lignes.push({lot: der ? der.lot : 'Lot 1', designation: '', unite: 'u', qte: 1, achat: 0, chute: 0, heures: 0, coef: null, pv: null, tva: '', source: 'saisie'});
      D.enregistrerDevis(d); dessiner();
      var ins = $$('#lignes tr[data-i] [data-k="designation"]'); if (ins.length) ins[ins.length - 1].focus();
    };
    if ($('#l-cat')) $('#l-cat').onclick = function () { panneauArticles(d, v); };
    if ($('#l-imp')) $('#l-imp').onchange = function (ev) {
      var f = ev.target.files[0]; if (!f) return;
      f.text().then(function (t) {
        var lignes = C.importer(t, f.name.replace(/\.[^.]+$/, ''));
        lignes.forEach(function (x) { v.lignes.push(x); });
        D.enregistrerDevis(d); toast(lignes.length + ' ligne(s) importée(s)', 'ok'); dessiner();
      }).catch(function (err) { toast('Import impossible : ' + err.message, 'bad'); });
    };

    /* Réel */
    $$('[data-reel]', c).forEach(function (inp) { inp.oninput = function () { d.reel[inp.dataset.reel] = inp.value; majRent(); sauverPlusTard(d); }; });

    function majRent() {
      var z = $('#rent'); if (!z) return;
      var x = C.rentabilite(D.variante(d), d.reel);
      z.innerHTML = '<table class="t"><thead><tr><th></th><th class="num">Prévu</th><th class="num">Réel</th><th class="num">Écart</th></tr></thead><tbody>' +
        '<tr><td>Coût</td><td class="num">' + eur(x.prevu.revient) + '</td><td class="num">' + eur(x.reel.cout) + '</td><td class="num ' + (x.ecart.cout > 0 ? 'bad' : 'ok') + '">' + (x.ecart.cout > 0 ? '+' : '') + eur(x.ecart.cout) + ' (' + nf(x.ecart.coutPct, 1) + ' %)</td></tr>' +
        '<tr><td>Heures</td><td class="num">' + nf(x.prevu.heures, 1) + '</td><td class="num">' + nf(x.reel.heures, 1) + '</td><td class="num ' + (x.ecart.heures > 0 ? 'bad' : 'ok') + '">' + (x.ecart.heures > 0 ? '+' : '') + nf(x.ecart.heures, 1) + ' h</td></tr>' +
        '<tr><td><b>Marge</b></td><td class="num">' + eur(x.prevu.marge) + '<br><span class="unite">' + nf(x.prevu.taux, 1) + ' %</span></td><td class="num"><b>' + eur(x.reel.marge) + '</b><br><span class="unite">' + nf(x.reel.taux, 1) + ' %</span></td><td class="num ' + (x.ecart.marge < 0 ? 'bad' : 'ok') + '">' + (x.ecart.marge > 0 ? '+' : '') + eur(x.ecart.marge) + '</td></tr></tbody></table>';
    }

    function majCalc() {
      var t = C.devis(v);
      $$('#lignes tr[data-i]').forEach(function (tr) {
        var x = t.lignes[+tr.dataset.i]; if (!x) return;
        $('[data-c="pu"]', tr).textContent = nf(x.calc.puHT);
        $('[data-c="tot"]', tr).textContent = nf(x.calc.totalHT);
        var mg = $('[data-c="mg"]', tr); mg.textContent = nf(x.calc.tauxMarge, 1) + ' %'; mg.className = 'num ' + (x.calc.tauxMarge < 10 ? 'bad' : x.calc.tauxMarge < 18 ? 'warn' : '');
      });
      $('#tot').innerHTML = '<h2>Totaux — variante ' + e(v.nom) + '</h2>' +
        t.lots.map(function (l) { return '<div class="l s"><span>' + e(l.nom) + '</span><span>' + eur(l.ht) + '</span></div>'; }).join('') +
        (t.remise ? '<div class="l"><span>Total HT brut</span><span>' + eur(t.brutHT) + '</span></div><div class="l"><span>Remise</span><span>− ' + eur(t.remise) + '</span></div>' : '') +
        '<div class="l"><span><b>Total HT</b></span><span><b>' + eur(t.netHT) + '</b></span></div>' +
        t.tvas.map(function (x) { return '<div class="l s"><span>TVA ' + nf(x.taux, x.taux % 1 ? 1 : 0) + ' % sur ' + eur(x.base) + '</span><span>' + eur(x.montant) + '</span></div>'; }).join('') +
        '<div class="l g"><span>Total TTC</span><span>' + eur(t.ttc) + '</span></div>' +
        (t.acompte ? '<div class="l s"><span>Acompte ' + nf(r.acomptePct, 0) + ' %</span><span>' + eur(t.acompte) + '</span></div>' : '') +
        '<hr style="border:0;border-top:1px solid var(--line);margin:10px 0">' +
        '<div class="l"><span>Coût de revient</span><span>' + eur(t.revient) + '</span></div>' +
        '<div class="l"><span>Marge</span><span class="' + (t.tauxMarge < 15 ? 'warn' : 'ok') + '"><b>' + eur(t.marge) + '</b> · ' + nf(t.tauxMarge, 1) + ' %</span></div>' +
        '<div class="l s"><span>Coefficient moyen</span><span>' + nf(t.coefMoyen, 3) + '</span></div>' +
        '<div class="l s"><span>Main-d’œuvre</span><span>' + nf(t.heures, 1) + ' h</span></div>' +
        '<p class="unite" style="margin:8px 0 0">' + e(C.euros(t.ttc)) + ' TTC</p>';
      /* garde-fou qualité */
      var pb = window.DG_ANOMALIES ? window.DG_ANOMALIES(t) : [];
      if (pb.length && Q) Q.alerte('Totaux incohérents sur ' + d.numero + ' : ' + pb.join(' ; '));
      /* suggestions */
      var sg = [];
      if (t.tauxMarge > 0 && t.tauxMarge < 15) sg.push('Marge faible (' + nf(t.tauxMarge, 1) + ' %) : vérifiez le coefficient.');
      var sansPrix = v.lignes.filter(function (l) { return l.designation && !C.num(l.achat) && (l.pv == null || l.pv === ''); }).length;
      if (sansPrix) sg.push(sansPrix + ' ligne(s) sans prix d’achat ni prix imposé.');
      var sansQte = v.lignes.filter(function (l) { return l.designation && !C.num(l.qte); }).length;
      if (sansQte) sg.push(sansQte + ' ligne(s) avec une quantité nulle.');
      if (!d.client.nom) sg.push('Le client n’est pas renseigné.');
      if (!D.reglages().siret) sg.push('L’en-tête n’a pas de SIRET (Réglages du devis).');
      if (S) S.ia.contexte({type: 'devis', nom: d.numero + ' ' + d.titre, donnees: {client: d.client.nom, chantier: d.chantier.nom, variante: v.nom, ht: t.netHT, ttc: t.ttc, marge: t.tauxMarge, lots: t.lots.map(function (l) { return l.nom + ' ' + l.ht; }), lignes: v.lignes.slice(0, 40).map(function (l) { return [l.designation, l.qte, l.unite, l.achat].join(' '); })}});
      var z = $('#sugg'); z.hidden = !sg.length; z.innerHTML = '<h2>À vérifier</h2>' + sg.map(function (s) { return '<p style="margin:4px 0">💡 ' + e(s) + '</p>'; }).join('');
      majRent();
    }
    majCalc();
  };

  function exporterDevisExcel(d) {
    var feuilles = {};
    d.variantes.forEach(function (v) {
      var t = C.devis(v);
      feuilles['Variante ' + v.nom] = {lignes: t.lignes.map(function (l) { return {lot: l.lot, des: l.designation, u: l.unite, qte: l.calc.qte, achat: C.num(l.achat), chute: C.num(l.chute), h: C.num(l.heures), revient: l.calc.revient, pu: l.calc.puHT, tot: l.calc.totalHT, tva: l.calc.tva, marge: l.calc.marge}; })
        .concat([{des: 'TOTAL HT', tot: t.netHT}, {des: 'TVA', tot: t.tva}, {des: 'TOTAL TTC', tot: t.ttc}, {des: 'Coût de revient', tot: t.revient}, {des: 'Marge', tot: t.marge}]),
        colonnes: [{cle: 'lot', titre: 'Lot'}, {cle: 'des', titre: 'Désignation'}, {cle: 'u', titre: 'Unité'}, {cle: 'qte', titre: 'Quantité'}, {cle: 'achat', titre: 'Achat HT'}, {cle: 'chute', titre: 'Chute %'}, {cle: 'h', titre: 'h/u'}, {cle: 'revient', titre: 'Revient'}, {cle: 'pu', titre: 'PU HT'}, {cle: 'tot', titre: 'Total HT'}, {cle: 'tva', titre: 'TVA %'}, {cle: 'marge', titre: 'Marge'}]};
    });
    S.exports.exporterExcel(d.numero + ' ' + d.titre, feuilles);
  }

  /* Choisir dans les articles (prix lissé) */
  function panneauArticles(d, v) {
    var arts = D.articles(), fs = D.fournisseurs();
    if (!arts.length) { toast('Aucun article : créez-les dans « Articles et prix »', 'info'); return; }
    ouvrirDetail('Ajouter depuis les articles', '<input class="filtre" id="pa-f" placeholder="Chercher un article…" style="width:100%;margin-bottom:10px"><div id="pa-l"></div><p class="unite">Le prix d’achat proposé est le prix lissé des 12 derniers mois, projeté à la date des travaux avec la hausse prévue (' + nf(D.reglages().hausseAnnuelle, 1) + ' %/an).</p>', '', function (p) {
      function rendre() {
        var q = S.u.norm($('#pa-f').value);
        $('#pa-l', p).innerHTML = '<table class="t"><tbody>' + arts.filter(function (a) { return !q || S.u.norm(a.designation + ' ' + a.ref + ' ' + a.categorie).indexOf(q) >= 0; }).map(function (a) {
          var pl = D.prixLisse(a, d.dateTravaux);
          return '<tr class="cl" data-a="' + e(a.id) + '"><td><b>' + e(a.designation) + '</b><br><span class="unite">' + e(a.ref || '') + ' · ' + e(a.categorie || '') + '</span></td><td class="num">' + (pl ? eur(pl.prix) + '<br><span class="unite">/' + e(a.unite) + '</span>' : '<span class="unite">pas de prix</span>') + '</td></tr>';
        }).join('') + '</tbody></table>';
        $$('[data-a]', p).forEach(function (tr) { tr.onclick = function () {
          var a = D.article(tr.dataset.a), pl = D.prixLisse(a, d.dateTravaux);
          var meilleur = Object.keys(D.prixParFournisseur(a))[0] || '';
          var der = v.lignes[v.lignes.length - 1];
          v.lignes.push({lot: der ? der.lot : (a.categorie || 'Lot 1'), designation: a.designation, unite: a.unite, qte: 1, achat: pl ? pl.prix : 0, chute: 0, heures: C.num(a.heures), coef: null, pv: null, tva: '', fournisseurId: meilleur, articleId: a.id, source: 'articles'});
          D.enregistrerDevis(d); toast('« ' + a.designation + ' » ajouté', 'ok'); dessiner(); panneauArticles(d, v);
        }; });
      }
      $('#pa-f').oninput = rendre; rendre(); $('#pa-f').focus();
    });
  }

  /* Fournisseurs proches pour une ligne */
  function panneauFournisseurs(d, l, apres) {
    var R = D.reglages(), a = l.articleId ? D.article(l.articleId) : null;
    var cat = a ? a.categorie : '';
    var html = '<div class="form"><label>Catégorie<select id="pf-cat"><option value="">Toutes</option>' + R.categories.map(function (x) { return '<option' + (x === cat ? ' selected' : '') + '>' + e(x) + '</option>'; }).join('') + '</select></label>' +
      '<label>Voyages<input id="pf-v" type="number" min="1" value="1"></label></div><div id="pf-r" style="margin-top:12px"></div>' +
      (d.chantier.lat == null ? '<p class="warn">Le chantier n’est pas localisé : cliquez sur « 📍 Localiser » dans le devis pour classer par distance.</p>' : '');
    ouvrirDetail('Fournisseurs pour « ' + (l.designation || 'cette ligne') + ' »', html, '', function (p) {
      function rendre() {
        var prix = {};
        if (a) { var pp = D.prixParFournisseur(a); Object.keys(pp).forEach(function (k) { prix[k] = C.arr(pp[k] * C.num(l.qte) * (1 + C.num(l.chute) / 100)); }); }
        var res = C.choisirFournisseurs(D.fournisseurs(), $('#pf-cat', p).value, d.chantier, {euroParKm: R.euroParKm, voyages: C.num($('#pf-v', p).value) || 1, prixParFournisseur: prix});
        $('#pf-r', p).innerHTML = res.length ? '<table class="t"><thead><tr><th>Fournisseur</th><th class="num">Distance</th><th class="num">Transport</th><th class="num">Fourniture</th><th class="num">Total</th><th></th></tr></thead><tbody>' +
          res.map(function (x, i) { return '<tr><td>' + (i === 0 ? '🥇 ' : '') + '<b>' + e(x.fournisseur.nom) + '</b><br><span class="unite">' + e(x.fournisseur.adresse || '') + '</span></td><td class="num">' + (x.distance == null ? '?' : nf(x.distance, 0) + ' km') + '</td><td class="num">' + (x.transport == null ? '?' : eur(x.transport)) + '</td><td class="num">' + (x.prix == null ? '—' : eur(x.prix)) + '</td><td class="num">' + (x.total == null ? '—' : '<b>' + eur(x.total) + '</b>') + '</td><td><button class="btn mini" data-pf="' + e(x.fournisseur.id) + '">Choisir</button></td></tr>'; }).join('') +
          '</tbody></table><p class="unite">Transport = aller-retour × ' + nf(R.euroParKm) + ' €/km × voyages (réglable dans Réglages du devis). Distances à vol d’oiseau.</p>'
          : '<p class="vide"><b>Aucun fournisseur dans cette catégorie</b>Ajoutez-en dans « Fournisseurs ».</p>';
        $$('[data-pf]', p).forEach(function (b) { b.onclick = function () { l.fournisseurId = b.dataset.pf; fermerDetail(); apres(); }; });
      }
      $('#pf-cat', p).onchange = rendre; $('#pf-v', p).oninput = rendre; rendre();
    });
  }

  /* ---------- Fournisseurs ---------- */
  ECRANS.fournisseurs = function (c) {
    titre('Fournisseurs');
    var l = filtrer(D.fournisseurs(), function (f) { return [f.nom, (f.categories || []).join(' '), f.adresse, f.remarque].join(' '); });
    l = trier(l, 'four', {nom: function (f) { return f.nom; }, cat: function (f) { return (f.categories || []).join(','); }, ville: function (f) { return f.adresse || ''; }});
    var R = D.reglages();
    c.innerHTML = '<div class="barre-outils"><input class="filtre" placeholder="Filtrer (nom, catégorie, ville)…"><span style="flex:1"></span><button class="btn prim" id="f-new">+ Fournisseur</button></div>' +
      '<div class="carte"><h2>Trouver le bon fournisseur pour un chantier</h2><div class="form"><label>Devis / chantier<select id="tf-d"><option value="">—</option>' +
      D.tousDevis().filter(function (d) { return d.chantier.lat != null; }).map(function (d) { return '<option value="' + e(d.id) + '">' + e(d.numero + ' — ' + (d.chantier.nom || d.titre)) + '</option>'; }).join('') + '</select></label>' +
      '<label>Catégorie<select id="tf-c"><option value="">Toutes</option>' + R.categories.map(function (x) { return '<option>' + e(x) + '</option>'; }).join('') + '</select></label></div><div id="tf-r"></div></div>' +
      '<div class="carte">' + (l.length ? '<table class="t"><thead><tr><th data-col="nom">Nom</th><th data-col="cat">Catégories</th><th data-col="ville">Adresse</th><th>Contact</th><th>Position</th></tr></thead><tbody>' +
        l.map(function (f) { return '<tr class="cl" data-f="' + e(f.id) + '"><td><b>' + e(f.nom) + '</b></td><td>' + (f.categories || []).map(function (x) { return '<span class="badge-src">' + e(x) + '</span>'; }).join(' ') + '</td><td>' + e(f.adresse || '') + '</td><td>' + e([f.tel, f.email].filter(Boolean).join(' · ')) + '</td><td>' + (f.lat != null ? '📍' : '<span class="unite">non localisé</span>') + '</td></tr>'; }).join('') +
        '</tbody></table>' : '<p class="vide"><b>Aucun fournisseur</b>Ajoutez vos fournisseurs avec leurs catégories et leur adresse : le logiciel proposera le plus proche ou le moins cher rendu chantier.</p>') + '</div>';
    brancherFiltre(c); brancherTri(c, 'four');
    $('#f-new').onclick = function () { ficheFournisseur({categories: []}); };
    $$('[data-f]', c).forEach(function (tr) { tr.onclick = function () { ficheFournisseur(D.fournisseur(tr.dataset.f)); }; });
    function tf() {
      var d = D.devis($('#tf-d').value);
      if (!d) { $('#tf-r').innerHTML = '<p class="unite">Choisissez un devis dont le chantier est localisé.</p>'; return; }
      var res = C.choisirFournisseurs(D.fournisseurs(), $('#tf-c').value, d.chantier, {euroParKm: R.euroParKm});
      $('#tf-r').innerHTML = '<table class="t" style="margin-top:10px"><tbody>' + res.map(function (x, i) { return '<tr><td>' + (i === 0 ? '🥇 ' : '') + e(x.fournisseur.nom) + '</td><td>' + (x.fournisseur.categories || []).join(', ') + '</td><td class="num">' + (x.distance == null ? '?' : nf(x.distance, 0) + ' km') + '</td><td class="num">' + (x.transport == null ? '' : eur(x.transport) + ' de transport') + '</td></tr>'; }).join('') + '</tbody></table>';
    }
    $('#tf-d').onchange = tf; $('#tf-c').onchange = tf; tf();
  };
  function ficheFournisseur(f) {
    var R = D.reglages();
    ouvrirDetail(f.id ? f.nom : 'Nouveau fournisseur', '<div class="form">' +
      '<label class="large">Nom<input id="ff-nom" value="' + e(f.nom) + '"></label>' +
      '<label class="large">Adresse<input id="ff-adr" value="' + e(f.adresse) + '"></label>' +
      '<label class="large">Position<span style="display:flex;gap:6px;align-items:center"><button class="btn mini" id="ff-geo">📍 Localiser l’adresse</button><span class="unite" id="ff-pos">' + (f.lat != null ? nf(f.lat, 4) + ', ' + nf(f.lon, 4) : 'non localisé') + '</span></span></label>' +
      '<label>Téléphone<input id="ff-tel" value="' + e(f.tel) + '"></label><label>E-mail<input id="ff-mail" value="' + e(f.email) + '"></label>' +
      '<label class="large">Catégories<span style="display:flex;flex-wrap:wrap;gap:6px 12px">' + R.categories.map(function (x) { return '<span><input type="checkbox" value="' + e(x) + '"' + ((f.categories || []).indexOf(x) >= 0 ? ' checked' : '') + '> ' + e(x) + '</span>'; }).join('') + '</span></label>' +
      '<label class="large">Remarques (délais, franco, contact…)<textarea id="ff-rem" rows="3">' + e(f.remarque) + '</textarea></label></div>',
      (f.id ? '<button class="btn dang" id="ff-sup">Supprimer</button><span style="flex:1"></span>' : '') + '<button class="btn" data-x2>Annuler</button><button class="btn prim" id="ff-ok">Enregistrer</button>', function (p) {
        var pos = {lat: f.lat, lon: f.lon};
        $('[data-x2]', p).onclick = fermerDetail;
        $('#ff-geo', p).onclick = function () { D.geocoder($('#ff-adr', p).value).then(function (g) { pos = g; $('#ff-pos', p).textContent = g.label + ' (' + nf(g.lat, 4) + ', ' + nf(g.lon, 4) + ')'; }).catch(function (err) { toast(err.message, 'bad'); }); };
        $('#ff-ok', p).onclick = function () {
          if (!$('#ff-nom', p).value.trim()) { toast('Le nom est obligatoire', 'bad'); return; }
          D.enregistrerFournisseur(Object.assign(f, {nom: $('#ff-nom', p).value.trim(), adresse: $('#ff-adr', p).value.trim(), tel: $('#ff-tel', p).value.trim(), email: $('#ff-mail', p).value.trim(), remarque: $('#ff-rem', p).value,
            lat: pos.lat == null ? null : pos.lat, lon: pos.lon == null ? null : pos.lon, categories: $$('input[type=checkbox]:checked', p).map(function (x) { return x.value; })}));
          if (S && S.base) S.base.enregistrer('fournisseur', {nom: f.nom, adresse: f.adresse, tel: f.tel, email: f.email, lat: f.lat, lon: f.lon, source: 'Devis Global'}).catch(function () {});
          fermerDetail(); toast('Fournisseur enregistré', 'ok'); dessiner();
        };
        if ($('#ff-sup', p)) $('#ff-sup', p).onclick = function () { D.supprimerFournisseur(f.id); S.corbeille.jeter('fournisseur', f, f.nom, function (o) { D.enregistrerFournisseur(o); dessiner(); }); fermerDetail(); dessiner(); };
      });
  }

  /* ---------- Articles et prix ---------- */
  ECRANS.articles = function (c) {
    titre('Articles et prix');
    var R = D.reglages();
    var l = filtrer(D.articles(), function (a) { return [a.ref, a.designation, a.categorie].join(' '); });
    l = trier(l, 'art', {ref: function (a) { return a.ref || ''; }, des: function (a) { return a.designation; }, cat: function (a) { return a.categorie || ''; },
      der: function (a) { var r = (a.releves || []).slice().sort(function (x, y) { return x.date < y.date ? 1 : -1; })[0]; return r ? C.num(r.prix) : 0; }, lis: function (a) { var p = D.prixLisse(a); return p ? p.prix : 0; }});
    c.innerHTML = '<div class="barre-outils"><input class="filtre" placeholder="Filtrer (référence, désignation, catégorie)…"><span style="flex:1"></span><span class="unite">Hausse prévue : ' + nf(R.hausseAnnuelle, 1) + ' %/an</span><button class="btn prim" id="a-new">+ Article</button></div>' +
      '<div class="carte">' + (l.length ? '<table class="t"><thead><tr><th data-col="ref">Réf.</th><th data-col="des">Désignation</th><th>Unité</th><th data-col="cat">Catégorie</th><th class="num" data-col="der">Dernier prix</th><th class="num" data-col="lis">Prix lissé</th><th class="num">Relevés</th><th>Dernier relevé</th></tr></thead><tbody>' +
        l.map(function (a) {
          var rs = (a.releves || []).slice().sort(function (x, y) { return x.date < y.date ? 1 : -1; }), der = rs[0], pl = D.prixLisse(a);
          var vieux = der && (Date.now() - new Date(der.date)) / 864e5 > 180;
          return '<tr class="cl" data-a="' + e(a.id) + '"><td>' + e(a.ref || '') + '</td><td><b>' + e(a.designation) + '</b></td><td>' + e(a.unite) + '</td><td>' + e(a.categorie || '') + '</td><td class="num">' + (der ? eur(der.prix) : '—') + '</td><td class="num">' + (pl ? '<b>' + eur(pl.prix) + '</b>' : '—') + '</td><td class="num">' + rs.length + '</td><td class="' + (vieux ? 'warn' : '') + '">' + (der ? dateFr(der.date) + (vieux ? ' ⚠' : '') : '') + '</td></tr>';
        }).join('') + '</tbody></table>' : '<p class="vide"><b>Aucun article</b>Créez vos fournitures habituelles et notez les prix relevés chez vos fournisseurs : le logiciel calcule un prix lissé qui anticipe les hausses.</p>') + '</div>';
    brancherFiltre(c); brancherTri(c, 'art');
    $('#a-new').onclick = function () { ficheArticle({releves: [], unite: 'u'}); };
    $$('[data-a]', c).forEach(function (tr) { tr.onclick = function () { ficheArticle(D.article(tr.dataset.a)); }; });
  };
  function ficheArticle(a) {
    var R = D.reglages(), fs = D.fournisseurs();
    var rel = (a.releves || []).slice();
    function rendreReleves(p) {
      rel.sort(function (x, y) { return x.date < y.date ? 1 : -1; });
      var pl = C.prixLisse(rel, {hausseAnnuelle: R.hausseAnnuelle});
      var max = Math.max.apply(null, rel.map(function (r) { return C.num(r.prix); }).concat([1]));
      $('#fa-rel', p).innerHTML = (pl ? '<p>Prix lissé aujourd’hui : <b>' + eur(pl.prix) + '</b> <span class="unite">(' + pl.recents + ' relevé(s) de moins de 12 mois sur ' + pl.releves + ')</span></p>' : '<p class="unite">Pas encore de relevé de prix.</p>') +
        '<div class="barres">' + rel.slice(0, 12).map(function (r, i) { var f = fs.find(function (x) { return x.id === r.fournisseurId; }); return '<div class="barre"><span>' + dateFr(r.date) + '<br><span class="unite">' + e(f ? f.nom : '') + '</span></span><i style="width:' + Math.max(4, C.num(r.prix) / max * 100) + '%"></i><span class="num">' + eur(r.prix) + ' <button class="btn mini dang" data-rs="' + i + '">✕</button></span></div>'; }).join('') + '</div>';
      $$('[data-rs]', p).forEach(function (b) { b.onclick = function () { rel.splice(+b.dataset.rs, 1); rendreReleves(p); }; });
    }
    ouvrirDetail(a.id ? a.designation : 'Nouvel article', '<div class="form">' +
      '<label>Référence<input id="fa-ref" value="' + e(a.ref) + '"></label><label>Unité<input id="fa-u" value="' + e(a.unite || 'u') + '"></label>' +
      '<label class="large">Désignation<input id="fa-des" value="' + e(a.designation) + '"></label>' +
      '<label>Catégorie<select id="fa-cat"><option value=""></option>' + R.categories.map(function (x) { return '<option' + (x === a.categorie ? ' selected' : '') + '>' + e(x) + '</option>'; }).join('') + '</select></label>' +
      '<label>Main-d’œuvre par unité<span><input id="fa-h" type="number" step="0.01" value="' + e(a.heures || 0) + '"> h</span></label></div>' +
      '<h3 style="font-size:14px;margin:18px 0 8px">Relevés de prix</h3><div class="form"><label>Date<input id="fa-d" type="date" value="' + new Date().toISOString().slice(0, 10) + '"></label><label>Prix HT<input id="fa-p" type="number" step="0.01"></label>' +
      '<label>Fournisseur<select id="fa-f"><option value=""></option>' + fs.map(function (f) { return '<option value="' + e(f.id) + '">' + e(f.nom) + '</option>'; }).join('') + '</select></label><label>&nbsp;<button class="btn" id="fa-add">+ Ajouter le relevé</button></label></div><div id="fa-rel" style="margin-top:10px"></div>',
      (a.id ? '<button class="btn dang" id="fa-sup">Supprimer</button><span style="flex:1"></span>' : '') + '<button class="btn" data-x2>Annuler</button><button class="btn prim" id="fa-ok">Enregistrer</button>', function (p) {
        rendreReleves(p);
        $('[data-x2]', p).onclick = fermerDetail;
        $('#fa-add', p).onclick = function () {
          var prix = C.num($('#fa-p', p).value); if (!prix) { toast('Indiquez un prix', 'bad'); return; }
          rel.push({date: $('#fa-d', p).value, prix: prix, fournisseurId: $('#fa-f', p).value}); $('#fa-p', p).value = ''; rendreReleves(p);
        };
        $('#fa-ok', p).onclick = function () {
          if (!$('#fa-des', p).value.trim()) { toast('La désignation est obligatoire', 'bad'); return; }
          D.enregistrerArticle(Object.assign(a, {ref: $('#fa-ref', p).value.trim(), unite: $('#fa-u', p).value.trim() || 'u', designation: $('#fa-des', p).value.trim(), categorie: $('#fa-cat', p).value, heures: C.num($('#fa-h', p).value), releves: rel}));
          fermerDetail(); toast('Article enregistré', 'ok'); dessiner();
        };
        if ($('#fa-sup', p)) $('#fa-sup', p).onclick = function () { D.supprimerArticle(a.id); S.corbeille.jeter('article', a, a.designation, function (o) { D.enregistrerArticle(o); dessiner(); }); fermerDetail(); dessiner(); };
      });
  }

  /* ---------- Fournitures connues ---------- */
  ECRANS.achats = function (c) {
    titre('Fournitures connues');
    var fs = D.fournisseurs(), nomF = function (i) { var f = fs.find(function (x) { return x.id === i; }); return f ? f.nom : ''; };
    var g = filtrer(D.fournituresConnues(), function (x) { return [x.designation, nomF(x.fournisseurId), x.chantiers.join(' ')].join(' '); });
    c.innerHTML = '<div class="barre-outils"><input class="filtre" placeholder="Filtrer…"><span style="flex:1"></span><button class="btn" id="ac-new">+ Noter un achat</button></div>' +
      '<div class="carte"><h2>Fournitures déjà achetées ou utilisées au moins une fois</h2>' + (g.length ? '<table class="t"><thead><tr><th>Fourniture</th><th>Unité</th><th class="num">Fois</th><th class="num">Quantité totale</th><th class="num">Dernier prix</th><th>Dernier fournisseur</th><th>Dernière fois</th><th>Chantiers</th></tr></thead><tbody>' +
        g.map(function (x) { return '<tr><td><b>' + e(x.designation) + '</b></td><td>' + e(x.unite) + '</td><td class="num">' + x.fois + '</td><td class="num">' + nf(x.qte, x.qte % 1 ? 2 : 0) + '</td><td class="num">' + eur(x.dernierPrix) + '</td><td>' + e(nomF(x.fournisseurId)) + '</td><td>' + dateFr(x.derniereDate) + '</td><td class="unite">' + e(x.chantiers.slice(0, 3).join(', ')) + (x.chantiers.length > 3 ? '…' : '') + '</td></tr>'; }).join('') +
        '</tbody></table>' : '<p class="vide"><b>Rien pour l’instant</b>Les fournitures s’ajoutent ici automatiquement quand un devis passe en « Accepté ». Vous pouvez aussi noter un achat à la main.</p>') + '</div>' +
      '<div class="carte"><h2>Derniers achats notés</h2>' + (D.achats().length ? '<table class="t"><tbody>' + D.achats().slice(0, 30).map(function (a) { return '<tr><td>' + dateFr(a.date) + '</td><td>' + e(a.designation) + '</td><td class="num">' + nf(a.qte, a.qte % 1 ? 2 : 0) + ' ' + e(a.unite) + '</td><td class="num">' + eur(a.prix) + '</td><td>' + e(nomF(a.fournisseurId)) + '</td><td class="unite">' + e(a.chantier || '') + ' ' + e(a.devis || '') + '</td><td><button class="btn mini dang" data-sa="' + e(a.id) + '">✕</button></td></tr>'; }).join('') + '</tbody></table>' : '<p class="unite">Aucun achat noté.</p>') + '</div>';
    brancherFiltre(c);
    $$('[data-sa]', c).forEach(function (b) { b.onclick = function () { D.supprimerAchat(b.dataset.sa); dessiner(); }; });
    $('#ac-new').onclick = function () {
      ouvrirDetail('Noter un achat', '<div class="form"><label class="large">Fourniture<input id="na-d" list="dl-art"></label><datalist id="dl-art">' + D.articles().map(function (a) { return '<option value="' + e(a.designation) + '">'; }).join('') + '</datalist>' +
        '<label>Date<input id="na-date" type="date" value="' + new Date().toISOString().slice(0, 10) + '"></label><label>Quantité<input id="na-q" type="number" step="0.01"></label><label>Unité<input id="na-u" value="u"></label><label>Prix unitaire HT<input id="na-p" type="number" step="0.01"></label>' +
        '<label>Fournisseur<select id="na-f"><option value=""></option>' + fs.map(function (f) { return '<option value="' + e(f.id) + '">' + e(f.nom) + '</option>'; }).join('') + '</select></label><label>Chantier<input id="na-c"></label></div>', '<button class="btn prim" id="na-ok">Enregistrer</button>', function (p) {
          $('#na-ok', p).onclick = function () {
            if (!$('#na-d', p).value.trim()) { toast('Indiquez la fourniture', 'bad'); return; }
            D.ajouterAchat({date: $('#na-date', p).value, designation: $('#na-d', p).value.trim(), qte: C.num($('#na-q', p).value), unite: $('#na-u', p).value, prix: C.num($('#na-p', p).value), fournisseurId: $('#na-f', p).value, chantier: $('#na-c', p).value, source: 'saisie'});
            var art = D.articles().find(function (a) { return S.u.norm(a.designation) === S.u.norm($('#na-d', p).value); });
            if (art && C.num($('#na-p', p).value)) { art.releves.push({date: $('#na-date', p).value, prix: C.num($('#na-p', p).value), fournisseurId: $('#na-f', p).value}); D.enregistrerArticle(art); toast('Prix ajouté aussi aux relevés de l’article', 'info'); }
            fermerDetail(); dessiner();
          };
        });
    };
  };

  /* ---------- Rentabilité ---------- */
  ECRANS.rentabilite = function (c) {
    titre('Rentabilité');
    var l = D.tousDevis().filter(function (d) { return d.statut === 'accepte'; });
    var lignes = l.map(function (d) { return {d: d, r: C.rentabilite(D.variante(d), d.reel), saisi: d.reel && (d.reel.achats !== '' || d.reel.heures !== '')}; });
    var avec = lignes.filter(function (x) { return x.saisi; });
    var tp = C.arr(avec.reduce(function (s, x) { return s + x.r.prevu.marge; }, 0)), tr = C.arr(avec.reduce(function (s, x) { return s + x.r.reel.marge; }, 0));
    var maxM = Math.max.apply(null, avec.map(function (x) { return Math.max(Math.abs(x.r.prevu.marge), Math.abs(x.r.reel.marge)); }).concat([1]));
    c.innerHTML = '<div class="kpis"><div class="kpi"><span>Chantiers acceptés</span><b>' + l.length + '</b><span>' + avec.length + ' avec le réel saisi</span></div>' +
      '<div class="kpi"><span>Marge prévue (chantiers saisis)</span><b>' + eur(tp) + '</b></div><div class="kpi"><span>Marge réelle</span><b class="' + (tr < tp ? 'warn' : 'ok') + '">' + eur(tr) + '</b><span>' + (tp ? (tr >= tp ? '+' : '') + nf((tr - tp) / Math.abs(tp) * 100, 1) + ' % par rapport au prévu' : '') + '</span></div></div>' +
      '<div class="carte"><h2>Devis comparé au réel</h2>' + (l.length ? '<table class="t"><thead><tr><th>Devis</th><th>Chantier</th><th class="num">HT</th><th class="num">Coût prévu</th><th class="num">Coût réel</th><th class="num">Marge prévue</th><th class="num">Marge réelle</th><th class="num">Heures (prévu / réel)</th></tr></thead><tbody>' +
        lignes.map(function (x) { return '<tr class="cl" data-devis="' + e(x.d.id) + '"><td><b>' + e(x.d.numero) + '</b><br><span class="unite">' + e(x.d.titre) + '</span></td><td>' + e(x.d.chantier.nom) + '</td><td class="num">' + eur(x.r.prevu.ht) + '</td><td class="num">' + eur(x.r.prevu.revient) + '</td><td class="num">' + (x.saisi ? eur(x.r.reel.cout) : '<span class="unite">à saisir</span>') + '</td><td class="num">' + nf(x.r.prevu.taux, 1) + ' %</td><td class="num ' + (x.saisi ? (x.r.reel.taux < x.r.prevu.taux - 3 ? 'bad' : 'ok') : '') + '">' + (x.saisi ? nf(x.r.reel.taux, 1) + ' %' : '—') + '</td><td class="num">' + nf(x.r.prevu.heures, 1) + ' / ' + (x.saisi ? nf(x.r.reel.heures, 1) : '—') + '</td></tr>'; }).join('') +
        '</tbody></table>' : '<p class="vide"><b>Aucun devis accepté</b>Quand un devis est accepté, saisissez ici (ou dans le devis) les achats et les heures réels pour voir ce que le chantier a vraiment rapporté.</p>') + '</div>' +
      (avec.length ? '<div class="carte"><h2>Marge prévue (vert) et réelle (orange)</h2><div class="barres">' + avec.map(function (x) { return '<div class="barre"><span>' + e(x.d.numero) + '</span><span><i style="width:' + Math.max(2, Math.abs(x.r.prevu.marge) / maxM * 100) + '%"></i><i class="r" style="margin-top:3px;width:' + Math.max(2, Math.abs(x.r.reel.marge) / maxM * 100) + '%"></i></span><span class="num">' + eur(x.r.reel.marge) + '</span></div>'; }).join('') + '</div></div>' : '');
    brancherLignesDevis(c);
  };

  /* ---------- Importer un lot ---------- */
  ECRANS.import = function (c) {
    titre('Importer un lot');
    var lignes = etat.importLignes || null;
    c.innerHTML = '<div class="carte"><h2>D’où vient le lot ?</h2><p>Glissez un fichier ici ou choisissez-le. Formats acceptés :</p><ul>' +
      '<li><b>Fichier d’un autre logiciel</b> (PhytoQuant, Berge & Bois, Bassin Métré Pro, Gabion Calepin Pro…) au format <code>didail-lot</code> (.json).</li>' +
      '<li><b>Tableau Excel</b> enregistré en CSV : colonnes <i>Désignation</i>, <i>Unité</i>, <i>Quantité</i>, <i>Prix achat</i> (ou <i>PU</i> de vente), et si besoin <i>TVA</i>, <i>Lot</i>, <i>Heures</i>.</li>' +
      '<li><b>Fichier Excel</b> (.xlsx) : la première feuille est lue avec les mêmes colonnes.</li></ul>' +
      '<label class="btn prim">Choisir un fichier…<input type="file" id="im-f" accept=".json,.csv,.txt,.xlsx" hidden></label> <button class="btn" id="im-modele">Télécharger un modèle Excel</button>' +
      '<div id="im-zone" style="margin-top:12px;border:2px dashed var(--line);border-radius:10px;padding:24px;text-align:center;color:var(--ink-3)">Déposer le fichier ici</div></div>' +
      (lignes ? '<div class="carte"><h2>' + lignes.length + ' ligne(s) lue(s)<span class="esp"></span><button class="btn" id="im-annule">Annuler</button></h2>' +
        '<table class="t"><thead><tr><th>Lot</th><th>Désignation</th><th>Unité</th><th class="num">Qté</th><th class="num">Achat</th><th class="num">PU vente</th><th>TVA</th></tr></thead><tbody>' +
        lignes.slice(0, 200).map(function (l) { return '<tr><td>' + e(l.lot) + '</td><td>' + e(l.designation) + '</td><td>' + e(l.unite) + '</td><td class="num">' + nf(l.qte, l.qte % 1 ? 2 : 0) + '</td><td class="num">' + (l.achat ? eur(l.achat) : '') + '</td><td class="num">' + (l.pv != null ? eur(l.pv) : '') + '</td><td>' + (l.tva != null ? l.tva + ' %' : 'défaut') + '</td></tr>'; }).join('') +
        '</tbody></table><div class="form" style="margin-top:14px"><label>Ajouter au devis<select id="im-d"><option value="">➕ Nouveau devis</option>' + D.tousDevis().filter(function (d) { return d.statut === 'brouillon' || d.statut === 'envoye'; }).map(function (d) { return '<option value="' + e(d.id) + '">' + e(d.numero + ' — ' + d.titre) + '</option>'; }).join('') + '</select></label>' +
        '<label>&nbsp;<button class="btn prim" id="im-ok">Ajouter les lignes</button></label></div></div>' : '');
    function lire(f) {
      var nom = f.name.replace(/\.[^.]+$/, '');
      var p = /\.xlsx$/i.test(f.name) && window.XLSX ? f.arrayBuffer().then(function (b) { var wb = XLSX.read(b, {type: 'array'}); return XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]], {FS: ';'}); }) : f.text();
      p.then(function (t) { etat.importLignes = C.importer(t, nom); dessiner(); }).catch(function (err) { toast('Lecture impossible : ' + err.message, 'bad'); });
    }
    $('#im-f').onchange = function (ev) { if (ev.target.files[0]) lire(ev.target.files[0]); };
    var z = $('#im-zone');
    z.ondragover = function (ev) { ev.preventDefault(); z.style.borderColor = 'var(--accent)'; };
    z.ondragleave = function () { z.style.borderColor = ''; };
    z.ondrop = function (ev) { ev.preventDefault(); z.style.borderColor = ''; if (ev.dataTransfer.files[0]) lire(ev.dataTransfer.files[0]); };
    $('#im-modele').onclick = function () {
      S.exports.exporterExcel('Modele lot Devis Global', {'Lot': {lignes: [{lot: 'Terrassement', des: 'Décapage terre végétale', u: 'm²', qte: 150, achat: 0, pu: 4.5, tva: 20, h: 0.02}, {lot: 'Terrassement', des: 'Géotextile 300 g/m²', u: 'm²', qte: 150, achat: 1.15, pu: '', tva: 20, h: 0.02}],
        colonnes: [{cle: 'lot', titre: 'Lot'}, {cle: 'des', titre: 'Désignation'}, {cle: 'u', titre: 'Unité'}, {cle: 'qte', titre: 'Quantité'}, {cle: 'achat', titre: 'Prix achat'}, {cle: 'pu', titre: 'PU'}, {cle: 'tva', titre: 'TVA'}, {cle: 'h', titre: 'Heures'}]}});
    };
    if (lignes) {
      $('#im-annule').onclick = function () { etat.importLignes = null; dessiner(); };
      $('#im-ok').onclick = function () {
        var d = D.devis($('#im-d').value) || D.enregistrerDevis(D.nouveauDevis({titre: 'Devis importé — ' + (lignes[0].source || 'lot')}));
        var v = D.variante(d); lignes.forEach(function (l) { v.lignes.push(l); });
        D.enregistrerDevis(d); etat.importLignes = null; toast(lignes.length + ' ligne(s) ajoutée(s) à ' + d.numero, 'ok'); ouvrirDevis(d.id);
      };
    }
  };

  /* ---------- Réglages du devis ---------- */
  ECRANS.reglages = function (c) {
    titre('Réglages du devis');
    var R = D.reglages();
    function ch(k, lib, type, unite, pas) { return '<label>' + lib + '<span><input data-g="' + k + '" type="' + (type || 'text') + '"' + (pas ? ' step="' + pas + '"' : '') + ' value="' + e(R[k]) + '"' + (type === 'number' ? ' style="width:110px"' : '') + '>' + (unite ? ' <span class="unite">' + unite + '</span>' : '') + '</span></label>'; }
    c.innerHTML = '<div class="carte"><h2>En-tête de l’entreprise (PDF)</h2><div class="form">' +
      ch('entreprise', 'Raison sociale') + ch('service', 'Service / activité') + ch('adresse', 'Adresse') + ch('cpVille', 'Code postal et ville') + ch('tel', 'Téléphone') + ch('email', 'E-mail') + ch('siret', 'SIRET') + ch('tvaIntra', 'N° TVA intracommunautaire') +
      '<label>Logo (PNG ou JPEG)<span style="display:flex;gap:8px;align-items:center">' + (R.logo ? '<img src="' + e(R.logo) + '" style="height:36px">' : '') + '<label class="btn mini">Choisir…<input type="file" id="g-logo" accept="image/png,image/jpeg" hidden></label>' + (R.logo ? '<button class="btn mini" id="g-logo-x">Retirer</button>' : '') + '</span></label></div></div>' +
      '<div class="carte"><h2>Valeurs par défaut des nouveaux devis</h2><div class="form">' +
      ch('tauxHoraire', 'Taux horaire', 'number', '€/h', '0.5') + ch('coef', 'Coefficient de vente', 'number', '= ' + nf(C.coefVersMarge(R.coef), 1) + ' % de marge', '0.01') + ch('fraisPct', 'Frais généraux', 'number', '%', '0.5') +
      '<label>TVA par défaut<select data-g="tvaDefaut">' + C.TVA.map(function (x) { return '<option value="' + x + '"' + (+R.tvaDefaut === x ? ' selected' : '') + '>' + nf(x, x % 1 ? 1 : 0) + ' %</option>'; }).join('') + '</select></label>' +
      ch('acomptePct', 'Acompte', 'number', '%', '5') + ch('validiteJours', 'Validité du devis', 'number', 'jours', '1') + ch('relanceJours', 'Relancer un devis envoyé après', 'number', 'jours', '1') + '</div></div>' +
      '<div class="carte"><h2>Prix et transport</h2><div class="form">' + ch('hausseAnnuelle', 'Hausse prévue des prix', 'number', '% par an', '0.5') + ch('euroParKm', 'Coût du transport', 'number', '€ par km', '0.05') +
      '<label class="large">Catégories de fournitures (séparées par des virgules)<input data-g="categories" value="' + e(R.categories.join(', ')) + '"></label></div></div>' +
      '<div class="carte"><h2>Textes du devis</h2><div class="form"><label class="large">Conditions de paiement<textarea data-g="conditions" rows="2">' + e(R.conditions) + '</textarea></label><label class="large">Mentions<textarea data-g="mentions" rows="3">' + e(R.mentions) + '</textarea></label></div>' +
      '<p class="unite">Rappel : un devis doit porter la date, la durée de validité, le détail des prestations (quantité, prix unitaire), les totaux HT et TTC, les taux de TVA, et les coordonnées complètes de l’entreprise (dont SIRET). Vérifiez avec votre service administratif.</p></div>' +
      '<div class="carte"><h2>Autres réglages</h2><p><button class="btn" id="g-socle">Réglages communs (sauvegardes, profils, affichage, sécurité, IA…)</button> <button class="btn" id="g-qual">🛡 Contrôle qualité</button></p></div>';
    $$('[data-g]', c).forEach(function (inp) {
      inp.onchange = function () {
        var k = inp.dataset.g, val = inp.value;
        if (k === 'categories') val = val.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
        else if (inp.type === 'number' || k === 'tvaDefaut') val = C.num(val);
        var o = {}; o[k] = val; D.reglerTout(o); toast('Réglage enregistré', 'ok');
        if (k === 'coef') dessiner();
      };
    });
    $('#g-logo').onchange = function (ev) {
      var f = ev.target.files[0]; if (!f) return;
      if (f.size > 400000) { toast('Logo trop lourd (400 Ko maximum)', 'bad'); return; }
      var r = new FileReader(); r.onload = function () { D.reglerTout({logo: r.result}); dessiner(); }; r.readAsDataURL(f);
    };
    if ($('#g-logo-x')) $('#g-logo-x').onclick = function () { D.reglerTout({logo: ''}); dessiner(); };
    $('#g-socle').onclick = function () { S.ui.reglages(); };
    $('#g-qual').onclick = function () { if (Q) Q.ouvrir(); };
  };

  /* =================================================================== */
  /* Démarrage et socle */
  function demarrer() {
    if (S) {
      S.init({
        logiciel: 'Devis Global', version: (window.QUALITE_JOURNAL && QUALITE_JOURNAL[0].version) || '1.0.0', suite: 'chantier', prefixe: 'dg.', depot: 'didail84/devis-global',
        entete: D.reglages().entreprise + ' — ' + D.reglages().service,
        recharger: function () { dessiner(); },
        demo: {noms: ['nom', 'client', 'contact'], villes: ['adresse', 'cpVille', 'ville'], prix: ['achat', 'pv', 'prix', 'factureHT', 'achats']}
      });
      S.ui.installer({barre: true});
      S.recherche.source('Devis', function () { return D.tousDevis().map(function (d) { return {titre: d.numero + ' — ' + d.titre, sous: [d.client.nom, d.chantier.nom, STATUTS[d.statut]].filter(Boolean).join(' · '), type: 'devis', id: d.id, ouvrir: function () { ouvrirDevis(d.id); }}; }); });
      S.recherche.source('Fournisseurs', function () { return D.fournisseurs().map(function (f) { return {titre: f.nom, sous: (f.categories || []).join(', ') + (f.adresse ? ' · ' + f.adresse : ''), type: 'fournisseur', id: f.id, ouvrir: function () { aller('fournisseurs'); ficheFournisseur(f); }}; }); });
      S.recherche.source('Articles', function () { return D.articles().map(function (a) { var p = D.prixLisse(a); return {titre: a.designation, sous: (a.ref || '') + (p ? ' · ' + eur(p.prix) + '/' + a.unite : ''), type: 'article', id: a.id, ouvrir: function () { aller('articles'); ficheArticle(a); }}; }); });
      S.recherche.source('Écrans', function () { return NAV.map(function (n) { return {titre: n.nom, sous: 'Aller à l’écran', ouvrir: function () { aller(n.id); }}; }); });
      S.recherche.commande('Nouveau devis', nouveauDevis, 'Ctrl+N');
      S.raccourci('Ctrl+N', 'Nouveau devis', nouveauDevis);
      S.raccourci('Ctrl+P', 'PDF du devis ouvert', function () { var d = etat.devisOuvert && D.devis(etat.devisOuvert); if (d) DG_PDF_TELECHARGER(d); else toast('Ouvrez d’abord un devis', 'info'); });
      S.alertes.source(function () {
        var R = D.reglages(), t = [], auj = Date.now();
        D.tousDevis().forEach(function (d) {
          if (d.statut === 'envoye' && d.dateEnvoi && (auj - new Date(d.dateEnvoi)) / 864e5 >= R.relanceJours) t.push({texte: 'Relancer ' + d.numero + ' (' + (d.client.nom || d.titre) + ') — envoyé le ' + dateFr(d.dateEnvoi), niveau: 'warn', ouvrir: function () { ouvrirDevis(d.id); }});
          if (d.statut === 'brouillon' && (auj - new Date(d.date)) / 864e5 > 30) t.push({texte: 'Brouillon ancien : ' + d.numero + ' — ' + d.titre, niveau: 'info', ouvrir: function () { ouvrirDevis(d.id); }});
          if (d.statut === 'accepte' && (!d.reel || (d.reel.achats === '' && d.reel.heures === '')) && d.dateTravaux && new Date(d.dateTravaux) < new Date()) t.push({texte: 'Saisir le réel de ' + d.numero + ' pour la rentabilité', niveau: 'info', ouvrir: function () { ouvrirDevis(d.id); }});
        });
        var vieux = D.articles().filter(function (a) { var r = (a.releves || []).map(function (x) { return x.date; }).sort().pop(); return r && (auj - new Date(r)) / 864e5 > 180; });
        if (vieux.length) t.push({texte: vieux.length + ' article(s) sans relevé de prix depuis plus de 6 mois', niveau: 'info', ouvrir: function () { aller('articles'); }});
        if (!D.reglages().siret) t.push({texte: 'Complétez l’en-tête (SIRET, adresse) dans Réglages du devis', niveau: 'info', ouvrir: function () { aller('reglages'); }});
        return t;
      });
      S.ia.regle(function (q) {
        if (/tva/i.test(q)) return 'Taux de TVA en France : 20 % (taux normal), 10 % (travaux d’amélioration ou d’entretien dans un logement de plus de 2 ans, et plantes vivantes), 5,5 % (rénovation énergétique d’un logement de plus de 2 ans). Les aménagements extérieurs et les travaux pour une entreprise ou une collectivité sont en général à 20 %. À confirmer avec le comptable selon le client et la nature exacte des travaux.';
        if (/coef|marge/i.test(q)) return 'Coefficient 1,25 = 20 % de marge sur le prix de vente ; 1,30 = 23,1 % ; 1,35 = 25,9 % ; 1,40 = 28,6 % ; 1,50 = 33,3 %. La marge du devis ouvert est affichée dans les totaux.';
        if (/relanc/i.test(q)) return 'Les devis envoyés depuis plus de ' + D.reglages().relanceJours + ' jours apparaissent dans les alertes du tableau de bord.';
        return null;
      });
      S.ia.suggestion(function (ctx) { return ctx && ctx.marge != null && ctx.marge < 15 && ctx.marge > 0 ? 'La marge de ce devis est sous 15 %.' : null; });
      S.badges.definir({id: 'dg-10-devis', nom: '10 devis envoyés', icone: '📨', compteur: 'devis-envoye', seuil: 10});
      S.corbeille.quandRestaurer('devis', function (o) { D.enregistrerDevis(o); dessiner(); });
      S.corbeille.quandRestaurer('fournisseur', function (o) { D.enregistrerFournisseur(o); dessiner(); });
      S.corbeille.quandRestaurer('article', function (o) { D.enregistrerArticle(o); dessiner(); });
      S.sur('ouvrir', function (o) { if (o && o.type === 'devis') ouvrirDevis(o.id); });
      S.aide.visite([
        {selecteur: '#b-nouveau', texte: 'Créez un devis ici (Ctrl+N). Il peut réunir des lots de tous vos logiciels Chantier.'},
        {selecteur: '[data-nav="fournisseurs"]', texte: 'Vos fournisseurs par catégorie : le logiciel propose le plus proche ou le moins cher rendu chantier.'},
        {selecteur: '[data-nav="articles"]', texte: 'Vos articles et les prix relevés : le prix lissé anticipe les hausses.'},
        {selecteur: '[data-nav="import"]', texte: 'Importez un lot venant de PhytoQuant, Berge & Bois… ou d’un tableau Excel.'},
        {selecteur: '[data-nav="reglages"]', texte: 'Commencez par l’en-tête de l’entreprise (SIRET, adresse, logo) et vos valeurs par défaut.'}
      ]);
      S.aide.page({titre: 'Faire un devis', texte: '« + Nouveau devis », remplissez client et chantier, puis ajoutez des lignes (saisie, articles ou import). Chaque ligne : quantité, prix d’achat, chute, heures par unité. Le prix de vente se calcule avec le coefficient, ou vous imposez un prix. « PDF du devis » produit le document à l’en-tête de l’entreprise.'});
      S.aide.page({titre: 'Variantes A, B, C', texte: '« + Variante » copie la variante ouverte. Modifiez-la, comparez avec « Comparer », et retenez celle qui part chez le client (★).'});
      S.aide.page({titre: 'Rentabilité', texte: 'Quand un devis est accepté, saisissez les achats, les heures et les frais réels : l’écran Rentabilité compare la marge prévue et la marge réelle.'});
      S.aide.page({titre: 'Format d’échange avec les autres logiciels', texte: 'Fichier JSON : {"format":"didail-lot","source":"PhytoQuant","titre":"Filtre vertical","lignes":[{"designation":"Gravier 2/6","unite":"t","qte":18,"achat":41}]}. Les prochaines versions de PhytoQuant, Berge & Bois, Bassin Métré Pro et Gabion Calepin Pro exporteront ce format.'});
    }
    $('#b-nouveau').onclick = nouveauDevis;
    $('#b-rech').onclick = function () { if (S) S.recherche.ouvrir(); };
    $('#b-sauv').onclick = function () { if (S) S.ui.reglages('sauvegardes'); };
    $('#b-reg-socle').onclick = function () { if (S) S.ui.reglages(); };
    $('#b-aide').onclick = function () { if (S) S.aide.ouvrir(); };
    $('#b-replier').onclick = function () { $('#app').classList.toggle('repli'); };
    $('#b-export').onclick = function () {
      var d = etat.devisOuvert && D.devis(etat.devisOuvert);
      ouvrirDetail('Exporter', '<p>' + (d ? '<button class="btn prim" id="x-pdf">PDF du devis ' + e(d.numero) + '</button> <button class="btn" id="x-xls">Excel du devis</button>' : '<span class="unite">Ouvrez un devis pour l’exporter en PDF.</span>') + '</p>' +
        '<p><button class="btn" id="x-liste">Liste des devis (Excel)</button></p><p><button class="btn" id="x-four">Fournisseurs (CSV)</button> <button class="btn" id="x-art">Articles et prix (CSV)</button></p><p><button class="btn" id="x-sv">Sauvegarde complète (JSON)</button></p>', '', function (p) {
        if (d) { $('#x-pdf', p).onclick = function () { DG_PDF_TELECHARGER(d); }; $('#x-xls', p).onclick = function () { exporterDevisExcel(d); }; }
        $('#x-liste', p).onclick = exporterListe;
        $('#x-four', p).onclick = function () { S.exports.exporterCSV('fournisseurs', D.fournisseurs().map(function (f) { return {nom: f.nom, categories: (f.categories || []).join(', '), adresse: f.adresse, tel: f.tel, email: f.email, lat: f.lat, lon: f.lon}; })); };
        $('#x-art', p).onclick = function () { S.exports.exporterCSV('articles', D.articles().map(function (a) { var pl = D.prixLisse(a); return {ref: a.ref, designation: a.designation, unite: a.unite, categorie: a.categorie, prix_lisse: pl ? pl.prix : '', releves: (a.releves || []).length}; })); };
        $('#x-sv', p).onclick = function () { S.sauvegarde.exporterFichier(); };
      });
    };
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') fermerDetail(); });
    dessiner();
  }
  window.DG_ECRANS = {aller: aller, ouvrirDevis: ouvrirDevis, etat: etat};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
