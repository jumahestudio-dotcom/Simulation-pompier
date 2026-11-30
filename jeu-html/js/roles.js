// Sapeurs de Touraine — les postes de la garde : équipier, conducteur, chef d'agrès.
// Le conducteur choisit l'itinéraire et gère les carrefours ; le chef d'agrès transmet
// le message d'ambiance et commande, sous l'œil du chef de garde.

const POSTES = [
  { id: 'eq_vsav', engin: 'VSAV', fonction: 'equipier', nom: 'Équipier VSAV', grade: 0 },
  { id: 'eq_fpt', engin: 'FPT', fonction: 'equipier', nom: 'Équipier FPT (BAL ou BAT)', grade: 0 },
  { id: 'cod_vsav', engin: 'VSAV', fonction: 'conducteur', nom: 'Conducteur VSAV', grade: 2, formation: 'COD' },
  { id: 'cod_fpt', engin: 'FPT', fonction: 'conducteur', nom: 'Conducteur FPT', grade: 2, formation: 'COD' },
  { id: 'ca_vsav', engin: 'VSAV', fonction: 'chef', nom: 'Chef d’agrès VSAV', grade: 3, formation: 'CA_VSAV' },
  { id: 'ca_fpt', engin: 'FPT', fonction: 'chef', nom: 'Chef d’agrès FPT', grade: 4, formation: 'CA_FPT' },
];
const FONCTIONS = { equipier: 'Équipier', conducteur: 'Conducteur', chef: 'Chef d’agrès' };
const TUTEUR = { nom: 'Garnier', grade: 'Adc', role: 'Chef de garde (tuteur)', cle: 'ca', caractere: 'exigeant mais juste' };

function posteDe(v) { return POSTES.find((p) => p.id === v.poste) || POSTES[0]; }
// Le poste est-il tenu au-dessus de son grade (en doublure) ?
function enDoublure(p, xp) { return gradeActuel(xp) < p.grade || (p.formation && !aFormation(J.carriere, p.formation)); }
function bonusXP(p, xp) { return enDoublure(p, xp) ? 0.8 : p.fonction === 'chef' ? 1.3 : p.fonction === 'conducteur' ? 1.15 : 1; }

// Le tirage des missions suit le poste : au VSAV surtout du secours à personne,
// au FPT les feux, accidents et opérations diverses (le VTU est armé par l'équipage du FPT).
function missionCompatible(sc, p) { return p.engin === 'VSAV' ? sc.joueur === 'VSAV' : sc.joueur !== 'VSAV'; }

// L'équipage vu par le joueur : il prend la place du conducteur ou du chef d'agrès
function equipagePour(base, p) {
  if (p.fonction === 'chef') { const g = CHEFS_DE_GARDE[maCaserne()]; return base.map((c) => c.cle === 'ca' ? { ...TUTEUR, nom: g.nom, grade: g.grade } : c); }
  if (p.fonction === 'conducteur') return base.map((c) => c.cle === 'cod' ? { ...c, role: 'Équipier' } : c);
  return base;
}

