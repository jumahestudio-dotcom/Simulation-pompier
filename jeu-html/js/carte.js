'use strict';
// La ville : un réseau de rues en quadrillage irrégulier, la Loire au nord, le Cher au sud,
// et des quartiers inspirés de Tours et de son agglomération. 1 unité = 1 mètre.

const CARTE = (() => {
  const X_MIN = -100, X_MAX = 3100, Y_MIN = -340, Y_MAX = 2240;
  const COLS = [];
  for (let x = 100; x <= 2900; x += 100) COLS.push(x);
  const ROWS = [-240, -140, -40, 60];
  for (let y = 320; y <= 1220; y += 100) ROWS.push(y);
  for (let y = 1420; y <= 2120; y += 100) ROWS.push(y);

  const LOIRE = { y1: 105, y2: 275 }, CHER = { y1: 1266, y2: 1374 };
  const PONTS_LOIRE = [700, 1300, 1900, 2500, 2700];
  const PONTS_CHER = [500, 1100, 1700, 2300, 2700];
  const RANGS_AVENUE = new Set([520, 920, 1620]);
  const COLS_AVENUE = new Set([900, 1300, 2100]);
  const COL_AUTOROUTE = 2700;
  const VITESSE = { rue: 1, avenue: 1.35, autoroute: 2.1 };
  const LARGEUR = { rue: 8, avenue: 13, autoroute: 19 };

  function zone(x, y) {
    if (y < LOIRE.y1) return 'nord';
    if (y < CHER.y1) {
      if (x < 600) return 'ensembles';
      if (x < 1900 && y < 850) return 'centre';
      if (x < 2300 && y < 850) return 'gare';
      if (x >= 2300) return 'zone';
      return 'faubourg';
    }
    if (x < 700 && y > 1760) return 'foret';
    if (x < 1700) return 'pavillons';
    return 'chambray';
  }
  const COMMUNE = {
    nord: 'Tours', ensembles: 'Tours', centre: 'Tours', gare: 'Tours', faubourg: 'Tours',
    zone: 'Saint-Pierre-des-Corps', pavillons: 'Joué-lès-Tours', foret: 'Joué-lès-Tours', chambray: 'Chambray-lès-Tours',
  };

  // ---------- Réseau routier ----------
  const noeuds = [];
  const grille = {};
  ROWS.forEach((y, ri) => COLS.forEach((x, ci) => {
    const n = { id: noeuds.length, x, y, ci, ri, v: [] };
    noeuds.push(n); grille[ci + ',' + ri] = n;
  }));
  const aretes = [];
  function lier(a, b, type, pont) {
    const e = { a, b, type, pont: !!pont, len: distance(a, b), nom: '' };
    aretes.push(e); a.v.push({ n: b, e }); b.v.push({ n: a, e });
  }
  ROWS.forEach((y, ri) => {
    for (let ci = 0; ci < COLS.length - 1; ci++) lier(grille[ci + ',' + ri], grille[(ci + 1) + ',' + ri], RANGS_AVENUE.has(y) ? 'avenue' : 'rue');
  });
  COLS.forEach((x, ci) => {
    for (let ri = 0; ri < ROWS.length - 1; ri++) {
      const ya = ROWS[ri], yb = ROWS[ri + 1];
      let pont = false;
      if (ya < LOIRE.y1 && yb > LOIRE.y2) { if (!PONTS_LOIRE.includes(x)) continue; pont = true; }
      if (ya < CHER.y1 && yb > CHER.y2) { if (!PONTS_CHER.includes(x)) continue; pont = true; }
      const type = x === COL_AUTOROUTE ? 'autoroute' : COLS_AVENUE.has(x) ? 'avenue' : 'rue';
      lier(grille[ci + ',' + ri], grille[ci + ',' + (ri + 1)], type, pont);
    }
  });

  function connexe() {
    const vu = new Set([noeuds[0]]), file = [noeuds[0]];
    while (file.length) { const n = file.pop(); for (const { n: m } of n.v) if (!vu.has(m)) { vu.add(m); file.push(m); } }
    return vu.size === noeuds.length;
  }
  function retirer(e) {
    e.a.v = e.a.v.filter((l) => l.e !== e); e.b.v = e.b.v.filter((l) => l.e !== e); e.supprimee = true;
  }
  function remettre(e) { e.a.v.push({ n: e.b, e }); e.b.v.push({ n: e.a, e }); e.supprimee = false; }

  // Rues supprimées au hasard pour casser le quadrillage (jamais les avenues ni les ponts)
  const PROBA = { foret: 0.6, pavillons: 0.24, zone: 0.32, ensembles: 0.3, chambray: 0.22, nord: 0.18, faubourg: 0.12, gare: 0.25, centre: 0.05 };
  const COINS_SPECIAUX = ['700,1520', '1400,620', '2300,1520', '2000,1620', '700,420', '1500,420', '1600,320', '1100,420', '2000,520', '1100,1820', '1200,1020', '400,920', '1300,1720', '800,1820']
    .map((c) => c.split(',').map(Number));
  const bordeSpecial = (e) => COINS_SPECIAUX.some(([x, y]) => {
    const mx = (e.a.x + e.b.x) / 2, my = (e.a.y + e.b.y) / 2;
    return mx >= x - 1 && mx <= x + 101 && my >= y - 1 && my <= y + 101;
  });
  for (const e of melanger(aretes.slice(), aleaCarte)) {
    if (e.type !== 'rue' || e.pont || bordeSpecial(e)) continue;
    const z = zone((e.a.x + e.b.x) / 2, (e.a.y + e.b.y) / 2);
    if (aleaCarte() > (PROBA[z] || 0)) continue;
    retirer(e);
    if (!connexe()) remettre(e);
  }
  const routes = aretes.filter((e) => !e.supprimee);

  // ---------- Noms des rues ----------
  const pool = melanger(NOMS_RUES.slice(), aleaCarte);
  let iNom = 0;
  const nomsDonnes = {};
  function nomPour(cle, type, vertical) {
    if (!nomsDonnes[cle]) {
      const base = pool[iNom++ % pool.length];
      let prefixe = 'rue';
      if (type === 'avenue') prefixe = vertical ? 'avenue' : 'boulevard';
      else if (aleaCarte() < 0.12) prefixe = 'allée';
      nomsDonnes[cle] = (prefixe + ' ' + base).replace(/^(\S+) de (?=[AEIOUÉÈ])/i, '$1 d’');
    }
    return nomsDonnes[cle];
  }
  for (const e of routes) {
    const vertical = e.a.x === e.b.x;
    if (e.type === 'autoroute') { e.nom = 'autoroute A10'; continue; }
    if (e.pont) { e.nom = nomPour('pont' + e.a.x + (e.a.y < 700 ? 'L' : 'C'), 'rue', true).replace(/^\S+ /, 'pont '); continue; }
    if (vertical) {
      const bande = e.a.y < LOIRE.y1 ? 0 : e.a.y < CHER.y1 ? 1 : 2;
      e.nom = nomPour('c' + e.a.ci + 'b' + bande, e.type, true);
    } else {
      const g = Math.floor(Math.min(e.a.ci, e.b.ci) / 6);
      e.nom = nomPour('r' + e.a.ri + 'g' + g, e.type, false);
    }
  }

  // ---------- Îlots et bâtiments ----------
  const blocs = [];
  const blocParCoin = {};
  for (let ri = 0; ri < ROWS.length - 1; ri++) {
    for (let ci = 0; ci < COLS.length - 1; ci++) {
      const x1 = COLS[ci], x2 = COLS[ci + 1], y1 = ROWS[ri], y2 = ROWS[ri + 1];
      if ((y1 < LOIRE.y1 && y2 > LOIRE.y2) || (y1 < CHER.y1 && y2 > CHER.y2)) continue;
      const b = { x1, y1, x2, y2, ci, ri, z: zone((x1 + x2) / 2, (y1 + y2) / 2), bati: [], arbres: [], sols: [], special: null };
      blocs.push(b); blocParCoin[x1 + ',' + y1] = b;
    }
  }
  const SPECIAUX = {
    '700,1520': 'caserne', '1400,620': 'caserne', '2300,1520': 'caserne',
    '2000,1620': 'hopital', '700,420': 'hopital', '1500,420': 'hopital',
    '1600,320': 'cathedrale', '1100,420': 'place', '2000,520': 'gare', '1100,1820': 'stade', '1200,1020': 'parc',
    '400,920': 'parc', '1300,1720': 'college', '800,1820': 'parc',
  };
  for (const cle in SPECIAUX) if (blocParCoin[cle]) blocParCoin[cle].special = SPECIAUX[cle];
  for (const c of CASERNES) { const b = blocParCoin[c.bloc.join(',')]; if (b) b.caserne = c; }
  for (const id in HOPITAUX) { const b = blocParCoin[HOPITAUX[id].bloc.join(',')]; if (b) b.hopital = id; }

  const r = aleaCarte;
  const TOITS = {
    ardoise: ['#4f5763', '#565e6b', '#4a515c', '#5d6470', '#515a66'],
    tuile: ['#a8573a', '#b5623f', '#9c4f36', '#b86d47', '#a15a40'],
    plat: ['#8b8f94', '#979ba0', '#80858b', '#a2a5a8'],
    tole: ['#a9b3bb', '#c0c6cb', '#93a1ad', '#b8bdc2', '#7d8f9e'],
  };
  function bat(b, x, y, w, h, toit, usage, etages) {
    b.bati.push({ x, y, w, h, toit: choix(TOITS[toit], r), forme: toit, usage, etages: etages || 1 });
  }
  function rangeeEnBordure(b, m, prof, toit, usage, etages) {
    const { x1, y1, x2, y2 } = b;
    const X1 = x1 + m, X2 = x2 - m, Y1 = y1 + m, Y2 = y2 - m;
    for (const cote of ['h', 'b']) {
      let x = X1;
      while (x < X2 - 4) {
        const w = Math.min(entre(7, 13, r), X2 - x);
        const p = prof * entre(0.8, 1.1, r);
        bat(b, x, cote === 'h' ? Y1 : Y2 - p, w, p, toit, usage, etages);
        x += w;
      }
    }
    for (const cote of ['g', 'd']) {
      let y = Y1 + prof;
      while (y < Y2 - prof - 4) {
        const h = Math.min(entre(7, 13, r), Y2 - prof - y);
        const p = prof * entre(0.8, 1.1, r);
        bat(b, cote === 'g' ? X1 : X2 - p, y, p, h, toit, usage, etages);
        y += h;
      }
    }
  }
  function arbre(b, x, y, rayon) { b.arbres.push({ x, y, r: rayon || entre(2.5, 4.5, r), t: r() }); }

  for (const b of blocs) {
    const { x1, y1, x2, y2 } = b;
    const m = 7;
    const X1 = x1 + m, X2 = x2 - m, Y1 = y1 + m, Y2 = y2 - m, W = X2 - X1, H = Y2 - Y1;
    if (b.special === 'caserne') {
      b.sols.push({ x: X1, y: Y1, w: W, h: H, c: '#7b7d80' });
      bat(b, X1 + 4, Y1 + 4, W * 0.62, 26, 'plat', 'caserne', 2);
      bat(b, X1 + 4, Y1 + 30, W * 0.62, 18, 'tole', 'remise', 1);
      bat(b, X2 - 14, Y1 + 6, 9, 9, 'plat', 'tour', 4);
      b.sols.push({ x: X1 + 4, y: Y1 + 52, w: W * 0.62, h: 18, c: '#9a9c9e' });
      for (let i = 0; i < 5; i++) b.sols.push({ x: X2 - 30, y: Y1 + 26 + i * 6, w: 22, h: 0.4, c: '#e8e8e8' });
      continue;
    }
    if (b.special === 'hopital') {
      b.sols.push({ x: X1, y: Y1, w: W, h: H, c: '#8c9087' });
      bat(b, X1 + 6, Y1 + 6, W - 12, 22, 'plat', 'hopital', 6);
      bat(b, X1 + 6, Y1 + 28, 22, H - 40, 'plat', 'hopital', 5);
      bat(b, X1 + 40, Y1 + 40, W - 50, 20, 'plat', 'hopital', 4);
      b.sols.push({ x: X1 + 34, y: Y2 - 20, w: W - 40, h: 14, c: '#6e7176' });
      for (let i = 0; i < 6; i++) arbre(b, X1 + 36 + i * 7, Y2 - 26, 2.6);
      continue;
    }
    if (b.special === 'cathedrale') {
      b.sols.push({ x: X1, y: Y1, w: W, h: H, c: '#c9bfa9' });
      bat(b, X1 + 14, Y1 + 30, W - 28, 24, 'ardoise', 'monument', 8);
      bat(b, X1 + 30, Y1 + 18, 12, 50, 'ardoise', 'monument', 8);
      bat(b, X1 + 6, Y1 + 34, 10, 10, 'ardoise', 'monument', 12);
      bat(b, X1 + 6, Y1 + 46, 10, 10, 'ardoise', 'monument', 12);
      continue;
    }
    if (b.special === 'place' || b.special === 'parc') {
      const place = b.special === 'place';
      b.sols.push({ x: X1, y: Y1, w: W, h: H, c: place ? '#cdbf9f' : '#5f8a4a' });
      if (place) { b.sols.push({ x: X1 + W / 2 - 6, y: Y1 + H / 2 - 6, w: 12, h: 12, c: '#7ea3b6', rond: true }); }
      else { b.sols.push({ x: X1 + 10, y: Y1 + H * 0.45, w: W - 20, h: 3, c: '#cdbf9f' }); b.sols.push({ x: X1 + W * 0.45, y: Y1 + 10, w: 3, h: H - 20, c: '#cdbf9f' }); }
      const n = place ? 16 : 34;
      for (let i = 0; i < n; i++) {
        if (place) { const k = i % 8, cote = Math.floor(i / 8); arbre(b, X1 + 6 + k * (W - 12) / 7, cote ? Y2 - 5 : Y1 + 5, 3); }
        else arbre(b, entre(X1 + 4, X2 - 4, r), entre(Y1 + 4, Y2 - 4, r));
      }
      continue;
    }
    if (b.special === 'gare') {
      b.sols.push({ x: X1, y: Y1, w: W, h: H, c: '#8a857b' });
      bat(b, X1 + 6, Y1 + 6, W - 12, 20, 'ardoise', 'gare', 3);
      b.sols.push({ x: X1, y: Y1 + 34, w: W, h: H - 40, c: '#7a746a', rails: true });
      continue;
    }
    if (b.special === 'stade') {
      b.sols.push({ x: X1, y: Y1, w: W, h: H, c: '#5f8a4a' });
      b.sols.push({ x: X1 + 8, y: Y1 + 12, w: W - 16, h: H - 24, c: '#b25a3c', rond: true });
      b.sols.push({ x: X1 + 18, y: Y1 + 22, w: W - 36, h: H - 44, c: '#4f9a45' });
      bat(b, X1 + 20, Y1 + 2, W - 40, 7, 'tole', 'tribune', 2);
      continue;
    }
    if (b.special === 'college') {
      b.sols.push({ x: X1, y: Y1, w: W, h: H, c: '#9b9a94' });
      bat(b, X1 + 4, Y1 + 4, W - 8, 16, 'tuile', 'ecole', 3);
      bat(b, X1 + 4, Y1 + 20, 16, H - 30, 'tuile', 'ecole', 3);
      b.sols.push({ x: X1 + 30, y: Y1 + 30, w: W - 40, h: H - 40, c: '#6b8a5a' });
      continue;
    }
    switch (b.z) {
      case 'centre':
      case 'faubourg': {
        const centre = b.z === 'centre';
        b.sols.push({ x: X1, y: Y1, w: W, h: H, c: centre ? '#8d8b84' : '#7c8a6b' });
        rangeeEnBordure(b, m, centre ? entre(13, 18, r) : entre(10, 13, r), centre || r() < 0.4 ? 'ardoise' : 'tuile', 'appartement', centre ? entier(3, 5, r) : entier(2, 3, r));
        if (!centre || r() < 0.4) for (let i = 0; i < 5; i++) arbre(b, entre(X1 + 22, X2 - 22, r), entre(Y1 + 22, Y2 - 22, r), 3);
        if (centre && r() < 0.35) bat(b, X1 + 26, Y1 + 26, W - 52, H - 52, 'ardoise', 'appartement', 3);
        break;
      }
      case 'ensembles': {
        b.sols.push({ x: X1, y: Y1, w: W, h: H, c: '#6d8d55' });
        b.sols.push({ x: X1 + 2, y: Y2 - 18, w: W - 4, h: 14, c: '#5d6066' });
        if (r() < 0.5) { bat(b, X1 + 6, Y1 + 8, W - 12, 13, 'plat', 'barre', entier(5, 10, r)); bat(b, X1 + 6, Y1 + 34, W * 0.5, 13, 'plat', 'barre', entier(4, 8, r)); }
        else { bat(b, X1 + 8, Y1 + 8, 20, 20, 'plat', 'tour', entier(10, 15, r)); bat(b, X2 - 30, Y1 + 30, 20, 20, 'plat', 'tour', entier(8, 14, r)); }
        for (let i = 0; i < 10; i++) arbre(b, entre(X1 + 4, X2 - 4, r), entre(Y1 + 52, Y2 - 22, r), 3);
        break;
      }
      case 'zone': {
        b.sols.push({ x: X1, y: Y1, w: W, h: H, c: '#7f8185' });
        const n = r() < 0.5 ? 1 : 2;
        if (n === 1) bat(b, X1 + 6, Y1 + 6, W - 12, H * 0.6, 'tole', 'entrepot', 2);
        else { bat(b, X1 + 6, Y1 + 6, W * 0.45, H * 0.55, 'tole', 'entrepot', 2); bat(b, X1 + W * 0.55, Y1 + 10, W * 0.4, H * 0.7, 'tole', 'entrepot', 2); }
        b.sols.push({ x: X1 + 4, y: Y2 - 22, w: W - 8, h: 18, c: '#5d6066' });
        break;
      }
      case 'gare': {
        b.sols.push({ x: X1, y: Y1, w: W, h: H, c: '#857f75' });
        b.sols.push({ x: X1, y: Y1 + 10, w: W, h: H - 20, c: '#7a746a', rails: true });
        bat(b, X1 + 6, Y1 + 2, W * 0.5, 7, 'tole', 'entrepot', 1);
        break;
      }
      case 'foret': {
        b.sols.push({ x: X1 - 4, y: Y1 - 4, w: W + 8, h: H + 8, c: '#3f6334' });
        for (let i = 0; i < 46; i++) arbre(b, entre(X1, X2, r), entre(Y1, Y2, r), entre(3.5, 6, r));
        break;
      }
      default: { // pavillons, nord, chambray
        b.sols.push({ x: X1, y: Y1, w: W, h: H, c: '#76994f' });
        const collectif = b.z === 'chambray' && r() < 0.2;
        if (collectif) { bat(b, X1 + 10, Y1 + 10, W - 20, 14, 'plat', 'barre', 4); bat(b, X1 + 10, Y2 - 26, W - 20, 14, 'plat', 'barre', 4); break; }
        const lots = 5, lw = W / lots;
        for (const rang of [0, 1]) {
          for (let i = 0; i < lots; i++) {
            if (r() < 0.07) continue;
            const lx = X1 + i * lw, ly = rang ? Y2 - 38 : Y1;
            const w = entre(8.5, 12, r), h = entre(8, 10.5, r);
            const hx = lx + entre(1.5, lw - w - 1.5, r), hy = rang ? ly + entre(14, 24, r) : ly + entre(4, 12, r);
            bat(b, hx, hy, w, h, 'tuile', 'maison', 1);
            if (r() < 0.25) b.sols.push({ x: hx + entre(0, 4, r), y: rang ? hy - 7 : hy + h + 3, w: 5, h: 3, c: '#5fb3d4' });
            if (r() < 0.6) arbre(b, lx + entre(2, lw - 2, r), rang ? Y2 - 3 : Y1 + 3, entre(2, 3.5, r));
            b.sols.push({ x: lx, y: rang ? Y2 - 38 : Y1 + 37, w: 0.4, h: 0, c: '#5a7a3a' });
          }
        }
        for (let i = 0; i < 4; i++) arbre(b, entre(X1 + 4, X2 - 4, r), entre(Y1 + 42, Y2 - 42, r), entre(2.5, 4, r));
      }
    }
  }

  // Bancs de sable de la Loire et rives boisées
  const bancs = [];
  for (let i = 0; i < 9; i++) bancs.push({ x: entre(0, 3000, r), y: entre(150, 230, r), rx: entre(40, 120, r), ry: entre(8, 18, r) });
  const rives = [];
  for (let x = -100; x < 3100; x += 9) {
    if (r() < 0.7) rives.push({ x: x + entre(-3, 3, r), y: LOIRE.y1 - entre(3, 12, r), r: entre(3, 5.5, r), t: r() });
    if (r() < 0.7) rives.push({ x: x + entre(-3, 3, r), y: LOIRE.y2 + entre(3, 12, r), r: entre(3, 5.5, r), t: r() });
    if (r() < 0.85) rives.push({ x: x + entre(-3, 3, r), y: CHER.y1 - entre(2, 10, r), r: entre(3, 5, r), t: r() });
    if (r() < 0.85) rives.push({ x: x + entre(-3, 3, r), y: CHER.y2 + entre(2, 10, r), r: entre(3, 5, r), t: r() });
  }

  // ---------- Recherche d'itinéraire (Dijkstra) ----------
  function itineraire(depart, arrivee, penal) {
    const dist = new Float64Array(noeuds.length).fill(Infinity);
    const prec = new Array(noeuds.length);
    const fait = new Uint8Array(noeuds.length);
    dist[depart.id] = 0;
    const tas = [[0, depart]];
    while (tas.length) {
      let bi = 0;
      for (let i = 1; i < tas.length; i++) if (tas[i][0] < tas[bi][0]) bi = i;
      const [d, n] = tas[bi]; tas[bi] = tas[tas.length - 1]; tas.pop();
      if (fait[n.id]) continue;
      fait[n.id] = 1;
      if (n === arrivee) break;
      for (const { n: m, e } of n.v) {
        const nd = d + e.len / VITESSE[e.type] * (penal ? penal(n, m, e) : 1);
        if (nd < dist[m.id]) { dist[m.id] = nd; prec[m.id] = { n, e }; tas.push([nd, m]); }
      }
    }
    const pts = [];
    let n = arrivee;
    while (n && n !== depart) { const p = prec[n.id]; if (!p) return null; pts.push({ x: n.x, y: n.y, type: p.e.type }); n = p.n; }
    pts.push({ x: depart.x, y: depart.y, type: 'rue' });
    return pts.reverse();
  }

  function noeudProche(p) {
    let best = null, bd = Infinity;
    for (const n of noeuds) { if (!n.v.length) continue; const d = distance(n, p); if (d < bd) { bd = d; best = n; } }
    return best;
  }

  // Le bord de rue le plus proche d'un point, parmi les 4 côtés d'un îlot
  function bordDeRue(b, p) {
    const cotes = [];
    const g = (ci, ri) => grille[ci + ',' + ri];
    const n00 = g(b.ci, b.ri), n10 = g(b.ci + 1, b.ri), n01 = g(b.ci, b.ri + 1), n11 = g(b.ci + 1, b.ri + 1);
    const trouver = (a, c) => routes.find((e) => (e.a === a && e.b === c) || (e.a === c && e.b === a));
    for (const [a, c] of [[n00, n10], [n01, n11], [n00, n01], [n10, n11]]) {
      const e = trouver(a, c);
      if (!e) continue;
      const vert = a.x === c.x;
      const q = vert ? { x: a.x, y: borne(p.y, Math.min(a.y, c.y) + 6, Math.max(a.y, c.y) - 6) } : { x: borne(p.x, Math.min(a.x, c.x) + 6, Math.max(a.x, c.x) - 6), y: a.y };
      cotes.push({ e, q, d: distance(p, q), a, c });
    }
    cotes.sort((u, v) => u.d - v.d);
    return cotes[0];
  }

  // Un lieu d'intervention : un bâtiment (ou un bout de rue) avec son adresse
  const DOMICILES = ['maison', 'appartement', 'barre', 'tour'];
  function lieu(sorte, secteur) {
    const dansSecteur = (b) => secteur === 'joue' ? (b.y1 > CHER.y2 && b.x2 <= 1800) : secteur === 'chambray' ? (b.y1 > CHER.y2 && b.x1 >= 1800) : secteur === 'tours' ? (b.y1 > LOIRE.y2 && b.y2 < CHER.y1) : secteur === 'sud' ? b.y1 > CHER.y2 : true;
    let candidats = [];
    for (const b of blocs) {
      if (b.special || !dansSecteur(b)) continue;
      for (const bt of b.bati) {
        const ok = sorte === 'domicile' ? DOMICILES.includes(bt.usage)
          : sorte === 'appartement' ? ['appartement', 'barre', 'tour'].includes(bt.usage)
          : sorte === 'maison' ? bt.usage === 'maison'
          : sorte === 'entrepot' ? bt.usage === 'entrepot'
          : sorte === 'voie' || sorte === 'route';
        if (ok) candidats.push({ b, bt });
      }
    }
    if (!candidats.length) return lieu(sorte, 'tout');
    if (sorte === 'route') candidats = candidats.filter((c) => c.b.y1 > -300);
    const { b, bt } = choix(candidats);
    const centre = { x: bt.x + bt.w / 2, y: bt.y + bt.h / 2 };
    const bord = bordDeRue(b, centre);
    if (!bord) return lieu(sorte, secteur);
    const vert = bord.a.x === bord.c.x;
    // Stationnement sur la chaussée, côté du bâtiment
    const cote = vert ? Math.sign(centre.x - bord.q.x) : Math.sign(centre.y - bord.q.y);
    const decal = LARGEUR[bord.e.type] / 2 - 1.8;
    const parking = vert ? { x: bord.q.x + cote * decal, y: bord.q.y } : { x: bord.q.x, y: bord.q.y + cote * decal };
    const porte = vert ? { x: bord.q.x + cote * (LARGEUR[bord.e.type] / 2 + 3), y: borne(centre.y, bt.y + 2, bt.y + bt.h - 2) }
      : { x: borne(centre.x, bt.x + 2, bt.x + bt.w - 2), y: bord.q.y + cote * (LARGEUR[bord.e.type] / 2 + 3) };
    const numero = Math.max(1, Math.round(((vert ? bord.q.y - Math.min(bord.a.y, bord.c.y) : bord.q.x - Math.min(bord.a.x, bord.c.x)) / 100) * 40 + (b.ci * 7 + b.ri * 3) % 60)) * 2 - (cote > 0 ? 0 : 1);
    const nomRue = bord.e.nom;
    const adresse = sorte === 'route' || sorte === 'voie' ? nomRue.charAt(0).toUpperCase() + nomRue.slice(1) : numero + ' ' + nomRue;
    return {
      b, bt, centre, parking, porte, vertical: vert, cote, arete: bord.e,
      noeud: distance(bord.a, bord.q) < distance(bord.c, bord.q) ? bord.a : bord.c,
      autreNoeud: distance(bord.a, bord.q) < distance(bord.c, bord.q) ? bord.c : bord.a,
      adresse, commune: COMMUNE[b.z], z: b.z, etages: bt.etages,
    };
  }

  function blocDe(coin) { return blocParCoin[coin.join(',')]; }
  // Point d'entrée/sortie d'une caserne ou d'un hôpital (sur la rue du bas de l'îlot)
  function sortieDe(coin) {
    const b = blocDe(coin);
    const n = grille[b.ci + ',' + (b.ri + 1)];
    return { noeud: n, cour: { x: (b.x1 + b.x2) / 2 - 8, y: b.y2 - 14 }, bloc: b };
  }

  return {
    X_MIN, X_MAX, Y_MIN, Y_MAX, LOIRE, CHER, COLS, ROWS, VITESSE, LARGEUR,
    noeuds, routes, aretes, blocs, bancs, rives, zone, COMMUNE,
    itineraire, noeudProche, lieu, blocDe, sortieDe,
  };
})();
