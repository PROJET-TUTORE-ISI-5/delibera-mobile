import type { QualiteJury } from "@/lib/permissions";

/**
 * M7 – Délibération et jury : contrat des routes de delibera-core-api (DeliberationVue,
 * SituationVue, DossierVue…), le même que celui de delibera-frontoffice
 * (src/modules/deliberation/types.ts). Seuls les champs utiles à l'application sont typés.
 */

/** Les six états de décision, et seulement six. */
export type EtatDecision =
  | "ADMIS"
  | "ADMIS_APRES_RATTRAPAGE"
  | "SOUS_CONDITION"
  | "A_DELIBERER"
  | "AJOURNE"
  | "BLOQUE_POUR_DETTE";

/** États qu'un jury peut choisir dans un dossier. */
export type EtatChoisi = "ADMIS" | "AJOURNE" | "SOUS_CONDITION";

export type StatutDeliberation =
  "EN_PREPARATION" | "PRE_DELIBEREE" | "EN_SEANCE" | "CLOTUREE" | "ROUVERTE";

export type StatutAnnee =
  "EN_PREPARATION" | "OUVERTE" | "CLOTUREE" | "ARCHIVEE";

export type MembreJuryVue = {
  utilisateurId: number;
  nomComplet: string | null;
  qualite: QualiteJury;
  dateDesignation: string;
  compteActif: boolean;
};

/** Condition d'une règle figée ; seule celle des crédits annuels sert ici (seuils). */
export type ConditionVue = {
  variable: string;
  operateur: string;
  valeur: number;
  seuilLimite: number | null;
};

export type RegleFigee = {
  id: number;
  code: string;
  version: number;
  filiere: string | null;
  specialite: string | null;
  conditions?: ConditionVue[];
};

/** GET /deliberations (liste) et GET /deliberations/{id} (détail : règles et réouverture). */
export type DeliberationVue = {
  id: number;
  anneeId: number;
  anneeCode: string;
  anneeStatut: StatutAnnee;
  niveauId: number;
  niveauCode: string;
  cycleId: number;
  cycleLibelle: string;
  statut: StatutDeliberation;
  parametres: { id: number; version: number } | null;
  /** Vide dans la liste et avant le premier lancement. */
  regles: RegleFigee[];
  /** Le président d'abord, puis les membres. */
  jury: MembreJuryVue[];
  datePreDeliberation: string | null;
  dateSeance: string | null;
  dateCloture: string | null;
  datePublication: string | null;
  delaiReclamationJours?: number | null;
  finDelaiReclamation?: string | null;
  verrou: number;
};

/** Une ligne de GET /deliberations/{id}/situations. */
export type SituationVue = {
  id: number;
  propositionId: number;
  inscriptionAnnuelleId: number;
  matricule: string;
  nom: string;
  prenom: string;
  filiere: string | null;
  version: number;
  creditsAnnuels: number;
  creditsCumules: number;
  /** Part des crédits cumulés réputée acquise (décision API 0040) ; 0 sans présomption. */
  creditsReputes: number;
  detteTotale: number;
  moyenne: number | null;
  /** Des notes manquent. */
  incomplete: boolean;
  etatPropose: EtatDecision;
  /** Pourquoi cette proposition (règle, condition en échec), rédigé par l'API. */
  explication: string | null;
  /** Code de la règle appliquée. */
  regle: string;
  regleVersion: number;
  /** Décision du jury sur cette version ; nulle s'il n'a pas statué. */
  etatDecide: EtatDecision | null;
  /** La décision du jury, sinon la proposition (décision 0019 de l'API). */
  etatRetenu: EtatDecision;
  verrou: number;
};

export type ECVue = {
  resultatEcId: number;
  code: string;
  libelle: string;
  credits: number;
  noteEC: number | null;
  noteRelevee: number | null;
  noteRetenue: number | null;
  valide: boolean;
  eliminatoire: boolean;
  incomplet: boolean;
  creditsAcquis: number;
};

export type UEVue = {
  maquetteUeId: number;
  code: string;
  libelle: string;
  credits: number;
  moyenne: number | null;
  complete: boolean;
  valide: boolean;
  creditsAcquis: number;
  ecs: ECVue[];
};

export type DetteVue = {
  ec: string;
  credits: number;
  niveauOrigine: string;
  anneeOrigine: string;
};

/** Option de relèvement calculée par l'API (A6), classée. */
export type OptionVue = {
  resultatEcId: number;
  ec: string;
  noteActuelle: number;
  noteCible: number;
  pointsAjoutes: number;
  creditsObtenus: number;
  rang: number;
};

/** UE prioritaire pour le rattrapage (A7), classée. */
export type UEPrioritaireVue = {
  maquetteUeId: number;
  ue: string;
  creditsApportes: number;
  ecart: number;
  rang: number;
};

