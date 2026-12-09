/**
 * Types de M9 – Audit (CU11), identiques aux records de l'API (`VuesAudit` de delibera-core-api) et
 * à delibera-frontoffice (src/modules/audit/types.ts). Dates en UTC (ISO 8601).
 */

export type CategorieAction = "SECURITE" | "NOTE" | "DELIBERATION" | "AUTRE";

export type EntreeAudit = {
  id: number;
  dateAction: string;
  utilisateurId: number | null;
  auteur: string | null;
  adresseIp: string | null;
  action: string;
  libelleAction: string;
  categorieAction: CategorieAction;
  entite: string | null;
  entiteId: number | null;
  deliberationId: number | null;
  resume: string | null;
  motif: string | null;
};

export type ValeurJson = string | number | boolean | null | ValeurJson[] | { [champ: string]: ValeurJson };

/** GET /journal-audit/{id}. */
export type DetailEntreeAudit = {
  entree: EntreeAudit;
  ancienneValeur: ValeurJson;
  nouvelleValeur: ValeurJson;
  historique: EntreeAudit[];
};

/** GET /journal-audit : page de Spring Data (50 entrées). `number` commence à 0. */
export type PageEntrees = {
  content: EntreeAudit[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
};
