import { appelerApi } from "@/lib/api/client";
import { config } from "@/lib/config";

import {
  codeFictif,
  connexionFictive,
  moiFictif,
  renouvellementFictif,
  renvoiFictif,
} from "./fictif";
import type { ConnexionReponse, JetonsMobile, Moi } from "./types";

/**
 * Routes d'authentification du client mobile (décision 0008 de delibera-core-api) : jamais de
 * cookie, le jeton de renouvellement voyage dans le corps.
 */
const AUTH = "/auth/mobile";

export function connecter(
  email: string,
  motDePasse: string,
): Promise<ConnexionReponse> {
  if (config.modeFictif) return connexionFictive(email, motDePasse);
  return appelerApi(`${AUTH}/connexion`, {
    methode: "POST",
    corps: { email, motDePasse },
  });
}

export function verifierCode(
  jetonEtape: string,
  code: string,
): Promise<ConnexionReponse> {
  if (config.modeFictif) return codeFictif(code);
  return appelerApi(`${AUTH}/code`, {
    methode: "POST",
    corps: { jetonEtape, code },
  });
}

export function renouveler(jetonRenouvellement: string): Promise<JetonsMobile> {
  if (config.modeFictif) return renouvellementFictif(jetonRenouvellement);
  return appelerApi(`${AUTH}/renouvellement`, {
    methode: "POST",
    corps: { jetonRenouvellement },
  });
}

/** Étape CODE_EMAIL : nouveau code et nouveau jeton d'étape, 45 s après le précédent (décision 0038). */
export function renvoyerCode(jetonEtape: string): Promise<ConnexionReponse> {
  if (config.modeFictif) return renvoiFictif();
  return appelerApi(`${AUTH}/code/renvoi`, {
    methode: "POST",
    corps: { jetonEtape },
  });
}

export async function deconnecter(jetonRenouvellement: string): Promise<void> {
  if (config.modeFictif) return;
  await appelerApi(`${AUTH}/deconnexion`, {
    methode: "POST",
    corps: { jetonRenouvellement },
  });
}

export function lireMoi(jetonAcces: string): Promise<Moi> {
  if (config.modeFictif) return moiFictif();
  return appelerApi("/moi", { jeton: jetonAcces });
}
