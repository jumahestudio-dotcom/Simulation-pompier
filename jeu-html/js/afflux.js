// Sapeurs de Touraine — interventions plus longues :
//  - plusieurs victimes : bilan circulaire, triage (urgence absolue, relative, impliqué), renforts VSAV et SMUR
//  - le transport : la victime peut s'aggraver en route
//  - l'hôpital : transmission à l'infirmière d'accueil, désinfection du VSAV

const GRAVITES = { UA: 'urgence absolue', UR: 'urgence relative', imp: 'impliqué' };

// Victimes secondaires possibles par scénario (tirées au hasard à la création de la mission)
const AUTRES_VICTIMES = {
  vl_arbre: () => hasard() < 0.6 ? [{ qui: 'Le passager avant', desc: 'Conscient, se tient le thorax, respire vite et court.', vrai: 'UR' }] : [],
  incarceration: () => [{ qui: 'La passagère arrière', desc: 'Sortie seule, assise sur le talus, coupure au front qui saigne peu, parle normalement.', vrai: 'UR' }],
  deux_roues: () => [{ qui: 'La conductrice de la voiture', desc: 'Debout, pleure, aucune blessure visible, marche normalement.', vrai: 'imp' }],
  intox_co: () => [
    { qui: 'Le conjoint', desc: 'Maux de tête, nausées, conscient et orienté.', vrai: 'UR' },
    { qui: 'L’adolescent', desc: 'Somnolent, répond lentement, a vomi.', vrai: 'UA' },
  ],
  carambolage: () => [
    { qui: 'Conducteur de la 2e voiture', desc: 'Inconscient, respire, ne répond pas à la voix. Choc violent à l’arrière.', vrai: 'UA' },
    { qui: 'Passagère de la 2e voiture', desc: 'Consciente, déformation de l’avant-bras, très douloureuse.', vrai: 'UR' },
    { qui: 'Conducteur de la 3e voiture', desc: 'Debout au bord de la route, choqué, se plaint d’une légère douleur à la nuque, marche.', vrai: 'imp' },
  ],
};

function creerAfflux(sc) {
  const f = AUTRES_VICTIMES[sc.id];
  const liste = f ? f() : [];
  if (!liste.length) return null;
  return {
    victimes: liste.map((x, k) => ({ ...x, k, classe: null, stab: x.vrai === 'UA' ? 70 : x.vrai === 'UR' ? 90 : 100, prise: false, decede: false, vsav: null, smur: false })),
    vus: false, demandesVSAV: 0, demandesSMUR: 0, affectes: new Set(),
  };
}

const ACTIONS_AFFLUX = {
  tri: { label: 'Faire le tour de toutes les victimes (bilan circulaire)', cat: 'Plusieurs victimes', duree: 60 },
  renfort_vsav: { label: 'Demander un VSAV en renfort au CODIS', cat: 'Plusieurs victimes', duree: 15, repetable: true },
  renfort_smur: { label: 'Demander un SMUR pour une urgence absolue', cat: 'Plusieurs victimes', duree: 15, repetable: true },
};

