// Sapeurs de Touraine — une équipe vivante : chaque collègue a un caractère, une affinité
// avec vous (0 à 100), des humeurs, des disputes. La cohésion de l'équipage joue sur place.

const TRAITS = {
  pedagogue: { nom: 'calme et pédagogue', parler: 2, lignes: ['Prends le temps de bien faire, la vitesse vient toute seule.', 'Tu veux qu’on revoie la fiche ACR ensemble tout à l’heure ?'], discussion: ['Il te raconte ses débuts au centre, il y a vingt ans.', 'Il t’explique une astuce pour poser le collier cervical plus vite.'] },
  blagueur: { nom: 'blagueur', parler: 4, lignes: ['Qui a encore mis du sel dans le café ? … Bon, c’était moi.', 'Si le bip sonne pendant le repas, je prends ton dessert, c’est la règle.'], discussion: ['Vous riez un bon moment de ses histoires de manœuvre ratée.', 'Il te raconte la fois où il a enfermé les clés dans le VTU.'] },
  exigeant: { nom: 'exigeant', parler: 1, lignes: ['Le matériel rangé, c’est des secondes gagnées en intervention.', 'Je veux voir tout le monde à la manœuvre cet après-midi.'], discussion: ['Il t’écoute, puis te donne deux conseils précis. Pas un mot de trop.', 'Il te rappelle les règles du binôme sous ARI, et te tape sur l’épaule.'] },
  raleur: { nom: 'râleur', parler: 2, lignes: ['Encore une alarme pour rien cette nuit, je parie.', 'Qui a laissé traîner sa tasse sur la table ? Toujours les mêmes…'], discussion: ['Il râle contre le planning, mais finit par sourire.', 'Il se plaint du nouveau fourgon, puis te montre fièrement sa pompe.'] },
  bavard: { nom: 'bavard', parler: 4, lignes: ['Tu savais que le CCF de Chambray a 30 ans ? Il marche encore comme au premier jour !', 'Ma fille passe son brevet de JSP samedi, je suis fier.'], discussion: ['Il te parle pendant un quart d’heure de son potager.', 'Vous parlez des JSP, il y a encore plein d’anecdotes.'] },
  timide: { nom: 'discret', parler: 5, lignes: [], discussion: ['Il finit par te dire qu’il stresse avant chaque feu. Ça lui fait du bien d’en parler.', 'Il t’avoue qu’il aimerait devenir conducteur un jour.'] },
  perfectionniste: { nom: 'perfectionniste', parler: 2, lignes: ['J’ai refait les rouleaux de tuyaux, ils étaient mal roulés.', 'On recompte les cônes du VSR ? Il en manquait un la dernière fois.'], discussion: ['Il te montre comment il range son sac d’ARI, au millimètre.', 'Vous parlez matériel pendant vingt minutes, il est intarissable.'] },
  tete_brulee: { nom: 'tête brûlée', parler: 3, lignes: ['Vivement un vrai feu, ça fait trois jours qu’on fait que du SAP.', 'La dernière fois j’ai monté l’échelle à coulisse en douze secondes.'], discussion: ['Il te raconte un feu de grange, un peu trop fier de lui.', 'Il te défie au tirage de tuyaux. Tu perds de peu.'] },
  bricoleur: { nom: 'bricoleur', parler: 3, lignes: ['Quelqu’un a vu ma clé de 13 ?', 'J’ai réparé la porte de la remise, elle ne grince plus.'], discussion: ['Il te montre le support de lampe qu’il a fabriqué pour le VTU.', 'Vous bricolez ensemble l’étagère du vestiaire.'] },
};

// Le caractère de chaque collègue du centre (noms inventés)
const CARACTERES = { Lefèvre: 'pedagogue', Diallo: 'blagueur', Bernard: 'bavard', Lambert: 'raleur', Roux: 'timide', Moreau: 'exigeant', Petit: 'tete_brulee', Rousseau: 'perfectionniste', Nguyen: 'timide', Fontaine: 'pedagogue', Girard: 'exigeant', Mercier: 'blagueur', Faure: 'bavard', Blanc: 'bricoleur', Henry: 'raleur', Garnier: 'exigeant' };

