'use strict';
// Sons fabriqués par le navigateur (aucun fichier) : bip d'alerte de la caserne et deux-tons.

const SON = (() => {
  let ctx = null, actif = true, sirene = null, tampon = null;
  const boucles = {};
  function bruit(c) {
    if (tampon) return tampon;
    tampon = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = tampon.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return tampon;
  }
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
    basculer() { actif = !actif; if (!actif) { this.arreterSirene(); this.moteur(false); this.feu(0); } return actif; },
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
    // Petit souffle radio avant un message du CODIS
    radio() {
      const c = contexte(); if (!c || !actif) return;
      const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      src.buffer = bruit(c); f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 0.8;
      g.gain.setValueAtTime(0.035, c.currentTime); g.gain.linearRampToValueAtTime(0, c.currentTime + 0.18);
      src.connect(f).connect(g).connect(c.destination); src.start(); src.stop(c.currentTime + 0.2);
      bip(1400, 0.19, 0.05, 0.02, 'sine');
    },
    // Crépitement du feu, réglé selon son intensité (0 à 1)
    feu(k) {
      const c = ctx; if (!c) return;
      if (!actif) k = 0;
      if (k > 0 && !boucles.feu) {
        const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
        src.buffer = bruit(c); src.loop = true; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0;
        src.connect(f).connect(g).connect(c.destination); src.start(); boucles.feu = { src, g };
      }
      if (!boucles.feu) return;
      boucles.feu.g.gain.setTargetAtTime(k * 0.06, c.currentTime, 0.3);
      if (k > 0 && Math.random() < k * 0.12) bip(80 + Math.random() * 300, 0, 0.02 + Math.random() * 0.03, 0.03 * k, 'square');
      if (k === 0 && boucles.feu) { const b = boucles.feu; boucles.feu = null; setTimeout(() => { try { b.src.stop(); } catch (e) { /* */ } }, 800); }
    },
    // Moteur diesel pendant les trajets
    moteur(on) {
      const c = ctx; if (!c) return;
      if (on && actif && !boucles.moteur) {
        const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
        o.type = 'sawtooth'; o.frequency.value = 48; f.type = 'lowpass'; f.frequency.value = 160; g.gain.value = 0;
        o.connect(f).connect(g).connect(c.destination); o.start(); g.gain.setTargetAtTime(0.03, c.currentTime, 0.5);
        boucles.moteur = { o, g };
      } else if ((!on || !actif) && boucles.moteur) {
        const b = boucles.moteur; boucles.moteur = null; b.g.gain.setTargetAtTime(0, c.currentTime, 0.3); setTimeout(() => { try { b.o.stop(); } catch (e) { /* */ } }, 1200);
      }
    },
    // Jet de la lance
    eau() {
      const c = contexte(); if (!c || !actif) return;
      const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      src.buffer = bruit(c); src.loop = true; f.type = 'highpass'; f.frequency.value = 1800;
      g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(0.03, c.currentTime + 0.2); g.gain.setValueAtTime(0.03, c.currentTime + 2.3); g.gain.linearRampToValueAtTime(0, c.currentTime + 2.8);
      src.connect(f).connect(g).connect(c.destination); src.start(); src.stop(c.currentTime + 2.9);
    },
    // Défibrillateur : analyse, charge, choc
    dsa() { for (let i = 0; i < 3; i++) bip(1000, i * 0.25, 0.1, 0.03, 'sine'); for (let i = 0; i < 12; i++) bip(600 + i * 60, 0.9 + i * 0.06, 0.06, 0.02, 'sine'); bip(140, 1.75, 0.15, 0.06, 'square'); },
    // Bip du scope pendant les constantes
    scope() { for (let i = 0; i < 4; i++) bip(1050, i * 0.7, 0.06, 0.025, 'sine'); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => bip(f, i * 0.14, 0.18, 0.04, 'triangle')); },
    arreterSirene() { if (sirene) { try { sirene.o.stop(); } catch (e) { /* déjà arrêté */ } sirene = null; } },
  };
})();