// Les actions supplémentaires à ajouter à la liste du moteur Secours
function idsAfflux(inter) {
  const A = inter.afflux; if (!A) return [];
  const l = ['tri'];
  if (A.vus) for (const v of A.victimes) if (!v.classe) l.push(`ua_${v.k}`, `ur_${v.k}`, `imp_${v.k}`);
  l.push('renfort_vsav', 'renfort_smur');
  return l;
}
function definitionAfflux(inter, id) {
  if (ACTIONS_AFFLUX[id]) return ACTIONS_AFFLUX[id];
  const m = /^(ua|ur|imp)_(\d+)$/.exec(id);
  if (!m || !inter.afflux) return null;
  const v = inter.afflux.victimes[+m[2]];
  const cl = { ua: 'UA', ur: 'UR', imp: 'imp' }[m[1]];
  return { label: `${v.qui} : ${GRAVITES[cl]}`, cat: 'Triage', duree: 10, info: v.desc };
}
function refusAfflux(inter, id) {
  if (/^(ua|ur|imp)_/.test(id) && !inter.afflux.vus) return 'Fais d’abord le tour des victimes.';
  if (id === 'renfort_smur' && inter.afflux.demandesSMUR >= inter.afflux.victimes.length) return 'On a déjà demandé assez de SMUR.';
  if (id === 'renfort_vsav' && inter.afflux.demandesVSAV >= inter.afflux.victimes.length + 1) return 'On a déjà demandé beaucoup de VSAV, attends qu’ils arrivent.';
  return null;
}
function effetAfflux(inter, id) {
  const A = inter.afflux, ch = inter.nomCol(inter.chef);
  if (id === 'tri') {
    A.vus = true;
    inter.dire('Vous', `${A.victimes.length + 1} victimes : ` + A.victimes.map((v) => `${v.qui.toLowerCase()} (${v.desc.toLowerCase().replace(/\.$/, '')})`).join(' ; ') + '.', 'bien');
    return true;
  }
  if (id === 'renfort_vsav') { A.demandesVSAV++; inter.monde.engager('VSAV'); inter.dire('Vous', 'CODIS, demande d’un VSAV supplémentaire pour une autre victime.', 'radio'); return true; }
  if (id === 'renfort_smur') { A.demandesSMUR++; inter.monde.engager('SMUR'); inter.dire('Vous', 'CODIS, demande de médicalisation : une urgence absolue.', 'radio'); return true; }
  const m = /^(ua|ur|imp)_(\d+)$/.exec(id);
  if (m) {
    const v = A.victimes[+m[2]];
    v.classe = { ua: 'UA', ur: 'UR', imp: 'imp' }[m[1]];
    if (v.classe === 'imp' && v.vrai !== 'imp') inter.dire(ch, `Tu es sûr ? ${v.qui} n’a pas l’air bien du tout…`, 'chef');
    return true;
  }
  return false;
}
function evoluerAfflux(inter, dt) {
  const A = inter.afflux; if (!A) return;
  // Les VSAV de renfort arrivés prennent en charge les victimes triées (les plus graves d'abord)
  const libres = inter.monde.vsavRenfort ? inter.monde.vsavRenfort().filter((e) => !A.affectes.has(e.id)) : [];
  const enAttente = A.victimes.filter((v) => v.classe && v.classe !== 'imp' && !v.prise && !v.decede).sort((a, b) => (a.classe === 'UA' ? 0 : 1) - (b.classe === 'UA' ? 0 : 1));
  for (const v of enAttente) {
    const e = libres.shift(); if (!e) break;
    A.affectes.add(e.id); v.prise = true; v.vsav = e;
    inter.dire(inter.monde.nomEngin(e), `On prend en charge ${v.qui.toLowerCase()}, classé ${GRAVITES[v.classe]}.`, 'radio');
    const mi = inter.m; setTimeout(() => { if (J.mission === mi) inter.monde.evacuerAvec(e, 'trousseau'); }, 12000);
  }
  for (const v of A.victimes) {
    if (v.prise || v.decede || v.vrai === 'imp') continue;
    const declin = v.vrai === 'UA' ? (A.demandesSMUR && inter.monde.surPlace('SMUR') ? 0.01 : 0.035) : 0.004;
    v.stab -= declin * dt;
    if (v.vrai === 'UA' && v.stab < 25) inter.direUneFois('afflux_ua' + v.k, inter.nomCol(inter.chef), `${v.qui} se dégrade ! Il faut un VSAV et un médecin pour lui !`, 'alerte');
    if (v.stab <= 0) { v.decede = true; inter.dire(inter.nomCol(inter.chef), `${v.qui} est en arrêt cardiaque… On n’a pas pu s’en occuper à temps.`, 'alerte'); SON.erreur(); }
  }
}
function bilanAfflux(inter) {
  const A = inter.afflux; if (!A) return;
  if (!A.vus) inter.remarque(-8, 'Pas de bilan circulaire : les autres victimes n’ont pas été recensées');
  let besoinVSAV = 0, besoinSMUR = 0;
  for (const v of A.victimes) {
    if (v.vrai !== 'imp') besoinVSAV++;
    if (v.vrai === 'UA') besoinSMUR++;
    if (v.decede) { inter.remarque(-20, `Décès d’une victime secondaire (${v.qui.toLowerCase()})`); continue; }
    if (!v.classe) inter.remarque(-5, `Victime non triée : ${v.qui.toLowerCase()}`);
    else if (v.classe === v.vrai) inter.remarque(0, `Bon triage : ${v.qui.toLowerCase()} en ${GRAVITES[v.vrai]}`);
    else if (v.vrai === 'UA' && v.classe !== 'UA') inter.remarque(-10, `${v.qui} sous-trié (c’était une ${GRAVITES.UA})`);
    else inter.remarque(-3, `Triage à revoir pour ${v.qui.toLowerCase()} (${GRAVITES[v.classe]} au lieu de ${GRAVITES[v.vrai]})`);
    if (v.vrai !== 'imp' && !v.prise) inter.remarque(-6, `${v.qui} pas encore pris en charge par un VSAV à la fin`);
  }
  if (A.demandesVSAV < besoinVSAV) inter.remarque(-6 * (besoinVSAV - A.demandesVSAV), `Renforts VSAV insuffisants (${A.demandesVSAV} demandé(s) pour ${besoinVSAV} victime(s) à transporter)`);
  else if (A.demandesVSAV > besoinVSAV + 1) inter.remarque(-2, 'Trop de VSAV demandés pour la situation');
  else if (besoinVSAV) inter.remarque(0, 'Renforts VSAV bien dimensionnés');
  if (besoinSMUR && !A.demandesSMUR) inter.remarque(-5, 'Urgence absolue sans demande de médicalisation');
}

