'use strict';
// Sons fabriqués par le navigateur (aucun fichier) : bip d'alerte de la caserne et deux-tons.

const SON = (() => {
  let ctx = null, actif = true, sirene = null;
  function contexte() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; } }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function bip(freq, debut, duree, vol, forme) {
    const c = contexte(); if (!c || !actif) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = forme || 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(0, c.currentTime + debut);
    g.gain.linearRampToValueAtTime(vol, c.currentTime + debut + 0.01);
    g.gain.setValueAtTime(vol, c.currentTime + debut + duree - 0.02);
    g.gain.linearRampToValueAtTime(0, c.currentTime + debut + duree);
    o.connect(g).connect(c.destination);
    o.start(c.currentTime + debut); o.stop(c.currentTime + debut + duree + 0.05);
  }
  return {
    get actif() { return actif; },
    basculer() { actif = !actif; if (!actif) this.arreterSirene(); return actif; },
    debloquer() { contexte(); },
    alerte() { for (let i = 0; i < 6; i++) { bip(880, i * 0.32, 0.16, 0.06); bip(660, i * 0.32 + 0.16, 0.14, 0.05); } },
    clic() { bip(1200, 0, 0.03, 0.03, 'sine'); },
    ok() { bip(660, 0, 0.08, 0.04, 'sine'); bip(990, 0.08, 0.12, 0.04, 'sine'); },
    erreur() { bip(220, 0, 0.18, 0.05, 'sawtooth'); },
    // Deux-tons des sapeurs-pompiers : la (435 Hz) et mi (651 Hz) en alternance
    demarrerSirene() {
      const c = contexte(); if (!c || !actif || sirene) return;
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'triangle'; g.gain.value = 0.025;
      o.connect(g).connect(c.destination);
      const t0 = c.currentTime;
      for (let i = 0; i < 400; i++) o.frequency.setValueAtTime(i % 2 ? 651 : 435, t0 + i * 0.55);
      o.start();
      sirene = { o, g };
    },
    arreterSirene() { if (sirene) { try { sirene.o.stop(); } catch (e) { /* déjà arrêté */ } sirene = null; } },
  };
})();
