'use strict';
// La boucle du jeu : la garde, les alertes, les trajets des engins, le travail sur place et la carrière.

const CLE_SAUVEGARDE = 'sapeurs-de-touraine-v1';
const ECHELLE = { titre: 30, garde: 120, alerte: 10, habillage: 10, transit: 3, surplace: 10, transport: 3, hopital: 10, retour: 6, bilan: 10 };
const XP_CATEGORIE = { sav: 1, aide: 0.8, avp: 1.3, feu: 1.5, od: 0.8, tech: 1.2 };
const COUL_VOITURES = ['#d9d9d6', '#2b2e33', '#7c8189', '#1d3b6b', '#8c1c1c', '#e8e6df', '#3c5a3a', '#b8b9bb', '#56606b', '#a44a1f', '#f1f1ee'];

const J = {
  phase: 'titre', minutes: 7 * 60 + 30, jour: 1, multi: 1, tReel: 0,
  cam: { x: 760, y: 1560, z: 1.3 }, suivre: null,
  carriere: lireSauvegarde(CLE_SAUVEGARDE, null),
  engins: [], trafic: [], persos: [], particules: [],
  mission: null, inter: null, prochaineAlerte: 30, minuteur: 0, dernierPanneau: '',
};

const canvas = $('#carte');
const ctx = canvas.getContext('2d');
let W = 0, H = 0, DPR = 1;

const V = () => J.carriere.vie || (J.carriere.vie = nouvelleVie());
function sauver() { ecrireSauvegarde(CLE_SAUVEGARDE, J.carriere); }
function saison() { const m = new Date().getMonth() + 1; return m === 12 || m <= 2 ? 'hiver' : m >= 6 && m <= 8 ? 'ete' : 'automne'; }
function gradeActuel(xp) { let g = 0; GRADES.forEach((gr, i) => { if (xp >= gr.xp) g = i; }); return Math.min(g, plafondGrade(J.carriere)); }

// ===================== Radio et dialogues =====================
function dire(qui, texte, type) {
  const r = $('#radio');
  const d = document.createElement('div');
  d.className = 'msg ' + (type || 'chef');
  const portrait = portraitPour(qui);
  d.innerHTML = `${portrait}<div><span class="qui">${echapper(qui)} · ${heureTexte(J.minutes)}</span>${echapper(texte)}</div>`;
  if (portrait) d.classList.add('avec-portrait');
  if (type === 'radio' || /^(CTA|CODIS)/.test(qui)) SON.radio();
  r.appendChild(d);
  while (r.children.length > 7) r.removeChild(r.firstChild);
  setTimeout(() => { d.style.transition = 'opacity 1s'; d.style.opacity = '0'; setTimeout(() => d.remove(), 1000); }, 26000);
}

// ===================== Engins =====================
function placeCaserne(e) {
  const b = CARTE.blocDe(e.caserne.bloc);
  const i = e.rang;
  return { x: b.x1 + 14 + i * 8.5, y: b.y1 + 47 };
}

function creerEngins() {
  let id = 0;
  for (const c of CASERNES) {
    let rang = 0;
    for (const type in c.parc) {
      for (let k = 1; k <= c.parc[type]; k++) {
        const label = c.parc[type] > 1 ? `${type} ${k}` : type;
        const e = { id: id++, type, label, caserne: c, rang: rang++, statut: 'disponible', pts: null, i: 0, gyro: false, angle: -Math.PI / 2 };
        const p = placeCaserne(e); e.x = p.x; e.y = p.y;
        J.engins.push(e);
      }
    }
  }
}
const nomEngin = (e) => e.caserne.id === maCaserne() ? e.label : `${e.label} ${e.caserne.nom}`;

function longueur(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += distance(pts[i - 1], pts[i]); return L; }

// Point de départ ou d'arrivée : une caserne/hôpital (îlot) ou un lieu d'intervention
function ancrage(o) {
  if (o.bloc) {
    const b = o.bloc;
    const cour = o.cour;
    const sortie = { x: cour.x, y: b.y2 };
    const g = CARTE.noeuds.filter((n) => n.y === b.y2 && (n.x === b.x1 || n.x === b.x2) && n.v.length);
    return { avant: [cour, sortie], n: g, p: sortie };
  }
  return { avant: [o.parking], n: [o.noeud, o.autreNoeud], p: o.parking };
}
function trajet(dep, arr, penal) {
  const A = ancrage(dep), B = ancrage(arr);
  let mieux = null;
  for (const a of A.n) for (const b of B.n) {
    const it = CARTE.itineraire(a, b, penal);
    if (!it) continue;
    const pts = [...A.avant.map((p) => ({ x: p.x, y: p.y, type: 'rue', lent: true })), ...it, ...B.avant.slice().reverse().map((p) => ({ x: p.x, y: p.y, type: 'rue', lent: true }))];
    const L = longueur(pts);
    if (!mieux || L < mieux.L) mieux = { L, pts };
  }
  return mieux ? mieux.pts : [A.p, B.p];
}
function ancreCaserne(c) { const b = CARTE.blocDe(c.bloc); return { bloc: b, cour: { x: (b.x1 + b.x2) / 2, y: b.y1 + 58 } }; }
function ancreHopital(id) { const b = CARTE.blocDe(HOPITAUX[id].bloc); return { bloc: b, cour: { x: (b.x1 + b.x2) / 2 + 10, y: b.y2 - 13 } }; }

function envoyer(e, depuis, vers, urgent, quandArrive) {
  e.pts = trajet(depuis, vers);
  e.pts[0] = { x: e.x, y: e.y, type: 'rue', lent: true };
  e.i = 0; e.gyro = urgent; e.urgent = urgent; e.quandArrive = quandArrive; e.ou = vers;
}

function bougerEngin(e, dt) {
  if (!e.pts) return;
  const T = TYPES_ENGINS[e.type];
  let reste = dt * (e.urgent ? 16 : 11) * T.vitesse;
  while (reste > 0 && e.pts) {
    const b = e.pts[e.i + 1];
    if (!b) { const cb = e.quandArrive; e.pts = null; if (cb) cb(e); break; }
    const v = (b.lent ? 0.45 : CARTE.VITESSE[b.type] || 1) * (e.bouchon && e.i >= e.bouchon.de && e.i < e.bouchon.a ? 0.3 : 1);
    const d = Math.hypot(b.x - e.bx(), b.y - e.by());
    const pas = reste * v;
    if (pas >= d) { e.px = b.x; e.py = b.y; e.i++; reste -= d / v; }
    else { const k = pas / d; e.px = e.bx() + (b.x - e.bx()) * k; e.py = e.by() + (b.y - e.by()) * k; reste = 0; }
    const ang = Math.atan2(b.y - e.by(), b.x - e.bx());
    if (d > 0.01) e.cap = ang;
  }
  // Décalage sur la voie de droite (sauf dans les cours et au stationnement)
  const seg = e.pts && e.pts[e.i + 1];
  const decal = seg && !seg.lent ? (CARTE.LARGEUR[seg.type] > 10 ? 3.2 : 2.1) : 0;
  e.decal = (e.decal || 0) + (decal - (e.decal || 0)) * Math.min(1, dt * 0.8);
  const c = e.cap ?? e.angle;
  e.x = e.px - Math.sin(c) * e.decal; e.y = e.py + Math.cos(c) * e.decal;
  let da = c - e.angle; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
  e.angle += da * Math.min(1, dt * 1.5);
}
function preparerEngin(e) {
  if (e.px === undefined) { e.px = e.x; e.py = e.y; }
  e.bx = () => e.px; e.by = () => e.py;
}

// ===================== Trafic =====================
function creerTrafic() {
  const routes = CARTE.routes;
  for (let i = 0; i < 200; i++) {
    const e = choix(routes);
    const sens = hasard() < 0.5;
    J.trafic.push({ de: sens ? e.a : e.b, vers: sens ? e.b : e.a, e, t: hasard(), v: entre(8, 12) * (e.type === 'autoroute' ? 2 : 1), coul: choix(COUL_VOITURES), x: 0, y: 0, angle: 0 });
  }
}

