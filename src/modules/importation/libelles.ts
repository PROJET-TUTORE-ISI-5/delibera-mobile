import type { Ton } from "@/composants/ui";

import type { StatutImport, TypeDonnees } from "./types";

/** Libellés courts des types de données (maquette « Imports »). */
export const TYPES_DONNEES: Record<TypeDonnees, string> = {
  ETUDIANTS_INSCRIPTIONS: "Étudiants et inscriptions",
  MAQUETTE: "Maquette",
  INSCRIPTIONS_PEDAGOGIQUES: "Inscriptions pédagogiques",
  NOTES: "Notes",
  NOTES_RATTRAPAGE: "Notes de rattrapage",
  ACQUIS: "Acquis et équivalences",
};

export const STATUTS_IMPORT: Record<
  StatutImport,
  { libelle: string; ton: Ton }
> = {
  EN_ATTENTE: { libelle: "En attente", ton: "orange" },
  VALIDE: { libelle: "Validé", ton: "vert" },
};
