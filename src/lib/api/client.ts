import { config } from "@/lib/config";

import {
  apiInjoignable,
  CODES_CLIENT,
  ErreurApi,
  type ProblemDetail,
} from "./probleme";

export type Methode = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type OptionsAppel = {
  methode?: Methode;
  corps?: unknown;
  parametres?: Record<string, string | number | boolean | undefined | null>;
  /** Jeton d'accès (Authorization: Bearer). */
  jeton?: string;
  signal?: AbortSignal;
  /** « binaire » : fichier (PDF, XLSX, logo) renvoyé en ArrayBuffer au lieu de JSON. */
  reponse?: "json" | "binaire";
};

/** Adresse complète d'une route de l'API : `chemin` commence après /api/v1. */
export function urlApi(
  chemin: string,
  parametres?: OptionsAppel["parametres"],
): string {
  const url = `${config.apiUrl}/api/v1${chemin.startsWith("/") ? chemin : `/${chemin}`}`;
  const requete = Object.entries(parametres ?? {})
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(
      ([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`,
    )
    .join("&");
  return requete ? `${url}?${requete}` : url;
}

async function lireProbleme(reponse: Response): Promise<ProblemDetail> {
  try {
    const corps = (await reponse.json()) as Partial<ProblemDetail>;
    return { ...corps, status: reponse.status };
  } catch {
    return { status: reponse.status };
  }
}

/**
 * Appel brut à l'API, sans gestion de session. Lève ErreurApi pour toute réponse en erreur ou si
 * le serveur ne répond pas. Une réponse 204, ou au corps vide, donne `undefined`.
 */
export async function appelerApi<T>(
  chemin: string,
  options: OptionsAppel = {},
): Promise<T> {
  const {
    methode = "GET",
    corps,
    parametres,
    jeton,
    signal,
    reponse: format = "json",
  } = options;
  const delai = new AbortController();
  const minuterie = setTimeout(() => delai.abort(), config.delaiApi);
  signal?.addEventListener("abort", () => delai.abort());

  let reponse: Response;
  try {
    reponse = await fetch(urlApi(chemin, parametres), {
      method: methode,
      headers: {
        // Binaire : PDF, XLSX ou logo (PNG, SVG) ; une erreur reste au format problem+json.
        Accept: format === "binaire" ? "*/*" : "application/json",
        // FormData (logo) : fetch pose lui-même le type multipart et sa frontière.
        ...(corps !== undefined && !(corps instanceof FormData)
          ? { "Content-Type": "application/json" }
          : {}),
        ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}),
      },
      body:
        corps === undefined
          ? undefined
          : corps instanceof FormData
            ? corps
            : JSON.stringify(corps),
      signal: delai.signal,
    });
  } catch {
    throw apiInjoignable();
  } finally {
    clearTimeout(minuterie);
  }

  if (!reponse.ok) throw new ErreurApi(await lireProbleme(reponse));
  if (reponse.status === 204) return undefined as T;
  if (format === "binaire") return (await reponse.arrayBuffer()) as T;
  try {
    // Corps vide (202 de POST /auth/mot-de-passe-oublie, par exemple) : rien à lire.
    const texte = await reponse.text();
    return (texte.trim() === "" ? undefined : JSON.parse(texte)) as T;
  } catch {
    throw new ErreurApi({
      status: reponse.status,
      code: CODES_CLIENT.REPONSE_INVALIDE,
    });
  }
}

export type AppelAuthentifie = <T>(
  chemin: string,
  options?: Omit<OptionsAppel, "jeton">,
) => Promise<T>;

/**
 * Appels authentifiés : ajoute le jeton d'accès ; sur un 401, renouvelle la session une fois puis
 * rejoue l'appel. Si le renouvellement échoue, `surSessionPerdue` est appelé et l'erreur remonte.
 */
export function creerAppelAuthentifie(dependances: {
  lireJeton: () => string | null;
  /** Renvoie le nouveau jeton d'accès, ou lève ErreurApi si la session est perdue. */
  renouveler: () => Promise<string>;
  surSessionPerdue: (erreur: ErreurApi) => void;
}): AppelAuthentifie {
  return async function appeler<T>(
    chemin: string,
    options: Omit<OptionsAppel, "jeton"> = {},
  ) {
    const jeton = dependances.lireJeton();
    try {
      if (!jeton) throw new ErreurApi({ status: 401 });
      return await appelerApi<T>(chemin, { ...options, jeton });
    } catch (erreur) {
      if (!(erreur instanceof ErreurApi) || erreur.status !== 401) throw erreur;
      let nouveauJeton: string;
      try {
        nouveauJeton = await dependances.renouveler();
      } catch (refus) {
        const perte = refus instanceof ErreurApi ? refus : erreur;
        dependances.surSessionPerdue(perte);
        throw perte;
      }
      return appelerApi<T>(chemin, { ...options, jeton: nouveauJeton });
    }
  };
}
