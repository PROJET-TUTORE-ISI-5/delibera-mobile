/** Événement à l'origine d'une notification (API, décision 0039). */
export type TypeNotification =
  | "JURY_DESIGNATION"
  | "SEANCE_OUVERTE"
  | "PV_A_SIGNER"
  | "RESULTATS_PUBLIES"
  | "RECLAMATION_ENREGISTREE"
  | "REOUVERTURE_DEMANDEE"
  | "REOUVERTURE_AUTORISEE"
  | "RECLAMATION_CLOTUREE";

/** GET /notifications : une notification de la cloche. */
export type NotificationVue = {
  id: number;
  type: TypeNotification;
  titre: string;
  message: string;
  /** Délibération concernée, pour ouvrir son suivi ; nulle sinon. */
  deliberationId: number | null;
  lue: boolean;
  /** Date et heure locales de l'API, ISO sans fuseau (« 2027-12-15T10:00:00 »). */
  creeLe: string;
};

/** Page Spring Data renvoyée par GET /notifications. */
export type PageNotifications = {
  content: NotificationVue[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
};
