// Sapeurs de Touraine — la carrière : formations avec stage et évaluation, examens de grade,
// mutations vers d'autres centres de secours.

// ---------- Les équipages des autres centres (noms inventés) ----------
const EQUIPAGES_CENTRES = {
  joue: EQUIPAGES,
  tours: {
    'VSAV 1': [{ nom: 'Lemaire', grade: 'Sgt', role: 'Chef d’agrès', cle: 'ca' }, { nom: 'Ferreira', grade: 'Cal', role: 'Conducteur', cle: 'cod' }],
    'VSAV 2': [{ nom: 'Caron', grade: 'Cch', role: 'Chef d’agrès', cle: 'ca' }, { nom: 'Morel', grade: 'Cal', role: 'Conducteur', cle: 'cod' }],
    'VSAV 3': [{ nom: 'Colin', grade: 'Cch', role: 'Chef d’agrès', cle: 'ca' }, { nom: 'Adam', grade: 'Sap', role: 'Conducteur', cle: 'cod' }],
    'FPT 1': [{ nom: 'Marchand', grade: 'Adj', role: 'Chef d’agrès', cle: 'ca' }, { nom: 'Gauthier', grade: 'Cal', role: 'Conducteur', cle: 'cod' }, { nom: 'Lopez', grade: 'Cch', role: 'Chef BAT', cle: 'cbat' }, { nom: 'Rey', grade: 'Sap', role: 'Équipier BAT', cle: 'ebat' }, { nom: 'Barbier', grade: 'Cal', role: 'Chef BAL', cle: 'cbal' }],
    'FPT 2': [{ nom: 'Arnaud', grade: 'Sgt', role: 'Chef d’agrès', cle: 'ca' }, { nom: 'Roche', grade: 'Cal', role: 'Conducteur', cle: 'cod' }, { nom: 'Vidal', grade: 'Cal', role: 'Chef BAT', cle: 'cbat' }],
    VSR: [{ nom: 'Lucas', grade: 'Sgt', role: 'Chef d’agrès', cle: 'ca' }, { nom: 'Brun', grade: 'Cal', role: 'Conducteur', cle: 'cod' }],
    VTU: [{ nom: 'Meunier', grade: 'Cch', role: 'Chef d’agrès', cle: 'ca' }, { nom: 'Leclerc', grade: 'Cal', role: 'Conducteur', cle: 'cod' }],
  },
  chambray: {
    VSAV: [{ nom: 'Hubert', grade: 'Cch', role: 'Chef d’agrès', cle: 'ca' }, { nom: 'Dumont', grade: 'Cal', role: 'Conducteur', cle: 'cod' }],
    FPTSR: [{ nom: 'Renard', grade: 'Sgt', role: 'Chef d’agrès', cle: 'ca' }, { nom: 'Schmitt', grade: 'Cal', role: 'Conducteur', cle: 'cod' }, { nom: 'Picard', grade: 'Cch', role: 'Chef BAT', cle: 'cbat' }, { nom: 'Masson', grade: 'Sap', role: 'Équipier BAT', cle: 'ebat' }],
    CCF: [{ nom: 'Joly', grade: 'Adj', role: 'Chef d’agrès', cle: 'ca' }, { nom: 'Gaillard', grade: 'Cal', role: 'Conducteur', cle: 'cod' }],
  },
};
Object.assign(CARACTERES, { Lemaire: 'exigeant', Ferreira: 'blagueur', Caron: 'pedagogue', Morel: 'raleur', Colin: 'bavard', Adam: 'timide', Marchand: 'exigeant', Gauthier: 'perfectionniste', Lopez: 'tete_brulee', Rey: 'timide', Barbier: 'blagueur', Arnaud: 'pedagogue', Roche: 'raleur', Vidal: 'bavard', Lucas: 'perfectionniste', Brun: 'bricoleur', Meunier: 'bricoleur', Leclerc: 'blagueur', Hubert: 'pedagogue', Dumont: 'bavard', Renard: 'exigeant', Schmitt: 'perfectionniste', Picard: 'tete_brulee', Masson: 'timide', Joly: 'pedagogue', Gaillard: 'blagueur' });
const CHEFS_DE_GARDE = { joue: { nom: 'Garnier', grade: 'Adc' }, tours: { nom: 'Delmas', grade: 'Ltn' }, chambray: { nom: 'Besson', grade: 'Adc' } };
CARACTERES.Delmas = 'exigeant'; CARACTERES.Besson = 'pedagogue';

