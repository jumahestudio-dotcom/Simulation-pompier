// Sapeurs de Touraine — la ville qui vit : feux tricolores, voitures qui se suivent
// et se rangent devant les gyrophares, piétons, autres centres qui partent en intervention.

const VILLE = (() => {
  const CYCLE = 26; // secondes réelles : 11 vert horizontal, 2 orange, 0,5 rouge partout, 11 vert vertical...

  function creerFeux(J) {
    J.feux = new Map();
    for (const n of CARTE.noeuds) {
      if (n.v.length < 3 || n.v.some((l) => l.e.type === 'autoroute')) continue;
      if (!n.v.some((l) => l.e.type === 'avenue')) continue;
      J.feux.set(n.id, { decal: hasard() * CYCLE });
    }
  }
  // Couleur du feu pour un véhicule qui arrive sur le nœud n en roulant verticalement ou non
  function couleur(J, n, vertical) {
    const f = J.feux.get(n.id); if (!f) return 'vert';
    let c = (J.tReel + f.decal) % CYCLE;
    if (vertical) c = (c + CYCLE / 2) % CYCLE;
    return c < 10.5 ? 'vert' : c < 12.5 ? 'orange' : 'rouge';
  }

  // ---------- Voitures ----------
  function bougerTrafic(J, dt) {
    // Regroupe les voitures par tronçon et sens pour gérer les distances
    const files = new Map();
    for (const c of J.trafic) {
      const k = c.e; let l = files.get(k); if (!l) files.set(k, l = []); l.push(c);
    }
    const urgents = J.engins.filter((e) => e.gyro && e.pts);
    for (const c of J.trafic) {
      const len = c.e.len;
      let cible = 1;
      // Feu rouge ou orange devant
      const reste = (1 - c.t) * len;
      if (reste > 2.5 && reste < 16 && J.feux.has(c.vers.id)) {
        const col = couleur(J, c.vers, c.vers.x === c.de.x);
        if (col === 'rouge' || (col === 'orange' && reste > 7)) cible = Math.min(cible, Math.max(0, (reste - 4) / 12));
      }
      // Voiture devant dans le même sens
      for (const o of files.get(c.e)) {
        if (o === c || o.de !== c.de || o.t <= c.t) continue;
        const ecart = (o.t - c.t) * len;
        if (ecart < 16) cible = Math.min(cible, Math.max(0, (ecart - 6.5) / 9));
      }
      // Gyrophares proches : on se range à droite et on s'arrête
      let serre = 0;
      for (const e of urgents) {
        const d = Math.hypot(e.x - c.x, e.y - c.y);
        if (d < 45) { serre = 1; cible = Math.min(cible, d < 20 ? 0 : 0.25); }
      }
      c.vit = (c.vit ?? 1) + (cible - (c.vit ?? 1)) * Math.min(1, dt * (cible < (c.vit ?? 1) ? 3 : 1.2));
      c.serre = (c.serre || 0) + (serre - (c.serre || 0)) * Math.min(1, dt * 2);
      c.t += (c.v * c.vit * dt) / len;
      if (c.t >= 1) {
        const suivants = c.vers.v.filter((l) => l.n !== c.de);
        const l = suivants.length ? choix(suivants) : c.vers.v[0];
        c.de = c.vers; c.vers = l.n; c.e = l.e; c.t = 0; c.v = entre(8, 12) * (l.e.type === 'autoroute' ? 2 : 1);
      }
      const dx = c.vers.x - c.de.x, dy = c.vers.y - c.de.y, L = Math.hypot(dx, dy) || 1;
      const dec = (CARTE.LARGEUR[c.e.type] > 10 ? 3.2 : 2) + c.serre * 1.6;
      c.angle = Math.atan2(dy, dx);
      c.x = c.de.x + dx * c.t - (dy / L) * dec; c.y = c.de.y + dy * c.t + (dx / L) * dec;
    }
  }

  // ---------- Piétons ----------
  const COUL_PIETONS = ['#d9d4c7', '#3d5a80', '#9c4f46', '#e2b04a', '#5b7f4f', '#2c2c34', '#b87fa8', '#e07a3f'];
  function creerPietons(J) {
    J.pietons = [];
    const rues = CARTE.routes.filter((e) => e.type !== 'autoroute');
    for (let i = 0; i < 160; i++) {
      const e = choix(rues), sens = hasard() < 0.5;
      J.pietons.push({ de: sens ? e.a : e.b, vers: sens ? e.b : e.a, e, t: hasard(), v: entre(1.1, 1.7), cote: hasard() < 0.5 ? -1 : 1, coul: choix(COUL_PIETONS), x: 0, y: 0, pause: 0 });
    }
  }
  function bougerPietons(J, dt) {
    for (const p of J.pietons) {
      if (p.pause > 0) { p.pause -= dt; continue; }
      p.t += (p.v * dt) / p.e.len;
      if (p.t >= 1) {
        const suivants = p.vers.v.filter((l) => l.n !== p.de && l.e.type !== 'autoroute');
        if (!suivants.length) { [p.de, p.vers] = [p.vers, p.de]; p.t = 0; continue; }
        const l = choix(suivants);
        p.de = p.vers; p.vers = l.n; p.e = l.e; p.t = 0;
        if (hasard() < 0.15) p.pause = entre(3, 12);
      }
      const dx = p.vers.x - p.de.x, dy = p.vers.y - p.de.y, L = Math.hypot(dx, dy) || 1;
      const dec = CARTE.LARGEUR[p.e.type] / 2 + 1.8;
      p.x = p.de.x + dx * p.t - (dy / L) * dec * p.cote; p.y = p.de.y + dy * p.t + (dx / L) * dec * p.cote;
    }
  }

  // ---------- Les autres centres travaillent aussi ----------
  const MOTIFS = { VSAV: ['malaise', 'chute de personne âgée', 'détresse respiratoire', 'blessé sur la voie publique'], FPT: ['feu de poubelle', 'odeur de fumée', 'feu de cuisine'], FPTSR: ['feu de véhicule', 'accident de la route'], VSR: ['accident de la route'], SMUR: ['arrêt cardiaque', 'douleur thoracique'], VTU: ['inondation', 'arbre sur la chaussée'], CCF: ['feu de broussailles'] };
  function activiteAutresCentres(J, dtReel, dire, nomEngin) {
    J.prochaineSortie = (J.prochaineSortie ?? 20) - dtReel;
    if (J.prochaineSortie > 0) return;
    J.prochaineSortie = entre(35, 90);
    const dehors = J.engins.filter((e) => e.statut === 'autre intervention').length;
    if (dehors >= 3) return;
    const libres = J.engins.filter((e) => e.statut === 'disponible' && e.caserne.id !== maCaserne() && MOTIFS[e.type]);
    if (!libres.length) return;
    const e = choix(libres);
    // On garde toujours au moins un engin de ce type disponible hors de Joué
    if (libres.filter((x) => x.type === e.type).length < 2) return;
    const lieu = CARTE.lieu(e.type === 'VSR' || e.type === 'FPTSR' ? 'route' : 'domicile', 'tout');
    const depuis = e.caserne.hopital ? ancreHopital('trousseau') : ancreCaserne(e.caserne);
    e.statut = 'autre intervention';
    envoyer(e, depuis, lieu, true, (x) => {
      x.attente = entre(500, 1100);
      x.go = () => { if (x.statut === 'autre intervention') rentrer(x); };
    });
    if (hasard() < 0.5) dire('CTA-CODIS', `Départ ${nomEngin(e)} pour ${choix(MOTIFS[e.type])}, ${lieu.adresse}, ${lieu.commune}.`, 'radio');
  }

  return { creerFeux, couleur, bougerTrafic, creerPietons, bougerPietons, activiteAutresCentres };
})();
