import type { DesignationJury } from "@/lib/permissions";

/**
 * Contrat des routes /api/v1/auth/mobile/* (décision 0008 de delibera-core-api) et de GET /moi
 * (MonCompteReponse). Les routes mobiles ne sont pas encore codées dans l'API : ces types suivent
 * la décision ; vérifiez-les dans le Swagger dès qu'elles existent.
 */

/** CODE_EMAIL : compte sans application d'authentification, code reçu par e-mail (décision 0038). */
export type EtapeConnexion =
  "CODE_TOTP" | "CODE_EMAIL" | "CHANGEMENT_MOT_DE_PASSE" | "ENROLEMENT_TOTP";

export type IdentiteConnexion = {
  prenom?: string;
  nom?: string;
  email?: string;
  nomEcole?: string;
  sigleEcole?: string;
};

/** Session ouverte sur mobile : le jeton de renouvellement est dans le corps (décision 0008). */
export type JetonsMobile = {
  jetonAcces: string;
  /** Validité du jeton d'accès, en secondes. */
  expireDans: number;
  jetonRenouvellement: string;
  /** Secondes restantes avant la fin de la session (12 h au plus). */
  sessionExpireDans: number;
};

export type ConnexionReponse = {
  statut: "SESSION_OUVERTE" | "ETAPE_REQUISE";
  session?: JetonsMobile;
  etape?: EtapeConnexion;
  jetonEtape?: string;
  jetonEtapeExpireDans?: number;
  identite?: IdentiteConnexion;
  tentativesRestantes?: number;
};

export type Affectation = {
  code: string;
  libelle: string;
  perimetre: {
    type: "ECOLE" | "CYCLE" | "NIVEAU";
    id: number | null;
    libelle: string | null;
  };
  dateDebut: string;
  dateFin: string | null;
};

/** GET /api/v1/moi. */
export type Moi = {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  creeLe: string;
  ecole: { id: number; nom: string; sigle: string } | null;
  administrateurPlateforme: boolean;
  roles: Affectation[];
  permissions: string[];
  /** Jurys où l'utilisateur est désigné, clôturés compris. */
  jurys: DesignationJury[];
  motDePasseModifieLe: string | null;
  doubleAuthentification: { exigee: boolean; enregistreeLe: string | null };
  /**
   * Autres écoles où le compte peut travailler, par nom (décision 0044 de l'API) ; absent des
   * versions antérieures de l'API.
   */
  autresEcoles?: { id: number; nom: string; sigle: string }[];
};
