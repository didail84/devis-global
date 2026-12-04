/*
 * Devis Global — PDF du devis à l'en-tête de l'entreprise (Compagnie des Forestiers par défaut).
 */
(function () {
  'use strict';
  var C = window.DG_CALC;

  function rgb(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function n(v, d) { return (+v).toLocaleString('fr-FR', {minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d}).replace(/ | /g, ' '); }
  function e(v) { return n(v) + ' €'; }
  function dateFr(iso) { if (!iso) return ''; var p = iso.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }

  window.DG_PDF = function (d, opts) {
    opts = opts || {};
    var J = window.jspdf && window.jspdf.jsPDF;
    if (!J) throw new Error('Module PDF absent');
    var R = window.DG.reglages(), v = opts.variante || window.DG.variante(d), t = C.devis(v);
    var doc = new J({unit: 'mm', format: 'a4'}), L = 210, M = 15, y = 0, ACC = '#1F7A52';
    var W = L - 2 * M;

    /* les polices standard du PDF n'ont pas ² ³ ni les espaces fines */
    function propre(s) { return String(s == null ? '' : s).replace(/²/g, '2').replace(/³/g, '3').replace(/[\u202f\u00a0]/g, ' ').replace(/[\u2018\u2019]/g, '\'').replace(/[\u201c\u201d]/g, '"').replace(/…/g, '...').replace(/œ/g, 'oe').replace(/Œ/g, 'OE'); }
    function texte(s, x, yy, o) { doc.text(propre(s), x, yy, o); }
    function place(h) { if (y + h > 272) { doc.addPage(); y = 22; enteteTableau(); } }

    /* En-tête */
    doc.setFillColor.apply(doc, rgb(ACC)); doc.rect(0, 0, L, 4, 'F');
    y = 16;
    var xTxt = M;
    if (R.logo && /^data:image\/(png|jpe?g)/.test(R.logo)) {
      try { doc.addImage(R.logo, R.logo.indexOf('png') > 0 ? 'PNG' : 'JPEG', M, 9, 24, 24); xTxt = M + 28; } catch (err) { /* logo illisible */ }
    }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor.apply(doc, rgb(ACC)); texte(R.entreprise, xTxt, y);
    doc.setTextColor(60); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
    [R.service, R.adresse, R.cpVille, [R.tel, R.email].filter(Boolean).join(' · '), R.siret ? 'SIRET ' + R.siret : '', R.tvaIntra ? 'TVA ' + R.tvaIntra : '']
      .filter(Boolean).forEach(function (l, i) { texte(l, xTxt, y + 5 + i * 4); });
    /* Cadre devis */
    doc.setTextColor(0); doc.setFont('helvetica', 'bold'); doc.setFontSize(20); texte('DEVIS', L - M, 18, {align: 'right'});
    doc.setFontSize(10); texte('N° ' + d.numero + (window.DG.variante(d) !== v || d.variantes.length > 1 ? ' — variante ' + v.nom : ''), L - M, 25, {align: 'right'});
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    texte('Date : ' + dateFr(d.date), L - M, 30, {align: 'right'});
    var fin = new Date(d.date); fin.setDate(fin.getDate() + (+R.validiteJours || 90));
    texte('Valable jusqu’au ' + fin.toLocaleDateString('fr-FR'), L - M, 34.5, {align: 'right'});
    if (d.dateTravaux) texte('Travaux prévus : ' + dateFr(d.dateTravaux), L - M, 39, {align: 'right'});

    /* Client et chantier */
    y = 50;
    doc.setDrawColor(210); doc.setFillColor(246, 248, 245); doc.roundedRect(L / 2 + 2, y - 5, W / 2 - 2, 28, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); texte('CLIENT', L / 2 + 6, y);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    [d.client.nom, d.client.adresse, d.client.cpVille, [d.client.tel, d.client.email].filter(Boolean).join(' · ')].filter(Boolean).forEach(function (l, i) { texte(l, L / 2 + 6, y + 5.5 + i * 4.8); });
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); texte('OBJET', M, y);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    doc.splitTextToSize(propre(d.titre), W / 2 - 6).slice(0, 2).forEach(function (l, i) { texte(l, M, y + 5.5 + i * 4.8); });
    if (d.chantier && (d.chantier.nom || d.chantier.adresse)) {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); texte('CHANTIER', M, y + 17);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); texte([d.chantier.nom, d.chantier.adresse].filter(Boolean).join(' — ').slice(0, 70), M, y + 21.5);
    }

    /* Tableau */
    var COL = [{t: 'Désignation', x: M + 1, w: 86}, {t: 'Unité', x: M + 89, w: 12}, {t: 'Qté', x: M + 115, a: 'right'}, {t: 'PU HT', x: M + 138, a: 'right'},
      {t: 'TVA', x: M + 151, a: 'right'}, {t: 'Total HT', x: L - M - 1, a: 'right'}];
    function enteteTableau() {
      doc.setFillColor.apply(doc, rgb(ACC)); doc.rect(M, y - 4.5, W, 7, 'F');
      doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5);
      COL.forEach(function (c) { texte(c.t, c.x, y, c.a ? {align: c.a} : undefined); });
      doc.setTextColor(0); y += 7;
    }
    y = 86; enteteTableau();
    var lots = {};
    t.lignes.forEach(function (l) { var k = l.lot || 'Divers'; (lots[k] = lots[k] || []).push(l); });
    t.lots.forEach(function (lot) {
      place(14);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.setFillColor(236, 240, 235); doc.rect(M, y - 4, W, 6, 'F');
      texte(lot.nom, M + 1, y); texte(e(lot.ht), L - M - 1, y, {align: 'right'}); y += 6.5;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
      lots[lot.nom].forEach(function (l) {
        var des = doc.splitTextToSize(propre(l.designation), 86);
        place(des.length * 4.2 + 2);
        des.forEach(function (s, i) { texte(s, M + 1, y + i * 4.2); });
        texte(l.unite || '', M + 89, y); texte(n(l.calc.qte, l.calc.qte % 1 ? 2 : 0), M + 115, y, {align: 'right'});
        texte(n(l.calc.puHT), M + 138, y, {align: 'right'}); texte(n(l.calc.tva, l.calc.tva % 1 ? 1 : 0) + ' %', M + 151, y, {align: 'right'});
        texte(n(l.calc.totalHT), L - M - 1, y, {align: 'right'});
        y += des.length * 4.2 + 1.6;
        doc.setDrawColor(228); doc.line(M, y - 3, L - M, y - 3);
      });
      y += 1.5;
    });

    /* Totaux */
    place(48);
    y += 3;
    var xL = L / 2 + 15, xR = L - M - 1;
    function tot(lib, val, gras) { doc.setFont('helvetica', gras ? 'bold' : 'normal'); doc.setFontSize(gras ? 11 : 9.5); texte(lib, xL, y); texte(val, xR, y, {align: 'right'}); y += gras ? 7 : 5; }
    if (t.remise) { tot('Total HT avant remise', e(t.brutHT)); tot('Remise ' + n(v.reglages.remisePct, 1) + ' %', '− ' + e(t.remise)); }
    tot('Total HT', e(t.netHT), true);
    t.tvas.forEach(function (x) { tot('TVA ' + n(x.taux, x.taux % 1 ? 1 : 0) + ' % sur ' + e(x.base), e(x.montant)); });
    y += 1.5; doc.setDrawColor(0); doc.line(xL, y - 4.5, xR, y - 4.5);
    tot('Total TTC', e(t.ttc), true);
    if (t.acompte) tot('Acompte à la commande (' + n(v.reglages.acomptePct, 0) + ' %)', e(t.acompte));
    doc.setFont('helvetica', 'italic'); doc.setFontSize(8.5); doc.setTextColor(60);
    var lettres = doc.splitTextToSize(propre('Arrêté le présent devis à la somme de ' + C.euros(t.ttc) + ' TTC.'), W);
    place(lettres.length * 4 + 4); lettres.forEach(function (l) { texte(l, M, y); y += 4; });
    doc.setTextColor(0);

    /* Conditions et signature */
    y += 3;
    var cond = doc.splitTextToSize(propre(['Conditions : ' + R.conditions, R.mentions].filter(Boolean).join('\n')), W / 2 + 10);
    place(Math.max(cond.length * 3.8, 30) + 4);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
    cond.forEach(function (l, i) { texte(l, M, y + i * 3.8); });
    doc.setDrawColor(180); doc.roundedRect(L - M - 70, y - 3, 70, 30, 2, 2);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); texte('Bon pour accord', L - M - 67, y + 1.5);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); texte('Date, signature et cachet du client', L - M - 67, y + 5.5);

    /* Pied de page */
    var nb = doc.getNumberOfPages();
    for (var p = 1; p <= nb; p++) {
      doc.setPage(p); doc.setFontSize(7.5); doc.setTextColor(120);
      texte(R.entreprise + ' — devis ' + d.numero, M, 290); texte('Page ' + p + ' / ' + nb, L - M, 290, {align: 'right'});
    }
    return doc;
  };

  window.DG_PDF_TELECHARGER = function (d, v) {
    var doc = window.DG_PDF(d, {variante: v});
    var nom = (d.numero + ' ' + (d.titre || '')).replace(/[^\wÀ-ÿ -]+/g, '').trim().replace(/\s+/g, ' ') + '.pdf';
    if (window.Socle && Socle.exports) return Socle.exports.telecharger(nom, doc.output('blob'));
    doc.save(nom);
    return nom;
  };
})();
