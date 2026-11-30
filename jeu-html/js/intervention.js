'use strict';
// Le travail sur place. Trois "moteurs" :
//  - Secours : une victime avec des fonctions vitales qui évoluent (secours à personne, accidents)
//  - Feu : des pièces qui brûlent, la lance, l'ARI, les victimes à sauver
//  - Simple : une suite de gestes techniques avec leurs pièges (opérations diverses, gaz)
// Le temps est compté en secondes de jeu (1 s réelle = 10 s de jeu sur place).

const PROBLEMES = {
  hypoglycemie: { decline: 0.02, soins: ['resucrage'], nom: 'hypoglycémie' },
  douleur_thoracique: { decline: 0.03, soins: ['o2', 'position'], tous: true, nom: 'douleur thoracique' },
  fracture: { decline: 0, soins: ['immobilisation'], avantDeplacer: true, nom: 'fracture' },
  hypothermie: { decline: 0.006, soins: ['couverture'], nom: 'hypothermie' },
  plaie_simple: { decline: 0, soins: ['pansement'], nom: 'plaie' },
  inconscient: { decline: 0.08, soins: ['pls'], nom: 'perte de connaissance' },
  detresse_resp: { decline: 0.06, soins: ['position', 'o2'], tous: true, nom: 'détresse respiratoire' },
  hemorragie: { decline: 0.22, soins: ['compression', 'garrot'], nom: 'hémorragie' },
  acr: { decline: 0.18, soins: ['rcp'], nom: 'arrêt cardiaque' },
  intox_co: { decline: 0.05, soins: ['evacuer', 'o2'], tous: true, nom: 'intoxication au CO' },
  rachis: { decline: 0, soins: ['maintien_tete'], avantDeplacer: true, nom: 'traumatisme du rachis' },
  douleur: { decline: 0, soins: ['immobilisation'], nom: 'douleur' },
  deshydratation: { decline: 0.004, soins: [], nom: 'déshydratation' },
  brulure: { decline: 0.01, soins: ['refroidir'], nom: 'brûlure' },
  accouchement: { decline: 0.005, soins: ['accouchement'], nom: 'accouchement' },
  avc: { decline: 0.012, soins: [], nom: 'AVC' },
};

const GESTES = ['refroidir', 'accouchement', 'compression', 'garrot', 'pls', 'rcp', 'dsa', 'o2', 'position', 'resucrage', 'maintien_tete', 'immobilisation', 'pansement', 'couverture', 'evacuer', 'relever'];

const ACTIONS_SECOURS = {
  securite: { label: 'Sécuriser les lieux et se protéger (gants)', cat: 'Sécurité', duree: 15 },
  balisage: { label: 'Baliser la zone (cônes, triangle, gyrophares)', cat: 'Sécurité', duree: 60 },
  protection: { label: 'Établir une lance en protection incendie', cat: 'Sécurité', duree: 60 },
  calage: { label: 'Caler et stabiliser le véhicule accidenté', cat: 'Sécurité', duree: 50 },
  batterie: { label: 'Couper le contact, débrancher la batterie', cat: 'Sécurité', duree: 40 },
  frapper: { label: 'Frapper, appeler, écouter derrière la porte', cat: 'Accès', duree: 20 },
  ouverture: { label: 'Ouvrir la porte avec l’équipe du FPT', cat: 'Accès', duree: 120 },
  evacuer: { label: 'Sortir la victime à l’air libre', cat: 'Sécurité', duree: 40 },
  bilan_urgence: { label: 'Bilan d’urgence vitale', cat: 'Bilans', duree: 30, info: 'Conscience, respiration, pouls, hémorragie' },
  questionner: { label: 'Questionner la victime et l’entourage', cat: 'Bilans', duree: 60, info: 'Circonstances, antécédents, traitements' },
  bilan_comp: { label: 'Bilan complémentaire et constantes', cat: 'Bilans', duree: 90, info: 'Pouls, tension, SpO2, glycémie, température' },
  compression: { label: 'Compression directe, pansement compressif', cat: 'Gestes', duree: 20 },
  garrot: { label: 'Poser un garrot', cat: 'Gestes', duree: 25 },
  pls: { label: 'Libérer les voies aériennes, PLS', cat: 'Gestes', duree: 20 },
  rcp: { label: 'Massage cardiaque (RCP) et insufflations', cat: 'Gestes', duree: 20 },
  dsa: { label: 'Défibrillateur (DSA) : analyse et choc', cat: 'Gestes', duree: 40, repetable: true },
  o2: { label: 'Oxygène au masque', cat: 'Gestes', duree: 30 },
  position: { label: 'Installer en position demi-assise', cat: 'Gestes', duree: 10 },
  resucrage: { label: 'Resucrage par la bouche', cat: 'Gestes', duree: 30 },
  maintien_tete: { label: 'Maintien tête, collier cervical', cat: 'Gestes', duree: 40 },
  immobilisation: { label: 'Immobiliser (attelle, matelas immobilisateur)', cat: 'Gestes', duree: 120 },
  pansement: { label: 'Pansement simple', cat: 'Gestes', duree: 30 },
  couverture: { label: 'Couverture de survie', cat: 'Gestes', duree: 10 },
  refroidir: { label: 'Refroidir la brûlure à l’eau tempérée', cat: 'Gestes', duree: 90 },
  accouchement: { label: 'Lot accouchement : aider à la naissance, sécher et couvrir le bébé', cat: 'Gestes', duree: 180 },
  relever: { label: 'Relever la personne (technique à deux)', cat: 'Gestes', duree: 40 },
  desincarceration: { label: 'Désincarcération avec le VSR (découpe)', cat: 'Désincarcération', duree: 300 },
  transmission: { label: 'Passer le bilan au chef pour le médecin régulateur', cat: 'Transmission', duree: 60 },
  brancard: { label: 'Brancarder et installer dans le VSAV', cat: 'Évacuation', duree: 120 },
  transport: { label: 'Départ vers l’hôpital', cat: 'Évacuation', duree: 0 },
  lsp: { label: 'Laisser sur place, avec les consignes', cat: 'Évacuation', duree: 30 },
  nettoyage: { label: 'Nettoyer la chaussée (absorbant), lever le balisage', cat: 'Fin', duree: 120 },
  fin: { label: 'Fin d’intervention, retour à la caserne', cat: 'Fin', duree: 0 },
};

