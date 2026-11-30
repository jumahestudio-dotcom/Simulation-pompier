'use strict';
// Les natures d'intervention, d'après le référentiel (catégories, sous-types et départs réflexes).
// Chaque scénario tire ses variantes au hasard : âge, circonstances, gravité, lieu.

function personne(sexe, age) {
  const prenom = choix(sexe === 'F' ? PRENOMS_F : PRENOMS_H), nom = choix(NOMS);
  return { prenom, nom, sexe, age, appel: (sexe === 'F' ? 'Mme ' : 'M. ') + nom };
}
const ilElle = (v) => v.sexe === 'F' ? 'elle' : 'il';
const IlElle = (v) => v.sexe === 'F' ? 'Elle' : 'Il';
const homFem = (v, h, f) => v.sexe === 'F' ? f : h;

// Poids des grandes catégories (adaptés pour le jeu ; en réalité le secours à personne fait ~87 % des sorties)
const CATEGORIES = {
  sav: { nom: 'Secours à victime', poids: 46 },
  aide: { nom: 'Aide à personne', poids: 8 },
  avp: { nom: 'Accident de circulation', poids: 14 },
  feu: { nom: 'Incendie', poids: 17 },
  od: { nom: 'Opérations diverses', poids: 10 },
  tech: { nom: 'Risques technologiques', poids: 5 },
};

