import type { AppelAuthentifie } from "@/lib/api/client";
import { config } from "@/lib/config";

import { importsFictifs } from "./fictif";
import type { ImportVue, PageImports } from "./types";

/**
 * GET /imports : historique des imports de l'école (DONNEES_IMPORTER ou RATTRAPAGE_SAISIR), du
 * plus récent au plus ancien. L'école vient du jeton (BNF12).
 */
export async function lireImports(
  appeler: AppelAuthentifie,
  taille = 20,
): Promise<ImportVue[]> {
  if (config.modeFictif) return (await importsFictifs(taille)).content;
  const page = await appeler<PageImports>("/imports", {
    parametres: { size: taille, sort: "dateImport,desc" },
  });
  return page.content;
}

/** Heures restantes avant l'expiration de l'aperçu (arrondi supérieur), ou null. */
export function heuresRestantes(
  i: ImportVue,
  maintenant = new Date(),
): number | null {
  if (i.statut !== "EN_ATTENTE" || !i.expireLe) return null;
  // Date et heure UTC, sans fuseau (VuesImport).
  const utc = /[zZ]|[+-]\d\d:\d\d$/.test(i.expireLe)
    ? i.expireLe
    : `${i.expireLe}Z`;
  const ms = new Date(utc).getTime() - maintenant.getTime();
  return ms > 0 ? Math.ceil(ms / 3_600_000) : 0;
}