function maCaserne() { return (J.carriere && J.carriere.caserne) || 'joue'; }
function centre(id) { return CASERNES.find((c) => c.id === (id || maCaserne())); }
function equipagesDe(id) { return EQUIPAGES_CENTRES[id || maCaserne()] || EQUIPAGES; }
function chefDeGarde() { const c = CHEFS_DE_GARDE[maCaserne()]; return c.grade + ' ' + c.nom; }
function collegues() {
  const vus = new Map(), eq = equipagesDe();
  for (const engin in eq) for (const c of eq[engin]) if (!vus.has(c.nom)) vus.set(c.nom, { nom: c.nom, grade: c.grade, role: c.role, engin });
  const g = CHEFS_DE_GARDE[maCaserne()];
  vus.set(g.nom, { nom: g.nom, grade: g.grade, role: 'Chef de garde', engin: 'garde' });
  return [...vus.values()];
}

// ---------- Formations ----------
const FORMATIONS = [
  { id: 'SR', nom: 'Secours routier (SR)', jours: 5, grade: 1, comp: 'avp', desc: 'Désincarcération, balisage, calage. Améliore vos gestes sur les accidents.', quiz: [
    { q: 'Avant de travailler sur un véhicule accidenté, on commence par…', r: ['Baliser et protéger la zone', 'Ouvrir les portières', 'Retirer le pare-brise'] },
    { q: 'Pourquoi caler le véhicule accidenté ?', r: ['Pour qu’il ne bouge pas pendant les manœuvres sur la victime', 'Pour qu’il ne soit pas volé', 'Pour pouvoir le remorquer'] },
    { q: 'La victime incarcérée se plaint de la nuque. En priorité :', r: ['Maintien de la tête dans l’axe', 'La sortir vite par la portière', 'Lui donner à boire'] }] },
  { id: 'FDF', nom: 'Feux de forêts (FDF1)', jours: 5, grade: 0, comp: 'feu', desc: 'Travail en groupe d’engins CCF. Permet la mutation à Chambray.', quiz: [
    { q: 'En feu de forêt, la règle de sécurité de base :', r: ['Toujours connaître sa zone de repli et rester groupés', 'Attaquer seul pour aller plus vite', 'Se placer devant le feu, face au vent'] },
    { q: 'Quel engin transporte l’eau sur un feu d’espace naturel ?', r: ['Le CCF (camion-citerne feux de forêts)', 'L’EPA', 'Le VSAV'] },
    { q: 'Le vent tourne et le feu vient vers vous :', r: ['Vous vous repliez vers la zone de sécurité prévue', 'Vous continuez l’attaque', 'Vous partez chacun de votre côté'] }] },
  { id: 'COD', nom: 'Conducteur d’engin (COD1)', jours: 10, grade: 1, desc: 'Permis poids lourd et conduite en urgence. Obligatoire pour être conducteur sans doublure.', quiz: [
    { q: 'En urgence au deux-tons, devant un feu rouge, le conducteur :', r: ['Marque l’arrêt et s’assure qu’il peut passer', 'Passe sans ralentir', 'Attend le feu vert'] },
    { q: 'Avant de démarrer à l’alerte, le conducteur vérifie :', r: ['Que l’équipage est attaché et les portes fermées', 'Le niveau d’huile', 'La pression des pneus'] },
    { q: 'Sur un accident, le conducteur place son engin :', r: ['En amont de l’accident, en protection de l’équipe', 'Juste à côté de la victime', 'Sur le trottoir d’en face'] }] },
  { id: 'CA_VSAV', nom: 'Chef d’agrès VSAV', jours: 5, grade: 2, desc: 'Commander un VSAV. Obligatoire pour être chef d’agrès VSAV sans doublure.', quiz: [
    { q: 'En arrivant sur les lieux, le chef d’agrès transmet d’abord :', r: ['Un message d’ambiance au CODIS', 'Le bilan complet', 'Rien avant la fin'] },
    { q: 'Qui décide de l’hôpital de destination de la victime ?', r: ['Le médecin régulateur du SAMU', 'Le chef d’agrès seul', 'La famille'] },
    { q: 'Trois victimes : une inconsciente qui respire, une fracture du bras, une choquée. L’urgence absolue :', r: ['La victime inconsciente', 'La fracture du bras', 'La victime choquée'] }] },
  { id: 'CA_FPT', nom: 'Chef d’agrès tout engin', jours: 10, grade: 3, desc: 'Commander un FPT. Obligatoire pour être chef d’agrès FPT sans doublure.', quiz: [
    { q: 'Feu d’appartement, une victime est peut-être à l’intérieur. Priorité :', r: ['Reconnaissance et sauvetage', 'Ventiler tout de suite', 'Protéger les meubles'] },
    { q: 'Le binôme sous ARI :', r: ['Ne se sépare jamais', 'Peut se séparer pour gagner du temps', 'Entre sans s’annoncer'] },
    { q: 'La ventilation se fait :', r: ['En coordination avec l’attaque, une fois la lance en place', 'Avant d’établir les tuyaux', 'Jamais sur un feu d’appartement'] }] },
];