// ===================== Le "monde" vu par l'intervention =====================
const MONDE = {
  dire,
  choixPour: (sc) => choixPourMission(sc),
  relation(d) { const v = V(); v.relation = borne(v.relation + d, 0, 100); },
  facteurDuree(id, inter) {
    const v = V(), m = J.mission;
    let f = 1;
    if (v.fatigue > 70) f *= 1.2; else if (v.fatigue > 50) f *= 1.08;
    if (v.forme > 80) f *= 0.92;
    const comp = { sav: 'sav', aide: 'sav', avp: 'avp', feu: 'feu', od: 'od', tech: 'feu' }[m.sc.cat];
    f *= 1 - 0.06 * (v.competences[comp] || 0);
    f *= facteurCohesion(v, m.equipage);
    if (id === 'o2' && m.panneO2) { f *= 2.2; dire(inter.nomCol(inter.chef), 'La bouteille d’oxygène est presque vide ! Va chercher la grosse dans la cellule. Le VSAV n’avait pas été vérifié…', 'alerte'); inter.remarqueUneFois('o2', -4, 'Bouteille d’oxygène presque vide : VSAV pas vérifié en début de garde'); m.panneO2 = false; }
    if (id === 'ari' && m.panneARI) { f *= 2; dire(inter.nomCol(inter.chef), 'Ta bouteille d’ARI n’est qu’à 180 bars ! Change-la vite. Le FPT n’avait pas été contrôlé…', 'alerte'); inter.remarqueUneFois('ari', -4, 'Bouteille d’ARI pas pleine : FPT pas contrôlé en début de garde'); m.panneARI = false; }
    if (id === 'dsa' && m.panneDSA) { f *= 1.8; dire('DSA', 'Batterie faible… Analyse lente…', 'alerte'); inter.remarqueUneFois('dsa', -5, 'DSA à la batterie faible, signalée mais ignorée'); m.panneDSA = false; }
    return f;
  },
  heure: () => heureTexte(J.minutes),
  surPlace(type) { return J.mission.engins.some((e) => (e.type === type || (e.type === 'FPTSR' && (type === 'FPT' || type === 'VSR'))) && e.statut === 'sur les lieux'); },
  nomEquipier(type, cle) {
    const e = J.mission.engins.find((x) => x.type === type && x.caserne.id === maCaserne());
    const eq = e && equipagesDe()[e.label];
    const c = eq && eq.find((x) => x.cle === cle);
    return c ? c.grade + ' ' + c.nom : 'Chef d’agrès ' + type;
  },
  engager(type) {
    const e = choisirEngin(type, J.mission.lieu, []);
    if (!e) return;
    J.mission.engins.push(e);
    dire('CODIS', `Engagement du ${nomEngin(e)} en renfort.`, 'radio');
    partirSurIntervention(e, 0);
  },
  nomEngin: (e) => nomEngin(e),
  vsavRenfort() { const m = J.mission; return m.engins.filter((x) => x.type === 'VSAV' && x !== m.moi && x !== m.vsavPrincipal && x.statut === 'sur les lieux'); },
  evacuerAvec(e, hopital) {
    if (J.phase !== 'surplace' || e.statut !== 'sur les lieux') return;
    e.statut = 'transport'; J.persos = J.persos.filter((p) => p.engin !== e);
    envoyer(e, J.mission.lieu, ancreHopital(hopital || 'trousseau'), true, (x) => { x.statut = 'à l’hôpital'; setTimeout(() => { if (x.statut === 'à l’hôpital') rentrer(x); }, 4000); });
  },
  evacuationParVSAV(hopital) {
    const p = J.mission.vsavPrincipal;
    const e = p && p.statut === 'sur les lieux' ? p : J.mission.engins.find((x) => x.type === 'VSAV' && x !== J.mission.moi && x.statut === 'sur les lieux');
    if (!e) return;
    e.statut = 'transport';
    J.persos = J.persos.filter((p) => p.role !== 'victime' && p.engin !== e);
    envoyer(e, J.mission.lieu, ancreHopital(hopital || 'trousseau'), true, (x) => { x.statut = 'à l’hôpital'; setTimeout(() => { if (x.statut === 'à l’hôpital') rentrer(x); }, 4000); });
  },
  victimeAuVSAV() {
    const e = J.mission.engins.find((x) => x.type === 'VSAV' && x.statut === 'sur les lieux');
    if (!e) return;
    const v = { role: 'victime', coul: '#f08a2c', x: J.mission.lieu.porte.x, y: J.mission.lieu.porte.y, cx: e.x, cy: e.y, allonge: true };
    J.persos.push(v);
    setTimeout(() => {
      if (J.phase !== 'surplace' || e.statut !== 'sur les lieux') return;
      e.statut = 'transport'; J.persos = J.persos.filter((p) => p !== v && p.engin !== e);
      dire(nomEngin(e), 'Transport de la victime vers Trousseau.', 'radio');
      envoyer(e, J.mission.lieu, ancreHopital('trousseau'), true, (x) => { x.statut = 'à l’hôpital'; setTimeout(() => { if (x.statut === 'à l’hôpital') rentrer(x); }, 4000); });
    }, 9000);
  },
};

function choisirEngin(type, lieu, deja) {
  const libres = J.engins.filter((e) => e.statut === 'disponible' && !deja.includes(e) && (e.type === type || (e.type === 'FPTSR' && (type === 'FPT' || type === 'VSR'))));
  if (!libres.length) return null;
  const joue = libres.filter((e) => e.caserne.id === maCaserne());
  if (joue.length && type !== 'SMUR') return joue[0];
  libres.sort((a, b) => distance(a, lieu.parking) - distance(b, lieu.parking));
  return libres[0];
}

// ===================== Déroulé d'une mission =====================
function nouvelleMission() {
  const poste = posteDe(V());
  let sc = J.forcer && SCENARIOS.find((x) => x.id === J.forcer);
  if (!sc) { sc = tirerScenario(J.minutes % 1440, saison()); for (let k = 0; k < 10 && !missionCompatible(sc, poste) && hasard() < 0.85; k++) sc = tirerScenario(J.minutes % 1440, saison()); }
  const donnees = sc.creer();
  const lieu = CARTE.lieu(sc.lieu, sc.secteur === 'joue' ? maCaserne() : sc.secteur);
  const engins = [];
  // L'engin du joueur d'abord (au VSAV 1 pour les secours, au FPT ou au VTU sinon)
  let moi = null;
  for (const t of { VTU: ['VTU', 'FPT', 'FPTSR'], FPT: ['FPT', 'FPTSR'], VSR: ['VSR', 'FPTSR'] }[sc.joueur] || [sc.joueur]) { moi = J.engins.find((e) => e.caserne.id === maCaserne() && e.type === t && e.statut === 'disponible'); if (moi) break; }
  if (!moi) { J.prochaineAlerte = 10; return; }
  engins.push(moi);
  for (const type in sc.depart) {
    let n = sc.depart[type] - (type === sc.joueur ? 1 : 0);
    while (n-- > 0) {
      let e = null;
      if (type === 'VSAV' && sc.joueur !== 'VSAV') e = J.engins.find((x) => x.type === 'VSAV' && x.label !== 'VSAV 1' && x.caserne.id === maCaserne() && x.statut === 'disponible');
      e = e || choisirEngin(type, lieu, engins);
      if (e) engins.push(e);
    }
  }
  const eqs = equipagesDe();
  const equipage = equipagePour(eqs[moi.label] || eqs[moi.type] || eqs['FPT 1'] || eqs.FPTSR || EQUIPAGES.FPT, poste);
  J.mission = { sc, donnees, lieu, engins, moi, equipage, poste, debut: J.minutes, alerteReel: J.tReel, vsavPrincipal: engins.find((e) => e.type === 'VSAV' && e !== moi) };
  if (poste.fonction === 'conducteur') preparerItineraires(J.mission, ancreCaserne(moi.caserne), lieu);
  const v = V();
  J.mission.panneO2 = sc.joueur === 'VSAV' && !v.verifie.VSAV && hasard() < 0.35;
  J.mission.panneDSA = sc.joueur === 'VSAV' && !!v.devoye.VSAV;
  J.mission.panneARI = (sc.joueur === 'FPT') && (!!v.devoye.FPT || (!v.verifie.FPT && hasard() < 0.35));
  J.mission.equipement = new Set(EQUIPEMENTS.filter((e) => e.porte && e.porte(v.tenue)).map((e) => e.id));
  if (v.activite) { dire('Vous', `Activité interrompue par l’alerte : ${ACTIVITES.find((a) => a.id === v.activite.id).nom.toLowerCase()}.`, 'chef'); v.activite = null; }
  v.evenement = null;
  for (const e of engins) e.statut = 'alerte';
  J.phase = 'alerte';
  SON.alerte();
  dire('CTA-CODIS', `Départ ${engins.map(nomEngin).join(', ')} — ${donnees.motif}, ${lieu.adresse}, ${lieu.commune}.`, 'alerte');
  J.suivre = null; viserCaserne();
}

function partir() {
  if (J.phase !== 'alerte') return;
  SON.debloquer();
  const m = J.mission;
  const delai = J.tReel - m.alerteReel;
  m.delaiReel = delai;
  const v = V();
  const portes = new Set(EQUIPEMENTS.filter((e) => e.porte && e.porte(v.tenue)).map((e) => e.id));
  let tHab = 0;
  for (const e of EQUIPEMENTS) if (m.equipement.has(e.id) && !portes.has(e.id)) tHab += e.duree;
  m.delaiJeu = Math.round(delai * 6 + tHab);
  const b = BESOINS_TENUE[m.sc.cat];
  m.remarquesTenue = [];
  for (const id of b.requis) if (!m.equipement.has(id)) m.remarquesTenue.push({ p: -3, t: OUBLIS_TENUE[id] });
  const inutiles = b.inutile.filter((id) => m.equipement.has(id));
  if (inutiles.length) m.remarquesTenue.push({ p: -1, t: 'Équipement inutile pour cette mission (' + inutiles.map((id) => EQUIPEMENTS.find((e) => e.id === id).nom.toLowerCase()).join(', ') + ')' });
  if (!m.remarquesTenue.length) m.remarquesTenue.push({ p: 0, t: 'Tenue adaptée à la mission' });
  v.tenue = 'service';
  J.phase = 'habillage'; J.minuteur = 1.2 + tHab / 60; m.dureeHab = J.minuteur;
  dire(m.equipage[0].grade + ' ' + m.equipage[0].nom, choix(['Allez, on y va !', 'On s’habille, on monte !', 'C’est parti, ceinture tout le monde.']), 'chef');
}

function partirSurIntervention(e, retardJeu) {
  const m = J.mission;
  e.statut = 'parti';
  preparerEngin(e);
  const go = () => {
    const depuis = e.caserne.hopital ? ancreHopital('trousseau') : ancreCaserne(e.caserne);
    const k = m.engins.indexOf(e), L = m.lieu;
    const dx = L.vertical ? 0 : 1, dy = L.vertical ? 1 : 0;
    const sens = k % 2 ? 1 : -1, ecart = k ? (12 + Math.floor((k - 1) / 2) * 11) * sens + (sens > 0 ? 6 : 0) : 0;
    const place = { ...L, parking: { x: L.parking.x + dx * ecart, y: L.parking.y + dy * ecart } };
    envoyer(e, depuis, place, true, arriveeSurLieux);
    if (e === m.moi && m.itineraires) {
      const it = m.itineraires[m.choixIti];
      e.pts = it.pts.slice(); e.pts[0] = { x: e.x, y: e.y, type: 'rue', lent: true }; e.i = 0;
      e.bouchon = it.bouchon ? { de: Math.floor(e.pts.length * 0.3), a: Math.floor(e.pts.length * 0.7) } : null;
    }
  };
  if (retardJeu > 0) { e.attente = retardJeu; e.go = go; } else go();
}

