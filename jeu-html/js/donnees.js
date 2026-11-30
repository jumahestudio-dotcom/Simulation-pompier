'use strict';
// Données du jeu, tirées du référentiel du projet (data/referentiel_pompiers.json).
// SDIS fictif calqué sur l'Indre-et-Loire : les casernes et les équipages sont inventés.

const GRADES = [
  { nom: 'Sapeur 2e classe', xp: 0, role: 'Équipier VSAV, équipier BAL au FPT' },
  { nom: 'Sapeur 1re classe', xp: 350, role: 'Équipier BAT, équipier VTU et VSR' },
  { nom: 'Caporal', xp: 1000, role: 'Conducteur d’engin, chef d’équipe' },
  { nom: 'Caporal-chef', xp: 2000, role: 'Chef d’agrès VSAV et VTU' },
  { nom: 'Sergent', xp: 3500, role: 'Chef d’agrès FPT et VSR' },
  { nom: 'Sergent-chef', xp: 5500, role: 'Chef d’agrès confirmé' },
  { nom: 'Adjudant', xp: 8000, role: 'Chef d’agrès tout engin, adjoint au chef de garde' },
  { nom: 'Adjudant-chef', xp: 11000, role: 'Chef de garde' },
  { nom: 'Lieutenant', xp: 15000, role: 'Chef de groupe' },
  { nom: 'Capitaine', xp: 20000, role: 'Chef de colonne, chef de centre' },
];

// Gabarit et couleurs de chaque type d'engin (en mètres, vue de dessus)
const TYPES_ENGINS = {
  VSAV: { nom: 'Véhicule de secours et d’assistance aux victimes', long: 6.9, larg: 2.4, coul: '#c8161d', toit: '#f2f0ea', vitesse: 1 },
  FPT: { nom: 'Fourgon pompe-tonne', long: 8.2, larg: 2.55, coul: '#c8161d', toit: '#b9131a', vitesse: 0.9 },
  FPTSR: { nom: 'Fourgon pompe-tonne secours routier', long: 8.4, larg: 2.55, coul: '#c8161d', toit: '#b9131a', vitesse: 0.9 },
  VSR: { nom: 'Véhicule de secours routier', long: 7.2, larg: 2.45, coul: '#c8161d', toit: '#d8d4cc', vitesse: 0.95 },
  VTU: { nom: 'Véhicule tous usages', long: 5.8, larg: 2.2, coul: '#c8161d', toit: '#e8e4dc', vitesse: 1 },
  EPA: { nom: 'Échelle pivotante automatique', long: 10.2, larg: 2.55, coul: '#c8161d', toit: '#9aa0a8', vitesse: 0.85 },
  VLCG: { nom: 'Véhicule léger chef de groupe', long: 4.7, larg: 1.9, coul: '#c8161d', toit: '#c8161d', vitesse: 1.15 },
  CCF: { nom: 'Camion-citerne feux de forêt', long: 7.4, larg: 2.5, coul: '#c8161d', toit: '#8f1015', vitesse: 0.85 },
  SMUR: { nom: 'Unité mobile hospitalière (SMUR)', long: 5.6, larg: 2.1, coul: '#f4f4f2', toit: '#f4f4f2', vitesse: 1.1 },
};

// Les casernes : bloc de la carte où elles se trouvent (coin haut gauche) et parc d'engins
const CASERNES = [
  { id: 'joue', nom: 'Joué-lès-Tours', bloc: [700, 1520], parc: { VSAV: 2, FPT: 1, VSR: 1, VTU: 1 } },
  { id: 'tours', nom: 'Tours-Centre', bloc: [1400, 620], parc: { VSAV: 3, FPT: 2, EPA: 1, VSR: 1, VTU: 1, VLCG: 1 } },
  { id: 'chambray', nom: 'Chambray-lès-Tours', bloc: [2300, 1520], parc: { VSAV: 1, FPTSR: 1, CCF: 1 } },
  { id: 'trousseau', nom: 'SMUR Trousseau', bloc: [2000, 1620], parc: { SMUR: 2 }, hopital: true },
];

const HOPITAUX = {
  trousseau: { nom: 'CHRU Trousseau', commune: 'Chambray-lès-Tours', bloc: [2000, 1620], accueil: 'urgences adultes et traumatologie' },
  bretonneau: { nom: 'CHRU Bretonneau', commune: 'Tours', bloc: [700, 420], accueil: 'urgences adultes' },
  clocheville: { nom: 'CHRU Clocheville', commune: 'Tours', bloc: [1500, 420], accueil: 'urgences pédiatriques' },
};

