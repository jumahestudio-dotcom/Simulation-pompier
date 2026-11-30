// Sapeurs de Touraine — les images, toutes dessinées en SVG par le jeu (aucun fichier) :
// portraits des collègues, pictogrammes des natures d'intervention, illustration de l'écran titre.

function hachage(t) { let h = 2166136261; for (const ch of t) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

const PEAUX = ['#f1c9a5', '#e0ac85', '#c68863', '#9d6b4a', '#6e4a33'];
const CHEVEUX = ['#2b211b', '#4a3426', '#7a5533', '#b58a4f', '#8c8c8c', '#1b1b1b'];
function portraitSVG(nom, taille) {
  const h = hachage(nom), t = taille || 30;
  const peau = PEAUX[h % PEAUX.length], chev = CHEVEUX[(h >> 3) % CHEVEUX.length];
  const style = (h >> 6) % 4, long = (h >> 9) % 4 === 0, barbe = !long && (h >> 11) % 5 === 0;
  const tr = CARACTERES[nom];
  const bouche = tr === 'blagueur' || tr === 'bavard' ? '<path d="M15 19.5q3 2.6 6 0" stroke="#5a2e22" stroke-width="1.1" fill="none" stroke-linecap="round"/>'
    : tr === 'raleur' || tr === 'exigeant' ? '<path d="M15.2 20.6q2.8-1.4 5.6 0" stroke="#5a2e22" stroke-width="1.1" fill="none" stroke-linecap="round"/>'
    : '<path d="M15.5 20h5" stroke="#5a2e22" stroke-width="1.1" stroke-linecap="round"/>';
  const coupe = long ? `<path d="M10 16c0-6 3.5-9 8-9s8 3 8 9v8h-2.2v-7.5H12.2V24H10z" fill="${chev}"/>`
    : [`<path d="M10.5 14.5c0-5 3.3-7.5 7.5-7.5s7.5 2.5 7.5 7.5c-1.5-2.5-4-3.4-7.5-3.4s-6 .9-7.5 3.4z" fill="${chev}"/>`,
      `<path d="M10.6 14c.2-4.6 3.4-7 7.4-7s7.2 2.4 7.4 7l-1.7-1.6-2-1.9-3.7 1-3.7-1-2 1.9z" fill="${chev}"/>`,
      `<path d="M11 13.5c1-4.2 3.8-6 7-6s6 1.8 7 6c-2-1.2-4.5-1.6-7-1.6s-5 .4-7 1.6z" fill="${chev}"/>`,
      `<path d="M11.2 12.6c1.5-3.2 4-4.4 6.8-4.4s5.3 1.2 6.8 4.4z" fill="${chev}" opacity=".55"/>`][style];
  return `<svg class="portrait" width="${t}" height="${t}" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="18" fill="#2a3242"/>
    <path d="M4.5 36c1.2-7.5 6.8-10.6 13.5-10.6S30.3 28.5 31.5 36z" fill="#22304f"/><path d="M14.5 25.6l3.5 3.6 3.5-3.6" fill="none" stroke="#f0c23a" stroke-width="1.3"/>
    <rect x="15.8" y="21" width="4.4" height="5" fill="${peau}"/><ellipse cx="18" cy="15.5" rx="7.2" ry="8" fill="${peau}"/>
    ${coupe}${barbe ? `<path d="M11.6 17.5c.5 4.5 3 6.5 6.4 6.5s5.9-2 6.4-6.5c-1 2.3-3.2 3-6.4 3s-5.4-.7-6.4-3z" fill="${chev}"/>` : ''}
    <circle cx="15.3" cy="15.6" r=".95" fill="#1d1d1d"/><circle cx="20.7" cy="15.6" r=".95" fill="#1d1d1d"/>${bouche}</svg>`;
}
// Icône de la radio pour le CODIS et les engins
const RADIO_SVG = '<svg class="portrait" width="30" height="30" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="18" fill="#1c3354"/><rect x="13" y="11" width="10" height="17" rx="2" fill="#d8dde6"/><rect x="15" y="13.5" width="6" height="4" rx=".6" fill="#3a6fb5"/><path d="M20.5 11V6" stroke="#d8dde6" stroke-width="1.6" stroke-linecap="round"/><circle cx="16" cy="21" r=".9" fill="#1c3354"/><circle cx="20" cy="21" r=".9" fill="#1c3354"/><circle cx="16" cy="24.5" r=".9" fill="#1c3354"/><circle cx="20" cy="24.5" r=".9" fill="#1c3354"/></svg>';

// Le portrait à afficher à côté d'un message radio, d'après le nom de celui qui parle
function portraitPour(qui) {
  if (/^(CTA|CODIS|DSA)/.test(qui)) return RADIO_SVG;
  if (qui === 'Vous') return portraitSVG((J.carriere && J.carriere.nom) || 'Vous');
  const mots = qui.split(',')[0].trim().split(' ');
  const nom = mots[mots.length - 1];
  if (CARACTERES[nom]) return portraitSVG(nom);
  if (/^(VSAV|FPT|VSR|VTU|EPA|VLCG|SMUR|CCF)/.test(qui)) return RADIO_SVG;
  return '';
}

// Pictogrammes des catégories d'intervention
const PICTOS = {
  sav: '<path d="M18 5l3 5.2 6-.1-3 5.2 3 5.2-6-.1L18 26l-3-5.6-6 .1 3-5.2-3-5.2 6 .1z" fill="#2a6fd8"/><path d="M18 9.5v13M16 11.5c2.5 1 2.5 2.2 0 3.2s-2.5 2.2 0 3.2 2.5 2.2 0 3.2" stroke="#fff" stroke-width="1.2" fill="none"/>',
  aide: '<path d="M8 17l10-9 10 9v11H8z" fill="#2a6fd8"/><path d="M14 22h8M18 18v8" stroke="#fff" stroke-width="2.4"/>',
  avp: '<path d="M7 20l2.5-6.5c.4-1 1.3-1.5 2.3-1.5h12.4c1 0 1.9.5 2.3 1.5L29 20v6H7z" fill="#e8a020"/><circle cx="11.5" cy="26" r="2.6" fill="#222"/><circle cx="24.5" cy="26" r="2.6" fill="#222"/><path d="M11 14.5h14l1.4 4.5H9.6z" fill="#cfe3f5"/><path d="M28 8l-3 4m5-1l-4 2" stroke="#d42a2f" stroke-width="1.6"/>',
  feu: '<path d="M18 4c1.5 5 7.5 7.5 7.5 15 0 5-3.4 9-7.5 9s-7.5-4-7.5-9c0-3.5 1.6-5.3 3.2-7 .2 2.4 1 3.6 2.2 4.2C15.6 11.5 16.5 7.5 18 4z" fill="#ef5a1f"/><path d="M18 15c1 2.6 4 3.8 4 7.4 0 2.6-1.8 4.6-4 4.6s-4-2-4-4.6c0-2.2 1.4-3.2 2.4-4.6.3 1 .8 1.6 1.4 1.8-.4-1.6-.2-3 .2-4.6z" fill="#ffd34a"/>',
  od: '<path d="M24.5 6.5a6 6 0 0 0-7.4 7.6L7.5 23.7a2.4 2.4 0 0 0 3.4 3.4l9.6-9.6a6 6 0 0 0 7.6-7.4l-3.7 3.7-3.4-.9-.9-3.4z" fill="#9aa6b5"/>',
  tech: '<path d="M18 5l13 23H5z" fill="#f0c23a"/><path d="M18 13v8" stroke="#222" stroke-width="2.6" stroke-linecap="round"/><circle cx="18" cy="24.6" r="1.6" fill="#222"/>',
};
function pictoSVG(cat, taille) { const t = taille || 34; return `<svg class="picto" width="${t}" height="${t}" viewBox="0 0 36 36" aria-hidden="true">${PICTOS[cat] || PICTOS.od}</svg>`; }

// Illustration de l'écran titre : un fourgon pompe-tonne vu de profil, gyrophares allumés
const ILLUSTRATION_TITRE = `<svg class="illustration" viewBox="0 0 420 150" role="img" aria-label="Un fourgon pompe-tonne vu de profil">
  <rect x="0" y="128" width="420" height="22" fill="#2b2f36"/><path d="M0 139h420" stroke="#e8e4d4" stroke-width="2" stroke-dasharray="22 16"/>
  <rect x="60" y="40" width="250" height="78" rx="4" fill="#c8161d"/>
  <path d="M310 58h52c6 0 10 3 12 8l14 30v22H310z" fill="#c8161d"/>
  <path d="M318 64h40c3 0 5 1.6 6 4l9 22h-55z" fill="#2c3e57"/>
  <rect x="60" y="98" width="328" height="8" fill="#f0c23a"/><rect x="60" y="106" width="328" height="4" fill="#fff" opacity=".85"/>
  ${[0, 1, 2, 3, 4, 5].map((k) => `<rect x="${70 + k * 39}" y="50" width="33" height="42" rx="2" fill="#b0141a" stroke="#8d1015"/>`).join('')}
  <rect x="64" y="26" width="236" height="8" rx="2" fill="#aeb4bc"/>${Array.from({ length: 16 }, (_, k) => `<rect x="${68 + k * 14.5}" y="24" width="3" height="12" fill="#8a9099"/>`).join('')}
  <rect x="318" y="48" width="30" height="8" rx="3" fill="#2a6fd8"><animate attributeName="fill" values="#2a6fd8;#9cc8ff;#2a6fd8" dur=".5s" repeatCount="indefinite"/></rect>
  <rect x="348" y="48" width="14" height="8" rx="3" fill="#9cc8ff"><animate attributeName="fill" values="#9cc8ff;#2a6fd8;#9cc8ff" dur=".5s" repeatCount="indefinite"/></rect>
  <rect x="380" y="104" width="10" height="6" rx="2" fill="#ffe9a8"/>
  ${[110, 260, 350].map((x) => `<circle cx="${x}" cy="122" r="17" fill="#1b1d21"/><circle cx="${x}" cy="122" r="7" fill="#8a9099"/>`).join('')}
  <text x="185" y="84" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="700" font-size="17" fill="#fff" letter-spacing="2">SAPEURS-POMPIERS</text>
</svg>`;