class Intervention {
  constructor(mission, monde) {
    this.m = mission; this.s = mission.donnees; this.monde = monde;
    this.t = 0; this.fait = new Set(); this.parQui = {}; this.encours = null; this.remarques = []; this.conseils = 0;
    this.termine = false; this.sortie = null; this.dejaDit = new Set();
    this.chef = mission.equipage.find((c) => c.cle === 'ca');
    this.facteurDuree = (id) => (monde.facteurDuree ? monde.facteurDuree(id, this) : 1);
    const ch = monde.choixPour ? monde.choixPour(mission.sc) : null;
    this.choix = ch ? { def: ch, a: entre(50, 170), ouvert: false, fait: false } : null;
    this.cod = mission.equipage.find((c) => c.cle === 'cod');
  }
  dire(qui, texte, type) { this.monde.dire(qui, texte, type || 'chef'); }
  direUneFois(cle, qui, texte, type) { if (this.dejaDit.has(cle)) return; this.dejaDit.add(cle); this.dire(qui, texte, type); }
  nomCol(c) { return c ? c.grade + ' ' + c.nom : 'Chef'; }
  remarque(points, texte) { this.remarques.push({ p: points, t: texte }); }
  remarqueUneFois(cle, points, texte) { if (this.dejaDit.has('r:' + cle)) return; this.dejaDit.add('r:' + cle); this.remarque(points, texte); }
  occupe() { return !!this.encours; }
  lancer(id) {
    if (this.encours || this.termine || (this.choix && this.choix.ouvert)) return false;
    const a = this.definition(id);
    if (!a) return false;
    const refus = this.refus(id);
    if (refus) { this.dire(this.nomCol(this.chef), refus, 'chef'); SON.erreur(); return false; }
    this.avantAction(id);
    if (this.termine) return true;
    if (!a.duree) { this.terminerAction(id); return true; }
    this.encours = { id, t: 0, duree: a.duree * (this.facteurDuree ? this.facteurDuree(id) : 1) };
    SON.clic();
    if (id === 'attaque') SON.eau(); else if (id === 'bilan_comp') SON.scope(); else if (id === 'dsa') SON.dsa();
    return true;
  }
  maj(dt) {
    if (this.termine) return;
    if (this.choix && this.choix.ouvert) return;
    if (this.choix && !this.choix.fait && this.t >= this.choix.a && !this.encours) { this.choix.ouvert = true; SON.alerte && SON.clic(); return; }
    this.t += dt;
    if (this.encours) {
      this.encours.t += dt;
      if (this.encours.t >= this.encours.duree) { const id = this.encours.id; this.encours = null; this.terminerAction(id); }
    }
    this.evoluer(dt);
  }
  terminerAction(id) {
    const a = this.definition(id);
    this.fait.add(id);
    this.parQui[id] = 'vous';
    this.effet(id, 'joueur');
  }
  faitParCollegue(id, collegue, texte) {
    if (this.fait.has(id)) return;
    if (this.encours && this.encours.id === id) this.encours = null;
    this.fait.add(id); this.parQui[id] = collegue;
    if (texte) this.dire(this.nomCol(collegue), texte, 'chef');
    this.effet(id, 'collegue');
  }
  repondreChoix(k) {
    const c = this.choix; if (!c || !c.ouvert) return;
    const o = c.def.options[k];
    c.ouvert = false; c.fait = true;
    if (o.p) this.remarque(o.p, o.mal || o.t); else if (o.bien) this.remarque(0, o.bien);
    this.dire(o.p < 0 ? this.nomCol(this.chef) : 'Vous', o.rep, o.p < 0 ? 'alerte' : 'bien');
    if (this.monde.relation) this.monde.relation(o.p < 0 ? -2 : 2);
  }
  demanderConseil() {
    this.conseils++;
    const c = this.conseil() || 'Continue comme ça, tu es sur la bonne voie.';
    this.dire(this.nomCol(this.chef), c, 'chef');
  }
  resultat() {
    if (this.conseils) this.remarque(-(this.coutConseil || 2) * this.conseils, `Conseils demandés ${this.coutConseil ? 'au chef de garde' : 'au chef'} (${this.conseils})`);
    const total = this.remarques.reduce((s, r) => s + r.p, 100);
    const note = Math.round(borne(total, 0, 100) / 5 * 2) / 2;
    return { note, remarques: this.remarques };
  }
}

