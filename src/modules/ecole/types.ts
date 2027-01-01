/** GET /api/v1/ecoles/courante (EcoleCouranteReponse de delibera-core-api). */
export type EcoleCourante = {
  code: string;
  nom: string;
  sigle: string;
  fuseauHoraire: string;
  doubleAuthentification: boolean;
  /** Un logo est déposé (GET /ecoles/courante/logo, décision 0034). */
  logo: boolean;
  /** Présent seulement avec PARAM_GERER. */
  nombreComptesActifs: number | null;
};

/**
 * Logo prêt à afficher : PNG en adresse data, ou SVG (nettoyé par l'API, décision 0034).
 * `proportion` (largeur sur hauteur) : le logo peut avoir toutes proportions (décision 0052) ;
 * absente, le logo est traité comme carré.
 */
export type LogoEcole = { proportion?: number } & (
  { type: "png"; uri: string } | { type: "svg"; xml: string }
);

/** Corps de PATCH /ecoles/courante (PARAM_GERER) : un champ absent ne change pas. */
export type ParametresEcole = {
  nom?: string;
  sigle?: string;
  doubleAuthentification?: boolean;
};

/** Fichier choisi sur l'appareil (expo-document-picker). */
export type FichierLogo = {
  uri: string;
  name: string;
  type: string;
  size?: number;
};
