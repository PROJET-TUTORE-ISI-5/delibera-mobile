import type { EtatDecision } from "@/modules/deliberation/types";

/** Espace étudiant (décision 0048 de l'API) : vues de /auth/etudiant/** et /etudiant/**. */

export type JetonsEtudiant = {
  jetonAcces: string;
  expireDans: number;
  jetonRenouvellement: string;
};

export type MoiEtudiant = {
  etudiantId: number;
  matricule: string;
  nom: string;
  prenom: string;
  ecole: { nom: string; sigle: string | null; code: string };
};

export type Publication = "NON_PUBLIE" | "PUBLIE" | "EN_REVISION";

export type ResultatEc = {
  resultatEcId: number;
  code: string;
  libelle: string;
  credits: number;
  creditsAcquis: number;
  note: number | null;
};

/** Résultat publié d'une année. Dates au format AAAA-MM-JJ. */
export type ResultatEtudiant = {
  deliberationId: number;
  situationId: number;
  etat: EtatDecision;
  creditsAnnuels: number;
  creditsCumules: number;
  moyenne: number | null;
  datePublication: string | null;
  finDelaiReclamation: string | null;
  reclamationPossible: boolean;
  ecs: ResultatEc[];
};

export type AnneeEtudiant = {
  inscriptionAnnuelleId: number;
  annee: string;
  niveau: string;
  niveauLibelle: string;
  filiere: string | null;
  publication: Publication;
  resultat: ResultatEtudiant | null;
};

export type DetteEtudiant = {
  ec: string;
  libelle: string;
  credits: number;
  niveauOrigine: string;
  anneeOrigine: string;
};

export type StatutReclamationEtudiant = "RECUE" | "EN_INSTRUCTION" | "ACCEPTEE" | "REJETEE";

export type ReclamationEtudiant = {
  id: number;
  numero: string;
  annee: string;
  niveau: string;
  ec: string | null;
  objet: string;
  motif: string;
  dateDepot: string;
  statut: StatutReclamationEtudiant;
  issue: string | null;
  dateCloture: string | null;
};

export type DepotReclamation = {
  situationId: number;
  resultatEcId?: number;
  objet: string;
  motif: string;
};
