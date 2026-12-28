import type { Ton } from "@/composants/ui";
import { avecLibelles, textesTraduits } from "@/i18n/libelles";

import type { StatutImport, TypeDonnees } from "./types";

/** Libellés courts des types de données (maquette « Imports »), au catalogue (`importation.types`). */
export const TYPES_DONNEES = textesTraduits<TypeDonnees>("importation.types", [
  "ETUDIANTS_INSCRIPTIONS",
  "MAQUETTE",
  "INSCRIPTIONS_PEDAGOGIQUES",
  "NOTES",
  "NOTES_RATTRAPAGE",
  "ACQUIS",
]);

export const STATUTS_IMPORT = avecLibelles<StatutImport, { ton: Ton }>("importation.statuts", {
  EN_ATTENTE: { ton: "orange" },
  VALIDE: { ton: "vert" },
});
