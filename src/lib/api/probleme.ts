import { traduire } from "@/i18n/traducteur";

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

/** Statuts dont le message par défaut est au catalogue (`erreursApi.statuts.*`). */
const STATUTS_CONNUS = new Set([400, 401, 403, 404, 409, 422, 502]);

/**
 * Message par défaut d'un statut, dans la langue de l'interface (fiche 0019 du site). Le
 * `detail` de l'API, quand il existe, est affiché tel quel.
 */
function messageParStatut(status: number): string | undefined {
  return STATUTS_CONNUS.has(status) ? traduire(`erreursApi.statuts.${status}`) : undefined;
}

export class ErreurApi extends Error {
  readonly status: number;
  readonly code?: string;
  readonly probleme: ProblemDetail;

  constructor(probleme: ProblemDetail) {
    super(probleme.detail ?? probleme.title ?? messageParStatut(probleme.status) ?? traduire("erreursApi.inattendue"));
    this.name = "ErreurApi";
    this.status = probleme.status;
    this.code = probleme.code;
    this.probleme = probleme;
  }

  /** Message à afficher (langue de l'interface, ou `detail` de l'API ; sans détail technique). */
  get messageUtilisateur(): string {
    return this.probleme.detail ?? messageParStatut(this.status) ?? traduire("erreursApi.inattendue");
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
    detail: traduire("erreursApi.injoignable"),
  });
}

/** Message à afficher pour n'importe quelle erreur levée par un appel. */
export function messageErreur(erreur: unknown): string {
  if (erreur instanceof ErreurApi) return erreur.messageUtilisateur;
  return traduire("erreursApi.inattendue");
}
