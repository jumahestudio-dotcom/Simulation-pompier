'use strict';
// Dessin de la carte vue de dessus. Le décor fixe est dessiné une fois par "tuile" et gardé en mémoire ;
// les engins, le trafic, les personnages et le feu sont redessinés à chaque image.

const RENDU = (() => {
  const TUILE = 512;
  const NIVEAUX = [0.25, 0.5, 1, 2, 4, 8];
  const cache = new Map();

  function vague(x, graine) { return Math.sin(x / 140 + graine) * 9 + Math.sin(x / 47 + graine * 2) * 4; }

  function decor(ctx, x0, y0, x1, y1, lv) {
    const C = CARTE;
    ctx.fillStyle = '#7f9b5c'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    // Champs autour de la ville
    // Rivières
    for (const [riv, coul, g] of [[C.LOIRE, '#4d7c99', 1], [C.CHER, '#56808f', 4]]) {
      if (riv.y2 + 20 < y0 || riv.y1 - 20 > y1) continue;
      ctx.fillStyle = riv === C.LOIRE ? '#8aa16a' : '#86a066';
      ctx.fillRect(x0, riv.y1 - 16, x1 - x0, riv.y2 - riv.y1 + 32);
      ctx.beginPath();
      for (let x = x0 - 10; x <= x1 + 10; x += 8) ctx.lineTo(x, riv.y1 + 6 + vague(x, g) * 0.6);
      for (let x = x1 + 10; x >= x0 - 10; x -= 8) ctx.lineTo(x, riv.y2 - 6 + vague(x, g + 2) * 0.6);
      ctx.closePath(); ctx.fillStyle = coul; ctx.fill();
      if (lv >= 0.5) { ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1.2; for (let k = 0; k < 4; k++) { ctx.beginPath(); for (let x = x0; x <= x1; x += 10) ctx.lineTo(x, riv.y1 + 25 + k * (riv.y2 - riv.y1 - 50) / 3 + vague(x * 1.7, g + k) * 0.3); ctx.stroke(); } }
    }
    ctx.fillStyle = '#d6c294';
    for (const b of C.bancs) { if (b.x + b.rx < x0 || b.x - b.rx > x1) continue; ctx.beginPath(); ctx.ellipse(b.x, b.y, b.rx, b.ry, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = 'rgba(70,110,60,.9)';
    for (const b of C.bancs) { if (b.x + b.rx < x0 || b.x - b.rx > x1) continue; ctx.beginPath(); ctx.ellipse(b.x + b.rx * 0.2, b.y, b.rx * 0.45, b.ry * 0.5, 0, 0, Math.PI * 2); ctx.fill(); }
    for (const t of C.rives) { if (t.x < x0 - 8 || t.x > x1 + 8 || t.y < y0 - 8 || t.y > y1 + 8) continue; ctx.fillStyle = t.t < 0.5 ? '#3f6534' : '#4a7239'; ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.fill(); }

    // Sols des îlots
    for (const b of C.blocs) {
      if (b.x2 < x0 || b.x1 > x1 || b.y2 < y0 || b.y1 > y1) continue;
      for (const s of b.sols) {
        ctx.fillStyle = s.c;
        if (s.rond) { ctx.beginPath(); ctx.ellipse(s.x + s.w / 2, s.y + s.h / 2, s.w / 2, s.h / 2, 0, 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(s.x, s.y, s.w, s.h);
        if (s.rails && lv >= 1) {
          ctx.strokeStyle = '#4b4741'; ctx.lineWidth = 0.5;
          for (let yy = s.y + 4; yy < s.y + s.h - 2; yy += 4.5) { ctx.beginPath(); ctx.moveTo(s.x, yy); ctx.lineTo(s.x + s.w, yy); ctx.stroke(); }
        }
      }
    }
    // Chemins piétons là où une rue a été supprimée
    ctx.strokeStyle = '#c9bc98'; ctx.lineWidth = 2.2; ctx.setLineDash([]);
    for (const e of C.aretes) {
      if (!e.supprimee) continue;
      if (Math.max(e.a.x, e.b.x) < x0 - 10 || Math.min(e.a.x, e.b.x) > x1 + 10 || Math.max(e.a.y, e.b.y) < y0 - 10 || Math.min(e.a.y, e.b.y) > y1 + 10) continue;
      if (C.zone((e.a.x + e.b.x) / 2, (e.a.y + e.b.y) / 2) === 'foret') continue;
      ctx.beginPath(); ctx.moveTo(e.a.x, e.a.y); ctx.lineTo(e.b.x, e.b.y); ctx.stroke();
    }
    // Routes : trottoirs puis chaussée
    const visibles = C.routes.filter((e) => !(Math.max(e.a.x, e.b.x) < x0 - 20 || Math.min(e.a.x, e.b.x) > x1 + 20 || Math.max(e.a.y, e.b.y) < y0 - 20 || Math.min(e.a.y, e.b.y) > y1 + 20));
    ctx.lineCap = 'square';
    for (const e of visibles) {
      const L = C.LARGEUR[e.type];
      ctx.strokeStyle = e.pont ? '#c7c1b4' : e.type === 'autoroute' ? '#8f9a7d' : '#b8b2a5';
      ctx.lineWidth = L + (e.pont ? 3 : 5);
      ctx.beginPath(); ctx.moveTo(e.a.x, e.a.y); ctx.lineTo(e.b.x, e.b.y); ctx.stroke();
    }
    for (const e of visibles) {
      ctx.strokeStyle = e.type === 'autoroute' ? '#3e4145' : e.type === 'avenue' ? '#46494e' : '#505358';
      ctx.lineWidth = C.LARGEUR[e.type];
      ctx.beginPath(); ctx.moveTo(e.a.x, e.a.y); ctx.lineTo(e.b.x, e.b.y); ctx.stroke();
    }
    if (lv >= 1) {
      ctx.lineCap = 'butt';
      for (const e of visibles) {
        if (e.type === 'rue') continue;
        const vert = e.a.x === e.b.x;
        ctx.strokeStyle = 'rgba(235,235,225,.75)'; ctx.lineWidth = e.type === 'autoroute' ? 0.9 : 0.35;
        ctx.setLineDash(e.type === 'autoroute' ? [] : [3, 4]);
        const r = vert ? 7 : 7;
        ctx.beginPath();
        if (vert) { ctx.moveTo(e.a.x, Math.min(e.a.y, e.b.y) + r); ctx.lineTo(e.a.x, Math.max(e.a.y, e.b.y) - r); }
        else { ctx.moveTo(Math.min(e.a.x, e.b.x) + r, e.a.y); ctx.lineTo(Math.max(e.a.x, e.b.x) - r, e.a.y); }
        ctx.stroke();
        if (e.type === 'autoroute') {
          ctx.setLineDash([4, 6]); ctx.lineWidth = 0.3;
          for (const d of [-4.7, 4.7]) { ctx.beginPath(); if (vert) { ctx.moveTo(e.a.x + d, e.a.y); ctx.lineTo(e.b.x + d, e.b.y); } else { ctx.moveTo(e.a.x, e.a.y + d); ctx.lineTo(e.b.x, e.b.y + d); } ctx.stroke(); }
        }
      }
      ctx.setLineDash([]);
      // Passages piétons aux carrefours du centre
      if (lv >= 2) {
        ctx.fillStyle = 'rgba(235,235,225,.7)';
        for (const n of C.noeuds) {
          if (n.x < x0 - 10 || n.x > x1 + 10 || n.y < y0 - 10 || n.y > y1 + 10 || n.v.length < 3) continue;
          const z = C.zone(n.x, n.y);
          if (z !== 'centre' && z !== 'faubourg' && z !== 'pavillons') continue;
          for (const { n: m, e } of n.v) {
            if (e.type === 'autoroute') continue;
            const L = C.LARGEUR[e.type], dx = Math.sign(m.x - n.x), dy = Math.sign(m.y - n.y);
            const cx = n.x + dx * (L / 2 + 5), cy = n.y + dy * (L / 2 + 5);
            for (let k = -L / 2 + 0.8; k < L / 2 - 0.5; k += 1.4) {
              if (dx) ctx.fillRect(cx - 1.2, cy + k, 2.4, 0.7); else ctx.fillRect(cx + k, cy - 1.2, 0.7, 2.4);
            }
          }
        }
      }
    }
    ctx.lineCap = 'butt';
    // Bâtiments : ombre, toit, faîtage
    for (const b of C.blocs) {
      if (b.x2 < x0 || b.x1 > x1 || b.y2 < y0 || b.y1 > y1) continue;
      for (const bt of b.bati) {
        const o = Math.min(9, 0.8 + bt.etages * 0.75);
        ctx.fillStyle = 'rgba(20,24,30,.28)'; ctx.fillRect(bt.x + o * 0.6, bt.y + o, bt.w, bt.h);
      }
      for (const bt of b.bati) {
        ctx.fillStyle = bt.toit; ctx.fillRect(bt.x, bt.y, bt.w, bt.h);
        if (lv < 1) continue;
        if (bt.forme === 'ardoise' || bt.forme === 'tuile') {
          const long = bt.w >= bt.h;
          ctx.fillStyle = 'rgba(255,255,255,.09)';
          if (long) ctx.fillRect(bt.x, bt.y, bt.w, bt.h / 2); else ctx.fillRect(bt.x, bt.y, bt.w / 2, bt.h);
          ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 0.35; ctx.beginPath();
          if (long) { ctx.moveTo(bt.x + 0.5, bt.y + bt.h / 2); ctx.lineTo(bt.x + bt.w - 0.5, bt.y + bt.h / 2); }
          else { ctx.moveTo(bt.x + bt.w / 2, bt.y + 0.5); ctx.lineTo(bt.x + bt.w / 2, bt.y + bt.h - 0.5); }
          ctx.stroke();
          ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.strokeRect(bt.x, bt.y, bt.w, bt.h);
          if (lv >= 2 && bt.forme === 'ardoise' && bt.w * bt.h > 60) { ctx.fillStyle = '#8a7f72'; ctx.fillRect(bt.x + bt.w * 0.7, bt.y + bt.h * 0.25, 1.2, 1.2); }
        } else if (bt.forme === 'plat') {
          ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 0.8; ctx.strokeRect(bt.x + 0.8, bt.y + 0.8, bt.w - 1.6, bt.h - 1.6);
          if (lv >= 2) { ctx.fillStyle = 'rgba(60,60,60,.35)'; ctx.fillRect(bt.x + bt.w * 0.3, bt.y + bt.h * 0.35, 2, 2); ctx.fillRect(bt.x + bt.w * 0.65, bt.y + bt.h * 0.5, 2.5, 1.5); }
        } else if (bt.forme === 'tole') {
          ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 0.3;
          for (let xx = bt.x + 1.5; xx < bt.x + bt.w; xx += 1.5) { ctx.beginPath(); ctx.moveTo(xx, bt.y); ctx.lineTo(xx, bt.y + bt.h); ctx.stroke(); }
        }
        if (bt.usage === 'hopital' && bt.w > 30) { ctx.fillStyle = '#d42a2f'; ctx.fillRect(bt.x + bt.w / 2 - 4, bt.y + bt.h / 2 - 1.3, 8, 2.6); ctx.fillRect(bt.x + bt.w / 2 - 1.3, bt.y + bt.h / 2 - 4, 2.6, 8); }
        if (bt.usage === 'remise') { ctx.fillStyle = '#b01a20'; for (let k = 0; k < 5; k++) ctx.fillRect(bt.x + 3 + k * (bt.w - 6) / 5, bt.y + bt.h - 1.4, (bt.w - 6) / 5 - 1.5, 1.4); }
        if (bt.usage === 'caserne' && lv >= 1) { ctx.fillStyle = '#c8161d'; ctx.fillRect(bt.x + 2, bt.y + 2, bt.w - 4, 2); }
      }
      // Arbres
      for (const a of b.arbres) {
        ctx.fillStyle = 'rgba(20,30,15,.3)'; ctx.beginPath(); ctx.arc(a.x + 1.2, a.y + 1.6, a.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = a.t < 0.33 ? '#3d6b32' : a.t < 0.66 ? '#47783a' : '#558641'; ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
        if (lv >= 1) { ctx.fillStyle = 'rgba(255,255,220,.12)'; ctx.beginPath(); ctx.arc(a.x - a.r * 0.3, a.y - a.r * 0.3, a.r * 0.5, 0, Math.PI * 2); ctx.fill(); }
      }
    }
  }

  function tuile(lv, tx, ty) {
    const cle = lv + '|' + tx + '|' + ty;
    let t = cache.get(cle);
    if (t) { cache.delete(cle); cache.set(cle, t); return t; }
    t = document.createElement('canvas'); t.width = TUILE; t.height = TUILE;
    const c = t.getContext('2d');
    const S = TUILE / lv, x0 = tx * S, y0 = ty * S;
    c.setTransform(lv, 0, 0, lv, -x0 * lv, -y0 * lv);
    decor(c, x0, y0, x0 + S, y0 + S, lv);
    cache.set(cle, t);
    if (cache.size > 90) cache.delete(cache.keys().next().value);
    return t;
  }

  function dessinerDecor(ctx, cam, W, H, dpr) {
    const z = cam.z * dpr;
    let lv = NIVEAUX[NIVEAUX.length - 1];
    for (const n of NIVEAUX) if (n >= z * 0.9) { lv = n; break; }
    const S = TUILE / lv;
    const wx0 = cam.x - W / 2 / cam.z, wy0 = cam.y - H / 2 / cam.z, wx1 = cam.x + W / 2 / cam.z, wy1 = cam.y + H / 2 / cam.z;
    ctx.imageSmoothingEnabled = true;
    for (let tx = Math.floor(wx0 / S); tx <= Math.floor(wx1 / S); tx++) {
      for (let ty = Math.floor(wy0 / S); ty <= Math.floor(wy1 / S); ty++) {
        const t = tuile(lv, tx, ty);
        ctx.drawImage(t, tx * S, ty * S, S + 0.5 / cam.z, S + 0.5 / cam.z);
      }
    }
  }

  // ---------- Éléments vivants ----------
  function voiture(ctx, v, z) {
    ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(v.angle);
    const L = 4.3, l = 1.8;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-L / 2 + 0.4, -l / 2 + 0.5, L, l);
    ctx.fillStyle = v.coul; ctx.fillRect(-L / 2, -l / 2, L, l);
    if (z > 2.5) { ctx.fillStyle = 'rgba(30,40,55,.75)'; ctx.fillRect(0.3, -l / 2 + 0.25, 1.1, l - 0.5); ctx.fillRect(-1.6, -l / 2 + 0.3, 0.7, l - 0.6); }
    ctx.restore();
  }

  function engin(ctx, e, z, temps) {
    const T = TYPES_ENGINS[e.type];
    const echelle = Math.max(1, 9 / (T.long * z));
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.angle); ctx.scale(echelle, echelle);
    const L = T.long, l = T.larg;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-L / 2 + 0.5, -l / 2 + 0.7, L, l);
    ctx.fillStyle = T.coul; ctx.fillRect(-L / 2, -l / 2, L, l);
    ctx.fillStyle = T.toit; ctx.fillRect(-L / 2 + 0.3, -l / 2 + 0.3, L * 0.72, l - 0.6);
    ctx.fillStyle = e.type === 'SMUR' ? '#2a5bd7' : '#f0c23a';
    ctx.fillRect(-L / 2, -l / 2, L, 0.22); ctx.fillRect(-L / 2, l / 2 - 0.22, L, 0.22);
    ctx.fillStyle = 'rgba(25,35,50,.85)'; ctx.fillRect(L / 2 - 1.3, -l / 2 + 0.25, 0.75, l - 0.5);
    if (e.type === 'EPA') { ctx.fillStyle = '#c9ccd0'; ctx.fillRect(-L / 2 + 0.6, -0.5, L * 0.8, 1); }
    if (e.gyro) {
      const on = Math.floor(temps * 6) % 2;
      ctx.fillStyle = on ? '#6fb0ff' : '#1f4fae'; ctx.fillRect(L / 2 - 1.8, -l / 2 + 0.15, 0.5, 0.6);
      ctx.fillStyle = on ? '#1f4fae' : '#6fb0ff'; ctx.fillRect(L / 2 - 1.8, l / 2 - 0.75, 0.5, 0.6);
    }
    ctx.restore();
  }

  function pieton(ctx, p) {
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.arc(p.x + 0.2, p.y + 0.3, 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.coul; ctx.beginPath(); ctx.arc(p.x, p.y, 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a2a20'; ctx.beginPath(); ctx.arc(p.x, p.y, 0.42, 0, Math.PI * 2); ctx.fill();
  }

  const COUL_FEU = { vert: '#3ddc6a', orange: '#ffb020', rouge: '#ff3b3b' };
  function feuxTricolores(ctx, J, dedans) {
    for (const [id] of J.feux) {
      const n = CARTE.noeuds[id];
      if (!dedans(n)) continue;
      for (const { n: m, e } of n.v) {
        const L = Math.hypot(m.x - n.x, m.y - n.y) || 1, ux = (m.x - n.x) / L, uy = (m.y - n.y) / L;
        const W = CARTE.LARGEUR[e.type] / 2;
        // sens d'arrivée : de m vers n ; la droite du conducteur est (-dy, dx) avec d = -u
        const x = n.x + ux * (W + 1.6) + uy * (W + 0.8), y = n.y + uy * (W + 1.6) - ux * (W + 0.8);
        ctx.fillStyle = '#1c1f24'; ctx.beginPath(); ctx.arc(x, y, 0.95, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = COUL_FEU[VILLE.couleur(J, n, m.x === n.x)]; ctx.beginPath(); ctx.arc(x, y, 0.6, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function gyroHalo(ctx, e, temps) {
    if (!e.gyro) return;
    const on = (Math.sin(temps * 14 + e.id) + 1) / 2;
    const r = 6 + on * 5;
    const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, r);
    g.addColorStop(0, `rgba(80,140,255,${0.25 * on + 0.05})`); g.addColorStop(1, 'rgba(80,140,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, Math.PI * 2); ctx.fill();
  }

  function perso(ctx, p, z) {
    const r = Math.max(0.55, 3.2 / z);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(p.x + r * 0.3, p.y + r * 0.4, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.coul; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = r * 0.35; ctx.strokeStyle = p.liseré || 'rgba(0,0,0,.5)'; ctx.stroke();
    if (p.joueur) { ctx.strokeStyle = '#f0c23a'; ctx.lineWidth = r * 0.3; ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.6, 0, Math.PI * 2); ctx.stroke(); }
    if (p.allonge) { ctx.fillStyle = p.coul; ctx.fillRect(p.x - r * 0.4, p.y, r * 0.8, r * 2.2); }
  }

  function feu(ctx, bt, pieces, temps, z) {
    if (!bt) return;
    const n = pieces.length;
    const long = bt.w >= bt.h;
    pieces.forEach((p, i) => {
      if (p.feu <= 0.5 && p.max < 20) return;
      const x = long ? bt.x + (bt.w / n) * i : bt.x, y = long ? bt.y : bt.y + (bt.h / n) * i;
      const w = long ? bt.w / n : bt.w, h = long ? bt.h : bt.h / n;
      if (p.max >= 20) { ctx.fillStyle = `rgba(25,20,18,${Math.min(0.7, p.max / 130)})`; ctx.fillRect(x, y, w, h); }
      if (p.feu > 0.5) {
        const k = p.feu / 100;
        for (let j = 0; j < 6; j++) {
          const fx = x + w * (0.2 + 0.6 * ((j * 0.37 + 0.1) % 1)), fy = y + h * (0.2 + 0.6 * ((j * 0.61 + 0.3) % 1));
          const fr = (1.2 + 3.2 * k) * (0.8 + 0.3 * Math.sin(temps * 9 + j * 2.1));
          const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, fr);
          g.addColorStop(0, 'rgba(255,240,170,.95)'); g.addColorStop(0.4, 'rgba(255,140,30,.85)'); g.addColorStop(1, 'rgba(220,40,10,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
        }
      }
    });
  }

  function fumees(ctx, particules) {
    for (const p of particules) {
      ctx.fillStyle = `rgba(${p.gris},${p.gris},${p.gris + 4},${p.a})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  function marqueur(ctx, p, temps, z) {
    const k = (temps % 1.4) / 1.4;
    ctx.strokeStyle = `rgba(212,42,47,${1 - k})`; ctx.lineWidth = 2.5 / z;
    ctx.beginPath(); ctx.arc(p.x, p.y, (8 + k * 28) / Math.max(0.5, z) * 1.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#d42a2f'; ctx.beginPath(); ctx.arc(p.x, p.y, 5 / z, 0, Math.PI * 2); ctx.fill();
  }

  function etiquette(ctx, texte, x, y, fond, encre) {
    ctx.font = '600 12px "JetBrains Mono", monospace';
    const w = ctx.measureText(texte).width + 10;
    ctx.fillStyle = fond; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 9, w, 18, 4); ctx.fill();
    ctx.fillStyle = encre; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(texte, x, y + 0.5);
  }

  const QUARTIERS = [
    { t: 'TOURS-NORD', x: 1500, y: -150 }, { t: 'LA LOIRE', x: 1000, y: 190, eau: true }, { t: 'TOURS – CENTRE', x: 1250, y: 620 },
    { t: 'LES FONTAINES', x: 330, y: 700 }, { t: 'GARE', x: 2100, y: 470 }, { t: 'ZONE DES ORMEAUX', x: 2620, y: 760 },
    { t: 'FAUBOURGS', x: 1300, y: 1060 }, { t: 'LE CHER', x: 1400, y: 1320, eau: true }, { t: 'JOUÉ-LÈS-TOURS', x: 1050, y: 1700 },
    { t: 'CHAMBRAY-LÈS-TOURS', x: 2350, y: 1850 }, { t: 'BOIS DE JOUÉ', x: 380, y: 1960 },
  ];

  function textes(ctx, cam, W, H) {
    const vers = (x, y) => [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + H / 2];
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (cam.z < 0.9) {
      for (const q of QUARTIERS) {
        const [sx, sy] = vers(q.x, q.y);
        ctx.font = (q.eau ? 'italic 500 ' : '700 ') + Math.round(13 + cam.z * 8) + 'px "Barlow Condensed", sans-serif';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(15,18,22,.55)'; ctx.strokeText(q.t, sx, sy);
        ctx.fillStyle = q.eau ? '#cfe3ef' : 'rgba(250,246,236,.92)'; ctx.fillText(q.t, sx, sy);
      }
    }
    for (const c of CASERNES) {
      const b = CARTE.blocDe(c.bloc); const [sx, sy] = vers((b.x1 + b.x2) / 2, b.y1 - 4);
      if (c.hopital) continue;
      etiquette(ctx, 'CS ' + c.nom, sx, sy, c.id === maCaserne() ? '#d42a2f' : 'rgba(160,30,35,.9)', '#fff');
    }
    for (const id in HOPITAUX) {
      const h = HOPITAUX[id]; const b = CARTE.blocDe(h.bloc); const [sx, sy] = vers((b.x1 + b.x2) / 2, b.y2 + 4);
      etiquette(ctx, 'H ' + h.nom.replace('CHRU ', ''), sx, sy, 'rgba(235,240,245,.92)', '#1a3d8f');
    }
    if (cam.z >= 2.2) {
      ctx.font = '500 11px "Barlow", sans-serif'; ctx.fillStyle = 'rgba(250,250,245,.85)';
      const vus = new Set();
      for (const e of CARTE.routes) {
        const mx = (e.a.x + e.b.x) / 2, my = (e.a.y + e.b.y) / 2;
        const [sx, sy] = vers(mx, my);
        if (sx < -50 || sx > W + 50 || sy < -20 || sy > H + 20 || vus.has(e.nom) || e.pont) continue;
        vus.add(e.nom);
        ctx.save(); ctx.translate(sx, sy); if (e.a.x === e.b.x) ctx.rotate(-Math.PI / 2);
        ctx.fillText(e.nom, 0, 0); ctx.restore();
      }
    }
  }

  function nuit(ctx, W, H, heure) {
    const h = heure / 60;
    let a = 0;
    if (h < 6) a = 0.5; else if (h < 8) a = 0.5 * (8 - h) / 2; else if (h > 21) a = 0.5; else if (h > 19) a = 0.5 * (h - 19) / 2;
    if (a > 0) { ctx.fillStyle = `rgba(8,14,40,${a})`; ctx.fillRect(0, 0, W, H); }
    return a;
  }

  return { pieton, feuxTricolores, dessinerDecor, voiture, engin, gyroHalo, perso, feu, fumees, marqueur, textes, nuit, etiquette };
})();
