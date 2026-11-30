'use strict';
// La vie de caserne entre les interventions, les tenues, l'habillage au départ
// et les choix à faire (à la caserne comme en intervention).

// ---------- Tenues portées à la caserne ----------
const TENUES = {
  service: { nom: 'Tenue de service', desc: 'Pantalon et polo de service, chaussures d’intervention' },
  sport: { nom: 'Tenue de sport', desc: 'Short, tee-shirt du centre, baskets' },
  repos: { nom: 'Survêtement (nuit)', desc: 'Pour dormir en chambre pendant la garde de nuit' },
};

// ---------- Équipements à enfiler au départ (durée en secondes de jeu) ----------
const EQUIPEMENTS = [
  { id: 'tsi', nom: 'Tenue de service et d’intervention', duree: 50, porte: (t) => t === 'service' },
  { id: 'chaussures', nom: 'Chaussures d’intervention', duree: 25, porte: (t) => t === 'service' },
  { id: 'gants_uu', nom: 'Gants à usage unique', duree: 5 },
  { id: 'gilet', nom: 'Gilet haute visibilité', duree: 8 },
  { id: 'veste_feu', nom: 'Veste de protection feu', duree: 20 },
  { id: 'surpantalon', nom: 'Surpantalon de protection feu', duree: 30 },
  { id: 'casque_f1', nom: 'Casque F1', duree: 6 },
  { id: 'cagoule', nom: 'Cagoule de protection', duree: 8 },
  { id: 'gants_feu', nom: 'Gants d’intervention', duree: 6 },
];

const BESOINS_TENUE = {
  sav: { requis: ['tsi', 'chaussures', 'gants_uu'], inutile: ['veste_feu', 'surpantalon', 'cagoule'] },
  aide: { requis: ['tsi', 'chaussures', 'gants_uu'], inutile: ['veste_feu', 'surpantalon', 'cagoule'] },
  avp: { requis: ['tsi', 'chaussures', 'veste_feu', 'casque_f1', 'gants_feu', 'gilet', 'gants_uu'], inutile: ['surpantalon', 'cagoule'] },
  feu: { requis: ['tsi', 'chaussures', 'veste_feu', 'surpantalon', 'casque_f1', 'cagoule', 'gants_feu'], inutile: ['gilet'] },
  od: { requis: ['tsi', 'chaussures', 'casque_f1', 'gants_feu'], inutile: ['surpantalon', 'cagoule'] },
  tech: { requis: ['tsi', 'chaussures', 'veste_feu', 'surpantalon', 'casque_f1', 'cagoule', 'gants_feu'], inutile: [] },
};

const OUBLIS_TENUE = {
  tsi: 'Parti sans la tenue d’intervention',
  chaussures: 'Parti sans chaussures d’intervention, en baskets',
  gants_uu: 'Pas de gants à usage unique : contact avec la victime sans protection',
  gilet: 'Pas de gilet haute visibilité sur la chaussée',
  veste_feu: 'Pas de veste de protection feu',
  surpantalon: 'Pas de surpantalon : jambes exposées à la chaleur',
  casque_f1: 'Pas de casque',
  cagoule: 'Pas de cagoule : oreilles et nuque exposées',
  gants_feu: 'Pas de gants d’intervention',
};