// ---------- Le transport ----------
const EVENEMENTS_TRANSPORT = [
  { question: 'En route, la victime devient somnolente et commence à vomir.', options: [
    { t: 'Mettre en PLS, aspirer si besoin et prévenir la régulation', p: 0, bien: 'Aggravation pendant le transport bien gérée' },
    { t: 'Continuer sans rien changer, on arrive bientôt', p: -6, mal: 'Aggravation pendant le transport ignorée' },
    { t: 'Faire arrêter le VSAV sur le bas-côté et attendre', p: -2, mal: 'Arrêt du VSAV inutile pendant le transport' }] },
  { question: 'La saturation en oxygène baisse à 91 % pendant le trajet.', options: [
    { t: 'Vérifier le masque et le débit d’oxygène, surveiller, prévenir le médecin', p: 0, bien: 'Surveillance pendant le transport' },
    { t: 'Retirer le masque, il gêne la victime', p: -6, mal: 'Oxygène retiré à une victime qui désature' },
    { t: 'Ne rien faire, le capteur doit être mal mis', p: -3, mal: 'Alerte de surveillance non vérifiée' }] },
  { question: 'La victime, angoissée, veut détacher sa ceinture et s’asseoir.', options: [
    { t: 'Lui parler calmement, expliquer, garder la ceinture', p: 0, bien: 'Victime rassurée pendant le transport' },
    { t: 'La laisser s’asseoir, elle se sent mieux comme ça', p: -4, mal: 'Victime détachée pendant le transport' },
    { t: 'Hausser le ton pour qu’elle se tienne tranquille', p: -2, mal: 'Communication brutale avec la victime' }] },
];
function preparerTransport(m) {
  if (m.moi.type !== 'VSAV' || hasard() > 0.6) return;
  const e = choix(EVENEMENTS_TRANSPORT);
  m.evtTransport = { def: e, a: J.tReel + entre(3, 7), ouvert: false };
}
function majTransport(m) {
  const e = m.evtTransport;
  if (e && !e.ouvert && !e.fait && J.tReel >= e.a) { e.ouvert = true; SON.clic(); }
}
function repondreTransport(m, k) {
  const e = m.evtTransport; if (!e || !e.ouvert) return;
  const o = e.def.options[k]; e.ouvert = false; e.fait = true;
  m.resultat.remarques.push({ p: o.p, t: o.p < 0 ? o.mal : o.bien });
  dire(o.p < 0 ? m.equipage[0].grade + ' ' + m.equipage[0].nom : 'Vous', o.p < 0 ? 'Ce n’était pas la bonne chose à faire. On en reparlera.' : 'Bien. La victime est surveillée.', o.p < 0 ? 'alerte' : 'bien');
}

