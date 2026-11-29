'use strict';
// Petits outils communs à tous les fichiers.

const $ = (s) => document.querySelector(s);

// Hasard reproductible (pour que la ville soit toujours la même)
let graineCarte = 3707;
function aleaCarte() { graineCarte = (graineCarte * 16807) % 2147483647; return (graineCarte - 1) / 2147483646; }

const hasard = Math.random;
const choix = (liste, r = hasard) => liste[Math.floor(r() * liste.length)];
const entre = (a, b, r = hasard) => a + (b - a) * r();
const entier = (a, b, r = hasard) => Math.floor(entre(a, b + 1, r));
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function tirer(liste, poids) {
  let total = 0;
  for (const e of liste) total += poids(e);
  let r = hasard() * total;
  for (const e of liste) { r -= poids(e); if (r <= 0) return e; }
  return liste[liste.length - 1];
}

function melanger(liste, r = hasard) {
  for (let i = liste.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [liste[i], liste[j]] = [liste[j], liste[i]]; }
  return liste;
}

function heureTexte(minutes) {
  const m = Math.floor(minutes) % 1440;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}

function dureeTexte(secondes) {
  const m = Math.floor(secondes / 60), s = Math.floor(secondes % 60);
  return m + ' min ' + String(s).padStart(2, '0');
}

const echapper = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function lireSauvegarde(cle, defaut) {
  try { const t = localStorage.getItem(cle); return t ? JSON.parse(t) : defaut; } catch (e) { return defaut; }
}
function ecrireSauvegarde(cle, valeur) {
  try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch (e) { /* stockage indisponible : on continue sans */ }
}