// ---------- Examens de grade ----------
const EXAMENS = { 4: 'Examen professionnel de sergent', 6: 'Examen professionnel d’adjudant', 8: 'Concours de lieutenant' };
const QUESTIONS_EXAMEN = [
  { q: 'Le message de compte rendu au CODIS suit l’ordre :', r: ['Je suis, je vois, je prévois, je fais, je demande', 'Mon nom, ma caserne, mon grade', 'L’heure, le lieu, la météo'] },
  { q: 'Un départ réflexe, c’est :', r: ['Les engins envoyés d’office selon la nature de l’appel', 'Le premier engin disponible', 'Les engins choisis par le chef d’agrès'] },
  { q: 'Un équipier est épuisé après un long feu. Vous :', r: ['Le relevez et le faites surveiller', 'Le renvoyez au feu', 'Ne dites rien'] },
  { q: 'Le défibrillateur s’utilise :', r: ['Sur une victime en arrêt cardiaque, le plus tôt possible', 'Sur toute victime inconsciente', 'Uniquement par un médecin'] },
  { q: 'Avant d’entrer dans un local enfumé, le binôme :', r: ['Contrôle la pression de son ARI et s’annonce au contrôleur', 'Retire son masque pour mieux voir', 'Entre sans lance pour aller plus vite'] },
  { q: 'Un périmètre de sécurité sur une fuite de gaz sert à :', r: ['Éloigner le public et supprimer les sources d’ignition', 'Gêner la circulation', 'Attendre GRDF sans rien faire'] },
  { q: 'En tant que chef, une erreur d’un équipier en intervention :', r: ['Se corrige calmement, puis se débriefe au retour', 'Se crie devant la victime', 'S’ignore pour ne pas froisser'] },
];

function aFormation(c, id) { return !!(c && c.formations && c.formations.includes(id)); }
function plafondGrade(c) {
  const passes = (c && c.examens) || [];
  for (const g of [4, 6, 8]) if (!passes.includes(g)) return g - 1;
  return GRADES.length - 1;
}
function examenDisponible(c) {
  const p = plafondGrade(c);
  return EXAMENS[p + 1] && c.xp >= GRADES[p + 1].xp ? p + 1 : null;
}