function demarrerTransit() {
  const m = J.mission;
  for (const e of m.engins) partirSurIntervention(e, e.caserne.id === maCaserne() ? 0 : entre(40, 90));
  J.phase = 'transit'; J.suivre = m.moi;
  dire(nomEngin(m.moi), `CODIS, ${nomEngin(m.moi)}, parti.`, 'radio');
  SON.demarrerSirene();
  const ch = m.equipage[0];
  const phrases = {
    sav: 'Prépare le sac de premiers secours et l’oxygène. Gants avant d’entrer.',
    aide: 'Ça a l’air simple, mais on fait un bilan complet quand même.',
    avp: 'Sur place : balisage, protection, calage. Ensuite seulement la victime.',
    feu: 'On capelle l’ARI pendant le trajet si tu peux. Écoute bien mes ordres.',
    od: 'Intervention technique : on prend le temps de faire les choses dans l’ordre.',
    tech: 'Odeur de gaz : explosimètre, pas d’étincelle, téléphones éteints près de la zone.',
  };
  setTimeout(() => { if (J.phase === 'transit') dire(ch.grade + ' ' + ch.nom, phrases[m.sc.cat], 'chef'); }, 2500);
}

function arriveeSurLieux(e) {
  const m = J.mission;
  if (!m || !m.engins.includes(e)) return;
  e.statut = 'sur les lieux'; e.gyro = true; e.bouchon = null;
  const crew = { VSAV: 2, FPT: 3, FPTSR: 3, VSR: 2, VTU: 1, EPA: 1, VLCG: 1, SMUR: 2, CCF: 3 }[e.type] || 1;
  if (e === m.moi) {
    SON.arreterSirene();
    dire(nomEngin(e), `CODIS, ${nomEngin(e)}, sur les lieux.`, 'radio');
    debutSurPlace();
  } else {
    if (J.phase === 'surplace' || J.phase === 'transit') dire(nomEngin(e), `${nomEngin(e)}, sur les lieux.`, 'radio');
    for (let i = 0; i < crew; i++) J.persos.push({ role: 'collegue', engin: e, coul: e.type === 'SMUR' ? '#f4f4f2' : '#22304f', liseré: e.type === 'SMUR' ? '#c22' : '#f0c23a', x: e.x, y: e.y, cx: e.x + entre(-6, 6), cy: e.y + entre(-6, 6) });
  }
}

function debutSurPlace() {
  const m = J.mission, L = m.lieu;
  J.phase = 'surplace';
  J.inter = creerIntervention(m, MONDE);
  m.arriveeMinutes = J.minutes;
  // Délai de départ
  const d = m.delaiJeu, dt = `${Math.floor(d / 60)} min ${String(d % 60).padStart(2, '0')}`;
  if (d <= 120) J.inter.remarque(0, `Départ rapide (${dt} après l’alerte)`);
  else if (d <= 200) J.inter.remarque(-2, `Départ un peu lent (${dt} après l’alerte)`);
  else J.inter.remarque(-6, `Départ trop lent (${dt} après l’alerte)`);
  for (const r of m.remarquesTenue) J.inter.remarque(r.p, r.t);
  { const ch = m.equipage[0]; if (CARACTERES[ch.nom] && aff(V(), ch.nom) < 25) dire(ch.grade + ' ' + ch.nom, 'On fait le boulot, c’est tout. Et sans traîner.', 'chef'); }
  if (m.poste.fonction === 'conducteur') { noterItineraire(m, J.inter); for (const r of m.notesConduite || []) J.inter.remarque(r.p, r.t); }
  if (m.poste.fonction === 'chef') { J.inter.coutConseil = 3; ouvrirAmbiance(m); }
  // Personnages
  J.persos = J.persos.filter((p) => p.engin && m.engins.includes(p.engin));
  const dir = L.vertical ? { x: 0, y: 1 } : { x: 1, y: 0 };
  m.dir = dir;
  m.accident = { x: L.parking.x + dir.x * 14, y: L.parking.y + dir.y * 14 };
  const vPos = m.sc.mode === 'avp' ? { x: m.accident.x + dir.y * 2, y: m.accident.y + dir.x * 2 } : { x: L.porte.x, y: L.porte.y };
  m.vPos = vPos;
  if (m.sc.moteur === 'sap') J.persos.push({ role: 'victime', coul: '#f08a2c', x: vPos.x, y: vPos.y, cx: vPos.x, cy: vPos.y, allonge: true });
  J.persos.push({ role: 'temoin', coul: '#5f9e5f', x: vPos.x + 4, y: vPos.y + 3, cx: vPos.x + 4 * L.cote, cy: vPos.y + 3 });
  const moi = m.moi;
  m.equipage.forEach((c, i) => J.persos.push({ role: 'equipage', cle: c.cle, coul: '#22304f', liseré: '#f0c23a', x: moi.x, y: moi.y, cx: moi.x + i * 2, cy: moi.y + 3 }));
  J.persos.push({ role: 'joueur', joueur: true, coul: '#22304f', liseré: '#f0c23a', x: moi.x, y: moi.y, cx: moi.x, cy: moi.y });
  // Objet en feu pour les petits feux
  if (m.sc.moteur === 'feu' && (m.donnees.feu.vehicule || m.donnees.feu.poubelle)) {
    const p = { x: L.porte.x - (L.vertical ? 0 : 0), y: L.porte.y };
    m.objetFeu = m.donnees.feu.vehicule ? { x: p.x - 2.2, y: p.y - 1, w: 8.8, h: 2 } : { x: p.x - 2, y: p.y - 1, w: 4, h: 1.6 };
    if (L.vertical) m.objetFeu = m.donnees.feu.vehicule ? { x: p.x - 1, y: p.y - 4.4, w: 2, h: 8.8 } : { x: p.x - 0.8, y: p.y - 2, w: 1.6, h: 4 };
  }
  J.suivre = null;
  viserPoint(L.parking.x * 0.4 + L.centre.x * 0.6, L.parking.y * 0.4 + L.centre.y * 0.6, W < 760 ? 4 : 5);
  J.dernierPanneau = '';
}

function finSurPlace() {
  const m = J.mission, i = J.inter;
  m.resultat = i.resultat();
  m.finMinutes = J.minutes;
  const s = i.sortie;
  J.persos = J.persos.filter((p) => !(p.role === 'joueur' || p.role === 'equipage' || (p.role === 'victime' && s.type === 'transport')));
  if (s.type === 'transport') {
    J.phase = 'transport'; J.suivre = m.moi;
    m.moi.statut = 'transport';
    const h = HOPITAUX[s.hopital];
    dire(nomEngin(m.moi), `CODIS, ${nomEngin(m.moi)}, transport vers ${h.nom}${s.smur ? ', médicalisé par le SMUR' : ''}.`, 'radio');
    if (s.smur) SON.demarrerSirene();
    preparerTransport(m);
    const smur = m.engins.find((e) => e.type === 'SMUR' && e.statut === 'sur les lieux');
    if (smur) { smur.statut = 'transport'; J.persos = J.persos.filter((p) => p.engin !== smur); envoyer(smur, m.lieu, ancreHopital(s.hopital), true, (x) => { x.statut = 'à l’hôpital'; setTimeout(() => { if (x.statut === 'à l’hôpital') rentrer(x); }, 3000); }); }
    envoyer(m.moi, m.lieu, ancreHopital(s.hopital), !!s.smur, () => {
      SON.arreterSirene();
      J.phase = 'hopital'; J.minuteur = 3; ouvrirHopital(m);
      m.moi.statut = 'à l’hôpital';
      dire(nomEngin(m.moi), `Arrivé à ${h.nom}.`, 'radio');
    });
  } else commencerRetour();
  // Les autres engins rentrent
  for (const e of m.engins) if (e !== m.moi && e.statut === 'sur les lieux') rentrer(e);
  J.dernierPanneau = '';
}

function rentrer(e) {
  e.statut = 'retour'; e.gyro = false;
  J.persos = J.persos.filter((p) => p.engin !== e);
  const depuis = e.ou || (J.mission ? J.mission.lieu : ancreCaserne(e.caserne));
  const home = e.caserne.hopital ? ancreHopital('trousseau') : ancreCaserne(e.caserne);
  envoyer(e, depuis, home, false, (x) => {
    x.statut = 'disponible'; x.gyro = false;
    const p = placeCaserne(x); x.px = p.x; x.py = p.y; x.x = p.x; x.y = p.y; x.angle = -Math.PI / 2; x.cap = -Math.PI / 2; x.decal = 0;
    if (x === (J.mission && J.mission.moi) && J.phase === 'retour') afficherBilan();
  });
}

function commencerRetour() {
  const m = J.mission;
  J.phase = 'retour'; J.suivre = m.moi;
  dire(nomEngin(m.moi), `CODIS, ${nomEngin(m.moi)}, disponible, retour au centre.`, 'radio');
  rentrer(m.moi);
}

function rentrerDirectement() {
  const m = J.mission;
  if (!m) return;
  J.minutes += 12;
  for (const e of m.engins) {
    if (e.statut === 'disponible') continue;
    e.pts = null; e.statut = 'disponible'; e.gyro = false;
    const p = placeCaserne(e); e.px = p.x; e.py = p.y; e.x = p.x; e.y = p.y; e.angle = -Math.PI / 2; e.cap = -Math.PI / 2; e.decal = 0;
  }
  SON.arreterSirene();
  J.persos = [];
  afficherBilan();
}