export type DecisionVue = {
  id: number;
  etat: EtatDecision;
  motif: string;
  auteur: string | null;
  dateDecision: string;
  uesExigees: string[];
};

/** Relèvement de note qui a produit cette version. */
export type RelevementVue = {
  ec: string;
  ancienneValeur: number;
  nouvelleValeur: number;
  motif: string;
  auteur: string | null;
  dateRelevement: string;
};

export type VersionVue = {
  situationId: number;
  numero: number;
  enVigueur: boolean;
  dateCalcul: string;
  etatPropose: EtatDecision;
  creditsAnnuels: number;
};

/** GET /situations/{id} : une version de la situation d'un étudiant. */
export type DossierVue = {
  deliberationId: number;
  situation: SituationVue;
  enVigueur: boolean;
  dateCalcul: string;
  ues: UEVue[];
  dettes: DetteVue[];
  options: OptionVue[];
  uesPrioritaires: UEPrioritaireVue[];
  decision: DecisionVue | null;
  relevements: RelevementVue[];
  versions: VersionVue[];
};

/** POST /propositions/{id}/decision. */
export type DonneesDecision = {
  etat: EtatChoisi;
  motif: string;
  /** UE exigées (maquettes), pour SOUS_CONDITION seulement. */
  maquetteUeIds: number[];
  /** Verrou de la situation (409 MODIFICATION_CONCURRENTE s'il a changé). */
  verrou: number;
};

/** POST /resultats-ec/{id}/relevement. */
export type DonneesRelevement = {
  nouvelleNote: number;
  motif: string;
  verrou: number;
};

/** Étudiant signalé par la synthèse (dossier en attente, inscrit sans situation). */
export type EtudiantSignaleSynthese = {
  inscriptionAnnuelleId: number;
  situationId: number | null;
  matricule: string;
  nom: string;
  prenom: string;
};

/** GET /deliberations/{id}/synthese : bilan avant la clôture. */
/** Étape contrôlée par « Prêt à clôturer ? » (décision 0046 de l'API). */
export type EtapeControlee = "OUVERTURE_SEANCE" | "CLOTURE" | "PUBLICATION";

export type CodeControle =
  | "PRE_DELIBERATION_ABSENTE"
  | "JURY_NON_CONSTITUE"
  | "NOTES_SIGNALEES"
  | "DOSSIERS_EN_ATTENTE"
  | "INSCRITS_SANS_SITUATION"
  | "JURY_INACTIF"
  | "DECISIONS_ECARTEES"
  | "RELEVEMENTS_NOMBREUX"
  | "PV_NON_SIGNE";

export type Controle = {
  code: CodeControle;
  gravite: "BLOQUANT" | "AVERTISSEMENT";
  satisfait: boolean;
  /** Éléments en cause (0 si satisfait). */
  nombre: number;
  message: string;
};

/** GET /deliberations/{id}/controles (décision 0046). */
export type ControlesDeliberation = {
  deliberationId: number;
  statut: StatutDeliberation;
  /** Absente une fois les résultats publiés. */
  etape: EtapeControlee | null;
  /** Aucun contrôle bloquant non satisfait. */
  pret: boolean;
  /** Bloquants d'abord. */
  controles: Controle[];
};

export type SyntheseDeliberation = {
  deliberationId: number;
  statut: StatutDeliberation;
  inscrits: number;
  situations: number;
  /** Effectif par résultat retenu (décision du jury, sinon proposition). */
  parResultat: Partial<Record<EtatDecision, number>>;
  decisionsJury: number;
  relevements: number;
  /** Dossiers à délibérer sans décision : bloquent la validation. */
  enAttente: EtudiantSignaleSynthese[];
  /** Inscrits sans situation : bloquent la validation. */
  sansSituation: EtudiantSignaleSynthese[];
  validable: boolean;
  /** Délibération clôturée N-1 du même niveau (décision 0047) ; absente sans elle. */
  anneePrecedente?: AnneePrecedente | null;
};

/** Répartition de la délibération clôturée N-1 du même niveau (décision 0047 de l'API). */
export type AnneePrecedente = {
  deliberationId: number;
  anneeCode: string;
  situations: number;
  parResultat: Partial<Record<EtatDecision, number>>;
};

/** Condition d'une règle figée, à ses seuils réels (GET /deliberations/{id}/simulation). */
export type ConditionSimulable = {
  id: number;
  variable: string;
  cible: string | null;
  /** Symbole : ">=", "<"… */
  operateur: string;
  valeur: number;
  seuilLimite: number | null;
  derogeable: boolean;
};

export type SeuilSimule = {
  conditionId: number;
  valeur: number;
  seuilLimite: number | null;
};