// ---------- Activités de la garde (durée en minutes de jeu) ----------
const ACTIVITES = [
  { id: 'inventaire_vsav', nom: 'Vérifier le VSAV', desc: 'Inventaire du sac, bouteille d’oxygène, DSA, brancard', duree: 30, fatigue: 3, effet: (v) => { v.verifie.VSAV = true; delete v.devoye.VSAV; }, fin: 'VSAV vérifié : oxygène plein, DSA chargé, sac complet.' },
  { id: 'inventaire_fpt', nom: 'Contrôler le FPT', desc: 'Niveau d’eau, essai de pompe, pression des ARI', duree: 30, fatigue: 4, effet: (v) => { v.verifie.FPT = true; delete v.devoye.FPT; }, fin: 'FPT contrôlé : tonne pleine, ARI à 300 bars.' },
  { id: 'sport', nom: 'Séance de sport', desc: 'Course autour du stade et renforcement (tenue de sport)', duree: 60, fatigue: 14, tenue: 'sport', effet: (v) => { v.forme = Math.min(100, v.forme + 12); v.moral = Math.min(100, v.moral + 4); }, fin: 'Bonne séance, vous êtes en forme.' },
  { id: 'manoeuvre', nom: 'Manœuvre avec l’équipe', desc: 'Exercice sur un thème tiré au sort : améliore une compétence', duree: 60, fatigue: 10, xp: 15, effet: (v) => { const c = choix(['sav', 'avp', 'feu', 'od']); v.competences[c] = Math.min(3, (v.competences[c] || 0) + 1); v.derniereManoeuvre = c; }, fin: null },
  { id: 'fiches', nom: 'Réviser les fiches de secourisme', desc: 'Bilans, gestes, arrêt cardiaque', duree: 30, fatigue: 2, xp: 8, effet: (v) => { v.competences.sav = Math.min(3, (v.competences.sav || 0) + (hasard() < 0.4 ? 1 : 0)); }, fin: 'Fiches révisées.' },
  { id: 'menage', nom: 'Corvée de remise', desc: 'Lavage des engins et nettoyage de la remise', duree: 45, fatigue: 6, effet: (v) => { v.relation = Math.min(100, v.relation + 6); }, fin: 'Remise propre, le chef de garde l’a remarqué.' },
  { id: 'repas', nom: 'Repas avec l’équipe', desc: 'À la table de la salle de garde', duree: 45, fatigue: -4, heures: [[11.5, 13.5], [19, 21]], effet: (v) => { v.moral = Math.min(100, v.moral + 10); v.relation = Math.min(100, v.relation + 3); }, fin: 'Bon repas. On a bien rigolé.' },
  { id: 'cafe', nom: 'Pause café en salle de garde', desc: 'Discuter avec les collègues', duree: 20, fatigue: -2, effet: (v) => { v.moral = Math.min(100, v.moral + 4); v.relation = Math.min(100, v.relation + 2); }, fin: 'Petit café entre collègues.' },
  { id: 'repos', nom: 'Se reposer en chambre', desc: 'La nuit, en survêtement. L’alerte vous réveillera.', duree: 120, fatigue: -45, tenue: 'repos', heures: [[21.5, 24], [0, 6.5]], effet: (v) => { v.forme = Math.min(100, v.forme + 5); }, fin: 'Vous avez dormi un peu.' },
];

// ---------- Événements de caserne (des choix) ----------
const EVENEMENTS = [
  {
    id: 'lavage', question: 'Le Cal Diallo vous propose de laver le VSAV avec lui pendant que les autres regardent le match.',
    options: [
      { t: 'L’aider', effet: { relation: 6, fatigue: 5 }, rep: 'Diallo : « Merci, t’es un bon ! »' },
      { t: 'Regarder le match avec les autres', effet: { relation: -3, moral: 4 }, rep: 'Diallo hausse les épaules et lave seul.' },
    ],
  },
  {
    id: 'visite', question: 'Un enfant du quartier et son père sonnent au portail : ils voudraient voir les camions.',
    options: [
      { t: 'Leur faire visiter la remise', effet: { moral: 8, relation: 2, minutes: 20 }, rep: 'Le petit repart avec un autocollant et des étoiles dans les yeux.' },
      { t: 'Leur parler des portes ouvertes de juin', effet: {}, rep: 'Ils reviendront aux portes ouvertes.' },
    ],
  },
  {
    id: 'poteaux', question: 'Le chef de garde cherche un volontaire pour contrôler les poteaux d’incendie du secteur.',
    options: [
      { t: 'Se porter volontaire', effet: { xp: 15, fatigue: 8, relation: 5, minutes: 60 }, rep: 'Le chef de garde : « Bien. Prends le VTU avec Henry. »' },
      { t: 'Se faire discret', effet: { relation: -4 }, rep: 'Le chef de garde note qui se défile…' },
    ],
  },
  {
    id: 'dsa', question: 'En rangeant le VSAV, vous voyez que la batterie du défibrillateur clignote en orange.',
    options: [
      { t: 'Le signaler et changer la batterie', effet: { relation: 3, verifie: 'VSAV' }, rep: 'Batterie changée. Lefèvre : « Bien vu. »' },
      { t: 'Ce n’est sûrement rien', effet: { devoye: 'VSAV' }, rep: 'Vous refermez le sac.' },
    ],
  },
  {
    id: 'collegue', question: 'Le Sap Nguyen a l’air soucieux depuis le feu d’hier, il reste seul dans la cour.',
    options: [
      { t: 'Prendre le temps de discuter avec lui', effet: { relation: 8, moral: 3, minutes: 15 }, rep: 'Nguyen : « Merci… ça fait du bien d’en parler. »' },
      { t: 'Le laisser tranquille', effet: {}, rep: 'Il rentre plus tard sans un mot.' },
    ],
  },
  {
    id: 'critique', question: 'À table, le Cch Fontaine commente votre dernière intervention devant tout le monde : « Le petit nouveau a encore oublié des trucs. »',
    options: [
      { t: 'Accepter la remarque et demander des conseils', effet: { relation: 6, xp: 10 }, rep: 'Fontaine : « Bon état d’esprit. Je te montrerai demain. »' },
      { t: 'Répondre sèchement', effet: { relation: -8, moral: -3 }, rep: 'Ambiance glaciale à table.' },
      { t: 'Ne rien dire', effet: { moral: -4 }, rep: 'Vous finissez votre assiette en silence.' },
    ],
  },
  {
    id: 'ari', question: 'Pendant le contrôle du FPT, une bouteille d’ARI n’est qu’à 180 bars au lieu de 300.',
    options: [
      { t: 'La changer contre une pleine', effet: { verifie: 'FPT', relation: 2 }, rep: 'Bouteille remplacée et envoyée à la recharge.' },
      { t: 'La laisser, ça suffira bien', effet: { devoye: 'FPT' }, rep: 'Vous refermez le coffre.' },
    ],
  },
  {
    id: 'telephone', question: 'Votre téléphone sonne : un ami vous propose une soirée ce soir. Vous êtes de garde jusqu’à demain 7 h 30.',
    options: [
      { t: 'Refuser : je suis de garde', effet: { moral: -2 }, rep: 'Ce sera pour une autre fois.' },
      { t: 'Rester au téléphone vingt minutes', effet: { moral: 4, relation: -2, minutes: 20 }, rep: 'Le chef de garde vous fait signe de raccrocher.' },
    ],
  },
];