// ---------- Conducteur : itinéraires ----------
function cleN(p) { return Math.round(p.x) + ',' + Math.round(p.y); }
function preparerItineraires(m, depuis, vers) {
  const A = trajet(depuis, vers);
  const surA = new Set(A.map(cleN));
  const B = trajet(depuis, vers, (n, k) => (surA.has(cleN(n)) && surA.has(cleN(k)) ? 3 : 1));
  const decrire = (pts) => {
    const types = new Set(pts.map((q) => q.type));
    return types.has('autoroute') ? 'par l’A10' : types.has('avenue') ? 'par les avenues' : 'par les petites rues';
  };
  const L = (pts) => longueur(pts);
  const its = [{ pts: A, L: L(A), par: decrire(A) }];
  if (L(B) < L(A) * 1.8 && B.map(cleN).join() !== A.map(cleN).join()) its.push({ pts: B, L: L(B), par: decrire(B) });
  // Un bouchon signalé sur l'itinéraire le plus rapide, de temps en temps
  if (its.length > 1 && hasard() < 0.35) its[0].bouchon = true;
  m.itineraires = its; m.choixIti = 0;
}
function itinerairesHTML(m) {
  if (!m.itineraires) return '';
  const km = (L) => (L / 1000).toFixed(1).replace('.', ',') + ' km';
  return `<div class="bloc"><h3>Itinéraire (vous conduisez)</h3>
    ${m.itineraires.some((i) => i.bouchon) ? '<p style="margin:0 0 8px;color:var(--orange)">CODIS : « Bouchon signalé sur l’itinéraire principal, accident sans victime. »</p>' : ''}
    <div class="groupe-actions">${m.itineraires.map((it, k) => `<button class="btn ${m.choixIti === k ? 'fait' : ''}" data-action="iti:${k}" style="${m.choixIti === k ? 'opacity:1;border-style:solid;border-color:var(--vert)' : ''}">${k === 0 ? 'Le plus rapide' : 'Variante'} ${it.par}<small>${km(it.L)}${it.bouchon ? ' · bouchon signalé' : ''}</small></button>`).join('')}</div></div>`;
}
function noterItineraire(m, inter) {
  if (!m.itineraires) return;
  const it = m.itineraires[m.choixIti];
  if (it.bouchon) inter.remarque(-4, 'Itinéraire par le bouchon signalé par le CODIS : arrivée retardée');
  else if (m.itineraires.some((i) => i.bouchon)) inter.remarque(0, 'Bouchon évité grâce au bon choix d’itinéraire');
  else if (it.L > m.itineraires[0].L * 1.25) inter.remarque(-1, 'Itinéraire plus long que nécessaire');
  else inter.remarque(0, 'Itinéraire bien choisi');
}

// ---------- Conducteur : les carrefours à feux ----------
const INDEX_NOEUDS = new Map();
function noeudEn(p) {
  if (!INDEX_NOEUDS.size) for (const n of CARTE.noeuds) INDEX_NOEUDS.set(cleN(n), n);
  return INDEX_NOEUDS.get(cleN(p));
}
function surveillerCarrefours(m) {
  const e = m.moi;
  if (!e.pts || m.conduite?.ouvert || (m.carrefours || 0) >= 3) return;
  const b = e.pts[e.i + 1], a = e.pts[e.i];
  if (!b || !a) return;
  const n = noeudEn(b);
  if (!n || !J.feux.has(n.id) || m.vusFeux?.has(n.id)) return;
  const d = Math.hypot(b.x - e.px, b.y - e.py);
  if (d > 30 || d < 6) return;
  (m.vusFeux = m.vusFeux || new Set()).add(n.id);
  if (VILLE.couleur(J, n, Math.round(a.x) === Math.round(b.x)) !== 'rouge') return;
  m.carrefours = (m.carrefours || 0) + 1;
  m.conduite = { ouvert: true };
  SON.clic();
}
function repondreConduite(m, k) {
  if (!m.conduite?.ouvert) return;
  m.conduite.ouvert = false;
  const nom = m.equipage[0].grade + ' ' + m.equipage[0].nom;
  m.notesConduite = m.notesConduite || [];
  if (k === 0) {
    m.moi.attente = 4; m.moi.go = null;
    m.notesConduite.push({ p: 0, t: 'Feu rouge franchi après avoir marqué l’arrêt' });
    dire('Vous', 'Vous marquez l’arrêt, vérifiez à gauche et à droite, puis passez au deux-tons.', 'bien');
  } else if (hasard() < 0.35) {
    m.moi.attente = 8; m.moi.go = null;
    m.notesConduite.push({ p: -8, t: 'Feu rouge grillé sans ralentir : accrochage évité de justesse' });
    dire(nom, 'Attention ! Freine ! … On a failli percuter cette voiture. On marque l’arrêt aux feux, toujours !', 'alerte');
    V().moral = borne(V().moral - 5, 0, 100);
  } else {
    m.notesConduite.push({ p: -2, t: 'Feu rouge franchi sans marquer l’arrêt' });
    dire(nom, 'Ça passe, mais tu dois marquer l’arrêt au rouge, même au deux-tons.', 'chef');
  }
}
function conduiteHTML(m) {
  if (!m.conduite?.ouvert) return '';
  return `<div class="bloc" style="border-color:var(--rouge)"><h3>Carrefour : feu rouge !</h3><p style="margin:0 0 10px">Le feu est rouge devant vous et des voitures arrivent sur les côtés.</p>
    <div class="groupe-actions"><button class="btn" data-action="cond:0">Ralentir, marquer l’arrêt et passer prudemment</button><button class="btn" data-action="cond:1">Passer sans ralentir, deux-tons à fond</button></div></div>`;
}

