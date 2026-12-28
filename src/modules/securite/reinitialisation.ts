import { appelerApi } from "@/lib/api/client";
import { ErreurApi } from "@/lib/api/probleme";
import { config } from "@/lib/config";

import { evaluerMotDePasse } from "./mot-de-passe";
import { traduire } from "@/i18n/traducteur";

/**
 * CU18 – Mot de passe oublié (maquette « 1 bis · Mot de passe oublié »). Routes publiques de
 * delibera-core-api, communes au site web : le lien de l'e-mail ouvre la page web, qui propose
 * d'ouvrir l'application (delibera://reinitialisation?jeton=…, décision 0037).
 */

/** Durée de validité du lien (30 min), affichée sur l'écran « Vérifiez vos e-mails ». */
export const VALIDITE_LIEN_MINUTES = 30;

/** POST /auth/mot-de-passe-oublie : 202 pour toute adresse, même inconnue (rien n'est révélé). */
export async function demanderLien(email: string): Promise<void> {
  if (config.modeFictif) return attendre(300);
  await appelerApi("/auth/mot-de-passe-oublie", {
    methode: "POST",
    corps: { email },
  });
}

/** POST /auth/reinitialisation/contexte : adresse du compte d'un lien valable, sinon LIEN_INVALIDE. */
export async function lireContexte(jeton: string): Promise<string> {
  if (config.modeFictif) {
    await attendre(200);
    if (!jetonFictifValable(jeton)) throw lienInvalide();
    return EMAIL_FICTIF;
  }
  const { email } = await appelerApi<{ email: string }>(
    "/auth/reinitialisation/contexte",
    {
      methode: "POST",
      corps: { jeton },
    },
  );
  return email;
}

/** POST /auth/reinitialisation : nouveau mot de passe ; les sessions ouvertes sont fermées. */
export async function reinitialiser(
  jeton: string,
  nouveauMotDePasse: string,
): Promise<void> {
  if (config.modeFictif) {
    await attendre(300);
    if (!jetonFictifValable(jeton)) throw lienInvalide();
    const { criteres } = evaluerMotDePasse(nouveauMotDePasse);
    const refusees = Object.entries(criteres)
      .filter(([, ok]) => !ok)
      .map(([cle]) => cle);
    if (refusees.length > 0)
      throw new ErreurApi({
        status: 422,
        code: "MOT_DE_PASSE_NON_CONFORME",
        reglesNonRespectees: refusees,
      });
    UTILISES.add(jeton);
    return;
  }
  await appelerApi("/auth/reinitialisation", {
    methode: "POST",
    corps: { jeton, nouveauMotDePasse },
  });
}

// --- Mode fictif : tout jeton vaut, sauf « expire » et un jeton déjà utilisé. ---

const EMAIL_FICTIF = "aline.abena@ecole.test";
const UTILISES = new Set<string>();
const attendre = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const jetonFictifValable = (jeton: string) =>
  jeton !== "expire" && !UTILISES.has(jeton);
const lienInvalide = () =>
  new ErreurApi({
    status: 401,
    code: "LIEN_INVALIDE",
    detail: traduire("erreursApi.lienInvalide"),
  });