const SCENARIOS = [
  // ================= SECOURS À VICTIME (le joueur est équipier du VSAV 1) =================
  {
    id: 'hypoglycemie', cat: 'sav', poids: 10, moteur: 'sap', lieu: 'domicile', secteur: 'joue', depart: { VSAV: 1 }, joueur: 'VSAV',
    creer() {
      const v = personne(choix(['H', 'F']), entier(55, 82));
      const t = personne(v.sexe === 'F' ? 'H' : 'F', v.age + entier(-4, 3));
      return {
        motif: 'Malaise à domicile', variante: 'diabétique',
        rens: `${homFem(v, 'Homme', 'Femme')} ${v.age} ans, diabétique, « ne répond plus normalement » selon son conjoint.`,
        arrivee: `${t.prenom} ${t.nom} vous ouvre, inquiet${t.sexe === 'F' ? 'e' : ''}. ${v.appel} est ${homFem(v, 'assis', 'assise')} dans le salon, en sueur, le regard vague.`,
        temoin: { nom: `${t.prenom} (conjoint${t.sexe === 'F' ? 'e' : ''})`, phrase: `« ${IlElle(v)} a fait son insuline ce matin mais n’a presque rien mangé à midi… »` },
        victime: {
          ...v, problemes: ['hypoglycemie'],
          conscience: 'Confus, répond lentement mais avale bien', ventilation: 'Normale, 18/min', circulation: 'Pouls rapide, sueurs froides', hemorragie: 'Aucune',
          constantes: { fc: entier(100, 118), ta: '13/8', spo2: 97, fr: 18, glyc: (entier(32, 48) / 100).toFixed(2).replace('.', ','), temp: '36,3' },
          circonstances: 'Diabétique insulino-dépendant, repas sauté. Pas de chute.', antecedents: 'Diabète de type 1, hypertension',
        },
        regulation: { decision: 'lsp', exige: ['resucrage'], texte: 'Glycémie remontée à 1,10 g/L après resucrage : laissez sur place avec le conjoint, qu’il prenne une collation et rappelle son médecin traitant.' },
      };
    },
  },
  {
    id: 'douleur_thoracique', cat: 'sav', poids: 7, moteur: 'sap', lieu: 'domicile', secteur: 'joue', depart: { VSAV: 1 }, joueur: 'VSAV',
    creer() {
      const v = personne(choix(['H', 'H', 'F']), entier(48, 74));
      return {
        motif: 'Douleur thoracique', variante: 'suspicion d’infarctus',
        rens: `${homFem(v, 'Homme', 'Femme')} ${v.age} ans, douleur dans la poitrine depuis 30 minutes, irradiant dans le bras gauche.`,
        arrivee: `${v.appel} est ${homFem(v, 'assis', 'assise')} sur le bord du canapé, pâle, la main sur la poitrine.`,
        temoin: { nom: v.prenom, phrase: `« Ça serre… comme un étau. Ça a commencé en montant les courses. »` },
        victime: {
          ...v, problemes: ['douleur_thoracique'],
          conscience: 'Consciente, angoissée', ventilation: 'Rapide, 24/min', circulation: 'Pouls irrégulier, sueurs', hemorragie: 'Aucune',
          constantes: { fc: entier(95, 115), ta: '16/9', spo2: entier(91, 93), fr: 24, glyc: '1,05', temp: '36,8' },
          circonstances: 'Douleur constrictive à l’effort, ne cède pas au repos. Fumeur.', antecedents: 'Cholestérol, tabac 1 paquet par jour',
        },
        regulation: { decision: 'smur', hopital: 'trousseau', exige: ['o2', 'position'], texte: 'Je vous engage le SMUR de Trousseau, ne mobilisez pas la victime. Transport médicalisé vers la cardiologie de Trousseau.' },
      };
    },
  },
  {
    id: 'chute_fracture', cat: 'sav', poids: 10, moteur: 'sap', lieu: 'domicile', secteur: 'joue', depart: { VSAV: 1 }, joueur: 'VSAV',
    creer() {
      const v = personne(choix(['F', 'F', 'H']), entier(76, 94));
      const auSol = hasard() < 0.4;
      return {
        motif: 'Chute de personne âgée', variante: auSol ? 'au sol depuis plusieurs heures' : 'douleur de hanche',
        rens: `${homFem(v, 'Homme', 'Femme')} ${v.age} ans, chute ${auSol ? 'pendant la nuit, retrouvé' + (v.sexe === 'F' ? 'e' : '') + ' au sol par l’aide à domicile' : 'dans la salle de bains, ne peut pas se relever'}.`,
        arrivee: `${v.appel} est ${homFem(v, 'allongé', 'allongée')} au sol entre le lit et la commode. La jambe droite est raccourcie et tournée vers l’extérieur.`,
        temoin: { nom: auSol ? 'L’aide à domicile' : v.prenom, phrase: auSol ? `« Je l’ai trouvé${v.sexe === 'F' ? 'e' : ''} comme ça en arrivant à 8 h, ${ilElle(v)} avait froid. »` : '« J’ai glissé en sortant de la douche, j’ai très mal à la hanche. »' },
        victime: {
          ...v, problemes: auSol ? ['fracture', 'hypothermie'] : ['fracture'],
          conscience: 'Consciente, orientée', ventilation: 'Normale', circulation: 'Pouls régulier', hemorragie: 'Aucune',
          constantes: { fc: entier(80, 96), ta: '14/8', spo2: 95, fr: 18, glyc: '1,12', temp: auSol ? '35,1' : '36,6' },
          circonstances: 'Chute mécanique, pas de perte de connaissance. Douleur 8/10 à la hanche droite.', antecedents: 'Ostéoporose, anticoagulants',
        },
        regulation: { decision: 'transport', hopital: 'trousseau', exige: ['immobilisation'], texte: 'Suspicion de fracture du col du fémur : transport vers les urgences de Trousseau, en position d’immobilisation.' },
      };
    },
  },
  {
    id: 'ivresse', cat: 'sav', poids: 6, nuit: 2.5, moteur: 'sap', lieu: 'voie', secteur: 'tout', depart: { VSAV: 1 }, joueur: 'VSAV',
    creer() {
      const v = personne('H', entier(19, 45));
      return {
        motif: 'Malaise sur la voie publique', variante: 'ivresse',
        rens: `Homme d’une trentaine d’années allongé sur le trottoir, signalé par un passant. Odeur d’alcool.`,
        arrivee: `Un homme est allongé contre un abribus, une petite plaie au cuir chevelu. Il marmonne. Un passant attend à côté.`,
        temoin: { nom: 'Le passant', phrase: '« Il est tombé tout seul en sortant du bar, il s’est cogné la tête contre le poteau. »' },
        victime: {
          ...v, problemes: ['plaie_simple', 'hypothermie'],
          conscience: 'Somnolent, répond aux ordres simples', ventilation: 'Normale', circulation: 'Pouls normal', hemorragie: 'Petite plaie au cuir chevelu, saigne peu',
          constantes: { fc: 88, ta: '12/7', spo2: 97, fr: 16, glyc: '0,98', temp: '35,8' },
          circonstances: 'Alcoolisation, chute de sa hauteur avec choc à la tête.', antecedents: 'Inconnus',
        },
        regulation: { decision: 'transport', hopital: 'bretonneau', exige: ['pansement'], texte: 'Traumatisme crânien chez une personne alcoolisée : on ne le laisse pas, transport vers les urgences de Bretonneau.' },
      };
    },
  },
  {
    id: 'epilepsie', cat: 'sav', poids: 4, moteur: 'sap', lieu: 'voie', secteur: 'tout', depart: { VSAV: 1 }, joueur: 'VSAV',
    creer() {
      const v = personne(choix(['H', 'F']), entier(16, 40));
      return {
        motif: 'Malaise sur la voie publique', variante: 'convulsions',
        rens: `${homFem(v, 'Jeune homme', 'Jeune femme')} qui a convulsé devant une boulangerie, ne répond plus.`,
        arrivee: `${homFem(v, 'Un jeune homme', 'Une jeune femme')} est au sol sur le dos, les yeux fermés. La crise est terminée, la respiration est bruyante.`,
        temoin: { nom: 'La boulangère', phrase: '« Il a tremblé de partout pendant une minute, on lui a mis un manteau sous la tête. »' },
        victime: {
          ...v, problemes: ['inconscient'],
          conscience: 'Inconsciente, ne répond pas', ventilation: 'Respire, bruyante (ronflement)', circulation: 'Pouls rapide', hemorragie: 'Morsure de langue',
          constantes: { fc: 110, ta: '13/7', spo2: 93, fr: 20, glyc: '1,20', temp: '37,1' },
          circonstances: 'Crise convulsive généralisée d’une minute environ.', antecedents: 'Épilepsie connue (carte dans le portefeuille)',
        },
        regulation: { decision: 'transport', hopital: 'bretonneau', exige: ['pls'], texte: 'Crise d’épilepsie connue, reprise de conscience progressive : transport vers Bretonneau, surveillance en PLS.' },
      };
    },
  },
  {
    id: 'asthme', cat: 'sav', poids: 7, moteur: 'sap', lieu: 'domicile', secteur: 'joue', depart: { VSAV: 1 }, joueur: 'VSAV',
    creer() {
      const v = personne(choix(['H', 'F']), entier(17, 58));
      return {
        motif: 'Détresse respiratoire', variante: 'crise d’asthme',
        rens: `${homFem(v, 'Homme', 'Femme')} ${v.age} ans, n’arrive plus à respirer, asthmatique connu${v.sexe === 'F' ? 'e' : ''}.`,
        arrivee: `${v.appel} est penché${v.sexe === 'F' ? 'e' : ''} en avant, les mains sur les genoux. On entend un sifflement à chaque expiration.`,
        temoin: { nom: v.prenom, phrase: '« J’ai… pris… ma Ventoline… trois fois… ça passe pas. »' },
        victime: {
          ...v, problemes: ['detresse_resp'],
          conscience: 'Consciente, ne peut dire que quelques mots', ventilation: 'Difficile, 32/min, sifflements', circulation: 'Pouls rapide', hemorragie: 'Aucune',
          constantes: { fc: 124, ta: '14/8', spo2: entier(86, 89), fr: 32, glyc: '1,10', temp: '37,0' },
          circonstances: 'Crise depuis une heure, inhalateur inefficace. Chat chez la voisine hier.', antecedents: 'Asthme depuis l’enfance',
        },
        regulation: { decision: 'transport', hopital: 'trousseau', exige: ['o2', 'position'], texte: 'Crise d’asthme sévère : poursuivez l’oxygène en position demi-assise, transport vers Trousseau. Rappelez si ça s’aggrave.' },
      };
    },
  },
  {
    id: 'rixe', cat: 'sav', poids: 5, nuit: 2, moteur: 'sap', lieu: 'voie', secteur: 'tout', depart: { VSAV: 1 }, joueur: 'VSAV', police: true,
    creer() {
      const v = personne('H', entier(18, 35));
      return {
        motif: 'Plaie, rixe', variante: 'arme blanche',
        rens: `Homme blessé au bras après une bagarre, saigne beaucoup. Police prévenue.`,
        arrivee: `Une patrouille de police est déjà là. Un homme est assis par terre, le bras gauche couvert de sang, une flaque se forme.`,
        temoin: { nom: 'Un policier', phrase: '« L’agresseur est parti, la zone est sûre. Il a pris un coup de cutter à l’avant-bras. »' },
        victime: {
          ...v, problemes: ['hemorragie'],
          conscience: 'Conscient, agité', ventilation: 'Rapide', circulation: 'Pouls rapide et filant, pâle', hemorragie: 'Hémorragie abondante à l’avant-bras gauche !',
          constantes: { fc: 128, ta: '10/6', spo2: 96, fr: 22, glyc: '1,00', temp: '36,4' },
          circonstances: 'Agression, plaie par cutter à l’avant-bras.', antecedents: 'Aucun',
        },
        regulation: { decision: 'transport', hopital: 'trousseau', exige: ['compression'], texte: 'Plaie hémorragique contrôlée : transport vers Trousseau, surveillez le pansement compressif.' },
      };
    },
  },
  {
    id: 'acr', cat: 'sav', poids: 3, moteur: 'sap', lieu: 'domicile', secteur: 'joue', depart: { VSAV: 1, FPT: 1 }, joueur: 'VSAV', smur: true,
    creer() {
      const v = personne(choix(['H', 'H', 'F']), entier(58, 80));
      return {
        motif: 'Arrêt cardio-respiratoire', variante: 'RCP en cours par la famille',
        rens: `${homFem(v, 'Homme', 'Femme')} ${v.age} ans, s’est effondré${v.sexe === 'F' ? 'e' : ''} dans la cuisine, ne respire plus. Massage cardiaque guidé par téléphone. SMUR engagé.`,
        arrivee: `Le fils fait un massage cardiaque maladroit sur le carrelage de la cuisine. ${v.appel} est gris${v.sexe === 'F' ? 'e' : ''}, immobile.`,
        temoin: { nom: 'Le fils', phrase: '« Il s’est effondré d’un coup ! Je masse depuis cinq minutes, aidez-moi ! »' },
        victime: {
          ...v, problemes: ['acr'], stab: 55,
          conscience: 'Inconscient', ventilation: 'Absente', circulation: 'Pas de pouls', hemorragie: 'Aucune',
          constantes: { fc: 0, ta: 'imprenable', spo2: '–', fr: 0, glyc: '1,40', temp: '36,2' },
          circonstances: 'Effondrement brutal devant témoin, massage par le fils depuis 5 minutes.', antecedents: 'Infarctus il y a 4 ans',
        },
        regulation: { decision: 'smur', hopital: 'trousseau', exige: ['rcp', 'dsa'], texte: 'Le SMUR arrive, poursuivez la réanimation jusqu’à son arrivée. Le médecin prendra la décision de transport.' },
      };
    },
  },
  {
    id: 'intox_co', cat: 'sav', poids: 3, hiver: 3, moteur: 'sap', lieu: 'maison', secteur: 'joue', depart: { VSAV: 1, FPT: 1 }, joueur: 'VSAV', co: true,
    creer() {
      const v = personne(choix(['H', 'F']), entier(30, 70));
      return {
        motif: 'Intoxication', variante: 'monoxyde de carbone',
        rens: `${homFem(v, 'Homme', 'Femme')} ${v.age} ans, maux de tête et vomissements, chaudière ancienne. Toute la famille a mal à la tête.`,
        arrivee: `La maison est fermée, il fait très chaud. ${v.appel} est ${homFem(v, 'assis', 'assise')} dans la cuisine, nauséeu${v.sexe === 'F' ? 'se' : 'x'}. Le détecteur CO de votre sac se met à sonner.`,
        temoin: { nom: 'Le conjoint', phrase: '« On a tous mal au crâne depuis ce matin, on a mis la chaudière à fond avec le froid. »' },
        victime: {
          ...v, problemes: ['intox_co'],
          conscience: 'Consciente, ralentie', ventilation: 'Normale', circulation: 'Pouls rapide', hemorragie: 'Aucune',
          constantes: { fc: 104, ta: '13/8', spo2: '98 (faussement normale avec le CO)', fr: 20, glyc: '1,02', temp: '36,9' },
          circonstances: 'Chaudière au gaz ancienne, pièce mal ventilée, plusieurs personnes atteintes.', antecedents: 'Aucun',
        },
        regulation: { decision: 'transport', hopital: 'trousseau', exige: ['evacuer', 'o2'], texte: 'Intoxication au CO : oxygène au masque à haute concentration et transport vers Trousseau. Le FPT contrôle l’atmosphère de la maison.' },
      };
    },
  },
  {
    id: 'enfant_velo', cat: 'sav', poids: 4, jour: true, moteur: 'sap', lieu: 'voie', secteur: 'joue', depart: { VSAV: 1 }, joueur: 'VSAV',
    creer() {
      const v = personne(choix(['H', 'F']), entier(6, 12));
      return {
        motif: 'Accident de sport', variante: 'enfant tombé à vélo',
        rens: `${homFem(v, 'Garçon', 'Fille')} de ${v.age} ans tombé${v.sexe === 'F' ? 'e' : ''} de vélo, douleur au poignet. Avec sa mère.`,
        arrivee: `${v.prenom}, ${v.age} ans, pleure assis${v.sexe === 'F' ? 'e' : ''} sur le trottoir en tenant son poignet déformé. Sa mère est à côté, le casque à la main.`,
        temoin: { nom: 'La mère', phrase: '« Il a raté le trottoir et il est tombé la main en avant. Il avait son casque. »' },
        victime: {
          ...v, problemes: ['fracture', 'douleur'],
          conscience: 'Conscient, pleure', ventilation: 'Normale', circulation: 'Pouls normal, doigts bien colorés', hemorragie: 'Écorchure au genou',
          constantes: { fc: 105, ta: '11/6', spo2: 99, fr: 20, glyc: '–', temp: '37,0' },
          circonstances: 'Chute à vélo, réception sur la main, casque porté, pas de choc à la tête.', antecedents: 'Aucun, vaccins à jour',
        },
        regulation: { decision: 'transport', hopital: 'clocheville', exige: ['immobilisation'], texte: 'Fracture probable du poignet chez l’enfant : transport vers les urgences pédiatriques de Clocheville avec sa mère.' },
      };
    },
  },

  // ================= AIDE À PERSONNE =================
  {
    id: 'relevage', cat: 'aide', poids: 6, moteur: 'sap', lieu: 'domicile', secteur: 'joue', depart: { VSAV: 1 }, joueur: 'VSAV', relevage: true,
    creer() {
      const v = personne(choix(['F', 'H']), entier(80, 95));
      return {
        motif: 'Relevage', variante: 'chute du lit sans blessure apparente',
        rens: `${homFem(v, 'Homme', 'Femme')} ${v.age} ans tombé${v.sexe === 'F' ? 'e' : ''} du lit, ne peut pas se relever seul${v.sexe === 'F' ? 'e' : ''}. Téléalarme.`,
        arrivee: `${v.appel} est assis${v.sexe === 'F' ? 'e' : ''} par terre au pied du lit, souriant${v.sexe === 'F' ? 'e' : ''}, un peu gêné${v.sexe === 'F' ? 'e' : ''} de vous déranger.`,
        temoin: { nom: v.prenom, phrase: '« Je me suis laissé glisser en voulant aller aux toilettes, je n’ai mal nulle part, je n’ai juste plus de force. »' },
        victime: {
          ...v, problemes: [],
          conscience: 'Conscient, bien orienté', ventilation: 'Normale', circulation: 'Pouls régulier', hemorragie: 'Aucune',
          constantes: { fc: 76, ta: '13/7', spo2: 96, fr: 16, glyc: '1,15', temp: '36,7' },
          circonstances: 'Glissade lente, pas de choc, pas de malaise, au sol depuis 20 minutes.', antecedents: 'Arthrose, vit seul avec téléalarme',
        },
        regulation: { decision: 'lsp', exige: ['relever'], texte: 'Pas de signe de gravité après relevage : laissez sur place, nous prévenons sa fille et le médecin traitant.' },
      };
    },
  },
  {
    id: 'porte', cat: 'aide', poids: 4, moteur: 'sap', lieu: 'appartement', secteur: 'joue', depart: { VSAV: 1, FPT: 1 }, joueur: 'VSAV', porte: true, police: true,
    creer() {
      const v = personne(choix(['F', 'H']), entier(75, 92));
      return {
        motif: 'Personne ne répondant pas aux appels', variante: 'voisine inquiète',
        rens: `${homFem(v, 'Homme', 'Femme')} ${v.age} ans qui ne répond plus, volets fermés depuis deux jours. Appel de la voisine. Police engagée.`,
        arrivee: `Le palier du ${v.age % 4 + 1}e étage. La porte est fermée à clé, la télévision est allumée. La voisine se tord les mains.`,
        temoin: { nom: 'La voisine', phrase: '« D’habitude on se voit tous les matins pour le pain… Je l’entends gémir un peu, je crois. »' },
        victime: {
          ...v, problemes: ['hypothermie', 'deshydratation'],
          conscience: 'Consciente, très fatiguée', ventilation: 'Normale', circulation: 'Pouls rapide, peau sèche', hemorragie: 'Aucune',
          constantes: { fc: 102, ta: '10/6', spo2: 95, fr: 18, glyc: '0,90', temp: '35,4' },
          circonstances: 'Chute dans le couloir il y a deux jours, n’a ni bu ni mangé.', antecedents: 'Insuffisance cardiaque',
        },
        regulation: { decision: 'transport', hopital: 'trousseau', exige: ['couverture'], texte: 'Personne restée au sol deux jours : risque de déshydratation et de lésions musculaires, transport vers Trousseau.' },
      };
    },
  },

  // ================= ACCIDENTS DE CIRCULATION (le joueur est équipier BAL du FPT) =================
  {
    id: 'vl_arbre', cat: 'avp', poids: 6, nuit: 1.3, moteur: 'sap', mode: 'avp', lieu: 'route', secteur: 'sud', depart: { FPT: 1, VSAV: 1 }, joueur: 'FPT',
    creer() {
      const v = personne(choix(['H', 'F']), entier(19, 60));
      return {
        motif: 'Accident de circulation : VL seul', variante: 'contre un arbre',
        rens: `Voiture contre un arbre, une personne à bord, consciente selon l’appelant. Fumée sous le capot.`,
        arrivee: `Une citadine est encastrée dans un platane, l’avant écrasé. De la vapeur sort du capot. ${homFem(v, 'Le conducteur', 'La conductrice')} est encore au volant, ceinture attachée.`,
        temoin: { nom: 'Un automobiliste', phrase: '« Elle a fait un écart pour éviter un chat, je crois, et paf, l’arbre. »' },
        victime: {
          ...v, problemes: ['rachis', 'douleur'],
          conscience: 'Conscient, se plaint de la nuque', ventilation: 'Normale', circulation: 'Pouls rapide', hemorragie: 'Aucune',
          constantes: { fc: 98, ta: '13/8', spo2: 97, fr: 18, glyc: '1,10', temp: '36,6' },
          circonstances: 'Choc frontal à 50 km/h environ, ceinture portée, airbag déclenché.', antecedents: 'Aucun',
        },
        regulation: { decision: 'transport', hopital: 'trousseau', exige: ['maintien_tete'], texte: 'Cinétique importante, douleur cervicale : transport vers Trousseau sous immobilisation complète.' },
      };
    },
  },
  {
    id: 'deux_roues', cat: 'avp', poids: 4, ete: 1.4, moteur: 'sap', mode: 'avp', lieu: 'route', secteur: 'tout', depart: { FPT: 1, VSAV: 1 }, joueur: 'FPT',
    creer() {
      const v = personne('H', entier(17, 50));
      return {
        motif: 'Accident de deux-roues', variante: 'motard au sol',
        rens: `Moto contre voiture à un carrefour, motard au sol, casque sur la tête.`,
        arrivee: `Une moto est couchée au milieu du carrefour. Le motard est allongé sur le dos, casque intégral. La conductrice de la voiture est choquée mais indemne.`,
        temoin: { nom: 'La conductrice', phrase: '« Je ne l’ai pas vu arriver, je tournais à gauche… il va bien ? »' },
        victime: {
          ...v, problemes: ['rachis', 'fracture', 'hemorragie'],
          conscience: 'Conscient, gémit', ventilation: 'Normale', circulation: 'Pouls rapide', hemorragie: 'Saignement important à la jambe (fracture ouverte ?)',
          constantes: { fc: 118, ta: '11/7', spo2: 96, fr: 22, glyc: '1,00', temp: '36,5' },
          circonstances: 'Choc latéral à 40 km/h, projeté sur 5 m, casque et blouson portés.', antecedents: 'Aucun',
        },
        regulation: { decision: 'smur', hopital: 'trousseau', exige: ['compression', 'maintien_tete'], texte: 'Polytraumatisé avec hémorragie : je vous engage le SMUR. Ne retirez pas le casque sans le médecin, transport vers le déchocage de Trousseau.' },
      };
    },
  },
  {
    id: 'incarceration', cat: 'avp', poids: 3, moteur: 'sap', mode: 'avp', lieu: 'route', secteur: 'sud', depart: { FPT: 1, VSAV: 1, VSR: 1 }, joueur: 'FPT', incarceree: true,
    creer() {
      const v = personne(choix(['H', 'F']), entier(22, 70));
      return {
        motif: 'Accident VL contre VL', variante: 'personne incarcérée',
        rens: `Deux voitures en choc frontal, une personne coincée dans son véhicule. VSR engagé.`,
        arrivee: `Deux voitures face à face. Dans la grise, ${homFem(v, 'un homme', 'une femme')} est bloqué${v.sexe === 'F' ? 'e' : ''} par le tableau de bord, la portière enfoncée. L’autre conducteur est debout, sonné.`,
        temoin: { nom: 'L’autre conducteur', phrase: '« Il a mordu la ligne dans le virage… Je n’ai rien, mais lui ne peut pas sortir ! »' },
        victime: {
          ...v, problemes: ['rachis', 'fracture'],
          conscience: 'Consciente, angoissée', ventilation: 'Normale', circulation: 'Pouls rapide', hemorragie: 'Aucune visible',
          constantes: { fc: 112, ta: '12/8', spo2: 95, fr: 22, glyc: '1,10', temp: '36,4' },
          circonstances: 'Choc frontal, jambes coincées sous le tableau de bord.', antecedents: 'Aucun',
        },
        regulation: { decision: 'transport', hopital: 'trousseau', exige: ['maintien_tete', 'desincarceration'], texte: 'Après désincarcération : transport vers Trousseau sur matelas immobilisateur.' },
      };
    },
  },
  {
    id: 'carambolage', cat: 'avp', poids: 2, nuit: 1.3, hiver: 1.5, moteur: 'sap', mode: 'avp', lieu: 'route', secteur: 'tout', depart: { FPT: 1, VSAV: 1 }, joueur: 'FPT',
    creer() {
      const v = personne(choix(['H', 'F']), entier(25, 65));
      return {
        motif: 'Accident : trois véhicules', variante: 'plusieurs victimes',
        rens: `Carambolage de trois voitures, plusieurs blessés selon les appelants. Nombre exact de victimes inconnu.`,
        arrivee: `Trois voitures encastrées les unes dans les autres. ${homFem(v, 'Le conducteur', 'La conductrice')} de la première est encore au volant et se plaint du dos. D’autres personnes sont autour des véhicules.`,
        temoin: { nom: 'Un témoin', phrase: '« La première a freiné d’un coup, les deux autres n’ont pas pu s’arrêter. »' },
        victime: {
          ...v, problemes: ['rachis', 'douleur'],
          conscience: 'Consciente, angoissée', ventilation: 'Normale', circulation: 'Pouls rapide', hemorragie: 'Aucune',
          constantes: { fc: 104, ta: '13/8', spo2: 97, fr: 20, glyc: '1,05', temp: '36,6' },
          circonstances: 'Choc arrière à 50 km/h, ceinture portée.', antecedents: 'Aucun',
        },
        regulation: { decision: 'transport', hopital: 'trousseau', exige: ['maintien_tete'], texte: 'Pour votre victime : transport vers Trousseau sous immobilisation. Faites-moi remonter le triage des autres victimes.' },
      };
    },
  },
  {
    id: 'pieton', cat: 'avp', poids: 3, moteur: 'sap', mode: 'avp', lieu: 'voie', secteur: 'tout', depart: { FPT: 1, VSAV: 1 }, joueur: 'FPT',
    creer() {
      const v = personne(choix(['H', 'F']), entier(65, 85));
      return {
        motif: 'Piéton renversé', variante: 'passage piéton',
        rens: `Piéton renversé par une voiture sur un passage piéton, au sol, conscient.`,
        arrivee: `${homFem(v, 'Un homme âgé', 'Une femme âgée')} est au sol sur le passage piéton, sa canne à côté. La voiture est arrêtée un peu plus loin, feux de détresse allumés.`,
        temoin: { nom: 'Le conducteur', phrase: '« Le soleil m’a ébloui, je roulais doucement, je vous jure. »' },
        victime: {
          ...v, problemes: ['fracture', 'rachis'],
          conscience: 'Conscient, confus sur l’heure', ventilation: 'Normale', circulation: 'Pouls régulier', hemorragie: 'Écorchures au visage',
          constantes: { fc: 92, ta: '15/9', spo2: 95, fr: 18, glyc: '1,20', temp: '36,4' },
          circonstances: 'Choc à 20-30 km/h, tête contre le capot puis le sol.', antecedents: 'Anticoagulants',
        },
        regulation: { decision: 'transport', hopital: 'trousseau', exige: ['maintien_tete', 'immobilisation'], texte: 'Piéton âgé sous anticoagulants avec choc à la tête : transport vers Trousseau, scanner à prévoir.' },
      };
    },
  },

  // ================= INCENDIES (le joueur est équipier BAL du FPT) =================
  {
    id: 'feu_appartement', cat: 'feu', poids: 6, moteur: 'feu', lieu: 'appartement', secteur: 'sud', depart: { FPT: 2, EPA: 1, VSAV: 1, VLCG: 1 }, joueur: 'FPT',
    creer() {
      const etage = entier(1, 4);
      const victime = hasard() < 0.6;
      return {
        motif: 'Feu d’appartement', variante: victime ? 'personne bloquée' : 'appartement vide ?',
        rens: `Fumée sortant d’une fenêtre au ${etage}e étage. ${victime ? 'Une personne âgée vivrait seule dans l’appartement.' : 'Occupants inconnus.'}`,
        arrivee: `Une fumée noire et épaisse sort de la fenêtre du ${etage}e étage. Des habitants sont sortis en pyjama dans la rue, la cage d’escalier commence à s’enfumer.`,
        temoin: { nom: 'Un voisin', phrase: victime ? '« Mme Perrin habite là, elle ne sort jamais, elle ne peut pas descendre seule ! »' : '« Je crois qu’ils sont partis en vacances… mais je ne suis pas sûr. »' },
        feu: { pieces: ['Cuisine', 'Séjour', 'Couloir', 'Chambre'], depart: [65, 15, 0, 0], victimes: victime ? [{ nom: 'Mme Perrin', piece: 3 }] : [], immeuble: true, gaz: true, etage },
      };
    },
  },
  {
    id: 'feu_maison', cat: 'feu', poids: 6, hiver: 1.5, moteur: 'feu', lieu: 'maison', secteur: 'joue', depart: { FPT: 2, VSAV: 1, VLCG: 1 }, joueur: 'FPT',
    creer() {
      const origine = choix(['cuisine', 'cheminée', 'garage']);
      const victime = hasard() < 0.35;
      return {
        motif: 'Feu d’habitation individuelle', variante: 'départ ' + (origine === 'cuisine' ? 'de cuisine' : origine === 'cheminée' ? 'de cheminée' : 'dans le garage'),
        rens: `Feu dans une maison, départ ${origine === 'garage' ? 'dans le garage' : origine === 'cheminée' ? 'de cheminée' : 'en cuisine'}. ${victime ? 'Un enfant serait encore à l’intérieur.' : 'Les occupants sont sortis.'}`,
        arrivee: `Des flammes lèchent ${origine === 'garage' ? 'la porte du garage' : 'la fenêtre de la cuisine'}. La famille est dans le jardin. ${victime ? 'La mère hurle que son fils est resté en haut.' : 'Tout le monde est là.'}`,
        temoin: { nom: 'La mère', phrase: victime ? '« Léo est dans sa chambre à l’étage, il dormait avec son casque sur les oreilles ! »' : '« On est tous sortis, mais le chat est encore dedans… »' },
        feu: { pieces: origine === 'garage' ? ['Garage', 'Cuisine', 'Séjour', 'Étage'] : ['Cuisine', 'Séjour', 'Entrée', 'Étage'], depart: [70, 10, 0, 0], victimes: victime ? [{ nom: 'Léo, 9 ans', piece: 3 }] : [], immeuble: false, gaz: true },
      };
    },
  },
  {
    id: 'feu_vehicule', cat: 'feu', poids: 5, nuit: 1.8, moteur: 'feu', lieu: 'voie', secteur: 'tout', depart: { FPT: 1 }, joueur: 'FPT',
    creer() {
      return {
        motif: 'Feu de véhicule', variante: 'voiture en stationnement',
        rens: `Voiture en feu sur un parking au pied des immeubles, proche d’autres véhicules.`,
        arrivee: `Une voiture brûle entièrement, les pneus éclatent. Une voiture garée à côté commence à chauffer. Des curieux filment de près.`,
        temoin: { nom: 'Un riverain', phrase: '« Ça a pris d’un coup, il y a eu une explosion, puis tout le reste. »' },
        feu: { pieces: ['Voiture en feu', 'Voiture voisine'], depart: [80, 5], victimes: [], vehicule: true },
      };
    },
  },
  {
    id: 'feu_poubelle', cat: 'feu', poids: 6, nuit: 2.5, moteur: 'feu', lieu: 'voie', secteur: 'tout', depart: { FPT: 1 }, joueur: 'FPT',
    creer() {
      return {
        motif: 'Feu de conteneurs', variante: 'poubelles contre une façade',
        rens: `Conteneurs à poubelles en feu contre la façade d’un immeuble.`,
        arrivee: `Deux conteneurs brûlent contre un mur, les flammes noircissent la façade et menacent une fenêtre du rez-de-chaussée.`,
        temoin: { nom: 'Une habitante', phrase: '« C’est la troisième fois ce mois-ci ! Ma fenêtre est juste au-dessus. »' },
        feu: { pieces: ['Conteneurs', 'Façade'], depart: [60, 5], victimes: [], poubelle: true },
      };
    },
  },

  // ================= OPÉRATIONS DIVERSES (le joueur est équipier du VTU) =================
  {
    id: 'guepes', cat: 'od', poids: 5, ete: 4, moteur: 'simple', lieu: 'maison', secteur: 'joue', depart: { VTU: 1 }, joueur: 'VTU',
    creer() {
      return {
        motif: 'Nid d’hyménoptères', variante: 'frelons asiatiques sous le toit',
        rens: `Nid de frelons sous l’avancée de toit, au-dessus de la terrasse. Enfants dans la maison.`,
        arrivee: `Un gros nid gris est accroché sous la toiture, à 4 m de haut. Des frelons tournent autour de la terrasse.`,
        temoin: { nom: 'Le propriétaire', phrase: '« Ma fille s’est fait piquer hier. On n’ose plus sortir. »' },
        etapes: [
          { id: 'tenue', label: 'Revêtir la tenue de protection (combinaison, voilette, gants)', cat: 'Sécurité', duree: 90, essentiel: true },
          { id: 'perimetre', label: 'Faire rentrer les occupants et fermer les fenêtres', cat: 'Sécurité', duree: 40, essentiel: true },
          { id: 'echelle', label: 'Installer l’échelle à coulisse', cat: 'Matériel', duree: 60, essentiel: true },
          { id: 'traiter', label: 'Traiter le nid (perche et insecticide)', cat: 'Action', duree: 120, essentiel: true, req: ['tenue', 'echelle'], refus: 'Pas sans ta tenue et sans l’échelle !' },
          { id: 'retirer', label: 'Décrocher et ensacher le nid', cat: 'Action', duree: 60, req: ['traiter'], refus: 'On traite d’abord, sinon c’est l’essaim sur nous.' },
          { id: 'conseils', label: 'Donner les consignes au propriétaire (attendre 24 h)', cat: 'Fin', duree: 30, essentiel: true },
          { id: 'eau', label: 'Arroser le nid à la lance', cat: 'Action', duree: 30, piege: 'Ça ne sert à rien et ça énerve l’essaim : les frelons attaquent !' },
        ],
      };
    },
  },
  {
    id: 'ascenseur', cat: 'od', poids: 4, moteur: 'simple', lieu: 'appartement', secteur: 'tout', depart: { VTU: 1 }, joueur: 'VTU',
    creer() {
      return {
        motif: 'Ascenseur bloqué', variante: 'entre deux étages',
        rens: `Deux personnes bloquées dans un ascenseur depuis 40 minutes, dont une femme enceinte. Ascensoriste injoignable.`,
        arrivee: `Le hall de l’immeuble. On entend frapper dans la cabine bloquée entre le 3e et le 4e étage.`,
        temoin: { nom: 'Le gardien', phrase: '« La machinerie est sur le toit, voilà la clé. L’ascensoriste ne répond pas. »' },
        etapes: [
          { id: 'contact', label: 'Établir le contact vocal et rassurer les personnes', cat: 'Victimes', duree: 30, essentiel: true },
          { id: 'localiser', label: 'Repérer la position de la cabine', cat: 'Reconnaissance', duree: 40, essentiel: true },
          { id: 'couper', label: 'Couper l’alimentation électrique en machinerie', cat: 'Sécurité', duree: 60, essentiel: true },
          { id: 'manoeuvre', label: 'Manœuvre manuelle : ramener la cabine au niveau', cat: 'Action', duree: 150, essentiel: true, req: ['couper', 'localiser'], refus: 'On ne touche pas au treuil sans couper le courant !' },
          { id: 'ouvrir', label: 'Ouvrir la porte palière avec la clé triangulaire', cat: 'Action', duree: 30, essentiel: true, req: ['manoeuvre'], refus: 'La cabine n’est pas au niveau, on ne peut pas ouvrir.' },
          { id: 'bilan', label: 'Faire un bilan rapide des personnes', cat: 'Victimes', duree: 60, essentiel: true, req: ['ouvrir'], refus: 'Elles sont encore dans la cabine.' },
          { id: 'condamner', label: 'Condamner l’appareil (affiche « hors service »)', cat: 'Fin', duree: 20, essentiel: true },
          { id: 'forcer', label: 'Forcer les portes au pied-de-biche tout de suite', cat: 'Action', duree: 30, piege: 'Dangereux : la cabine peut bouger si le courant n’est pas coupé, et on casse les portes.' },
        ],
      };
    },
  },
  {
    id: 'inondation', cat: 'od', poids: 5, moteur: 'simple', lieu: 'maison', secteur: 'joue', depart: { VTU: 1 }, joueur: 'VTU',
    creer() {
      return {
        motif: 'Épuisement', variante: 'sous-sol inondé après l’orage',
        rens: `Sous-sol inondé sur 40 cm après un orage, tableau électrique au sous-sol.`,
        arrivee: `L’eau boueuse recouvre les marches de la cave. Le congélateur flotte presque. La lumière du sous-sol est encore allumée.`,
        temoin: { nom: 'La propriétaire', phrase: '« J’ai voulu descendre récupérer les cartons mais mon mari m’a dit d’attendre. »' },
        etapes: [
          { id: 'couper', label: 'Couper l’électricité au disjoncteur général', cat: 'Sécurité', duree: 40, essentiel: true },
          { id: 'reco', label: 'Reconnaître le sous-sol (hauteur d’eau, origine)', cat: 'Reconnaissance', duree: 50, essentiel: true, req: ['couper'], refus: 'On ne descend pas dans l’eau tant que le courant n’est pas coupé !' },
          { id: 'pompe', label: 'Mettre en œuvre la motopompe d’épuisement', cat: 'Matériel', duree: 180, essentiel: true, req: ['reco'], refus: 'Fais d’abord la reconnaissance.' },
          { id: 'biens', label: 'Mettre les objets de valeur hors d’eau', cat: 'Action', duree: 90 },
          { id: 'aspirer', label: 'Finir à l’aspirateur à eau', cat: 'Action', duree: 120, req: ['pompe'], refus: 'Il reste trop d’eau pour l’aspirateur.' },
          { id: 'conseils', label: 'Conseils : électricien et assurance', cat: 'Fin', duree: 30, essentiel: true },
          { id: 'descendre', label: 'Descendre tout de suite récupérer les cartons', cat: 'Action', duree: 30, piege: 'Danger d’électrocution : le courant n’était pas coupé !', sauf: ['couper'] },
        ],
      };
    },
  },

  // ================= RISQUES TECHNOLOGIQUES (le joueur est équipier BAL du FPT) =================
  {
    id: 'gaz', cat: 'tech', poids: 5, hiver: 1.4, moteur: 'simple', lieu: 'appartement', secteur: 'tout', depart: { FPT: 1 }, joueur: 'FPT',
    creer() {
      return {
        motif: 'Odeur de gaz', variante: 'dans une cage d’escalier',
        rens: `Forte odeur de gaz dans la cage d’escalier d’un immeuble de quatre étages. GRDF prévenu.`,
        arrivee: `Dès la porte du hall, l’odeur de gaz est très forte. Des habitants descendent l’escalier, l’un d’eux tient une cigarette éteinte.`,
        temoin: { nom: 'Un habitant', phrase: '« Ça sent depuis une heure, ça vient du 2e je crois. Le monsieur est absent. »' },
        etapes: [
          { id: 'explo', label: 'Approche avec l’explosimètre (mesure de la LIE)', cat: 'Reconnaissance', duree: 60, essentiel: true, info: 'Mesure : 18 % de la LIE au 2e étage.' },
          { id: 'perimetre', label: 'Établir un périmètre de sécurité, éloigner les curieux', cat: 'Sécurité', duree: 60, essentiel: true },
          { id: 'flammes', label: 'Interdire flammes, cigarettes et téléphones près de la zone', cat: 'Sécurité', duree: 20, essentiel: true },
          { id: 'evacuer', label: 'Évacuer l’immeuble en frappant aux portes', cat: 'Victimes', duree: 150, essentiel: true },
          { id: 'couper', label: 'Couper le gaz au robinet de l’immeuble', cat: 'Action', duree: 40, essentiel: true },
          { id: 'ventiler', label: 'Ventiler la cage d’escalier (ouvrir en haut et en bas)', cat: 'Action', duree: 60, essentiel: true, req: ['couper'], refus: 'Coupe d’abord l’arrivée de gaz.' },
          { id: 'lance', label: 'Établir une lance en protection', cat: 'Sécurité', duree: 90 },
          { id: 'grdf', label: 'Accueillir GRDF et lui passer la main', cat: 'Fin', duree: 60, essentiel: true, req: ['couper'], refus: 'GRDF n’est pas encore arrivé, sécurise d’abord.' },
          { id: 'sonner', label: 'Sonner aux interphones pour prévenir les habitants', cat: 'Victimes', duree: 20, piege: 'Jamais de sonnette ni d’interrupteur dans une atmosphère explosive : une étincelle suffit !' },
          { id: 'lumiere', label: 'Allumer la minuterie de l’escalier pour y voir', cat: 'Reconnaissance', duree: 10, piege: 'Interrupteur = étincelle. Le chef t’arrête juste à temps.' },
        ],
      };
    },
  },
  // ================= NOUVELLES MISSIONS =================
  {
    id: 'avc', cat: 'sav', poids: 5, moteur: 'sap', lieu: 'domicile', secteur: 'joue', depart: { VSAV: 1 }, joueur: 'VSAV', transmissionRapide: 360,
    creer() {
      const v = personne(choix(['H', 'F']), entier(62, 84));
      return {
        motif: 'Malaise à domicile', variante: 'suspicion d’AVC',
        rens: `${homFem(v, 'Homme', 'Femme')} ${v.age} ans, n’arrive plus à parler correctement depuis 20 minutes, bouche de travers.`,
        arrivee: `${v.appel} est ${homFem(v, 'assis', 'assise')} à table, le bras droit pend le long du corps. La moitié du visage ne bouge plus.`,
        temoin: { nom: 'Le conjoint', phrase: '« Ça a commencé d’un coup pendant le café, à 14 h 10 précises, j’ai regardé l’horloge. »' },
        victime: {
          ...v, problemes: ['avc'],
          conscience: 'Consciente, parole confuse, ne trouve pas ses mots', ventilation: 'Normale', circulation: 'Pouls régulier', hemorragie: 'Aucune',
          constantes: { fc: 84, ta: '18/10', spo2: 96, fr: 16, glyc: '1,25', temp: '36,8' },
          circonstances: 'Paralysie du bras droit et bouche déviée, début brutal il y a 20 minutes, heure précise connue.', antecedents: 'Hypertension, fibrillation auriculaire',
        },
        regulation: { decision: 'transport', hopital: 'bretonneau', exige: [], texte: 'Alerte thrombolyse : transport immédiat vers l’unité neuro-vasculaire de Bretonneau, je préviens l’équipe. Chaque minute compte.' },
      };
    },
  },
  {
    id: 'brulure', cat: 'sav', poids: 3, moteur: 'sap', lieu: 'domicile', secteur: 'joue', depart: { VSAV: 1 }, joueur: 'VSAV',
    creer() {
      const v = personne(choix(['H', 'F']), entier(25, 60));
      return {
        motif: 'Brûlure', variante: 'huile bouillante en cuisine',
        rens: `${homFem(v, 'Homme', 'Femme')} ${v.age} ans brûlé${v.sexe === 'F' ? 'e' : ''} à l’avant-bras par une friteuse.`,
        arrivee: `${v.appel} tient son bras contre sa poitrine en grimaçant. La peau de l’avant-bras est rouge vif avec des cloques.`,
        temoin: { nom: v.prenom, phrase: '« La poêle a glissé… ça brûle, ça brûle ! »' },
        victime: {
          ...v, problemes: ['brulure'],
          conscience: 'Consciente, douloureuse', ventilation: 'Normale', circulation: 'Pouls rapide', hemorragie: 'Aucune',
          constantes: { fc: 110, ta: '14/8', spo2: 99, fr: 20, glyc: '1,00', temp: '36,9' },
          circonstances: 'Brûlure par huile chaude il y a 5 minutes, avant-bras gauche, cloques sur la largeur d’une main.', antecedents: 'Aucun',
        },
        regulation: { decision: 'transport', hopital: 'trousseau', exige: ['refroidir'], texte: 'Brûlure du deuxième degré étendue : poursuivez le refroidissement, transport vers Trousseau.' },
      };
    },
  },
  {
    id: 'accouchement', cat: 'sav', poids: 1.5, moteur: 'sap', lieu: 'appartement', secteur: 'joue', depart: { VSAV: 1 }, joueur: 'VSAV', smurRegul: true,
    creer() {
      const v = personne('F', entier(22, 38));
      return {
        motif: 'Accouchement inopiné', variante: 'à domicile',
        rens: `Femme de ${v.age} ans enceinte à terme, contractions toutes les deux minutes, la poche des eaux est rompue.`,
        arrivee: `${v.appel} est allongée sur le canapé, entre deux contractions. Son compagnon fait les cent pas, la valise de maternité à la main.`,
        temoin: { nom: 'Le compagnon', phrase: '« C’est le deuxième, le premier était allé très vite ! On n’a pas eu le temps de partir ! »' },
        victime: {
          ...v, problemes: ['accouchement'],
          conscience: 'Consciente, gère ses contractions', ventilation: 'Rapide pendant les contractions', circulation: 'Pouls normal', hemorragie: 'Perte de liquide clair',
          constantes: { fc: 98, ta: '12/7', spo2: 99, fr: 22, glyc: '1,00', temp: '37,2' },
          circonstances: 'Deuxième grossesse, terme dépassé de 2 jours, envie de pousser.', antecedents: 'Premier accouchement rapide',
        },
        regulation: { decision: 'smur', hopital: 'bretonneau', exige: ['accouchement'], texte: 'Naissance imminente : préparez le lot accouchement, je vous envoie le SMUR pédiatrique. Pensez à garder le bébé au chaud.' },
      };
    },
  },
  {
    id: 'noyade', cat: 'sav', poids: 1, ete: 6, moteur: 'sap', lieu: 'voie', secteur: 'tout', depart: { VSAV: 1, FPT: 1 }, joueur: 'VSAV', smur: true,
    creer() {
      const v = personne('H', entier(14, 30));
      return {
        motif: 'Noyade', variante: 'dans le Cher',
        rens: `Jeune homme sorti de l’eau par des promeneurs au bord du Cher, inconscient. SMUR engagé.`,
        arrivee: `Le jeune homme est allongé sur la berge, trempé, les lèvres bleues. Un promeneur lui tape sur les joues.`,
        temoin: { nom: 'Un promeneur', phrase: '« Il a voulu traverser à la nage, il a coulé d’un coup. On l’a sorti au bout d’une minute. »' },
        victime: {
          ...v, problemes: ['inconscient', 'hypothermie', 'detresse_resp'],
          conscience: 'Inconscient, réagit à la douleur', ventilation: 'Respire, encombré, 8/min', circulation: 'Pouls lent', hemorragie: 'Aucune',
          constantes: { fc: 52, ta: '10/6', spo2: 84, fr: 8, glyc: '0,95', temp: '34,6' },
          circonstances: 'Immersion d’environ une minute, eau à 16 °C.', antecedents: 'Inconnus',
        },
        regulation: { decision: 'smur', hopital: 'trousseau', exige: ['pls', 'o2', 'couverture'], texte: 'Le SMUR est en route : oxygène, PLS, réchauffez-le. Transport médicalisé vers Trousseau.' },
      };
    },
  },
  {
    id: 'malaise_stade', cat: 'sav', poids: 3, jour: true, moteur: 'sap', lieu: 'voie', secteur: 'joue', depart: { VSAV: 1 }, joueur: 'VSAV',
    creer() {
      const v = personne(choix(['H', 'F']), entier(16, 45));
      return {
        motif: 'Accident de sport', variante: 'blessure au genou au stade',
        rens: `Footballeur blessé au genou pendant un match, ne peut plus marcher.`,
        arrivee: `${homFem(v, 'Le joueur', 'La joueuse')} est ${homFem(v, 'assis', 'assise')} au bord du terrain, la jambe tendue, entouré${v.sexe === 'F' ? 'e' : ''} de coéquipiers.`,
        temoin: { nom: 'L’entraîneur', phrase: '« Il a pris un tacle, le genou a tourné, on a entendu craquer. »' },
        victime: {
          ...v, problemes: ['douleur', 'fracture'],
          conscience: 'Consciente', ventilation: 'Normale', circulation: 'Pouls normal', hemorragie: 'Aucune',
          constantes: { fc: 90, ta: '13/7', spo2: 99, fr: 18, glyc: '1,10', temp: '37,0' },
          circonstances: 'Torsion du genou lors d’un contact, craquement, gonflement rapide.', antecedents: 'Entorse du même genou l’an dernier',
        },
        regulation: { decision: 'transport', hopital: 'trousseau', exige: ['immobilisation'], texte: 'Traumatisme du genou : attelle et transport vers Trousseau.' },
      };
    },
  },
  {
    id: 'vl_toit', cat: 'avp', poids: 3, nuit: 1.3, moteur: 'sap', mode: 'avp', lieu: 'route', secteur: 'tout', depart: { FPT: 1, VSAV: 1 }, joueur: 'FPT',
    creer() {
      const v = personne(choix(['H', 'F']), entier(18, 30));
      return {
        motif: 'Accident de circulation : VL seul', variante: 'voiture sur le toit',
        rens: `Voiture retournée sur le toit dans un virage, le conducteur est sorti seul.`,
        arrivee: `Une voiture est sur le toit, les roues tournent encore. ${homFem(v, 'Un jeune homme', 'Une jeune femme')} est ${homFem(v, 'assis', 'assise')} sur le bas-côté, du sang sur le front.`,
        temoin: { nom: 'Une passante', phrase: '« Il roulait trop vite, il a fait trois tonneaux ! Il est sorti par la fenêtre. »' },
        victime: {
          ...v, problemes: ['rachis', 'plaie_simple'],
          conscience: 'Conscient, ne se souvient pas de l’accident', ventilation: 'Normale', circulation: 'Pouls rapide', hemorragie: 'Plaie du front qui saigne peu',
          constantes: { fc: 104, ta: '13/8', spo2: 98, fr: 18, glyc: '1,10', temp: '36,5' },
          circonstances: 'Tonneaux, sorti seul du véhicule, amnésie de l’accident.', antecedents: 'Aucun',
        },
        regulation: { decision: 'transport', hopital: 'trousseau', exige: ['maintien_tete'], texte: 'Cinétique violente avec amnésie : immobilisation complète et transport vers Trousseau, même s’il marche.' },
      };
    },
  },
  {
    id: 'feu_cheminee', cat: 'feu', poids: 3, hiver: 3, moteur: 'feu', lieu: 'maison', secteur: 'joue', depart: { FPT: 1 }, joueur: 'FPT',
    creer() {
      return {
        motif: 'Feu de cheminée', variante: 'conduit en feu',
        rens: `Feu de cheminée, flammes sortant du conduit sur le toit, propriétaires dans la maison.`,
        arrivee: `Des flammes et des étincelles jaillissent du haut de la cheminée. Le conduit ronfle. Les propriétaires sont dans le salon.`,
        temoin: { nom: 'La propriétaire', phrase: '« On n’a pas fait ramoner cette année… on a mis des cartons dans le poêle. »' },
        feu: { pieces: ['Conduit', 'Combles'], depart: [70, 0], victimes: [], immeuble: false, gaz: false },
      };
    },
  },
  {
    id: 'feu_vegetation', cat: 'feu', poids: 4, ete: 4, moteur: 'feu', lieu: 'maison', secteur: 'joue', depart: { FPT: 1, CCF: 1 }, joueur: 'FPT',
    creer() {
      return {
        motif: 'Feu d’espaces naturels', variante: 'haie et herbes sèches',
        rens: `Feu de haie qui se propage vers un abri de jardin, vent faible.`,
        arrivee: `Une haie de thuyas flambe d’un coup, l’herbe sèche brûle vers un abri de jardin en bois.`,
        temoin: { nom: 'Le voisin', phrase: '« Je brûlais des feuilles… c’est parti tout seul dans la haie. »' },
        feu: { pieces: ['Herbes', 'Haie', 'Abri de jardin'], depart: [60, 30, 0], victimes: [], poubelle: true },
      };
    },
  },
  {
    id: 'arbre_tombe', cat: 'od', poids: 3, hiver: 2, moteur: 'simple', lieu: 'route', secteur: 'tout', depart: { VTU: 1 }, joueur: 'VTU',
    creer() {
      return {
        motif: 'Arbre tombé', variante: 'en travers de la chaussée après un coup de vent',
        rens: `Arbre en travers de la route, pas de blessé, la circulation est bloquée.`,
        arrivee: `Un gros peuplier barre toute la largeur de la rue. Des branches touchent un câble électrique.`,
        temoin: { nom: 'Un automobiliste', phrase: '« Il est tombé juste devant moi, j’ai pilé ! »' },
        etapes: [
          { id: 'baliser', label: 'Baliser et fermer la rue', cat: 'Sécurité', duree: 60, essentiel: true },
          { id: 'cable', label: 'Signaler le câble au CTA (Enedis) et s’en éloigner', cat: 'Sécurité', duree: 30, essentiel: true },
          { id: 'epi', label: 'Mettre l’équipement de tronçonnage (pantalon, visière)', cat: 'Sécurité', duree: 60, essentiel: true },
          { id: 'tronconner', label: 'Tronçonner l’arbre en tronçons', cat: 'Action', duree: 240, essentiel: true, req: ['epi', 'cable'], refus: 'Équipe-toi, et on ne touche à rien tant que le câble n’est pas réglé.' },
          { id: 'degager', label: 'Dégager les tronçons sur le bas-côté', cat: 'Action', duree: 120, essentiel: true, req: ['tronconner'], refus: 'Il faut d’abord couper.' },
          { id: 'balayer', label: 'Balayer la chaussée', cat: 'Fin', duree: 60 },
          { id: 'tirer', label: 'Tirer l’arbre avec une corde tout de suite', cat: 'Action', duree: 30, piege: 'Le câble électrique est pris dans les branches : danger d’électrocution !' },
        ],
      };
    },
  },
  {
    id: 'animal', cat: 'od', poids: 3, moteur: 'simple', lieu: 'maison', secteur: 'joue', depart: { VTU: 1 }, joueur: 'VTU',
    creer() {
      return {
        motif: 'Animal en difficulté', variante: 'chien coincé dans une grille',
        rens: `Chien coincé la tête dans une grille de clôture, il hurle depuis une heure.`,
        arrivee: `Un gros labrador a la tête passée entre deux barreaux de portail et panique. Sa maîtresse pleure.`,
        temoin: { nom: 'La maîtresse', phrase: '« Il a voulu attraper un chat… il va s’étrangler ! »' },
        etapes: [
          { id: 'calmer', label: 'Calmer le chien (parler doucement, sa maîtresse à côté)', cat: 'Animal', duree: 60, essentiel: true },
          { id: 'museler', label: 'Lui mettre une muselière de fortune', cat: 'Sécurité', duree: 30, essentiel: true },
          { id: 'ecarter', label: 'Écarter les barreaux avec l’écarteur', cat: 'Action', duree: 120, essentiel: true, req: ['calmer', 'museler'], refus: 'Il va nous mordre, il faut d’abord le calmer et le museler.' },
          { id: 'verifier', label: 'Vérifier le cou du chien et conseiller un vétérinaire', cat: 'Fin', duree: 30, essentiel: true, req: ['ecarter'], refus: 'Il est toujours coincé.' },
          { id: 'tirer', label: 'Tirer le chien en arrière d’un coup', cat: 'Action', duree: 10, piege: 'Le chien hurle de douleur et vous mord la main !' },
        ],
      };
    },
  },
  {
    id: 'huile', cat: 'od', poids: 3, moteur: 'simple', lieu: 'route', secteur: 'tout', depart: { VTU: 1 }, joueur: 'VTU',
    creer() {
      return {
        motif: 'Nettoyage de chaussée', variante: 'fuite de gazole sur 200 m',
        rens: `Large trace de gazole sur la chaussée, deux scooters ont déjà glissé. Pas de blessé grave.`,
        arrivee: `Une traînée irisée s’étend sur toute la voie, ça sent le gazole. Un scooter est couché sur le trottoir.`,
        temoin: { nom: 'Le motard', phrase: '« J’ai glissé comme sur du verglas ! C’est un camion qui a perdu ça. »' },
        etapes: [
          { id: 'baliser', label: 'Baliser et ralentir la circulation', cat: 'Sécurité', duree: 60, essentiel: true },
          { id: 'egouts', label: 'Protéger les bouches d’égout', cat: 'Environnement', duree: 40, essentiel: true },
          { id: 'absorbant', label: 'Répandre l’absorbant sur toute la trace', cat: 'Action', duree: 180, essentiel: true, req: ['baliser'], refus: 'Pas sur une route ouverte à la circulation !' },
          { id: 'balayer', label: 'Balayer et ensacher l’absorbant', cat: 'Action', duree: 120, essentiel: true, req: ['absorbant'], refus: 'L’absorbant n’a pas encore été mis.' },
          { id: 'mairie', label: 'Demander à la mairie un panneau « chaussée glissante »', cat: 'Fin', duree: 20 },
          { id: 'eau', label: 'Diluer le gazole à grande eau', cat: 'Action', duree: 60, piege: 'Le gazole part à l’égout et dans le Cher : pollution !' },
        ],
      };
    },
  },
  {
    id: 'cles', cat: 'aide', poids: 3, moteur: 'simple', lieu: 'appartement', secteur: 'joue', depart: { VTU: 1 }, joueur: 'VTU',
    creer() {
      return {
        motif: 'Personne en difficulté', variante: 'enfant enfermé, plaques de cuisson allumées',
        rens: `Une mère est enfermée dehors, son bébé de 8 mois est seul dans l’appartement, une casserole sur le feu.`,
        arrivee: `Une jeune mère frappe à sa propre porte en pleurant. On entend le bébé pleurer derrière, et ça sent le brûlé.`,
        temoin: { nom: 'La mère', phrase: '« J’ai juste descendu la poubelle, la porte a claqué… le lait est sur le feu ! »' },
        etapes: [
          { id: 'rassurer', label: 'Rassurer la mère et vérifier l’état de la porte', cat: 'Reconnaissance', duree: 20, essentiel: true },
          { id: 'voisins', label: 'Chercher un accès par le balcon d’un voisin', cat: 'Reconnaissance', duree: 60 },
          { id: 'ouvrir', label: 'Ouvrir la porte (ouverture fine, sans casse)', cat: 'Action', duree: 120, essentiel: true, req: ['rassurer'], refus: 'Vérifie d’abord la porte.' },
          { id: 'feu', label: 'Couper la plaque et sortir la casserole', cat: 'Sécurité', duree: 20, essentiel: true, req: ['ouvrir'], refus: 'On n’est pas encore entrés.' },
          { id: 'bebe', label: 'Vérifier que le bébé va bien et le rendre à sa mère', cat: 'Victimes', duree: 40, essentiel: true, req: ['ouvrir'], refus: 'On n’est pas encore entrés.' },
          { id: 'aerer', label: 'Aérer l’appartement', cat: 'Fin', duree: 30, req: ['feu'], refus: 'Coupe d’abord la plaque.' },
          { id: 'defoncer', label: 'Enfoncer la porte d’un coup d’épaule', cat: 'Action', duree: 20, piege: 'La porte blindée ne bouge pas et vous vous faites mal à l’épaule. On perd du temps.' },
        ],
      };
    },
  },
  {
    id: 'detecteur_co', cat: 'tech', poids: 3, hiver: 2, moteur: 'simple', lieu: 'appartement', secteur: 'tout', depart: { FPT: 1 }, joueur: 'FPT',
    creer() {
      return {
        motif: 'Détecteur de CO déclenché', variante: 'levée de doute',
        rens: `Le détecteur de monoxyde de carbone sonne dans un appartement, les occupants vont bien.`,
        arrivee: `Une famille attend sur le palier, le détecteur bipe à l’intérieur. Il y a une chaudière à gaz dans la salle de bains.`,
        temoin: { nom: 'Le père', phrase: '« Il bipe depuis un quart d’heure, on est sortis tout de suite. »' },
        etapes: [
          { id: 'mesure', label: 'Entrer avec le détecteur CO de l’équipe', cat: 'Reconnaissance', duree: 40, essentiel: true, info: 'Mesure : 85 ppm près de la chaudière.' },
          { id: 'aerer', label: 'Ouvrir grand les fenêtres', cat: 'Action', duree: 30, essentiel: true },
          { id: 'chaudiere', label: 'Arrêter la chaudière et la condamner', cat: 'Action', duree: 40, essentiel: true, req: ['mesure'], refus: 'Mesure d’abord, on ne sait pas d’où ça vient.' },
          { id: 'bilan', label: 'Faire examiner la famille par le VSAV (maux de tête ?)', cat: 'Victimes', duree: 60, essentiel: true },
          { id: 'conseils', label: 'Conseils : faire réviser la chaudière avant de la rallumer', cat: 'Fin', duree: 30, essentiel: true },
          { id: 'piles', label: 'Retirer les piles du détecteur pour qu’il se taise', cat: 'Action', duree: 10, piege: 'Le chef est furieux : c’est le détecteur qui leur a sauvé la vie !' },
        ],
      };
    },
  },
];

// Tirage d'un scénario selon l'heure et la saison (modulateurs du référentiel)
function tirerScenario(heure, saison) {
  const nuit = heure < 7 * 60 || heure >= 21 * 60;
  const cat = tirer(Object.keys(CATEGORIES), (c) => CATEGORIES[c].poids);
  const liste = SCENARIOS.filter((s) => s.cat === cat);
  return tirer(liste, (s) => s.poids * (nuit ? (s.nuit || 1) : 1) * (nuit && s.jour ? 0.2 : 1) * (s[saison] || 1));
}
