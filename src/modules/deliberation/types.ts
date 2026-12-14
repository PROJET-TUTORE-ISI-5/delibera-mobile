import type { QualiteJury } from "@/lib/permissions";

/**
 * M6/M7 – Délibération et jury. [Proposition] : M7 n'existe pas encore dans l'API. Ces types
 * suivent le SPEC.md « deliberation » de delibera-frontoffice (sections 3 et 4) ; ils seront
 * remplacés par le contrat du Swagger dès que les routes existeront.
 */

/** Les six états de décision, et seulement six. */
export type EtatDecision =
  | "ADMIS"
  | "ADMIS_APRES_RATTRAPAGE"
  | "SOUS_CONDITION"
  | "A_DELIBERER"
  | "AJOURNE"
  | "BLOQUE_POUR_DETTE";

/** États qu'un jury peut choisir dans un dossier (SPEC deliberation §3.3). */
export type EtatChoisi = "ADMIS" | "AJOURNE" | "SOUS_CONDITION";

export type StatutDeliberation = "EN_PREPARATION" | "PRE_DELIBEREE" | "EN_SEANCE" | "CLOTUREE" | "ROUVERTE";

/** Critères de GET /deliberations ([Proposition] : paramètres `etat` et `texte`). */
export type RechercheDeliberations = {
  etat?: "TOUTES" | "EN_COURS" | "A_VENIR" | "CLOTUREES";
  /** Niveau, année… */
  texte?: string;
};

/** Une ligne de GET /deliberations. */
export type Deliberation = {
  id: number;
  /** « Ing 1 · 2025-2026 ». */
  libelle: string;
  niveau: string;
  cycle: string;
  annee: string;
  statut: StatutDeliberation;
  date: string;
  effectif: number;
  /** Qualité de l'utilisateur dans le jury, s'il y siège. */
  qualiteJury: QualiteJury | null;
};

/** Une ligne de GET /deliberations/{id}/situations (tableau de bord). */
export type LigneSituation = {
  situationId: number;
  propositionId: number;
  matricule: string;
  nom: string;
  prenom: string;
  filiere: string;
  creditsAnnuels: number;
  creditsCumules: number;
  seuil: number;
  seuilLimite: number | null;
  ecart: number;
  proposition: EtatDecision;
  decisionJury: EtatDecision | null;
};

export type EcNonValide = { resultatEcId: number; code: string; libelle: string; ue: string; note: number; credits: number };

/** Option de relèvement calculée par l'API (algorithme A6). */
export type OptionRelevement = {
  resultatEcId: number;
  ec: string;
  noteActuelle: number;
  noteCible: number;
  pointsAjoutes: number;
  creditsObtenus: number;
};

export type Ue = { code: string; libelle: string };

/** GET /situations/{id}. */
export type Dossier = LigneSituation & {
  deliberationId: number;
  deliberationCloturee: boolean;
  /** Version de la situation, renvoyée avec chaque modification (409 si elle a changé). */
  verrou: number;
  version: number;
  regleAppliquee: string;
  conditionEnEchec: string | null;
  dettes: number;
  ecNonValides: EcNonValide[];
  optionsRelevement: OptionRelevement[];
  /** UE prioritaires pour le rattrapage (algorithme A7). */
  uePrioritaires: Ue[];
  uesNonValidees: Ue[];
  motifDecision: string | null;
};

/** POST /propositions/{id}/decision. */
export type DecisionSaisie = {
  etat: EtatChoisi;
  motif: string;
  uesExigees: string[];
  verrou: number;
};

/** POST /resultats-ec/{id}/relevement. */
export type RelevementSaisi = { resultatEcId: number; motif: string; verrou: number };