// ======================================================================
//  SECOURS À PERSONNE ET ACCIDENTS
// ======================================================================
class InterventionSecours extends Intervention {
  constructor(mission, monde) {
    super(mission, monde);
    const v = this.s.victime;
    this.v = { ...v, problemes: v.problemes.slice(), stab: v.stab || 80, decede: false };
    this.avp = this.m.sc.mode === 'avp';
    this.vu = { vital: false, circ: false, const: false };
    this.decision = null; this.smurSurPlace = false; this.smurDemande = false;
    this.porteFermee = !!this.m.sc.porte;
    this.premierContact = false; this.securiteAvant = true;
    this.co = !!this.m.sc.co;
    this.afflux = creerAfflux(this.m.sc);
    if (this.m.sc.smur) { this.smurDemande = true; this.monde.engager('SMUR'); }
    const ch = this.nomCol(this.chef);
    if (this.avp) this.dire(ch, 'On met en sécurité d’abord : balisage, calage, protection. Ensuite la victime.', 'chef');
    else if (this.porteFermee) this.dire(ch, 'Porte fermée. On frappe, on écoute, et on prépare l’ouverture avec le FPT.', 'chef');
    else if (this.v.problemes.includes('acr')) this.dire(ch, 'On y va ! Bilan d’urgence tout de suite, prépare le DSA !', 'chef');
    else this.dire(ch, 'Je m’occupe du témoin. Toi, tu fais le bilan avec moi.', 'chef');
  }
  definition(id) { const a = ACTIONS_SECOURS[id]; if (!a) return this.afflux ? definitionAfflux(this, id) : null; if (id === 'brancard' && this.avp) return { ...a, label: 'Extraire sur plan dur et installer dans le VSAV' }; return a; }
  listeIds() {
    const l = [];
    if (this.avp) l.push('balisage', 'protection', 'calage', 'batterie');
    else l.push('securite');
    if (this.porteFermee || this.fait.has('ouverture')) l.push('frapper', 'ouverture');
    if (this.co) l.push('evacuer');
    l.push('bilan_urgence', 'questionner', 'bilan_comp');
    l.push('compression', 'garrot', 'pls', 'rcp', 'dsa', 'o2', 'position', 'resucrage', 'maintien_tete', 'immobilisation', 'pansement', 'couverture', 'refroidir');
    if (this.v.problemes.includes('accouchement') || this.fait.has('accouchement')) l.push('accouchement');
    if (this.m.sc.relevage) l.push('relever');
    if (this.m.sc.incarceree) l.push('desincarceration');
    l.push(...idsAfflux(this));
    l.push('transmission');
    if (this.decision === 'lsp') l.push('lsp');
    else { l.push('brancard'); if (!this.avp) l.push('transport'); }
    if (this.avp) l.push('nettoyage', 'fin');
    if (this.v.decede) return ['fin'];
    return l;
  }
  actions() {
    return this.listeIds().map((id) => {
      const a = this.definition(id);
      return { id, label: a.label, cat: a.cat, info: a.info, fait: this.fait.has(id) && !a.repetable, par: this.parQui[id] };
    });
  }
  exigeManquant() {
    const acr = this.v.problemes.includes('acr');
    return (this.s.regulation.exige || []).filter((x) => !this.fait.has(x) && (acr || !['rcp', 'dsa'].includes(x)));
  }
  aBesoin(geste) { return this.v.problemes.some((p) => PROBLEMES[p].soins.includes(geste)); }
  traite(p) {
    const P = PROBLEMES[p];
    if (!P.soins.length) return true;
    return P.tous ? P.soins.every((s) => this.fait.has(s)) : P.soins.some((s) => this.fait.has(s));
  }
  refus(id) {
    const f = this.fait;
    if (this.afflux && (ACTIONS_AFFLUX[id] || /^(ua|ur|imp)_/.test(id))) return refusAfflux(this, id);
    if (this.porteFermee && ![...['frapper', 'ouverture', 'securite', 'balisage']].includes(id)) return 'La porte est fermée, on n’a pas encore accès à la victime.';
    if (id === 'ouverture' && !f.has('frapper')) return 'Avant de casser quoi que ce soit, on frappe et on écoute.';
    if (id === 'ouverture' && !this.monde.surPlace('FPT')) return 'Attends l’équipe du FPT pour l’ouverture de porte.';
    if (id === 'transmission') {
      if (this.decision) return 'Le bilan est déjà passé, le médecin a répondu.';
      const manque = ['bilan_urgence', 'questionner', 'bilan_comp'].filter((x) => !f.has(x));
      if (manque.length) return 'Il me faut le bilan complet avant d’appeler : ' + manque.map((x) => ACTIONS_SECOURS[x].label.toLowerCase()).join(', ') + '.';
    }
    if (id === 'desincarceration') {
      if (!this.monde.surPlace('VSR')) return 'Le VSR n’est pas encore là, on ne découpe pas sans son matériel.';
      const manque = ['calage', 'batterie', 'maintien_tete'].filter((x) => !f.has(x));
      if (manque.length) return 'Avant de découper : ' + manque.map((x) => ACTIONS_SECOURS[x].label.toLowerCase()).join(', ') + '.';
    }
    if (id === 'brancard') {
      if (!this.decision) return 'On attend l’avis du médecin régulateur : passe-moi d’abord le bilan.';
      if (this.decision === 'smur' && !this.smurSurPlace) return 'Le médecin a dit d’attendre le SMUR, on ne bouge pas la victime.';
      if (this.m.sc.incarceree && !f.has('desincarceration')) return 'La victime est incarcérée : désincarcération d’abord.';
      const exige = this.exigeManquant();
      if (exige.length) return 'Le médecin a demandé : ' + exige.map((x) => ACTIONS_SECOURS[x].label.toLowerCase()).join(', ') + '.';
    }
    if (id === 'transport' && !f.has('brancard')) return 'La victime n’est pas encore dans le VSAV.';
    if (id === 'lsp') {
      const exige = this.exigeManquant();
      if (exige.length) return 'Le médecin a demandé : ' + exige.map((x) => ACTIONS_SECOURS[x].label.toLowerCase()).join(', ') + '.';
    }
    if (id === 'fin' && !this.v.decede && !f.has('brancard')) return 'La victime n’est pas encore évacuée.';
    return null;
  }
  avantAction(id) {
    const f = this.fait, ch = this.nomCol(this.chef);
    const contact = GESTES.includes(id) || ['bilan_urgence', 'bilan_comp'].includes(id);
    // Sécurité d'abord
    if (contact && !this.avp && !f.has('securite') && !this.premierContact) {
      this.remarque(-4, 'Contact avec la victime sans avoir vérifié la sécurité');
      this.dire(ch, 'Hé, on regarde les dangers avant de foncer ! Bon, continue.', 'chef');
    }
    if (contact && this.avp && !f.has('balisage') && !this.premierContact) {
      this.remarque(-5, 'Approche de la victime avant le balisage');
      this.dire(ch, 'La zone n’est pas balisée, on risque le sur-accident !', 'chef');
    }
    if (contact && this.avp && !f.has('calage') && !this.premierContact && this.m.sc.id !== 'pieton' && this.m.sc.id !== 'deux_roues') {
      this.remarque(-3, 'Intervention sur le véhicule sans calage');
    }
    if (contact) this.premierContact = true;
    if (this.co && !f.has('evacuer') && id !== 'evacuer' && contact) {
      this.remarqueUneFois('co', -6, 'Équipe restée dans une atmosphère toxique (CO)');
      this.dire(ch, 'On ne reste pas dans le CO ! On sort tout le monde d’abord !', 'chef');
    }
    // Gestes avant le bilan
    const evidents = ['compression', 'evacuer'];
    if (GESTES.includes(id) && !f.has('bilan_urgence') && !evidents.includes(id)) {
      this.remarque(-3, `Geste fait avant le bilan d’urgence (${ACTIONS_SECOURS[id].label.toLowerCase()})`);
    }
    // Gestes inutiles ou dangereux
    if (id === 'rcp' && !this.v.problemes.includes('acr')) { this.remarque(-12, 'Massage cardiaque sur une victime qui a un pouls'); this.dire(ch, 'Stop ! Il a un pouls, on ne masse pas !', 'chef'); }
    else if (id === 'dsa' && !this.v.problemes.includes('acr')) { this.remarque(-4, 'DSA posé sans arrêt cardiaque'); }
    else if (GESTES.includes(id) && !['couverture', 'rcp', 'dsa'].includes(id) && !this.aBesoin(id) && !(this.s.regulation.exige || []).includes(id)) {
      this.remarque(-3, `Geste inutile ici (${ACTIONS_SECOURS[id].label.toLowerCase()})`);
      this.direUneFois('inutile' + id, ch, 'Pas nécessaire, celui-là.', 'chef');
    }
    if (id === 'brancard') {
      for (const p of this.v.problemes) {
        if (PROBLEMES[p].avantDeplacer && !this.traite(p)) {
          this.remarque(-15, `Victime déplacée sans traiter la ${PROBLEMES[p].nom}`);
          this.dire(this.v.prenom, 'Aïe ! Vous me faites mal !', 'victime');
        }
      }
    }
  }
  effet(id, par) {
    const v = this.v, ch = this.nomCol(this.chef);
    if (this.afflux && effetAfflux(this, id)) return;
    switch (id) {
      case 'securite':
        if (this.co) this.dire(ch, 'Le détecteur CO affiche 280 ppm ! Tout le monde dehors !', 'alerte');
        else this.dire('Vous', 'Pas de danger particulier. Gants mis.', 'bien');
        break;
      case 'frapper': this.dire('Vous', 'On entend une voix faible : « Je suis tombée… aidez-moi… »', 'victime'); break;
      case 'ouverture': this.porteFermee = false; this.dire(this.nomCol(this.chef), 'Porte ouverte, on entre !', 'chef'); break;
      case 'evacuer': this.dire('Vous', 'Victime installée dehors, à l’air frais. Le FPT ventile la maison.', 'bien'); break;
      case 'bilan_urgence': this.vu.vital = true; this.dire('Vous', `${v.conscience}. Respiration : ${v.ventilation.toLowerCase()}. ${v.circulation}.`, 'bien'); break;
      case 'questionner': this.vu.circ = true; if (par === 'joueur') this.dire(this.s.temoin.nom, this.s.temoin.phrase, 'victime'); break;
      case 'bilan_comp': this.vu.const = true; break;
      case 'compression': if (this.v.problemes.includes('hemorragie')) this.dire('Vous', 'Le saignement est arrêté par la compression.', 'bien'); break;
      case 'garrot': if (this.v.problemes.includes('hemorragie')) this.dire('Vous', 'Garrot serré, heure notée sur le front : ' + this.monde.heure() + '.', 'bien'); break;
      case 'pls': if (this.aBesoin('pls')) this.dire('Vous', 'Voies aériennes libres, la respiration est moins bruyante.', 'bien'); break;
      case 'resucrage': if (this.aBesoin('resucrage')) { v.conscience = 'Consciente, de plus en plus claire'; this.dire(v.prenom, 'Ça va mieux… Qu’est-ce que vous faites chez moi ?', 'victime'); } break;
      case 'refroidir': if (this.aBesoin('refroidir')) this.dire(v.prenom, 'Ça soulage… merci.', 'victime'); break;
      case 'accouchement': this.dire('Vous', 'Le bébé est né ! Il crie bien, séché et au chaud contre sa mère. Heure de naissance : ' + this.monde.heure() + '.', 'bien'); SON.ok(); break;
      case 'relever': this.dire(v.prenom, 'Merci beaucoup, vous êtes gentils.', 'victime'); break;
      case 'dsa': this.choc(); break;
      case 'transmission': this.transmettre(); break;
      case 'desincarceration': this.dire(this.monde.nomEquipier('VSR', 'ca'), 'Toit découpé et rabattu, la victime est accessible.', 'chef'); break;
      case 'brancard':
        if (this.avp) { this.dire(ch, 'Victime dans le VSAV 2, ils partent sur ' + (HOPITAUX[this.s.regulation.hopital] || {}).nom + '.', 'radio'); this.monde.evacuationParVSAV(this.s.regulation.hopital); }
        else this.dire(this.nomCol(this.cod), 'Brancard bloqué, on peut y aller quand tu veux.', 'chef');
        break;
      case 'transport': this.termine = true; this.sortie = { type: 'transport', hopital: this.s.regulation.hopital, smur: this.decision === 'smur' }; this.bilanFinal(); break;
      case 'lsp': this.termine = true; this.sortie = { type: 'retour' }; this.bilanFinal(); break;
      case 'fin': this.termine = true; this.sortie = { type: 'retour' }; this.bilanFinal(); break;
    }
  }
  choc() {
    const v = this.v;
    if (!v.problemes.includes('acr')) { this.dire('DSA', 'Choc non indiqué.', 'radio'); return; }
    const chance = this.fait.has('rcp') ? 0.4 + v.stab / 200 : 0.12;
    this.dire('DSA', 'Analyse en cours… Choc recommandé… Choc délivré.', 'radio');
    if (hasard() < chance) {
      v.problemes = v.problemes.filter((p) => p !== 'acr');
      v.problemes.push('inconscient');
      v.stab = Math.max(v.stab, 45);
      v.conscience = 'Inconscient'; v.ventilation = 'Respire, 12/min'; v.circulation = 'Pouls faible mais présent';
      this.dire(this.nomCol(this.chef), 'Il a un pouls ! Reprise d’activité cardiaque ! Mets-le en PLS, on surveille.', 'bien');
      this.remarque(0, 'Reprise d’activité cardiaque après défibrillation');
      SON.ok();
    } else this.dire(this.nomCol(this.chef), 'Pas de pouls. On reprend le massage, nouvelle analyse dans deux minutes.', 'chef');
  }
  transmettre() {
    const r = this.s.regulation;
    this.decision = r.decision;
    if (this.m.sc.transmissionRapide) {
      if (this.t > this.m.sc.transmissionRapide) this.remarque(-8, 'Bilan transmis trop tard : pour un AVC, chaque minute compte');
      else this.remarque(0, 'Alerte AVC transmise rapidement');
    }
    this.dire('Médecin régulateur', r.texte, 'radio');
    const manque = (r.exige || []).filter((x) => !this.fait.has(x) && x !== 'desincarceration');
    if (manque.length) {
      this.remarque(-4 * manque.length, 'Bilan passé avant les gestes indispensables (' + manque.map((x) => ACTIONS_SECOURS[x].label.toLowerCase()).join(', ') + ')');
    } else this.remarque(0, 'Bilan complet transmis au médecin régulateur');
    if (r.decision === 'smur' && !this.smurDemande) { this.smurDemande = true; this.monde.engager('SMUR'); }
  }
  evoluer(dt) {
    const v = this.v, f = this.fait, ch = this.nomCol(this.chef);
    evoluerAfflux(this, dt);
    // L'IA des collègues
    if (!f.has('questionner') && this.t > 110 && !this.porteFermee) this.faitParCollegue('questionner', this.chef, this.s.temoin.nom + ' m’explique : ' + this.s.temoin.phrase.replace(/[«»]/g, '').trim());
    if (this.avp && !f.has('balisage') && this.t > 70) {
      if (!this.dejaDit.has('suraccident')) { this.dejaDit.add('suraccident'); this.remarque(-8, 'Zone non balisée : une voiture a frôlé l’équipe'); this.dire('Vous', 'Une voiture passe en trombe à un mètre de vous !', 'alerte'); }
      this.faitParCollegue('balisage', this.cod, 'Je balise, ça ne pouvait pas attendre !');
    }
    if (this.avp && f.has('bilan_urgence') && f.has('bilan_comp') && f.has('questionner') && !f.has('transmission') && this.t > 260 && !this.encours) {
      this.faitParCollegue('transmission', { grade: 'Cch', nom: 'Bernard' }, 'Je passe le bilan au CTA.');
    }
    if (this.co && !f.has('evacuer') && this.t > 70) this.direUneFois('co70', ch, 'Il faut sortir la victime du CO, maintenant !', 'alerte');
    if (this.v.problemes.includes('acr') && !f.has('rcp') && this.t > 40) this.direUneFois('rcp40', ch, 'Il ne respire pas, pas de pouls : massage !', 'alerte');
    if (this.smurDemande && !this.smurSurPlace && this.monde.surPlace('SMUR')) {
      this.smurSurPlace = true;
      this.dire('Médecin du SMUR', 'Bonjour, faites-moi le point. Je prends la suite de la médicalisation.', 'radio');
      if (v.problemes.includes('acr')) {
        if (v.stab > 22 && hasard() < 0.6) { v.problemes = v.problemes.filter((p) => p !== 'acr'); v.problemes.push('inconscient'); f.add('pls'); v.stab = 40; this.dire('Médecin du SMUR', 'Après adrénaline et chocs, on a récupéré un rythme. On l’emmène en réanimation.', 'bien'); }
        else { v.decede = true; this.dire('Médecin du SMUR', 'Malgré la réanimation, je constate le décès. Vous avez fait ce qu’il fallait.', 'radio'); }
      }
      if (!this.decision) this.decision = 'smur';
      v.stab = Math.max(v.stab, 50);
    }
    if (v.decede) return;
    // Évolution de la victime
    let declin = 0;
    for (const p of v.problemes) {
      const P = PROBLEMES[p];
      if (!P.decline) continue;
      if (p === 'acr') { declin += f.has('rcp') ? 0.015 : P.decline; continue; }
      if (P.tous) declin += P.decline * (1 - P.soins.filter((s) => f.has(s)).length / P.soins.length);
      else if (!this.traite(p)) declin += P.decline;
    }
    if (this.smurSurPlace) declin *= 0.2;
    v.stab -= declin * dt;
    if (declin === 0 && v.stab < 80) v.stab += 0.01 * dt;
    if (v.stab <= 0) {
      if (!v.problemes.includes('acr')) {
        v.problemes = ['acr', ...v.problemes.filter((p) => p !== 'inconscient')];
        v.stab = 35; f.delete('rcp');
        v.conscience = 'Inconscient'; v.ventilation = 'Absente'; v.circulation = 'Pas de pouls';
        this.vu.vital = true;
        this.remarque(-10, 'L’état de la victime s’est dégradé jusqu’à l’arrêt cardiaque');
        this.dire(ch, 'Il ne respire plus ! Arrêt cardiaque ! Massage, DSA !', 'alerte');
        SON.erreur();
        if (!this.smurDemande) { this.smurDemande = true; this.monde.engager('SMUR'); }
      } else {
        v.decede = true; v.stab = 0;
        this.dire(ch, 'On l’a perdu… Le médecin du SMUR constatera le décès.', 'alerte');
      }
    }
  }
  tendance() {
    if (this.v.decede) return { txt: 'Décédée', cls: 'grave' };
    if (this.v.problemes.includes('acr')) return { txt: 'Arrêt cardiaque', cls: 'grave' };
    const s = this.v.stab;
    if (s < 30) return { txt: 'Critique', cls: 'grave' };
    if (s < 60) return { txt: 'Préoccupant', cls: 'moyen' };
    return { txt: 'Stable', cls: 'ok' };
  }
  conseil() {
    const f = this.fait, v = this.v;
    if (this.avp && !f.has('balisage')) return 'Balise la zone avant tout, on est sur la chaussée.';
    if (this.avp && !f.has('protection')) return 'Établis une lance en protection, le moteur fume.';
    if (this.avp && !f.has('calage') && this.m.sc.id !== 'deux_roues' && this.m.sc.id !== 'pieton') return 'Cale la voiture avant de travailler dessus.';
    if (!this.avp && !f.has('securite')) return 'Commence par vérifier qu’il n’y a pas de danger pour nous.';
    if (this.porteFermee) return f.has('frapper') ? 'Ouvre la porte avec le FPT.' : 'Frappe et écoute à la porte.';
    if (this.co && !f.has('evacuer')) return 'Sors la victime à l’air libre, il y a du CO.';
    if (!f.has('bilan_urgence')) return 'Le bilan d’urgence vitale : conscience, respiration, pouls, hémorragie.';
    if (this.afflux) {
      const A = this.afflux;
      if (!A.vus) return 'Il y a d’autres victimes : fais le tour de tout le monde (bilan circulaire).';
      const nt = A.victimes.find((x) => !x.classe);
      if (nt) return `Trie ${nt.qui.toLowerCase()} : urgence absolue, relative, ou simple impliqué ?`;
      const besoin = A.victimes.filter((x) => x.classe && x.classe !== 'imp').length;
      if (A.demandesVSAV < besoin) return 'Demande des VSAV en renfort, un par victime à transporter.';
      if (A.victimes.some((x) => x.classe === 'UA') && !A.demandesSMUR) return 'Une urgence absolue : demande un SMUR.';
    }
    for (const p of v.problemes) {
      if (!this.traite(p) && PROBLEMES[p].soins.length) {
        const s = PROBLEMES[p].soins.find((x) => !f.has(x));
        if (s) return 'Pense à : ' + ACTIONS_SECOURS[s].label.toLowerCase() + ' (' + PROBLEMES[p].nom + ').';
      }
    }
    if (v.problemes.includes('acr')) return 'Le DSA ! Analyse et choc.';
    if (!f.has('bilan_comp')) return 'Prends les constantes : bilan complémentaire.';
    if (!f.has('questionner')) return 'Questionne la victime ou les témoins.';
    if (this.m.sc.incarceree && !f.has('desincarceration')) return 'Désincarcération avec le VSR.';
    if (this.m.sc.relevage && !f.has('relever')) return 'On peut relever la personne.';
    if (!this.decision) return 'Passe-moi le bilan pour le médecin régulateur.';
    if (this.decision === 'lsp') return 'Le médecin a dit : on laisse sur place.';
    if (this.decision === 'smur' && !this.smurSurPlace) return 'On attend le SMUR en surveillant la victime.';
    if (!f.has('brancard')) return 'On peut brancarder.';
    if (this.avp && !f.has('nettoyage')) return 'Nettoie la chaussée avant de partir.';
    if (this.avp) return 'C’est bon, on peut rentrer.';
    return 'En route pour l’hôpital.';
  }
  bilanFinal() {
    const v = this.v, f = this.fait;
    if (v.decede) this.remarque(this.m.sc.id === 'acr' ? -15 : -40, 'Décès de la victime');
    else {
      for (const p of v.problemes) {
        if (!this.traite(p) && PROBLEMES[p].soins.length) this.remarque(-10, `Problème non traité : ${PROBLEMES[p].nom}`);
        else if (PROBLEMES[p].soins.length) this.remarque(0, `${PROBLEMES[p].nom.charAt(0).toUpperCase() + PROBLEMES[p].nom.slice(1)} prise en charge`);
      }
      if (v.stab < 35) this.remarque(-6, 'Victime dans un état critique à la fin de la prise en charge');
    }
    if (!f.has('bilan_comp') && !v.decede) this.remarque(-5, 'Pas de bilan complémentaire');
    if (!f.has('transmission') && !v.decede) this.remarque(-10, 'Bilan jamais transmis au médecin régulateur');
    if (this.avp) {
      for (const [id, p] of [['protection', -6], ['calage', -4], ['batterie', -4], ['nettoyage', -4]]) {
        if ((id === 'calage' || id === 'batterie') && (this.m.sc.id === 'pieton' || this.m.sc.id === 'deux_roues')) continue;
        if (!f.has(id)) this.remarque(p, 'Oubli : ' + ACTIONS_SECOURS[id].label.toLowerCase());
      }
    }
    bilanAfflux(this);
    if (this.t > 1800) this.remarque(-4, 'Intervention longue sur place (' + Math.round(this.t / 60) + ' min)');
  }
}