// ---------- Stage et évaluation (écran de questions) ----------
function melanger(r) { const o = r.map((t, k) => ({ t, ok: k === 0 })); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(hasard() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }
function lancerEvaluation(titre, questions, seuil, quandFini) {
  const qs = questions.map((x) => ({ q: x.q, o: melanger(x.r) }));
  let n = 0, bons = 0;
  J.phaseAvant = J.phase; J.phase = 'stage';
  const afficher = (retour) => {
    if (n >= qs.length) {
      const ok = bons >= seuil;
      ecran(`<div class="carton"><div class="bandes"></div><span class="sous">${echapper(titre)}</span><h1 style="font-size:36px">${ok ? 'Réussi !' : 'Échoué'}</h1>
        <p>${bons} bonne${bons > 1 ? 's' : ''} réponse${bons > 1 ? 's' : ''} sur ${qs.length} (il en fallait ${seuil}).</p>${retour || ''}
        <button class="btn-principal" id="b-fin-eval">Retour à la caserne</button></div>`);
      $('#b-fin-eval').onclick = () => { fermerEcran(); J.phase = 'garde'; J.prochaineAlerte = 25; J.dernierPanneau = ''; quandFini(ok); };
      return;
    }
    const x = qs[n];
    ecran(`<div class="carton"><div class="bandes"></div><span class="sous">${echapper(titre)} · question ${n + 1} sur ${qs.length}</span><h2 style="font-size:26px">${echapper(x.q)}</h2>
      ${retour || ''}<div class="groupe-actions">${x.o.map((o, k) => `<button class="btn" data-rep="${k}">${echapper(o.t)}</button>`).join('')}</div></div>`);
    document.querySelectorAll('#ecran [data-rep]').forEach((b) => { b.onclick = () => {
      const o = x.o[+b.dataset.rep]; if (o.ok) bons++;
      const bonne = x.o.find((y) => y.ok).t;
      n++; afficher(`<p class="${o.ok ? 'plus' : 'moins'}" style="margin:0 0 12px">${o.ok ? 'Bonne réponse.' : 'Non : ' + echapper(bonne) + '.'}</p>`);
    }; });
  };
  afficher();
}
function suivreFormation(id) {
  const c = J.carriere, f = FORMATIONS.find((x) => x.id === id), v = V();
  if (!f || aFormation(c, id) || gradeActuel(c.xp) < f.grade || v.activite) return;
  J.jour += f.jours; J.minutes = 7 * 60 + 30; v.fatigue = 10; v.verifie = { VSAV: false, FPT: false };
  lancerEvaluation(`Stage ${f.nom} · ${f.jours} jours à l’école départementale`, f.quiz, 2, (ok) => {
    if (ok) {
      c.formations = c.formations || []; c.formations.push(id);
      if (f.comp) v.competences[f.comp] = Math.min(3, (v.competences[f.comp] || 0) + 1);
      c.xp += 40; dire(chefDeGarde(), `Félicitations pour ton ${f.nom} ! (+40 XP)`, 'bien');
    } else { v.moral = borne(v.moral - 8, 0, 100); dire(chefDeGarde(), 'Pas validé cette fois. Tu pourras te réinscrire.', 'alerte'); }
    sauver(); majBarre();
  });
}
function passerExamen() {
  const c = J.carriere, g = examenDisponible(c);
  if (g === null) return;
  const qs = QUESTIONS_EXAMEN.slice().sort(() => hasard() - 0.5).slice(0, 5);
  lancerEvaluation(EXAMENS[g], qs, 4, (ok) => {
    if (ok) { c.examens = c.examens || []; c.examens.push(g); dire(chefDeGarde(), `${EXAMENS[g]} réussi ! Ta nomination au grade de ${GRADES[g].nom.toLowerCase()} est signée.`, 'bien'); SON.fanfare(); }
    else { V().moral = borne(V().moral - 10, 0, 100); dire(chefDeGarde(), 'Raté de peu. On révise et tu le repasses à la prochaine session.', 'alerte'); }
    sauver(); majBarre();
  });
}

// ---------- Mutations ----------
const MUTATIONS = {
  joue: { cond: () => true, txt: 'Votre centre d’origine, au sud de la ville.' },
  tours: { cond: (c) => gradeActuel(c.xp) >= 2, besoin: 'à partir de caporal', txt: 'Le plus gros centre : beaucoup de sorties, l’EPA, le chef de groupe.' },
  chambray: { cond: (c) => aFormation(c, 'FDF'), besoin: 'formation FDF obligatoire', txt: 'Petit centre à l’est : CCF et feux d’espaces naturels.' },
};
function muter(id) {
  const c = J.carriere, v = V();
  if (!MUTATIONS[id] || id === maCaserne() || !MUTATIONS[id].cond(c) || v.activite || v.evenement) return;
  c.caserne = id; J.jour += 1; J.minutes = 7 * 60 + 30;
  v.affinites = {}; v.poste = 'eq_vsav'; v.verifie = { VSAV: false, FPT: false };
  dire(chefDeGarde() + ', chef de garde', `Bienvenue au CS ${centre().nom} ! Ici on ne te connaît pas encore : fais tes preuves.`, 'chef');
  sauver(); viserCaserne(); majBarre();
}

function carriereHTML(c) {
  const g = gradeActuel(c.xp), ex = examenDisponible(c), p = plafondGrade(c);
  const blocage = !ex && EXAMENS[p + 1] && g === p ? `<p class="sous" style="margin:6px 0">Prochain grade : ${echapper(EXAMENS[p + 1].toLowerCase())} à passer dès ${GRADES[p + 1].xp} XP.</p>` : '';
  const forms = FORMATIONS.map((f) => {
    const fait = aFormation(c, f.id), ok = g >= f.grade;
    return `<button class="btn ${fait ? 'fait' : ''}" data-action="form:${f.id}" ${fait || !ok ? 'disabled' : ''}>${echapper(f.nom)}<small>${fait ? 'diplôme obtenu' : !ok ? 'à partir de ' + echapper(GRADES[f.grade].nom.toLowerCase()) : `stage de ${f.jours} jours · ${echapper(f.desc)}`}</small></button>`;
  }).join('');
  const muts = CASERNES.filter((x) => MUTATIONS[x.id]).map((x) => {
    const ici = x.id === maCaserne(), ok = MUTATIONS[x.id].cond(c);
    return `<button class="btn ${ici ? 'fait' : ''}" data-action="mut:${x.id}" ${ici || !ok ? 'disabled' : ''}>${ici ? 'Vous êtes au ' : 'Mutation : '}CS ${echapper(x.nom)}<small>${ici ? 'votre centre actuel' : ok ? echapper(MUTATIONS[x.id].txt) : echapper(MUTATIONS[x.id].besoin)}</small></button>`;
  }).join('');
  return `<details class="bloc" ${J.carriereOuverte ? 'open' : ''}><summary data-action="carriere"><h3 style="display:inline">Carrière · formations, examens, mutations${ex ? ' · examen disponible !' : ''}</h3></summary>
    ${ex ? `<button class="btn-principal" data-action="examen" style="margin:8px 0">Passer l’${echapper(EXAMENS[ex].toLowerCase())}</button>` : blocage}
    <h3 class="cat-actions" style="margin:10px 0 6px">Formations</h3><div class="groupe-actions">${forms}</div>
    <h3 class="cat-actions" style="margin:10px 0 6px">Mutations</h3><div class="groupe-actions">${muts}</div></details>`;
}