// ---------- À l'hôpital ----------
const ETAPES_HOPITAL = [
  { question: 'Arrivés aux urgences : l’infirmière d’accueil vous demande ce que vous avez.', options: [
    { t: 'Bilan structuré : identité, motif, bilan vital, constantes, gestes faits et heures', p: 0, bien: 'Transmission claire à l’infirmière d’accueil' },
    { t: '« Il a mal, voilà sa carte Vitale »', p: -3, mal: 'Transmission incomplète à l’hôpital' },
    { t: 'Poser la fiche bilan sur le comptoir et repartir', p: -4, mal: 'Pas de transmission orale à l’hôpital' }] },
  { question: 'La victime est installée. Le VSAV est sale et il manque du matériel.', options: [
    { t: 'Désinfecter la cellule, refaire le plein (draps, O2, consommables)', p: 0, bien: 'VSAV désinfecté et reconditionné', remet: true },
    { t: 'Repartir tout de suite, on fera ça à la caserne', p: -2, mal: 'VSAV non désinfecté après le transport' }] },
];
function ouvrirHopital(m) { if (m.moi.type === 'VSAV') m.hopitalEtape = { n: 0, ouvert: true }; }
function repondreHopital(m, k) {
  const h = m.hopitalEtape; if (!h || !h.ouvert) return;
  const o = ETAPES_HOPITAL[h.n].options[k];
  m.resultat.remarques.push({ p: o.p, t: o.p < 0 ? o.mal : o.bien });
  if (o.remet) { V().verifie.VSAV = true; J.minutes += 10; }
  h.n++; if (h.n >= ETAPES_HOPITAL.length) h.ouvert = false;
  SON.clic();
}
function choixHTML(titre, question, options, prefixe, couleur) {
  return `<div class="bloc" style="border-color:var(--${couleur || 'jaune'})"><h3>${echapper(titre)}</h3><p style="margin:0 0 10px">${echapper(question)}</p><div class="groupe-actions">${options.map((o, k) => `<button class="btn" data-action="${prefixe}:${k}">${echapper(o.t)}</button>`).join('')}</div></div>`;
}
function transportHTML(m) {
  let h = '';
  if (m.evtTransport && m.evtTransport.ouvert) h += choixHTML('Dans la cellule du VSAV', m.evtTransport.def.question, m.evtTransport.def.options, 'trp', 'rouge');
  if (m.hopitalEtape && m.hopitalEtape.ouvert) { const e = ETAPES_HOPITAL[m.hopitalEtape.n]; h += choixHTML('Aux urgences', e.question, e.options, 'hop'); }
  return h;
}
function affluxHTML(inter) {
  const A = inter.afflux; if (!A) return '';
  const lignes = A.victimes.map((v) => ligne(A.vus ? v.qui : 'Victime ' + (v.k + 2), !A.vus ? 'à recenser' : v.decede ? 'décédée' : v.prise ? `${v.classe} · prise en charge` : v.classe ? `${v.classe} · attend un VSAV` : 'à trier', !A.vus || !v.classe)).join('');
  return `<div class="bloc"><h3>Autres victimes (${A.victimes.length})</h3>${lignes}${ligne('Renforts demandés', `${A.demandesVSAV} VSAV · ${A.demandesSMUR} SMUR`)}</div>`;
}