// ===================== Vie de caserne =====================
function commencerActivite(id) {
  const v = V(), a = ACTIVITES.find((x) => x.id === id);
  if (!a || v.activite || v.evenement || !activiteDisponible(a, J.minutes)) return;
  if (a.tenue && v.tenue !== a.tenue) { v.tenue = a.tenue; dire('Vous', `Vous passez en ${TENUES[a.tenue].nom.toLowerCase()}.`, 'chef'); }
  if (!a.tenue && v.tenue !== 'service' && id !== 'cafe') { v.tenue = 'service'; dire('Vous', 'Vous remettez votre tenue de service.', 'chef'); }
  v.activite = { id, reste: a.duree, duree: a.duree };
}
function changerTenue(t) {
  const v = V(); if (v.activite || v.tenue === t) return;
  v.tenue = t; J.minutes += 3;
  dire('Vous', `Vous enfilez votre ${TENUES[t].nom.toLowerCase()}.`, 'chef');
}
function finirActivite() {
  const v = V(), a = ACTIVITES.find((x) => x.id === v.activite.id);
  v.activite = null;
  a.effet(v);
  v.fatigue = borne(v.fatigue + a.fatigue, 0, 100);
  if (a.xp) { J.carriere.xp += a.xp; majBarre(); }
  const THEMES = { sav: 'secourisme et bilans', avp: 'désincarcération sur une épave', feu: 'établissements et attaque sous ARI', od: 'tronçonnage et épuisement' };
  const txt = a.fin || `Manœuvre « ${THEMES[v.derniereManoeuvre]} » : compétence améliorée.`;
  dire(chefDeGarde() + ', chef de garde', txt + (a.xp ? ` (+${a.xp} XP)` : ''), 'bien');
  sauver();
  if (hasard() < 0.45) lancerEvenement();
}
function lancerEvenement() {
  const v = V(), c = J.carriere;
  const derniere = c.historique[0];
  const liste = EVENEMENTS.filter((e) => !v.vus.includes(e.id)
    && (e.id !== 'critique' || (derniere && derniere.note < 13))
    && (e.id !== 'dsa' || !v.verifie.VSAV) && (e.id !== 'ari' || !v.verifie.FPT));
  if (!liste.length) v.vus = [];
  if (hasard() < 0.5 || !liste.length) { v.evenementObj = histoireEquipe(v); v.evenement = 'equipe'; SON.clic(); return; }
  const e = choix(liste);
  v.vus.push(e.id); if (v.vus.length > 5) v.vus.shift();
  v.evenement = e.id;
  SON.clic();
}
function evenementCourant(v) { return v.evenement === 'equipe' ? v.evenementObj : v.evenement && EVENEMENTS.find((x) => x.id === v.evenement); }
function repondreEvenement(k) {
  const v = V(), e = evenementCourant(v);
  if (!e) return;
  const o = e.options[k], f = o.effet;
  v.evenement = null;
  if (f.relation) v.relation = borne(v.relation + f.relation, 0, 100);
  if (f.aff) for (const n in f.aff) changerAff(v, n, f.aff[n]);
  if (f.moral) v.moral = borne(v.moral + f.moral, 0, 100);
  if (f.fatigue) v.fatigue = borne(v.fatigue + f.fatigue, 0, 100);
  if (f.minutes) J.minutes += f.minutes;
  if (f.xp) { J.carriere.xp += f.xp; majBarre(); }
  if (f.verifie) { v.verifie[f.verifie] = true; delete v.devoye[f.verifie]; }
  if (f.devoye) v.devoye[f.devoye] = true;
  dire('Vous', o.rep + (f.xp ? ` (+${f.xp} XP)` : ''), f.relation < 0 ? 'alerte' : 'bien');
  sauver();
}
function majVie(dtMin, dtReel) {
  const v = V();
  v.fatigue = borne(v.fatigue + dtMin * 0.012, 0, 100);
  if (v.activite) { v.activite.reste -= dtMin; if (v.activite.reste <= 0) finirActivite(); }
  else if (!v.evenement && hasard() < dtReel * 0.012) lancerEvenement();
  if (hasard() < dtReel * 0.01) { const c = choix(collegues().filter((x) => trait(x.nom).lignes.length)); dire(c.grade + ' ' + c.nom, choix(trait(c.nom).lignes), 'chef'); }
}
function jaugeHTML(nom, val, inverse) {
  const bon = inverse ? 100 - val : val;
  const c = bon > 60 ? 'var(--vert)' : bon > 35 ? 'var(--jaune)' : 'var(--rouge)';
  return `<div class="ligne"><span style="min-width:92px">${nom}</span><div class="jauge"><div style="width:${Math.round(val)}%;background:${c}"></div></div></div>`;
}

// ===================== Compte rendu et carrière =====================
function afficherBilan() {
  const m = J.mission;
  if (!m || J.phase === 'bilan') return;
  J.phase = 'bilan';
  J.persos = [];
  const r = m.resultat;
  r.note = Math.round(borne(r.remarques.reduce((s, x) => s + x.p, 100), 0, 100) / 5 * 2) / 2;
  const c = J.carriere;
  const avant = gradeActuel(c.xp);
  const gain = Math.round((10 + r.note * 10 * (XP_CATEGORIE[m.sc.cat] || 1)) * bonusXP(m.poste, c.xp));
  const v = V();
  v.fatigue = borne(v.fatigue + entier(8, 15), 0, 100);
  v.moral = borne(v.moral + (r.note >= 14 ? 5 : r.note < 10 ? -6 : 0), 0, 100);
  v.relation = borne(v.relation + (r.note >= 15 ? 3 : r.note < 10 ? -3 : 0), 0, 100);
  apresIntervention(v, m.equipage, r.note);
  if (m.sc.joueur === 'VSAV') v.verifie.VSAV = false;
  if (m.sc.joueur === 'FPT') v.verifie.FPT = false;
  c.xp += gain; c.interventions++;
  c.historique.unshift({ quand: `J${J.jour} ${heureTexte(m.debut)}`, motif: m.donnees.motif, lieu: m.lieu.commune, note: r.note });
  c.historique = c.historique.slice(0, 12);
  ecrireSauvegarde(CLE_SAUVEGARDE, c);
  const apres = gradeActuel(c.xp);
  const mention = r.note >= 17 ? 'Excellent travail' : r.note >= 14 ? 'Bon travail' : r.note >= 10 ? 'Correct, mais à revoir' : 'Insuffisant';
  const lignes = r.remarques.map((x) => `<li class="${x.p < 0 ? 'moins' : 'plus'}">${echapper(x.t)}${x.p < 0 ? ` <span class="sous">(${x.p})</span>` : ''}</li>`).join('');
  if (apres > avant) setTimeout(() => SON.fanfare(), 400);
  const promo = apres > avant ? `<div class="bloc"><h3>Promotion</h3><b style="font:700 24px var(--f-titre)">Vous êtes nommé${''} ${GRADES[apres].nom} !</b><p class="sous">Nouveaux emplois : ${GRADES[apres].role}. Choisissez votre nouveau poste dans « Votre poste » à la caserne.</p></div>` : '';
  const duree = (m.finMinutes - m.arriveeMinutes);
  ecran(`
    <div class="carton">
      <div class="bandes"></div>
      <div><span class="sous">Compte rendu de sortie de secours · ${echapper(nomEngin(m.moi))} · ${echapper(FONCTIONS[m.poste.fonction])}${enDoublure(m.poste, c.xp) ? ' en doublure' : ''}</span><h1 style="font-size:40px">${pictoSVG(m.sc.cat, 40)} ${echapper(m.donnees.motif)}</h1>
      <span class="sous">${echapper(m.lieu.adresse)}, ${echapper(m.lieu.commune)} · ${Math.max(1, Math.round(duree))} min sur place</span></div>
      <div class="deux">
        <div><div class="note">${String(r.note).replace('.', ',')}<small> / 20</small></div><b>${mention}</b></div>
        <div class="bloc"><h3>Carrière</h3><div class="ligne"><span>Expérience gagnée</span><b>+${gain} XP</b></div><div class="ligne"><span>Total</span><b>${c.xp} XP</b></div><div class="ligne"><span>Interventions</span><b>${c.interventions}</b></div></div>
      </div>
      ${promo}
      <div><h3 style="margin:0 0 8px;font:600 12px var(--f-texte);letter-spacing:.12em;text-transform:uppercase;color:var(--encre2)">Le chef d’agrès a noté</h3><ul class="remarques">${lignes || '<li class="plus">Rien à signaler.</li>'}</ul></div>
      <button class="btn-principal" id="b-reprendre">Retour à la garde</button>
    </div>`);
  $('#b-reprendre').onclick = () => { fermerEcran(); J.mission = null; J.inter = null; J.phase = 'garde'; J.prochaineAlerte = entre(35, 75); viserCaserne(); J.dernierPanneau = ''; majBarre(); };
  majBarre();
}

function ecran(html) { const e = $('#ecran'); e.innerHTML = html; e.hidden = false; }
function fermerEcran() { $('#ecran').hidden = true; }

