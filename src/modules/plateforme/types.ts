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

/** Administrateur de l'école vu dans la fiche (décision 0045 de l'API). */
export type AdministrateurEcole = {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  /** ACTIF, EN_ATTENTE_ACTIVATION, INVITATION_ENVOYEE, VERROUILLE ou DESACTIVE. */
  statut: string;
  derniereConnexion: string | null;
  applicationEnregistree: boolean;
  /** N'a pas encore rejoint l'école : il peut être remplacé et son lien renvoyé. */
  enAttente: boolean;
};

/** POST et PUT /ecoles/{id}/administrateurs. */
export type IdentiteAdministrateur = {
  prenom: string;
  nom: string;
  email: string;
};

/** GET /ecoles/{id}/fiche. */
export type FicheEcole = {
  ecole: EcoleCliente;
  /** Le plus ancien des administrateurs ; nul s'il n'y en a aucun. */
  administrateur: AdministrateurEcole | null;
  /** Du plus ancien au plus récent ; absent d'une API d'avant la décision 0045. */
  administrateurs?: AdministrateurEcole[];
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