// ======================================================================
//  INCENDIE
// ======================================================================
const ACTIONS_FEU = {
  ari: { label: 'S’équiper de l’ARI (bouteille, masque, cagoule)', cat: 'Sécurité', duree: 40 },
  perimetre: { label: 'Périmètre de sécurité, éloigner les curieux', cat: 'Sécurité', duree: 30 },
  coupure: { label: 'Couper le gaz et l’électricité', cat: 'Sécurité', duree: 40 },
  evac: { label: 'Faire évacuer les voisins de la cage d’escalier', cat: 'Sauvetage', duree: 90 },
  reco: { label: 'Reconnaissance et recherche de victimes', cat: 'Sauvetage', duree: 60 },
  sauvetage: { label: 'Sauvetage de la victime', cat: 'Sauvetage', duree: 80 },
  ldv: { label: 'Établir la lance avec le binôme d’attaque', cat: 'Extinction', duree: 60 },
  alim: { label: 'Aider le conducteur à alimenter sur le poteau', cat: 'Extinction', duree: 50 },
  attaque: { label: 'Attaquer le feu à la lance', cat: 'Extinction', duree: 40, repetable: true },
  ventilation: { label: 'Ventiler (ouvrir en partie haute, ventilateur)', cat: 'Extinction', duree: 30 },
  deblai: { label: 'Déblai, dégarnissage, contrôle à la caméra thermique', cat: 'Fin', duree: 90 },
  fin: { label: 'Ramasser le matériel et rendre compte', cat: 'Fin', duree: 0 },
};