// ---------- Choix pendant les interventions ----------
const CHOIX_INTERVENTION = [
  {
    pour: ['ivresse', 'rixe'], question: 'L’homme devient agressif, il vous insulte et essaie de se lever en vous repoussant.',
    options: [
      { t: 'Reculer, garder ses distances et demander la police', p: 0, rep: 'La police arrive en quelques minutes et calme la situation.', bien: 'Bonne réaction face à l’agressivité : sécurité de l’équipe d’abord' },
      { t: 'Le maîtriser vous-même', p: -8, rep: 'Il vous donne un coup de coude. Le chef vous fait reculer.', mal: 'Contention physique sans la police : risque pour l’équipe' },
      { t: 'Lui parler calmement, à hauteur des yeux', p: 0, rep: 'Il se rassoit en grommelant. Ça a marché, cette fois.', bien: 'Désescalade par la parole' },
    ],
  },
  {
    pour: ['acr'], question: 'Le fils, en larmes, veut continuer à masser son père et refuse de laisser sa place.',
    options: [
      { t: 'Lui expliquer fermement mais gentiment qu’on prend le relais', p: 0, rep: 'Il recule. Le chef le confie au voisin.', bien: 'Prise en charge de la famille' },
      { t: 'Le laisser masser à côté de vous', p: -4, rep: 'Ses compressions sont trop lentes, le chef reprend la main.', mal: 'Massage laissé à un témoin épuisé' },
      { t: 'Le pousser sans un mot', p: -5, rep: 'Il crie. La tension monte dans la cuisine.', mal: 'Famille brusquée' },
    ],
  },
  {
    pour: ['chute_fracture', 'relevage', 'porte', 'douleur_thoracique', 'hypoglycemie'], question: 'La victime dit : « Je ne veux pas aller à l’hôpital, je ne veux pas laisser mon chat tout seul. »',
    options: [
      { t: 'L’écouter, rassurer et proposer d’appeler un voisin pour le chat', p: 0, rep: 'La voisine prendra le chat. La victime accepte de se laisser soigner.', bien: 'Écoute et réassurance de la victime' },
      { t: 'Lui dire que ce n’est pas le moment', p: -3, rep: 'La victime se ferme et ne répond plus à vos questions.', mal: 'Victime pas rassurée' },
    ],
  },
  {
    pour: ['asthme', 'intox_co', 'epilepsie', 'enfant_velo', 'avc', 'brulure', 'accouchement', 'noyade', 'malaise_stade'], question: 'Un proche vous demande : « C’est grave ? Il va mourir ? »',
    options: [
      { t: 'Répondre avec calme : on s’occupe de tout, le médecin décidera', p: 0, rep: 'Le proche se calme un peu.', bien: 'Communication adaptée avec l’entourage' },
      { t: '« Je ne peux rien vous dire »', p: -1, rep: 'Le proche s’affole davantage.', mal: 'Entourage laissé dans l’angoisse' },
      { t: '« Non non, ce n’est rien du tout ! »', p: -3, rep: 'Le chef vous regarde de travers : on ne promet jamais.', mal: 'Promesse impossible faite à la famille' },
    ],
  },
  {
    pour: ['vl_arbre', 'deux_roues', 'incarceration', 'pieton', 'vl_toit'], question: 'Un automobiliste arrêté filme la victime avec son téléphone.',
    options: [
      { t: 'Lui demander poliment d’arrêter et masquer la victime avec une couverture', p: 0, rep: 'Il range son téléphone, un peu gêné.', bien: 'Respect de la dignité de la victime' },
      { t: 'L’ignorer, ce n’est pas la priorité', p: -2, rep: 'La vidéo tournera sur les réseaux le soir même.', mal: 'Victime filmée sans réaction' },
      { t: 'Lui arracher le téléphone', p: -8, rep: 'Il porte plainte contre vous. Le chef n’est pas content.', mal: 'Geste déplacé envers un témoin' },
    ],
  },
  {
    pour: ['vl_arbre', 'incarceration', 'deux_roues', 'vl_toit'], question: 'La victime vous supplie : « J’ai soif… donnez-moi à boire. »',
    options: [
      { t: 'Refuser gentiment et lui humidifier les lèvres', p: 0, rep: 'Elle comprend. Une opération est peut-être nécessaire.', bien: 'Victime laissée à jeun' },
      { t: 'Lui donner une gorgée d’eau', p: -5, rep: 'Le chef soupire : à jeun, en cas d’anesthésie.', mal: 'Boisson donnée à un blessé' },
    ],
  },
  {
    pour: ['feu_appartement', 'feu_maison'], question: 'Un voisin veut remonter chercher son chat dans l’immeuble enfumé.',
    options: [
      { t: 'L’en empêcher et le confier à la police', p: 0, rep: 'Il proteste, mais reste en bas.', bien: 'Personne n’est retourné dans le sinistre' },
      { t: 'Le laisser y aller vite', p: -15, rep: 'Il redescend en toussant, intoxiqué. Le VSAV le prend en charge.', mal: 'Un civil est retourné dans les fumées' },
      { t: 'Y aller vous-même, seul', p: -10, rep: 'Le chef vous rattrape par l’épaule : jamais seul, jamais sans ordre.', mal: 'Engagement seul, sans binôme ni ordre' },
    ],
  },
  {
    pour: ['feu_appartement', 'feu_maison'], question: 'Le Cch Fontaine, votre chef de binôme, change sa bouteille d’ARI. Il vous dit : « Avance, je te rejoins. »',
    options: [
      { t: 'Attendre : on reste en binôme', p: 0, rep: 'Fontaine : « T’as raison, j’arrive. » Vous entrez ensemble.', bien: 'Règle du binôme respectée' },
      { t: 'Entrer seul', p: -10, rep: 'Vous vous perdez dans la fumée. Fontaine vous retrouve à la longe.', mal: 'Engagement seul dans les fumées' },
    ],
  },
  {
    pour: ['feu_vehicule', 'feu_poubelle', 'feu_vegetation'], question: 'Le propriétaire de la voiture voisine veut la déplacer pendant que vous éteignez.',
    options: [
      { t: 'Interdire : on éloigne d’abord tout le monde', p: 0, rep: 'Il attend derrière le périmètre.', bien: 'Périmètre tenu' },
      { t: 'Le laisser faire vite', p: -6, rep: 'Il passe à deux mètres des flammes. Ça aurait pu mal finir.', mal: 'Civil autorisé près des flammes' },
    ],
  },
  {
    pour: ['gaz', 'detecteur_co'], question: 'Un habitant veut récupérer sa voiture dans le garage de l’immeuble.',
    options: [
      { t: 'Refuser : démarrer un moteur peut faire exploser le gaz', p: 0, rep: 'Il râle mais reste dehors.', bien: 'Aucune source d’étincelle autorisée' },
      { t: 'Accepter s’il fait vite', p: -12, rep: 'Le chef bondit et arrête l’homme avant qu’il tourne la clé.', mal: 'Démarrage de véhicule autorisé en zone explosive' },
    ],
  },
  {
    pour: ['guepes', 'arbre_tombe', 'inondation', 'animal', 'ascenseur', 'huile', 'cles'], question: 'Le requérant vous propose un billet « pour le dérangement ».',
    options: [
      { t: 'Refuser poliment : c’est notre métier', p: 0, rep: 'Il vous remercie chaleureusement.', bien: 'Refus des pourboires' },
      { t: 'Accepter pour l’amicale', p: -6, rep: 'Le chef vous fait rendre le billet : interdit.', mal: 'Argent accepté en intervention' },
    ],
  },
];

function choixPourMission(sc) {
  const liste = CHOIX_INTERVENTION.filter((c) => c.pour.includes(sc.id));
  if (!liste.length || hasard() < 0.2) return null;
  return choix(liste);
}

// Nouvel état de vie de caserne
function nouvelleVie() {
  return { tenue: 'service', forme: 70, fatigue: 10, moral: 70, relation: 50, competences: { sav: 0, avp: 0, feu: 0, od: 0 }, verifie: { VSAV: false, FPT: false }, devoye: {}, activite: null, evenement: null, vus: [] };
}

function activiteDisponible(a, minutes) {
  if (!a.heures) return true;
  const h = (minutes % 1440) / 60;
  return a.heures.some(([d, f]) => h >= d && h < f);
}