function ecranTitre() {
  const c = J.carriere;
  ecran(`
    <div class="carton">
      <div class="bandes"></div>
      ${ILLUSTRATION_TITRE}
      <h1>Sapeurs <span>de Touraine</span></h1>
      <p>Vous prenez votre garde de sapeur 2e classe au centre de secours de <b>Joué-lès-Tours</b>, dans un SDIS fictif inspiré de l’Indre-et-Loire. Quand l’alerte sonne, habillez-vous, partez, et faites le bon geste au bon moment. Chaque intervention est notée sur 20 par votre chef d’agrès et vous fait gagner de l’expérience pour monter en grade.</p>
      ${c ? `<div class="bloc"><h3>Votre carrière</h3><div class="ligne"><span>${echapper(c.nom)}</span><b>${GRADES[gradeActuel(c.xp)].nom}</b></div><div class="ligne"><span>Interventions</span><b>${c.interventions}</b></div><div class="ligne"><span>Expérience</span><b>${c.xp} XP</b></div></div>`
        : `<div><label for="nom">Votre nom de famille</label><input id="nom" maxlength="20" value="Martin" autocomplete="off"></div>`}
      <button class="btn-principal" id="b-jouer">${c ? 'Reprendre la garde' : 'Prendre la garde'}</button>
      ${c ? '<button class="btn-second" id="b-raz">Recommencer une nouvelle carrière</button>' : ''}
      <p class="aide-touches">Faites glisser la carte pour la déplacer, molette ou boutons + et − pour zoomer. Espace : partir quand l’alerte sonne. Le son (bip d’alerte et deux-tons) se coupe en haut à droite.</p>
    </div>`);
  $('#b-jouer').onclick = () => {
    SON.debloquer();
    if (!J.carriere) {
      const nom = ($('#nom').value || 'Martin').trim().slice(0, 20) || 'Martin';
      J.carriere = { nom, xp: 0, interventions: 0, historique: [] };
      ecrireSauvegarde(CLE_SAUVEGARDE, J.carriere);
    }
    fermerEcran(); J.phase = 'garde'; J.prochaineAlerte = 25; majBarre(); J.dernierPanneau = '';
    dire(chefDeGarde() + ', chef de garde', `Bienvenue ${J.carriere.nom}. Tu es équipier VSAV et BAL au FPT aujourd’hui. Reste près de la remise.`, 'chef');
  };
  const raz = $('#b-raz');
  if (raz) raz.onclick = () => { J.carriere = null; ecrireSauvegarde(CLE_SAUVEGARDE, null); ecranTitre(); };
}

function majBarre() {
  const c = J.carriere || { xp: 0 };
  const g = gradeActuel(c.xp), suivant = GRADES[g + 1];
  $('.b-cs').textContent = 'CS ' + centre().nom;
  $('#g-nom').textContent = (J.carriere ? J.carriere.nom + ' · ' : '') + GRADES[g].nom;
  $('#g-xp').textContent = suivant ? `${c.xp} / ${suivant.xp} XP${c.xp >= suivant.xp ? ' · examen requis' : ''}` : `${c.xp} XP`;
  if (suivant && c.xp >= suivant.xp) { $('#g-barre').style.width = '100%'; return; }
  $('#g-barre').style.width = suivant ? (100 * (c.xp - GRADES[g].xp) / (suivant.xp - GRADES[g].xp)) + '%' : '100%';
}

// ===================== Panneau de droite =====================
function ligne(a, b, inconnu) { return `<div class="ligne"><span>${a}</span><b class="${inconnu ? 'inconnu' : ''}">${b}</b></div>`; }
function ticketHTML(m) {
  return `<div class="ticket">
    <div class="t-entete"><span>CTA-CODIS 37*</span><span>${heureTexte(m.debut)}</span></div>
    <div>DÉPART RÉFLEXE</div>
    <div class="t-motif">${pictoSVG(m.sc.cat, 24)} ${echapper(m.donnees.motif)}</div>
    <div>${echapper(m.lieu.adresse)}<br>${echapper(m.lieu.commune.toUpperCase())}</div>
    <div style="margin-top:6px">${echapper(m.donnees.rens)}</div>
    <div class="t-engins">${m.engins.map((e) => echapper(nomEngin(e))).join(' · ')}</div>
  </div>`;
}
function enginsHTML(liste) {
  return liste.map((e) => `<div class="engin"><span class="pastille" style="${e.type === 'SMUR' ? 'background:#e8e8e8;color:#1a3d8f' : ''}">${e.type === 'FPTSR' ? 'FPT' : e.type}</span><span>${echapper(nomEngin(e))}</span><span class="statut">${e.statut}</span></div>`).join('');
}

function panneauHTML() {
  const m = J.mission, c = J.carriere;
  switch (J.phase) {
    case 'titre': return '<h2>Sapeurs de Touraine</h2>';
    case 'garde': {
      const g = gradeActuel(c.xp), v = V();
      const joue = J.engins.filter((e) => e.caserne.id === maCaserne());
      const hist = c.historique.slice(0, 5).map((h) => ligne(`${echapper(h.quand)} · ${echapper(h.motif)}`, String(h.note).replace('.', ',') + '/20')).join('');
      const ev = evenementCourant(v);
      const act = v.activite && ACTIVITES.find((a) => a.id === v.activite.id);
      const comp = (n) => '●'.repeat(v.competences[n] || 0) + '○'.repeat(3 - (v.competences[n] || 0));
      return `<div><span class="sous">Centre de secours de ${echapper(centre().nom)} · ${echapper(GRADES[g].nom)}</span><h2>Vie de caserne</h2></div>
        ${ev ? `<div class="bloc" style="border-color:var(--jaune)"><h3>Un choix à faire</h3><p style="margin:0 0 10px">${echapper(ev.question)}</p><div class="groupe-actions">${ev.options.map((o, k) => `<button class="btn" data-action="ev:${k}">${echapper(o.t)}</button>`).join('')}</div></div>` : ''}
        ${act ? `<div class="bloc"><h3>En cours</h3>${echapper(act.nom)}<div class="progression"><div id="prog-act"></div></div></div>` : ''}
        <div class="bloc"><h3>Votre état</h3>${jaugeHTML('Forme', v.forme)}${jaugeHTML('Fatigue', v.fatigue, true)}${jaugeHTML('Moral', v.moral)}${jaugeHTML('Avec l’équipe', v.relation)}
          ${ligne('Compétences', `Secours ${comp('sav')} · Route ${comp('avp')} · Feu ${comp('feu')} · Divers ${comp('od')}`)}</div>
        <div class="bloc"><h3>Votre tenue : ${echapper(TENUES[v.tenue].nom)}</h3><div class="deux">${Object.keys(TENUES).filter((t) => t !== v.tenue).map((t) => `<button class="btn" data-action="tenue:${t}" ${v.activite ? 'disabled' : ''}>Mettre la ${echapper(TENUES[t].nom.toLowerCase())}</button>`).join('')}</div>
          <p class="sous" style="margin:8px 0 0">À l’alerte, il faudra enfiler ce qui manque : plus vous êtes loin de la tenue d’intervention, plus le départ est long.</p></div>
        ${posteHTML(v, c.xp)}
        ${equipeHTML(v)}
        ${carriereHTML(c)}
        <div><h3 class="cat-actions" style="margin:0 0 6px">Activités</h3><div class="groupe-actions">${ACTIVITES.map((a) => {
          const dispo = activiteDisponible(a, J.minutes);
          const fait = (a.id === 'inventaire_vsav' && v.verifie.VSAV) || (a.id === 'inventaire_fpt' && v.verifie.FPT);
          const hrs = a.heures ? ' · ' + a.heures.map(([d, f]) => `${heureTexte(d * 60)}-${heureTexte(f * 60 % 1440)}`).join(', ') : '';
          return `<button class="btn ${fait ? 'fait' : ''}" data-action="cas:${a.id}" ${v.activite || ev || !dispo || fait ? 'disabled' : ''}>${echapper(a.nom)}<small>${echapper(a.desc)} · ${a.duree} min${hrs}</small></button>`;
        }).join('')}</div></div>
        <button class="btn-principal" data-action="alerte">Attendre l’alerte (accélérer)</button>
        <div class="bloc"><h3>Engins du centre</h3>${enginsHTML(joue)}</div>
        <div class="bloc"><h3>Dernières interventions</h3>${hist || '<span class="sous">Aucune pour l’instant.</span>'}</div>`;
    }
    case 'alerte':
      return `<div><span class="sous" style="color:#ff6a6e">ALERTE · bip du centre</span><h2>Départ !</h2></div>
        ${ticketHTML(m)}
        <div class="bloc"><h3>Habillage · vous portez : ${echapper(TENUES[V().tenue].nom.toLowerCase())}</h3>
          <div class="groupe-actions">${EQUIPEMENTS.map((e) => { const porte = e.porte && e.porte(V().tenue); const pris = m.equipement.has(e.id);
            return `<button class="btn ${pris ? 'fait' : ''}" data-action="eq:${e.id}" ${porte ? 'disabled' : ''} style="${pris ? 'opacity:1;border-style:solid;border-color:var(--vert)' : ''}">${echapper(e.nom)}<small>${porte ? 'déjà sur vous' : '+' + e.duree + ' s'}</small></button>`; }).join('')}</div></div>
        ${itinerairesHTML(m)}
        <button class="btn-principal" data-action="partir">Monter dans l’engin (Espace)</button>
        <p class="sous">Chaque seconde compte : le délai entre l’alerte et le départ est noté. Temps écoulé : <b id="chrono">0 s</b></p>`;
    case 'habillage':
      return `<div><span class="sous">Habillage</span><h2>On s’équipe, on monte</h2></div>${ticketHTML(m)}<div class="progression"><div id="prog"></div></div>`;
    case 'transit': case 'transport': case 'retour': case 'hopital': {
      const titres = { transit: 'En route', transport: 'Transport vers l’hôpital', retour: 'Retour au centre', hopital: 'À l’hôpital' };
      return `${J.phase === 'transit' ? conduiteHTML(m) : transportHTML(m)}<div><span class="sous">${echapper(nomEngin(m.moi))} · ${J.phase === 'transit' ? 'deux-tons' : J.phase === 'transport' ? 'victime à bord' : 'disponible'}</span><h2>${titres[J.phase]}</h2></div>
        ${J.phase === 'transit' ? ticketHTML(m) : `<div class="bloc"><h3>Intervention terminée</h3>${ligne('Motif', echapper(m.donnees.motif))}${ligne('Lieu', echapper(m.lieu.commune))}</div>`}
        <div class="bloc"><h3>Engins engagés</h3>${enginsHTML(m.engins)}</div>
        <div class="bloc">${ligne('Distance restante', '<span id="reste">–</span>')}</div>
        ${J.phase !== 'transit' ? '<button class="btn-principal" data-action="rentrer">Passer le trajet et voir le compte rendu</button>' : `<p class="sous">${m.poste.fonction === 'conducteur' ? 'Vous conduisez : attention aux carrefours à feux.' : 'Le conducteur suit l’itinéraire le plus rapide.'} Le bouton ×1 en haut accélère le temps.</p>`}`;
    }
    case 'surplace': return panneauSurPlace();
    case 'bilan': return '<h2>Compte rendu</h2>';
  }
  return '';
}