// Les collègues du centre de secours de Joué-lès-Tours (noms inventés)
const EQUIPAGES = {
  'VSAV 1': [
    { nom: 'Lefèvre', grade: 'Cch', role: 'Chef d’agrès', cle: 'ca', caractere: 'calme et pédagogue' },
    { nom: 'Diallo', grade: 'Cal', role: 'Conducteur', cle: 'cod', caractere: 'blagueur' },
  ],
  'VSAV 2': [
    { nom: 'Bernard', grade: 'Cch', role: 'Chef d’agrès', cle: 'ca' },
    { nom: 'Lambert', grade: 'Cal', role: 'Conducteur', cle: 'cod' },
    { nom: 'Roux', grade: 'Sap', role: 'Équipier', cle: 'eq' },
  ],
  FPT: [
    { nom: 'Moreau', grade: 'Sgt', role: 'Chef d’agrès', cle: 'ca', caractere: 'exigeant' },
    { nom: 'Petit', grade: 'Cal', role: 'Conducteur', cle: 'cod' },
    { nom: 'Rousseau', grade: 'Cal', role: 'Chef BAT', cle: 'cbat' },
    { nom: 'Nguyen', grade: 'Sap', role: 'Équipier BAT', cle: 'ebat' },
    { nom: 'Fontaine', grade: 'Cch', role: 'Chef BAL', cle: 'cbal' },
  ],
  VSR: [
    { nom: 'Girard', grade: 'Sgt', role: 'Chef d’agrès', cle: 'ca' },
    { nom: 'Mercier', grade: 'Cal', role: 'Conducteur', cle: 'cod' },
    { nom: 'Faure', grade: 'Sap', role: 'Équipier', cle: 'eq' },
  ],
  VTU: [
    { nom: 'Blanc', grade: 'Cch', role: 'Chef d’agrès', cle: 'ca', caractere: 'bricoleur' },
    { nom: 'Henry', grade: 'Cal', role: 'Conducteur', cle: 'cod' },
  ],
};

const NOMS_RUES = [
  'Victor-Hugo', 'Jean-Jaurès', 'de la République', 'Pasteur', 'Gambetta', 'Émile-Zola', 'Voltaire', 'des Lilas',
  'du Commerce', 'de la Paix', 'des Écoles', 'du Moulin', 'de la Gare', 'des Tilleuls', 'des Acacias', 'de la Fontaine',
  'Colbert', 'des Halles', 'Saint-Martin', 'du Château', 'de la Loire', 'du Cher', 'des Vignes', 'Balzac', 'Rabelais',
  'Descartes', 'Ronsard', 'Léonard-de-Vinci', 'Jules-Ferry', 'Anatole-France', 'des Tanneurs', 'Bernard-Palissy',
  'du Petit-Pré', 'des Ormeaux', 'des Fontaines', 'Courteline', 'Racine', 'des Peupliers', 'du Lavoir', 'Marcel-Pagnol',
  'des Rosiers', 'Paul-Bert', 'de Verdun', 'Alfred-de-Vigny', 'des Mûriers', 'du Clos-Fleuri', 'de la Mairie',
  'Charles-Péguy', 'George-Sand', 'des Glycines', 'du Prieuré', 'Saint-Éloi', 'des Chalands', 'de la Levée',
  'des Bateliers', 'Michelet', 'Lamartine', 'des Coteaux', 'du Bocage', 'de Beaulieu', 'Louis-Pergaud', 'Jean-Moulin',
];

const PRENOMS_H = ['Jean', 'Michel', 'Bernard', 'Thierry', 'Karim', 'Lucas', 'Hugo', 'Patrick', 'Yannick', 'Mathis', 'Rémi', 'Gérard', 'Mehdi', 'Antoine'];
const PRENOMS_F = ['Monique', 'Nathalie', 'Sophie', 'Inès', 'Chloé', 'Jeanne', 'Fatou', 'Martine', 'Léa', 'Christiane', 'Camille', 'Yvette', 'Sarah'];
const NOMS = ['Martin', 'Bernier', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Durand', 'Leroy', 'Moulin', 'Simon', 'Laurent', 'Benali', 'Michaud', 'Garnier', 'Chevalier', 'Perrin', 'Baron'];