class InterventionFeu extends Intervention {
  constructor(mission, monde) {
    super(mission, monde);
    const c = this.s.feu;
    this.c = c;
    this.pieces = c.pieces.map((nom, i) => ({ nom, feu: c.depart[i] || 0, max: c.depart[i] || 0 }));
    this.victimes = c.victimes.map((v) => ({ ...v, stab: 100, trouvee: false, sortie: false, decede: false }));
    this.eau = 3000; this.alim = false; this.ldv = false; this.attaques = 0; this.ventile = false;
    this.cbat = mission.equipage.find((x) => x.cle === 'cbat') || this.cod;
    this.petit = !!(c.vehicule || c.poubelle);
    const ch = this.nomCol(this.chef);
    if (this.petit) this.dire(ch, 'Binôme, ARI capelé, on établit et on attaque. Éloigne les curieux.', 'chef');
    else this.dire(ch, `BAL : ARI, reconnaissance et sauvetage ${c.etage ? 'au ' + c.etage + 'e étage' : 'dans la maison'} ! BAT : établissement et attaque !`, 'chef');
    this.feuEteint = false;
  }
  definition(id) {
    const a = ACTIONS_FEU[id];
    if (!a) return null;
    if (this.petit && id === 'ldv') return { ...a, label: 'Établir une lance sur dévidoir tournant', duree: 30 };
    if (this.petit && id === 'deblai') return { ...a, label: 'Refroidir et vérifier à la caméra thermique' };
    return a;
  }
  listeIds() {
    const l = ['ari'];
    if (this.petit) l.push('perimetre'); else if (this.c.gaz) l.push('coupure');
    if (this.c.immeuble) l.push('evac');
    if (!this.petit) l.push('reco');
    if (this.victimes.some((v) => v.trouvee && !v.sortie && !v.decede)) l.push('sauvetage');
    l.push('ldv', 'alim', 'attaque');
    if (!this.petit) l.push('ventilation');
    l.push('deblai', 'fin');
    return l;
  }
  actions() {
    return this.listeIds().map((id) => {
      const a = this.definition(id);
      return { id, label: a.label, cat: a.cat, fait: this.fait.has(id) && !a.repetable, par: this.parQui[id] };
    });
  }
  refus(id) {
    const f = this.fait;
    if (['reco', 'sauvetage', 'attaque'].includes(id) && !f.has('ari')) return 'Pas sans ton ARI ! Les fumées tuent en quelques inspirations.';
    if (id === 'attaque' && !this.ldv) return 'La lance n’est pas encore établie.';
    if (id === 'attaque' && this.feuTotal() < 1) return 'Le feu est éteint.';
    if (id === 'attaque' && this.eau <= 0 && !this.alim) return 'Plus d’eau dans la tonne ! Il faut alimenter sur le poteau.';
    if (id === 'sauvetage' && !f.has('reco')) return 'Il faut d’abord la reconnaissance.';
    if (id === 'alim' && this.alim) return 'C’est déjà alimenté.';
    if (id === 'ldv' && this.ldv) return 'La lance est déjà établie.';
    if (id === 'deblai' && this.feuTotal() >= 3) return 'Le feu n’est pas éteint, on ne déblaie pas maintenant.';
    if (id === 'fin' && !f.has('deblai')) return 'On ne part pas avant d’avoir contrôlé qu’il n’y a plus de points chauds.';
    return null;
  }
  feuTotal() { return this.pieces.reduce((s, p) => s + p.feu, 0); }
  cible() { let m = null; for (const p of this.pieces) if (p.feu > 0 && (!m || p.feu > m.feu)) m = p; return m; }
  avantAction(id) {
    const ch = this.nomCol(this.chef);
    if (id === 'ventilation') {
      if (this.attaques === 0 && !(this.ldv && (this.eau > 0 || this.alim)) && this.feuTotal() > 40) {
        for (const p of this.pieces) if (p.feu > 0) p.feu = Math.min(100, p.feu + 30);
        this.remarque(-15, 'Ventilation avant l’attaque : embrasement des pièces');
        this.dire(ch, 'Qu’est-ce que tu fais ?! L’air frais a fait repartir le feu, embrasement !', 'alerte');
        SON.erreur();
      } else { this.remarque(0, 'Ventilation faite au bon moment'); }
    }
  }
  effet(id) {
    const ch = this.nomCol(this.chef);
    switch (id) {
      case 'ari': this.dire('Vous', 'ARI capelé, pression 300 bars, balise de détresse en marche.', 'bien'); break;
      case 'reco': {
        const trouvees = this.victimes.filter((v) => !v.sortie);
        if (!trouvees.length) { this.dire(this.monde.nomEquipier('FPT', 'cbal') || 'Chef BAL', 'Reconnaissance faite, personne à l’intérieur.', 'radio'); break; }
        for (const v of trouvees) v.trouvee = true;
        this.dire(this.monde.nomEquipier('FPT', 'cbal') || 'Chef BAL', `Une victime trouvée dans la pièce « ${this.pieces[trouvees[0].piece].nom} », consciente mais très enfumée !`, 'alerte');
        break;
      }
      case 'sauvetage': {
        const v = this.victimes.find((x) => x.trouvee && !x.sortie && !x.decede);
        if (v) { v.sortie = true; this.dire(ch, `${v.nom} est dehors ! Le VSAV la prend en charge.`, 'bien'); this.remarque(0, `Sauvetage de ${v.nom}`); this.monde.victimeAuVSAV(); SON.ok(); }
        break;
      }
      case 'ldv': this.ldv = true; this.dire(this.nomCol(this.cbat), 'Lance établie, on attaque !', 'chef'); break;
      case 'alim': this.alim = true; this.dire(this.nomCol(this.cod), 'Le FPT est alimenté sur le poteau, eau illimitée.', 'chef'); break;
      case 'attaque': {
        this.attaques++;
        const p = this.cible();
        if (p) { p.feu = Math.max(0, p.feu - 32); this.dire('Vous', `Attaque sur « ${p.nom} » : le feu recule.`, 'bien'); }
        this.eau = Math.max(0, this.eau - (this.alim ? 0 : 200));
        break;
      }
      case 'ventilation': this.ventile = true; break;
      case 'evac': this.dire('Vous', 'Les voisins sont descendus, la cage d’escalier est vide.', 'bien'); break;
      case 'coupure': this.dire('Vous', 'Gaz et électricité coupés au compteur.', 'bien'); break;
      case 'perimetre': this.dire('Vous', 'Les curieux sont reculés à 50 mètres.', 'bien'); break;
      case 'deblai': this.dire(ch, 'Plus de point chaud à la caméra. Beau travail.', 'chef'); break;
      case 'fin': this.termine = true; this.sortie = { type: 'retour' }; this.bilanFinal(); break;
    }
  }
  evoluer(dt) {
    const f = this.fait, ch = this.nomCol(this.chef);
    // IA : le binôme d'attaque établit seul, le conducteur alimente seul
    if (!this.ldv && this.t > 100) { this.ldv = true; this.fait.add('ldv'); this.parQui.ldv = this.cbat; this.dire(this.nomCol(this.cbat), 'BAT : lance établie, attaque en cours !', 'chef'); }
    if (!this.alim && this.t > 170) { this.alim = true; this.fait.add('alim'); this.parQui.alim = this.cod; this.dire(this.nomCol(this.cod), 'Alimentation sur le poteau d’incendie faite.', 'chef'); }
    // Le feu grandit et se propage
    const croissance = this.c.vehicule ? 0.06 : this.c.poubelle ? 0.05 : 0.045;
    this.pieces.forEach((p, i) => {
      if (p.feu > 0 && p.feu < 100) p.feu = Math.min(100, p.feu + croissance * dt * (this.ventile && this.attaques === 0 ? 1.8 : 1));
      if (p.feu > 55) for (const j of [i - 1, i + 1]) { const q = this.pieces[j]; if (q && q.feu < 100) q.feu = Math.min(100, q.feu + 0.022 * dt); }
    });
    // Le binôme d'attaque arrose la pièce la plus touchée
    if (this.ldv && (this.eau > 0 || this.alim)) {
      const p = this.cible();
      if (p) { p.feu = Math.max(0, p.feu - 0.12 * dt); if (!this.alim) this.eau = Math.max(0, this.eau - 4 * dt); }
      if (this.eau <= 0 && !this.alim) this.direUneFois('eau', this.nomCol(this.cbat), 'On n’a plus d’eau ! Alimentez le FPT !', 'alerte');
    }
    for (const p of this.pieces) p.max = Math.max(p.max, p.feu);
    // Les victimes respirent les fumées
    const moyen = this.feuTotal() / this.pieces.length;
    for (const v of this.victimes) {
      if (v.sortie || v.decede) continue;
      v.stab -= (0.02 + this.pieces[v.piece].feu * 0.0012 + moyen * 0.0008) * (this.ventile && this.attaques > 0 ? 0.5 : 1) * dt;
      if (v.stab <= 0) { v.decede = true; this.dire(ch, `On n’a pas pu sauver ${v.nom}…`, 'alerte'); }
    }
    if (this.c.immeuble && !f.has('evac') && this.t > 260) {
      if (!this.dejaDit.has('voisins')) { this.dejaDit.add('voisins'); this.remarque(-8, 'Voisins restés dans la cage d’escalier enfumée : deux intoxiqués'); this.dire('Vous', 'Deux voisins descendent en toussant, ils ont respiré les fumées.', 'alerte'); }
    }
    if (this.victimes.length && !f.has('reco') && this.t > 150) this.direUneFois('reco', ch, 'BAL, cette reconnaissance, ça vient ? Il y a peut-être quelqu’un !', 'chef');
    if (!this.feuEteint && this.feuTotal() < 1) { this.feuEteint = true; this.dire(ch, 'Feu éteint ! On passe au déblai.', 'radio'); SON.ok(); }
  }
  conseil() {
    const f = this.fait;
    if (!f.has('ari')) return 'Capelle ton ARI.';
    if (this.petit && !f.has('perimetre')) return 'Éloigne les curieux, ça peut exploser.';
    if (this.victimes.some((v) => !v.trouvee && !v.sortie) && !f.has('reco')) return 'Reconnaissance : on cherche les victimes en priorité.';
    if (this.victimes.some((v) => v.trouvee && !v.sortie && !v.decede)) return 'Sauvetage de la victime, vite !';
    if (this.c.immeuble && !f.has('evac')) return 'Fais évacuer la cage d’escalier.';
    if (this.c.gaz && !f.has('coupure')) return 'Coupe le gaz et l’électricité.';
    if (this.feuTotal() >= 3) return this.ldv ? 'Attaque le feu avec le binôme.' : 'Établis la lance.';
    if (!f.has('deblai')) return 'Déblai et contrôle des points chauds.';
    return 'On ramasse et on rentre.';
  }
  bilanFinal() {
    for (const v of this.victimes) {
      if (v.decede) this.remarque(-30, `Victime décédée : ${v.nom}`);
      else if (!v.sortie) this.remarque(-25, `Victime jamais sortie : ${v.nom}`);
    }
    const detruites = this.pieces.filter((p) => p.max >= 95).length;
    if (detruites > 1) this.remarque(-3 * (detruites - 1), `${detruites} pièces entièrement détruites`);
    else this.remarque(0, 'Feu contenu à son point de départ');
    if (this.c.gaz && !this.fait.has('coupure')) this.remarque(-5, 'Gaz et électricité jamais coupés');
    if (this.petit && !this.fait.has('perimetre')) this.remarque(-5, 'Pas de périmètre de sécurité');
    if (this.c.immeuble && !this.fait.has('evac')) this.remarque(-4, 'Cage d’escalier jamais évacuée');
    if (!this.fait.has('ventilation') && !this.petit) this.remarque(-2, 'Pas de ventilation des locaux');
  }
}