function panneauSurPlace() {
  const m = J.mission, i = J.inter;
  let h = `<div><span class="sous">${echapper(nomEngin(m.moi))} · ${echapper(m.lieu.adresse)}</span><h2>${echapper(m.donnees.motif)}</h2></div>
    <div class="bloc"><h3>À votre arrivée</h3><p style="margin:0">${echapper(m.donnees.arrivee)}</p></div>`;
  h = ambianceHTML(m) + h;
  if (i.choix && i.choix.ouvert) {
    h = `<div class="bloc" style="border-color:var(--jaune)"><h3>Que faites-vous ?</h3><p style="margin:0 0 10px">${echapper(i.choix.def.question)}</p><div class="groupe-actions">${i.choix.def.options.map((o, k) => `<button class="btn" data-action="ch:${k}">${echapper(o.t)}</button>`).join('')}</div></div>` + h;
  }
  if (i instanceof InterventionSecours) {
    const v = i.v, vu = i.vu;
    const t = i.tendance();
    const id = vu.circ ? `${echapper(v.appel)}, ${v.age} ans` : `${v.sexe === 'F' ? 'Femme' : 'Homme'}, ~${Math.round(v.age / 5) * 5} ans`;
    h += `<div class="bloc"><h3>Victime ${vu.vital ? `<span class="etat ${t.cls}" style="float:right">${t.txt}</span>` : ''}</h3>
      ${ligne('Identité', id)}
      ${ligne('Conscience', vu.vital ? echapper(v.conscience) : 'à évaluer', !vu.vital)}
      ${ligne('Respiration', vu.vital ? echapper(v.ventilation) : 'à évaluer', !vu.vital)}
      ${ligne('Circulation', vu.vital ? echapper(v.circulation) : 'à évaluer', !vu.vital)}
      ${ligne('Hémorragie', vu.vital ? echapper(v.hemorragie) : 'à évaluer', !vu.vital)}
      ${ligne('Circonstances', vu.circ ? echapper(v.circonstances) : 'à demander', !vu.circ)}
      ${ligne('Antécédents', vu.circ ? echapper(v.antecedents) : 'à demander', !vu.circ)}
      ${vu.const ? ligne('Pouls · Tension', `${v.constantes.fc}/min · ${v.constantes.ta}`) + ligne('SpO2 · Fréq. resp.', `${v.constantes.spo2} % · ${v.constantes.fr}/min`) + ligne('Glycémie · Temp.', `${v.constantes.glyc} g/L · ${v.constantes.temp} °C`) : ligne('Constantes', 'à prendre', true)}
      ${i.decision ? ligne('Avis du médecin', (i.decision === 'lsp' ? 'Laisser sur place' : i.decision === 'smur' ? 'SMUR, puis transport médicalisé' : 'Transport ' + HOPITAUX[i.s.regulation.hopital].nom.replace('CHRU ', ''))) : ''}
    </div>` + affluxHTML(i);
  } else if (i instanceof InterventionFeu) {
    h += `<div class="bloc"><h3>Le feu</h3>${i.pieces.map((p, k) => `<div class="ligne"><span>${echapper(p.nom)}</span><div class="jauge"><div id="feu-${k}"></div></div></div>`).join('')}
      ${ligne('Lance', i.ldv ? 'établie' : 'pas encore')}${ligne('Eau', i.alim ? 'poteau d’incendie' : '<span id="eau">3000</span> L dans la tonne')}
      ${i.victimes.map((v) => ligne(echapper(v.nom), v.decede ? 'décédée' : v.sortie ? 'sauvée' : v.trouvee ? 'localisée' : 'introuvable pour l’instant')).join('')}</div>`;
  }
  if (i.encours) {
    const a = i.definition(i.encours.id);
    h += `<div class="bloc"><h3>En cours</h3>${echapper(a.label)}<div class="progression"><div id="prog"></div></div></div>`;
  }
  const acts = i.actions();
  const cats = [];
  for (const a of acts) if (!cats.includes(a.cat)) cats.push(a.cat);
  h += `<div class="groupe-actions">`;
  for (const c of cats) {
    h += `<div class="cat-actions">${echapper(c)}</div>`;
    for (const a of acts.filter((x) => x.cat === c)) {
      const par = a.fait && a.par && a.par !== 'vous' ? `fait par ${a.par.grade} ${a.par.nom}` : a.info || '';
      h += `<button class="btn ${a.fait ? 'fait' : ''}" data-action="act:${a.id}" ${a.fait || i.encours ? 'disabled' : ''}>${echapper(a.label)}${par ? `<small>${echapper(par)}</small>` : ''}</button>`;
    }
  }
  h += `</div><button class="btn-second" data-action="conseil">Demander conseil ${i.coutConseil ? 'au chef de garde (−3 points)' : 'au chef (−2 points)'}</button>`;
  return h;
}

function majPanneau() {
  const html = panneauHTML();
  if (html !== J.dernierPanneau) { $('#panneau').innerHTML = html; J.dernierPanneau = html; }
  const prog = $('#prog');
  if (prog) {
    if (J.phase === 'habillage') prog.style.width = (100 * (1 - J.minuteur / J.mission.dureeHab)) + '%';
    else if (J.inter && J.inter.encours) prog.style.width = (100 * J.inter.encours.t / J.inter.encours.duree) + '%';
  }
  const pa = $('#prog-act'); if (pa && J.carriere && V().activite) { const ac = V().activite; pa.style.width = (100 * (1 - ac.reste / ac.duree)) + '%'; }
  const ch = $('#chrono'); if (ch && J.mission) ch.textContent = Math.floor(J.tReel - J.mission.alerteReel) + ' s';
  if (J.inter instanceof InterventionFeu) {
    J.inter.pieces.forEach((p, k) => { const d = $('#feu-' + k); if (d) { d.style.width = p.feu + '%'; d.style.background = p.feu > 60 ? '#d42a2f' : p.feu > 25 ? '#f08a2c' : '#f0c23a'; } });
    const e = $('#eau'); if (e) e.textContent = Math.round(J.inter.eau);
  }
  const r = $('#reste');
  if (r && J.mission && J.mission.moi.pts) {
    const e = J.mission.moi; let L = 0;
    for (let k = e.i + 1; k < e.pts.length; k++) L += distance(k === e.i + 1 ? { x: e.px, y: e.py } : e.pts[k - 1], e.pts[k]);
    r.textContent = L > 1000 ? (L / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(L / 10) * 10 + ' m';
  }
}

$('#panneau').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-action]');
  if (!b || b.disabled) return;
  const a = b.dataset.action;
  SON.debloquer();
  if (a === 'alerte') { J.prochaineAlerte = Math.min(J.prochaineAlerte, 1.5); J.minutes += entier(10, 50); }
  else if (a === 'partir') partir();
  else if (a.startsWith('cas:')) commencerActivite(a.slice(4));
  else if (a === 'carriere') { ev.preventDefault(); J.carriereOuverte = !J.carriereOuverte; }
  else if (a.startsWith('form:')) suivreFormation(a.slice(5));
  else if (a === 'examen') passerExamen();
  else if (a.startsWith('mut:')) muter(a.slice(4));
  else if (a === 'equipe') { ev.preventDefault(); J.equipeOuverte = !J.equipeOuverte; }
  else if (a.startsWith('parler:')) { const v = V(), nom = a.slice(7), col = collegues().find((x) => x.nom === nom); if (col && !v.activite && !v.evenement) { const t = parlerA(v, nom, J.jour * 1440 + J.minutes); if (t) { J.minutes += 10; dire('Vous', `Avec ${col.grade} ${col.nom} : ${t}`, 'bien'); sauver(); } else dire(col.grade + ' ' + col.nom, 'On a déjà discuté tout à l’heure, je suis occupé là.', 'chef'); } }
  else if (a.startsWith('poste:')) { const v = V(), q = POSTES.find((x) => x.id === a.slice(6)); if (q) { v.poste = q.id; dire(chefDeGarde() + ', chef de garde', `C’est noté : tu es ${q.nom.toLowerCase()}${enDoublure(q, J.carriere.xp) ? ', en doublure. Je t’aurai à l’œil' : ''}.`, 'chef'); sauver(); } }
  else if (a.startsWith('iti:') && J.mission) J.mission.choixIti = +a.slice(4);
  else if (a.startsWith('cond:') && J.mission) repondreConduite(J.mission, +a.slice(5));
  else if (a.startsWith('amb:') && J.mission) repondreAmbiance(J.mission, +a.slice(4));
  else if (a.startsWith('trp:') && J.mission) repondreTransport(J.mission, +a.slice(4));
  else if (a.startsWith('hop:') && J.mission) repondreHopital(J.mission, +a.slice(4));
  else if (a.startsWith('tenue:')) changerTenue(a.slice(6));
  else if (a.startsWith('ev:')) repondreEvenement(+a.slice(3));
  else if (a.startsWith('ch:') && J.inter) J.inter.repondreChoix(+a.slice(3));
  else if (a.startsWith('eq:') && J.mission) { const id = a.slice(3); if (J.mission.equipement.has(id)) J.mission.equipement.delete(id); else J.mission.equipement.add(id); }
  else if (a === 'rentrer') rentrerDirectement();
  else if (a === 'conseil' && J.inter) J.inter.demanderConseil();
  else if (a.startsWith('act:') && J.inter && !(J.mission.ambiance && J.mission.ambiance.ouvert)) { J.inter.lancer(a.slice(4)); }
  J.dernierPanneau = '';
});