/** GET et POST /deliberations/{id}/simulation (décision 0047). */
export type SimulationDeliberation = {
  deliberationId: number;
  regles: {
    code: string;
    version: number;
    combinaison: string;
    conditions: ConditionSimulable[];
  }[];
  avant: Partial<Record<EtatDecision, number>>;
  apres: Partial<Record<EtatDecision, number>>;
  changements: {
    situationId: number;
    inscriptionAnnuelleId: number;
    matricule: string;
    nom: string;
    prenom: string;
    avant: EtatDecision;
    apres: EtatDecision;
    decisionJury: EtatDecision | null;
  }[];
};

/** POST /deliberations/{id}/validation : clôture. */
export type RapportCloture = {
  deliberationId: number;
  dateCloture: string;
  synthese: SyntheseDeliberation;
};

export type StatutReclamation =
  "RECUE" | "EN_INSTRUCTION" | "ACCEPTEE" | "REJETEE" | "HORS_DELAI";

/** GET /deliberations/{id}/reclamations : réclamation, demande de réouverture et autorisation. */
export type ReclamationVue = {
  id: number;
  numero: string;
  deliberationId: number;
  inscriptionAnnuelleId: number;
  matricule: string;
  nom: string;
  prenom: string;
  /** EC contesté ; nul si la réclamation porte sur la décision. */
  ec: string | null;
  objet: string;
  motif: string;
  /** Date sans heure. */
  dateDepot: string;
  statut: StatutReclamation;
  issue: string | null;
  dateCloture: string | null;
  enregistreePar: string | null;
  motifDemande: string | null;
  dateDemande: string | null;
  demandeePar: string | null;
  motifReouverture: string | null;
  dateReouverture: string | null;
  autoriseePar: string | null;
  verrou: number;
};

// ---------------------------------------------------------------------------------------------
// Gestionnaire académique : pré-délibération, rattrapage, réclamation (même contrat que
// delibera-frontoffice).
// ---------------------------------------------------------------------------------------------

/** Réponse de POST /deliberations/{id}/pre-deliberation (champs utiles à l'application). */
export type RapportPreDeliberation = {
  situations: number;
  incompletes: number;
  /** Étudiants qu'aucune règle figée ne couvre : bloqués, sans situation. */
  sansRegle: unknown[];
  /** Paramètres et règles figés par ce lancement (le premier). */
  figee: boolean;
};

/** Statut d'une note (M5). */
export type StatutNote =
  "PRESENT" | "ABSENT" | "ABSENT_JUSTIFIE" | "FRAUDE" | "DISPENSE";

/** État d'une ligne de « Résultats de rattrapage » (décision 0032 de l'API). */
export type EtatLigneRattrapage =
  "A_SAISIR" | "SAISIE" | "ABSENTE" | "SIGNALEE" | "CONFIRMEE";

/** Note de rattrapage attendue ou saisie d'un étudiant pour un EC. */
export type LigneRattrapage = {
  inscriptionPedagogiqueId: number;
  inscriptionAnnuelleId: number;
  matricule: string;
  nom: string;
  prenom: string;
  codeUE: string;
  codeEC: string;
  libelleEC: string;
  /** Nulle si la note de session normale est incomplète. */
  noteSessionNormale: number | null;
  /** EC validé ou compensé en session normale. */
  acquisSessionNormale: boolean;
  noteId: number | null;
  noteRattrapage: number | null;
  statut: StatutNote | null;
  dateSaisie: string | null;
  etat: EtatLigneRattrapage;
};

/** GET /deliberations/{id}/rattrapage. */
export type RattrapageVue = {
  deliberationId: number;
  statut: StatutDeliberation;
  /** RATTRAPAGE_SAISIR et séance pas encore ouverte. */
  modifiable: boolean;
  /** Pré-délibération lancée : les notes attendues sont connues. */
  calculDisponible: boolean;
  datePreDeliberation: string | null;
  /** Notes saisies après la dernière pré-délibération : relancer avant la séance. */
  notesApresCalcul: number;
  lignes: LigneRattrapage[];
};

/** Une note de POST /deliberations/{id}/rattrapage/notes (500 au plus par envoi). */
export type SaisieRattrapage = {
  inscriptionPedagogiqueId: number;
  valeur: number | null;
  statut: StatutNote;
};

/** Élément de GET /deliberations/{id}/comptes-designables : comptes actifs, même sans rôle. */
export type CompteDesignable = {
  id: number;
  nomComplet: string;
  email: string;
};

/** Corps de PUT /deliberations/{id}/jury : un président, au moins un membre. */
export type DonneesJury = { presidentId: number; membreIds: number[] };

/** Corps de POST /deliberations/{id}/reclamations. */
export type DonneesReclamation = {
  inscriptionAnnuelleId: number;
  /** Absent si la réclamation porte sur la décision du jury. */
  resultatEcId?: number;
  objet: string;
  motif: string;
};