// ======================================================================
//  OPÉRATIONS DIVERSES ET RISQUES TECHNOLOGIQUES
// ======================================================================
class InterventionSimple extends Intervention {
  constructor(mission, monde) {
    super(mission, monde);
    this.etapes = this.s.etapes;
    this.dire(this.nomCol(this.chef), 'On fait ça proprement, dans l’ordre. Sécurité d’abord.', 'chef');
  }
  definition(id) { if (id === 'fin') return { label: 'Terminer l’intervention et rentrer', cat: 'Fin', duree: 0 }; return this.etapes.find((e) => e.id === id); }
  actions() {
    const l = this.etapes.map((e) => ({ id: e.id, label: e.label, cat: e.cat, info: this.fait.has(e.id) ? e.info : null, fait: this.fait.has(e.id), par: this.parQui[e.id] }));
    l.push({ id: 'fin', label: 'Terminer l’intervention et rentrer', cat: 'Fin' });
    return l;
  }
  refus(id) {
    const e = this.definition(id);
    if (e.req && e.req.some((r) => !this.fait.has(r))) return e.refus || 'Pas tout de suite.';
    return null;
  }
  avantAction(id) {
    const e = this.definition(id);
    if (e.piege && !(e.sauf && e.sauf.every((x) => this.fait.has(x)))) {
      this.remarque(-15, 'Erreur dangereuse : ' + e.label.toLowerCase());
      this.dire(this.nomCol(this.chef), e.piege, 'alerte');
      SON.erreur();
      this.encours = null; this.fait.add(id);
      this.termineeSansEffet = true;
    }
  }
  lancer(id) {
    this.termineeSansEffet = false;
    const ok = super.lancer(id);
    if (this.termineeSansEffet) this.encours = null;
    return ok;
  }
  effet(id) {
    const e = this.definition(id);
    if (id === 'fin') { this.termine = true; this.sortie = { type: 'retour' }; this.bilanFinal(); return; }
    if (e.info) this.dire('Vous', e.info, 'radio');
    else if (!e.piege) this.dire('Vous', 'Fait : ' + e.label.charAt(0).toLowerCase() + e.label.slice(1) + '.', 'bien');
  }
  evoluer() {}
  conseil() {
    for (const e of this.etapes) if (e.essentiel && !this.fait.has(e.id) && !(e.req || []).some((r) => !this.fait.has(r))) return 'Ensuite : ' + e.label.toLowerCase() + '.';
    return 'Tout est fait, on peut rentrer.';
  }
  bilanFinal() {
    let oubli = 0;
    for (const e of this.etapes) if (e.essentiel && !this.fait.has(e.id)) { oubli++; this.remarque(-12, 'Oubli : ' + e.label.toLowerCase()); }
    if (!oubli) this.remarque(0, 'Toutes les étapes essentielles réalisées');
  }
}

function creerIntervention(mission, monde) {
  const M = { sap: InterventionSecours, feu: InterventionFeu, simple: InterventionSimple }[mission.sc.moteur];
  return new M(mission, monde);
}