// ===================== Caméra =====================
function centreVue() { return W >= 760 ? { x: (W - 410) / 2, y: H / 2 + 20 } : { x: W / 2, y: H * 0.26 + 30 }; }
function viserPoint(x, y, z) { J.camCible = { x, y, z: z || J.cam.z }; }
function viserCaserne() { const b = CARTE.blocDe(centre().bloc); viserPoint((b.x1 + b.x2) / 2, (b.y1 + b.y2) / 2, W < 760 ? 2.2 : 3); }

let glisse = null;
canvas.addEventListener('pointerdown', (e) => { glisse = { x: e.clientX, y: e.clientY, cx: J.cam.x, cy: J.cam.y }; canvas.setPointerCapture(e.pointerId); canvas.classList.add('glisse'); });
canvas.addEventListener('pointermove', (e) => {
  if (!glisse) return;
  const dx = e.clientX - glisse.x, dy = e.clientY - glisse.y;
  if (Math.abs(dx) + Math.abs(dy) > 3) { J.suivre = null; J.camCible = null; }
  J.cam.x = glisse.cx - dx / J.cam.z; J.cam.y = glisse.cy - dy / J.cam.z;
});
canvas.addEventListener('pointerup', () => { glisse = null; canvas.classList.remove('glisse'); });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoomer(e.deltaY < 0 ? 1.18 : 1 / 1.18, e.clientX, e.clientY); }, { passive: false });
function zoomer(k, sx, sy) {
  const c = centreVue();
  sx = sx ?? c.x; sy = sy ?? c.y;
  const wx = J.cam.x + (sx - c.x) / J.cam.z, wy = J.cam.y + (sy - c.y) / J.cam.z;
  J.cam.z = borne(J.cam.z * k, 0.16, 9);
  J.cam.x = wx - (sx - c.x) / J.cam.z; J.cam.y = wy - (sy - c.y) / J.cam.z;
  if (J.camCible) J.camCible.z = J.cam.z;
}
$('#z-plus').onclick = () => zoomer(1.4);
$('#z-moins').onclick = () => zoomer(1 / 1.4);
$('#btn-centrer').onclick = () => {
  if (J.phase === 'surplace') { const L = J.mission.lieu; viserPoint(L.parking.x, L.parking.y, 5.5); }
  else if (J.mission && ['transit', 'transport', 'retour'].includes(J.phase)) { J.suivre = J.mission.moi; J.camCible = { x: J.cam.x, y: J.cam.y, z: 1.4 }; }
  else viserCaserne();
};
$('#btn-son').onclick = () => { const a = SON.basculer(); $('#btn-son').textContent = 'Son : ' + (a ? 'oui' : 'non'); if (a && ['transit'].includes(J.phase)) SON.demarrerSirene(); };
$('#btn-vitesse').onclick = () => { J.multi = J.multi === 1 ? 2 : J.multi === 2 ? 4 : 1; $('#btn-vitesse').textContent = '×' + J.multi; };
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Space' && J.phase === 'alerte') { e.preventDefault(); partir(); }
});

// ===================== Boucle =====================
function redimensionner() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = canvas.clientWidth; H = canvas.clientHeight;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
}
window.addEventListener('resize', redimensionner);

function majPersos(dt) {
  const m = J.mission, i = J.inter;
  if (!m) return;
  const L = m.lieu;
  for (const p of J.persos) {
    if (p.role === 'joueur' && i && i.encours && J.phase === 'surplace') {
      const id = i.encours.id;
      const cat = i.definition(id).cat;
      let cible = { x: m.vPos.x + 1.8, y: m.vPos.y + 1.2 };
      if (['balisage'].includes(id)) cible = { x: m.moi.x - m.dir.x * 22, y: m.moi.y - m.dir.y * 22 };
      else if (['protection', 'ldv', 'attaque', 'evac', 'coupure'].includes(id)) cible = { x: L.porte.x + 1.5, y: L.porte.y + 1.5 };
      else if (['reco', 'sauvetage', 'deblai'].includes(id)) cible = { x: L.centre.x, y: L.centre.y };
      else if (id === 'alim') cible = { x: m.moi.x + m.dir.x * 28, y: m.moi.y + m.dir.y * 28 };
      else if (['ari', 'perimetre', 'tenue', 'echelle'].includes(id) || cat === 'Matériel') cible = { x: m.moi.x + 2, y: m.moi.y + 2 };
      p.cx = cible.x; p.cy = cible.y;
    }
    if (p.role === 'equipage' && J.phase === 'surplace') {
      if (p.cle === 'ca') { p.cx = m.vPos.x - 2; p.cy = m.vPos.y + 2.5; }
      else if (p.cle === 'cbat' || p.cle === 'ebat') { const f = i instanceof InterventionFeu && i.ldv; p.cx = f ? L.porte.x + (p.cle === 'cbat' ? 0 : 1.6) : m.moi.x + 3; p.cy = f ? L.porte.y : m.moi.y - 2; }
      else if (p.cle === 'cod') { p.cx = m.moi.x - 2.5; p.cy = m.moi.y + 2.5; }
      else { p.cx = m.vPos.x + 3; p.cy = m.vPos.y - 2; }
    }
    const d = Math.hypot(p.cx - p.x, p.cy - p.y);
    if (d > 0.05) { const pas = Math.min(d, 1.6 * dt); p.x += (p.cx - p.x) / d * pas; p.y += (p.cy - p.y) / d * pas; }
  }
}

function majFumees(dt, dtReel) {
  const i = J.inter, m = J.mission;
  if (J.phase === 'surplace' && i instanceof InterventionFeu) {
    const bt = m.objetFeu || m.lieu.bt;
    i.pieces.forEach((p, k) => {
      if (p.feu <= 1) return;
      const n = i.pieces.length, long = bt.w >= bt.h;
      const x = long ? bt.x + bt.w / n * (k + 0.5) : bt.x + bt.w / 2, y = long ? bt.y + bt.h / 2 : bt.y + bt.h / n * (k + 0.5);
      if (hasard() < p.feu / 100 * dtReel * 12) J.particules.push({ x: x + entre(-2, 2), y: y + entre(-2, 2), r: 1.2, a: 0.32, gris: entier(30, 70), vx: entre(1.2, 2.2), vy: entre(-1.6, -0.6) });
    });
  }
  for (const p of J.particules) { p.x += p.vx * dtReel * 4; p.y += p.vy * dtReel * 4; p.r += dtReel * 2.2; p.a -= dtReel * 0.07; }
  J.particules = J.particules.filter((p) => p.a > 0);
  if (J.particules.length > 500) J.particules.splice(0, J.particules.length - 500);
}

let dernier = performance.now();
function boucle(maintenant) {
  const dtReel = Math.min(0.1, (maintenant - dernier) / 1000);
  dernier = maintenant;
  J.tReel += dtReel;
  const echelle = (ECHELLE[J.phase] || 10) * (['transit', 'surplace', 'transport', 'retour'].includes(J.phase) ? J.multi : 1);
  const ralenti = J.mission && ((J.phase === 'transit' && J.mission.conduite && J.mission.conduite.ouvert) || (J.phase === 'transport' && J.mission.evtTransport && J.mission.evtTransport.ouvert));
  const dt = dtReel * echelle * (ralenti ? 0.08 : 1);
  if (J.phase !== 'titre' && J.phase !== 'bilan') J.minutes += dt / 60;
  if (J.minutes >= 1440) { J.minutes -= 1440; J.jour++; }

  if (J.phase === 'garde') {
    majVie(dt / 60, dtReel);
    if (!V().evenement) J.prochaineAlerte -= dtReel;
    if (J.prochaineAlerte <= 0) nouvelleMission();
  }
  if (J.phase === 'habillage') { J.minuteur -= dtReel; if (J.minuteur <= 0) demarrerTransit(); }
  if (J.phase === 'transport') majTransport(J.mission);
  if (J.phase === 'hopital' && !(J.mission.hopitalEtape && J.mission.hopitalEtape.ouvert)) { J.minuteur -= dtReel; if (J.minuteur <= 0) commencerRetour(); }
  if (J.phase === 'transit' && J.mission.poste.fonction === 'conducteur') surveillerCarrefours(J.mission);
  if (J.phase === 'surplace' && J.inter && !(J.mission.ambiance && J.mission.ambiance.ouvert)) { J.inter.maj(dt); if (J.inter.termine) finSurPlace(); }

  const dtEngins = J.phase === 'garde' || J.phase === 'titre' ? dtReel * 6 : dt;
  for (const e of J.engins) {
    preparerEngin(e);
    if (e.attente > 0) { e.attente -= dtEngins; if (e.attente <= 0 && e.go) { const g = e.go; e.go = null; g(); } continue; }
    bougerEngin(e, dtEngins);
  }
  VILLE.bougerTrafic(J, dtReel * Math.min(echelle, 4));
  VILLE.bougerPietons(J, dtReel * Math.min(echelle, 3));
  if (J.phase !== 'titre' && J.phase !== 'bilan') VILLE.activiteAutresCentres(J, dtReel * (J.phase === 'garde' ? 1 : Math.min(J.multi || 1, 2)), dire, nomEngin);
  majPersos(dt);
  majFumees(dt, dtReel);

  // Caméra
  const cv = centreVue();
  if (J.suivre) {
    const e = J.suivre;
    J.cam.x += (e.x - J.cam.x) * Math.min(1, dtReel * 3); J.cam.y += (e.y - J.cam.y) * Math.min(1, dtReel * 3);
    if (J.camCible) J.cam.z += (J.camCible.z - J.cam.z) * Math.min(1, dtReel * 2);
    else J.cam.z += ((W < 760 ? 1.1 : 1.5) - J.cam.z) * Math.min(1, dtReel * 1.5);
  } else if (J.camCible) {
    const c = J.camCible, k = Math.min(1, dtReel * 2.5);
    J.cam.x += (c.x - J.cam.x) * k; J.cam.y += (c.y - J.cam.y) * k; J.cam.z += (c.z - J.cam.z) * k;
    if (Math.abs(c.x - J.cam.x) < 0.5 && Math.abs(c.z - J.cam.z) < 0.01) J.camCible = null;
  }

  SON.moteur(['transit', 'transport', 'retour'].includes(J.phase));
  SON.feu(J.phase === 'surplace' && J.inter instanceof InterventionFeu ? Math.min(1, J.inter.feuTotal() / J.inter.pieces.length / 60) : 0);
  try { dessiner(cv); } catch (err) { console.error(err); }
  $('#h-heure').textContent = heureTexte(J.minutes);
  $('#h-jour').textContent = 'J' + J.jour;
  J.minuteurPanneau = (J.minuteurPanneau || 0) - dtReel;
  if (J.minuteurPanneau <= 0) { J.minuteurPanneau = 0.15; try { majPanneau(); } catch (err) { console.error(err); } }
  requestAnimationFrame(boucle);
}