// ---------- Chef d'agrès : le message d'ambiance ----------
const AMBIANCE = {
  sav: 'une victime, bilan en cours, je vous transmets le bilan dès que possible',
  aide: 'une personne à aider, situation calme, bilan en cours',
  avp: 'accident de la circulation, balisage en cours, victime(s) en cours de bilan',
  feu: 'feu en cours, établissement et reconnaissance engagés, je vous rappelle',
  od: 'situation reconnue, sans danger immédiat pour les personnes, opération en cours',
  tech: 'odeur de gaz confirmée, périmètre de sécurité en cours, mesures en cours',
};
function ouvrirAmbiance(m) {
  const opts = [
    { t: `« CODIS de ${nomEngin(m.moi)}, sur les lieux : ${AMBIANCE[m.sc.cat]}. »`, p: 0, bien: 'Message d’ambiance clair et rapide' },
    { t: '« CODIS, demande immédiate de renforts importants, situation grave. »', p: -3, mal: 'Demande de renforts sans avoir reconnu la situation' },
    { t: 'Attendre d’en savoir plus avant de transmettre quoi que ce soit', p: -4, mal: 'Message d’ambiance oublié : le CODIS est resté sans nouvelles' },
  ];
  m.ambiance = { ouvert: true, options: opts.sort(() => hasard() - 0.5) };
}
function repondreAmbiance(m, k) {
  if (!m.ambiance?.ouvert) return;
  const o = m.ambiance.options[k];
  m.ambiance.ouvert = false;
  J.inter.remarque(o.p, o.p < 0 ? o.mal : o.bien);
  if (o.p === 0) dire(nomEngin(m.moi), o.t.replace(/[«»]/g, '').trim(), 'radio');
  else if (o.p === -3) { dire(nomEngin(m.moi), o.t.replace(/[«»]/g, '').trim(), 'radio'); dire(chefDeGarde(), 'Tu n’as encore rien vu ! On reconnaît d’abord, on demande ensuite.', 'alerte'); }
  else dire('CTA-CODIS', `${nomEngin(m.moi)}, de CODIS, j’attends votre message d’ambiance…`, 'alerte');
}
function ambianceHTML(m) {
  if (!m.ambiance?.ouvert) return '';
  return `<div class="bloc" style="border-color:var(--jaune)"><h3>Vous êtes chef d’agrès : message d’ambiance</h3><p style="margin:0 0 10px">Que transmettez-vous au CODIS en arrivant ?</p>
    <div class="groupe-actions">${m.ambiance.options.map((o, k) => `<button class="btn" data-action="amb:${k}">${echapper(o.t)}</button>`).join('')}</div></div>`;
}

function posteHTML(v, xp) {
  const p = posteDe(v);
  return `<div class="bloc"><h3>Votre poste : ${echapper(p.nom)}${enDoublure(p, xp) ? ' (en doublure)' : ''}</h3>
    <div class="groupe-actions">${POSTES.map((q) => { const d = enDoublure(q, xp);
      return `<button class="btn ${q.id === p.id ? 'fait' : ''}" data-action="poste:${q.id}" ${q.id === p.id ? 'disabled' : ''}>${echapper(q.nom)}<small>${d ? `en doublure (${gradeActuel(xp) < q.grade ? 'à partir de ' + echapper(GRADES[q.grade].nom.toLowerCase()) : 'formation ' + echapper(FORMATIONS.find((f) => f.id === q.formation).nom) + ' requise'}), XP réduite` : q.fonction === 'chef' ? 'XP +30 %' : q.fonction === 'conducteur' ? 'XP +15 %' : 'votre emploi'}</small></button>`; }).join('')}</div>
    <p class="sous" style="margin:8px 0 0">${p.fonction === 'conducteur' ? 'Vous choisissez l’itinéraire et gérez les carrefours.' : p.fonction === 'chef' ? 'Vous transmettez le message d’ambiance et commandez. Le chef de garde vous évalue ; demander conseil coûte plus cher.' : 'Vous suivez les ordres du chef d’agrès.'}</p></div>`;
}