const COLLEGUES = (() => {
  const vus = new Map();
  for (const engin in EQUIPAGES) for (const c of EQUIPAGES[engin]) if (!vus.has(c.nom)) vus.set(c.nom, { nom: c.nom, grade: c.grade, role: c.role, engin });
  vus.set('Garnier', { nom: 'Garnier', grade: 'Adc', role: 'Chef de garde', engin: 'garde' });
  return [...vus.values()];
})();

function aff(v, nom) { v.affinites = v.affinites || {}; return v.affinites[nom] ?? 50; }
function changerAff(v, nom, d) { v.affinites = v.affinites || {}; v.affinites[nom] = borne(aff(v, nom) + d, 0, 100); }
function trait(nom) { return TRAITS[CARACTERES[nom]] || TRAITS.pedagogue; }
function humeur(a) { return a >= 75 ? 'complice' : a >= 55 ? 'cordial' : a >= 35 ? 'neutre' : a >= 20 ? 'froid' : 'en conflit'; }

// Cohésion d'un équipage (moyenne des affinités) : agit sur la vitesse des gestes
function cohesion(v, equipage) {
  const n = equipage.filter((c) => CARACTERES[c.nom]);
  if (!n.length) return 50;
  return n.reduce((s, c) => s + aff(v, c.nom), 0) / n.length;
}
function facteurCohesion(v, equipage) { const c = cohesion(v, equipage); return c >= 70 ? 0.93 : c >= 55 ? 0.97 : c < 25 ? 1.12 : c < 40 ? 1.05 : 1; }

// Parler avec un collègue (une fois toutes les deux heures de jeu par personne)
function parlerA(v, nom, maintenant) {
  v.parle = v.parle || {};
  if (v.parle[nom] && maintenant - v.parle[nom] < 120) return null;
  v.parle[nom] = maintenant;
  const t = trait(nom);
  changerAff(v, nom, t.parler + entier(0, 2));
  return choix(t.discussion);
}