function dessiner(cv) {
  const cam = J.cam, z = cam.z;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#7f9b5c'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(DPR * z, 0, 0, DPR * z, DPR * (cv.x - cam.x * z), DPR * (cv.y - cam.y * z));
  // Le décor est calculé pour un centre fictif : on lui passe une caméra recentrée
  const camDecor = { x: cam.x + (W / 2 - cv.x) / z, y: cam.y + (H / 2 - cv.y) / z, z };
  RENDU.dessinerDecor(ctx, camDecor, W, H, DPR);
  const t = J.tReel;
  const m = J.mission;
  // Objets de la scène
  if (m && ['surplace', 'transport', 'retour', 'hopital'].includes(J.phase)) {
    if (m.sc.mode === 'avp') {
      const a = m.accident, ang = m.lieu.vertical ? Math.PI / 2 : 0;
      RENDU.voiture(ctx, { x: a.x, y: a.y, angle: ang + 0.5, coul: '#9aa1a8' }, z);
      if (m.sc.id === 'incarceration') RENDU.voiture(ctx, { x: a.x + (m.lieu.vertical ? 1.5 : 4.6), y: a.y + (m.lieu.vertical ? 4.6 : 1.5), angle: ang + Math.PI - 0.4, coul: '#4c6a8a' }, z);
      if (m.sc.id === 'deux_roues') { ctx.fillStyle = '#222'; ctx.save(); ctx.translate(a.x + 3, a.y - 2); ctx.rotate(1.1); ctx.fillRect(-1, -0.35, 2, 0.7); ctx.restore(); }
      if (J.inter && J.inter.fait && J.inter.fait.has('balisage')) {
        ctx.fillStyle = '#ff7a1a';
        for (let k = 1; k <= 5; k++) { const p = { x: m.moi.x - m.dir.x * (8 + k * 4) + (m.lieu.vertical ? 0 : 0), y: m.moi.y - m.dir.y * (8 + k * 4) }; ctx.beginPath(); ctx.arc(p.x + (m.lieu.vertical ? -1 - k * 0.5 : 0), p.y + (m.lieu.vertical ? 0 : -1 - k * 0.5), 0.45, 0, Math.PI * 2); ctx.fill(); }
      }
    }
    if (m.objetFeu) {
      const o = m.objetFeu;
      ctx.fillStyle = m.donnees.feu.vehicule ? '#3a3533' : '#2f5f3a';
      if (m.donnees.feu.vehicule) { ctx.fillRect(o.x, o.y, o.w / 2.1, o.h); ctx.fillStyle = '#7a8088'; ctx.fillRect(o.x + o.w * 0.53, o.y, o.w / 2.1, o.h); }
      else ctx.fillRect(o.x, o.y, o.w, o.h);
    }
    if (J.inter instanceof InterventionFeu) RENDU.feu(ctx, m.objetFeu || m.lieu.bt, J.inter.pieces, t, z);
    if (J.inter instanceof InterventionFeu && J.inter.ldv) {
      ctx.strokeStyle = '#e9e4d0'; ctx.lineWidth = 0.35; ctx.beginPath(); ctx.moveTo(m.moi.x, m.moi.y);
      ctx.quadraticCurveTo((m.moi.x + m.lieu.porte.x) / 2 + 3, (m.moi.y + m.lieu.porte.y) / 2 + 3, m.lieu.porte.x, m.lieu.porte.y); ctx.stroke();
    }
  }
  if (m && J.phase === 'surplace' && !m.objetFeu) {
    ctx.strokeStyle = `rgba(240,194,58,${0.5 + 0.4 * Math.sin(t * 4)})`; ctx.lineWidth = 0.6;
    const bt = m.lieu.bt; if (m.sc.mode !== 'avp' && m.sc.lieu !== 'voie') ctx.strokeRect(bt.x - 0.6, bt.y - 0.6, bt.w + 1.2, bt.h + 1.2);
  }
  // Trafic, engins, halos
  const vue = { x0: cam.x - cv.x / z - 20, x1: cam.x + (W - cv.x) / z + 20, y0: cam.y - cv.y / z - 20, y1: cam.y + (H - cv.y) / z + 20 };
  const dedans = (o) => o.x > vue.x0 && o.x < vue.x1 && o.y > vue.y0 && o.y < vue.y1;
  if (z > 1.3) for (const p of J.pietons) if (dedans(p)) RENDU.pieton(ctx, p);
  if (z > 0.35) for (const c of J.trafic) if (dedans(c)) RENDU.voiture(ctx, c, z);
  if (z > 0.8) RENDU.feuxTricolores(ctx, J, dedans);
  for (const e of J.engins) if (dedans(e)) RENDU.engin(ctx, e, z, t);
  for (const p of J.persos) if (dedans(p)) RENDU.perso(ctx, p, z);
  RENDU.fumees(ctx, J.particules);
  if (m && ['alerte', 'habillage', 'transit'].includes(J.phase)) RENDU.marqueur(ctx, m.lieu.parking, t, z);
  if (m && J.mission.moi.pts && ['transit', 'transport', 'retour'].includes(J.phase)) {
    const e = m.moi;
    ctx.strokeStyle = J.phase === 'transit' ? 'rgba(240,194,58,.85)' : 'rgba(120,170,255,.75)'; ctx.lineWidth = Math.max(1.5, 4 / z); ctx.setLineDash([6 / z, 5 / z]);
    ctx.beginPath(); ctx.moveTo(e.px, e.py); for (let k = e.i + 1; k < e.pts.length; k++) ctx.lineTo(e.pts[k].x, e.pts[k].y); ctx.stroke(); ctx.setLineDash([]);
  }
  // Nuit, puis lumières des gyrophares par-dessus
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const a = RENDU.nuit(ctx, W, H, J.minutes);
  ctx.setTransform(DPR * z, 0, 0, DPR * z, DPR * (cv.x - cam.x * z), DPR * (cv.y - cam.y * z));
  ctx.globalCompositeOperation = 'lighter';
  for (const e of J.engins) if (e.gyro && dedans(e)) RENDU.gyroHalo(ctx, e, t);
  if (a > 0.1 && J.inter instanceof InterventionFeu) {
    const bt = m.objetFeu || m.lieu.bt; const f = J.inter.feuTotal() / J.inter.pieces.length / 100;
    if (f > 0.02) { const g = ctx.createRadialGradient(bt.x + bt.w / 2, bt.y + bt.h / 2, 0, bt.x + bt.w / 2, bt.y + bt.h / 2, 30); g.addColorStop(0, `rgba(255,120,30,${0.35 * f + 0.1})`); g.addColorStop(1, 'rgba(255,120,30,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bt.x + bt.w / 2, bt.y + bt.h / 2, 30, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.globalCompositeOperation = 'source-over';
  // Textes
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  RENDU.textes(ctx, { x: cam.x + (W / 2 - cv.x) / z, y: cam.y + (H / 2 - cv.y) / z, z }, W, H);
  if (m && ['transit', 'transport', 'retour', 'surplace'].includes(J.phase)) {
    const e = m.moi; const sx = (e.x - cam.x) * z + cv.x, sy = (e.y - cam.y) * z + cv.y - 18;
    RENDU.etiquette(ctx, nomEngin(e), sx, sy, '#f0c23a', '#1b1f27');
  }
}

// ===================== Démarrage =====================
redimensionner();
creerEngins();
creerTrafic();
VILLE.creerFeux(J);
VILLE.creerPietons(J);
J.cam.x = 760; J.cam.y = 1580; J.cam.z = 0.4;
viserCaserne();
majBarre();
ecranTitre();
requestAnimationFrame(boucle);
window.JEU = J;
