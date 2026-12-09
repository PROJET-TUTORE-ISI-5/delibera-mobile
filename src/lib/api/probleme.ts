/**
 * Erreurs de l'API au format RFC 9457 (application/problem+json), produites par GestionnaireErreurs
 * dans delibera-core-api. Le client s'appuie toujours sur `code`, jamais sur le texte du message.
 * Repris de delibera-frontoffice (src/lib/api/probleme.ts).
 */

export type Violation = { champ: string; message: string };

export type ProblemDetail = {
  type?: string;
  title?: string;
  status: number;
  detail?: string;
  /** Code d'erreur métier stable : MOTIF_OBLIGATOIRE, MODIFICATION_CONCURRENTE… */
  code?: string;
  /** Erreurs de validation champ par champ (400). */
  violations?: Violation[];
  [extension: string]: unknown;
};

/** Codes produits par l'application elle-même. */
export const CODES_CLIENT = {
  API_INJOIGNABLE: "API_INJOIGNABLE",
  REPONSE_INVALIDE: "REPONSE_INVALIDE",
} as const;

const MESSAGES_PAR_STATUT: Record<number, string> = {
  400: "Certaines informations sont invalides.",
  401: "Votre session a expiré. Reconnectez-vous.",
  403: "Vous n'avez pas les droits nécessaires pour cette action.",
  404: "L'élément demandé est introuvable.",
  409: "Le dossier a été modifié par quelqu'un d'autre. Il a été rechargé : vérifiez puis recommencez.",
  422: "L'opération n'est pas permise dans l'état actuel.",
  502: "Le serveur de la plateforme est injoignable. Réessayez dans un instant.",
};

export class ErreurApi extends Error {
  readonly status: number;
  readonly code?: string;
  readonly probleme: ProblemDetail;

  constructor(probleme: ProblemDetail) {
    super(probleme.detail ?? probleme.title ?? MESSAGES_PAR_STATUT[probleme.status] ?? "Erreur inattendue.");
    this.name = "ErreurApi";
    this.status = probleme.status;
    this.code = probleme.code;
    this.probleme = probleme;
  }

  /** Message à afficher (en français, sans détail technique). */
  get messageUtilisateur(): string {
    return this.probleme.detail ?? MESSAGES_PAR_STATUT[this.status] ?? "Une erreur inattendue est survenue.";
  }

  /** Erreurs de validation indexées par champ. */
  get erreursParChamp(): Record<string, string> {
    return Object.fromEntries((this.probleme.violations ?? []).map((v) => [v.champ, v.message]));
  }
}

export function apiInjoignable(): ErreurApi {
  return new ErreurApi({
    status: 502,
    code: CODES_CLIENT.API_INJOIGNABLE,
    detail: "Le serveur de la plateforme est injoignable. Vérifiez votre connexion, puis réessayez.",
  });
}

/** Message à afficher pour n'importe quelle erreur levée par un appel. */
export function messageErreur(erreur: unknown): string {
  if (erreur instanceof ErreurApi) return erreur.messageUtilisateur;
  return "Une erreur inattendue est survenue.";
}
