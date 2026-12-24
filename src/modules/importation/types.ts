/**
 * M5 – Import : contrat de GET /imports (ImportVue, page Spring Data), le même que
 * delibera-frontoffice (src/modules/importation/types.ts). Le mobile ne fait que consulter
 * l'historique : le téléversement et le contrôle des colonnes se font sur le site web.
 */

export type TypeDonnees =
  | "ETUDIANTS_INSCRIPTIONS"
  | "MAQUETTE"
  | "INSCRIPTIONS_PEDAGOGIQUES"
  | "NOTES"
  | "NOTES_RATTRAPAGE"
  | "ACQUIS";

export type StatutImport = "EN_ATTENTE" | "VALIDE";

/** Élément de GET /imports (sans le contenu du fichier). */
export type ImportVue = {
  id: number;
  type: TypeDonnees;
  nomFichier: string;
  anneeId: number;
  statut: StatutImport;
  dateImport: string;
  dateValidation: string | null;
  /** Fin de conservation de l'aperçu d'un import en attente. */
  expireLe: string | null;
  nbLignes: number;
  nbImportees: number;
  nbExclues: number;
  nbAnomalies: number;
};

/** Page de Spring Data, sérialisée à plat par l'API (comme GET /journal-audit). */
export type PageImports = {
  content: ImportVue[];
  totalElements: number;
};
