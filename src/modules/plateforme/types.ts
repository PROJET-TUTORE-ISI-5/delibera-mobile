/**
 * Console de la plateforme (CU15), identique aux DTO de delibera-core-api (`EcoleDto`,
 * `VuesEcole`). Des volumes seulement : aucune donnée académique (BNF13). Instants en UTC.
 */

export type StatutEcole = "ACTIVE" | "SUSPENDUE";

/** Comptes d'une école par état (nombres seulement). */
export type ComptesEcole = {
  actifs: number;
  enAttenteActivation: number;
  desactives: number;
  total: number;
};

/** GET /ecoles (page), GET /ecoles/{id}. */
export type EcoleCliente = {
  id: number;
  code: string;
  nom: string;
  sigle: string;
  statut: StatutEcole;
  dateAdhesion: string;
  fuseauHoraire: string;
  doubleAuthentification: boolean;
  comptes: ComptesEcole;
  logo: boolean;
};

/** Page de Spring Data, sérialisée à plat. */
export type PageEcoles = { content: EcoleCliente[]; totalElements: number };

/** GET /ecoles/{id}/fiche. */
export type FicheEcole = {
  ecole: EcoleCliente;
  /** Nul si l'école n'a encore aucun compte. */
  administrateur: {
    id: number;
    prenom: string;
    nom: string;
    email: string;
    statut: string;
    derniereConnexion: string | null;
    applicationEnregistree: boolean;
  } | null;
  utilisation: {
    comptes: ComptesEcole;
    connexions30Jours: number;
    deliberationsParStatut: Record<string, number>;
    volumeDocumentsOctets: number;
    sourcesEnAttente: string[];
  };
  historique: {
    action: string;
    date: string;
    auteurId: number | null;
    resume: string | null;
    motif: string | null;
  }[];
};

/** GET /plateforme/utilisation?mois=6 : tableau de bord. */
export type UtilisationPlateforme = {
  ecolesParStatut: Partial<Record<StatutEcole, number>>;
  /** « 2026-07 », du plus ancien au plus récent. */
  mois: string[];
  ecoles: {
    id: number;
    code: string;
    nom: string;
    statut: StatutEcole;
    comptes: ComptesEcole;
    deliberationsEnCours: number;
    /** Connexions réussies, dans l'ordre de `mois`. */
    connexionsParMois: number[];
  }[];
  sourcesEnAttente: string[];
};

/** POST /ecoles. */
export type NouvelleEcole = {
  code: string;
  nom: string;
  sigle: string;
  fuseauHoraire: string;
  doubleAuthentification: boolean;
  administrateur: { email: string; prenom: string; nom: string };
};

/** PATCH /ecoles/{id} : un champ absent ne change pas. */
export type ModificationEcole = {
  nom?: string;
  fuseauHoraire?: string;
  doubleAuthentification?: boolean;
};