// Les disputes et petites histoires de la garde, avec deux collègues tirés au sort
const HISTOIRES = [
  (A, B) => ({ question: `${A} et ${B} se disputent pour savoir qui fait la vaisselle.`, options: [
    { t: 'La faire vous-même', effet: { aff: { [A]: 3, [B]: 3 }, fatigue: 3 }, rep: `${A} et ${B} se regardent, un peu gênés. « Merci… »` },
    { t: `Donner raison à ${A}`, effet: { aff: { [A]: 6, [B]: -8 } }, rep: `${B} fait la vaisselle en claquant les assiettes.` },
    { t: 'Les laisser se débrouiller', effet: { aff: { [A]: -1, [B]: -1 } }, rep: 'La dispute dure encore dix minutes.' }] }),
  (A, B) => ({ question: `${A} a oublié de refaire le plein du VTU et ${B} est furieux.`, options: [
    { t: 'Proposer de le faire ensemble, tout de suite', effet: { aff: { [A]: 5, [B]: 3 }, minutes: 15 }, rep: 'Plein fait en un quart d’heure, l’affaire est close.' },
    { t: `Couvrir ${A} auprès du chef de garde`, effet: { aff: { [A]: 7, [B]: -6 } }, rep: `${A} vous fait un clin d’œil. ${B} n’est pas dupe.` },
    { t: `Dire au chef de garde que c’est ${A}`, effet: { aff: { [A]: -10, [B]: 4 }, relation: -2 }, rep: `${A} ne vous adresse plus la parole de la matinée.` }] }),
  (A) => ({ question: `${A} vous charrie sur votre dernière intervention devant tout le monde.`, options: [
    { t: 'En rire avec lui', effet: { aff: { [A]: 5 }, moral: 2 }, rep: 'Tout le monde rit, l’ambiance est bonne.' },
    { t: 'Le remettre à sa place sèchement', effet: { aff: { [A]: -8 }, moral: 1 }, rep: 'Un silence gêné s’installe dans la salle.' },
    { t: 'Ne rien dire', effet: { moral: -4 }, rep: 'Vous ruminez dans votre coin.' }] }),
  (A) => ({ question: `${A} vous demande de l’aide pour réviser son examen de conducteur.`, options: [
    { t: 'Passer une heure avec lui', effet: { aff: { [A]: 8 }, minutes: 60, fatigue: 5, xp: 15 }, rep: `${A} : « Grâce à toi, j’ai enfin compris les gabarits ! »` },
    { t: 'Pas le temps, désolé', effet: { aff: { [A]: -4 } }, rep: `${A} : « Pas grave… »` }] }),
  (A, B) => ({ question: `${A} n’a pas digéré une remarque de ${B} en intervention et boude depuis ce matin.`, options: [
    { t: 'Proposer un café pour qu’ils en parlent', effet: { aff: { [A]: 4, [B]: 4 }, relation: 3, minutes: 15 }, rep: 'Ils finissent par en rire. L’équipe respire.' },
    { t: 'Rester en dehors de ça', effet: {}, rep: 'L’ambiance reste un peu lourde.' }] }),
  (A) => ({ question: `${A} vous propose un footing autour du lac des Bretonnières après la garde.`, options: [
    { t: 'Accepter', effet: { aff: { [A]: 5 }, fatigue: 4, moral: 3 }, rep: `${A} : « Super, 18 h au portail ! »` },
    { t: 'Refuser poliment', effet: {}, rep: `${A} : « Une autre fois ! »` }] }),
];
function histoireEquipe(v) {
  const noms = COLLEGUES.map((c) => c.nom).filter((n) => n !== 'Garnier');
  // Les collègues en froid avec vous reviennent plus souvent dans les histoires
  const A = tirer(noms, (n) => (aff(v, n) < 35 ? 3 : 1)), B = choix(noms.filter((n) => n !== A));
  const h = choix(HISTOIRES)(A, B);
  return { id: 'equipe', ...h };
}

// Après une intervention, l'équipage vous juge sur votre travail
function apresIntervention(v, equipage, note) {
  for (const c of equipage) {
    if (!CARACTERES[c.nom]) continue;
    let d = note >= 15 ? 3 : note >= 12 ? 1 : note < 10 ? -3 : 0;
    if (CARACTERES[c.nom] === 'exigeant' && note < 12) d -= 2;
    if (CARACTERES[c.nom] === 'pedagogue' && d < 0) d += 1;
    changerAff(v, c.nom, d);
  }
}

function equipeHTML(v) {
  const lignes = COLLEGUES.map((c) => {
    const a = aff(v, c.nom);
    return `<div class="ligne"><span>${echapper(c.grade + ' ' + c.nom)} <small class="sous">· ${echapper(trait(c.nom).nom)}</small></span><span style="display:flex;gap:8px;align-items:center"><span class="sous" style="min-width:64px;text-align:right">${humeur(a)}</span><button class="btn-mini" data-action="parler:${echapper(c.nom)}" ${v.activite ? 'disabled' : ''}>Parler</button></span></div>`;
  }).join('');
  const nb = COLLEGUES.filter((c) => aff(v, c.nom) < 25).length;
  return `<details class="bloc" ${J.equipeOuverte ? 'open' : ''}><summary data-action="equipe"><h3 style="display:inline">L’équipe du centre${nb ? ` · ${nb} en froid avec vous` : ''}</h3></summary>${lignes}
    <p class="sous" style="margin:8px 0 0">Une équipe soudée travaille plus vite sur intervention. Parler prend 10 minutes.</p></details>`;
}
