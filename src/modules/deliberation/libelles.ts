import type { Ton } from "@/composants/ui";
import { avecLibelles } from "@/i18n/libelles";
import { traduire } from "@/i18n/traducteur";

import type { EtatDecision, StatutDeliberation, StatutReclamation } from "./types";

/**
 * Libellés et couleurs des états, comme le DecisionBadge de Délibéra UI. Le libellé porte le sens.
 * Libellés au catalogue (`deliberation.*`), traduits à la lecture (`avecLibelles`).
 */
export const ETATS_DECISION = avecLibelles<EtatDecision, { ton: Ton }>("deliberation.etats", {
  ADMIS: { ton: "vert" },
  ADMIS_APRES_RATTRAPAGE: { ton: "vert" },
  SOUS_CONDITION: { ton: "orange" },
  A_DELIBERER: { ton: "orange" },
  AJOURNE: { ton: "rouge" },
  // Violet, distinct d'Ajourné : dette d'une année antérieure (DecisionBadge de Délibéra UI).
  BLOQUE_POUR_DETTE: { ton: "violet" },
});

/** Statut d'une délibération : libellé et ton de la pastille (maquette « Délibérations »). */
export const STATUTS_DELIBERATION = avecLibelles<StatutDeliberation, { ton: Ton }>("deliberation.statuts", {
  EN_PREPARATION: { ton: "neutre" },
  PRE_DELIBEREE: { ton: "bleu" },
  EN_SEANCE: { ton: "orange" },
  CLOTUREE: { ton: "neutre" },
  ROUVERTE: { ton: "orange" },
});

/** Filtres de la liste des délibérations (puces de la maquette), appliqués aux statuts renvoyés. */
export const FILTRES_DELIBERATIONS = [
  { valeur: "TOUTES", get libelle() { return traduire("deliberation.filtres.TOUTES"); }, statuts: null },
  { valeur: "EN_COURS", get libelle() { return traduire("deliberation.filtres.EN_COURS"); }, statuts: ["EN_SEANCE", "ROUVERTE"] },
  { valeur: "A_VENIR", get libelle() { return traduire("deliberation.filtres.A_VENIR"); }, statuts: ["EN_PREPARATION", "PRE_DELIBEREE"] },
  { valeur: "CLOTUREES", get libelle() { return traduire("deliberation.filtres.CLOTUREES"); }, statuts: ["CLOTUREE"] },
] as const satisfies readonly { valeur: string; libelle: string; statuts: readonly StatutDeliberation[] | null }[];

export type FiltreDeliberations = (typeof FILTRES_DELIBERATIONS)[number]["valeur"];

/** Qualité dans le jury, en pastille (maquette « Mon compte »). */
export const QUALITES_JURY = avecLibelles("deliberation.qualites", {
  PRESIDENT: { ton: "bleu" },
  MEMBRE: { ton: "neutre" },
} as const);

/** Statut d'une réclamation, en pastille (maquette « Réclamations »). */
export const STATUTS_RECLAMATION = avecLibelles<StatutReclamation, { ton: Ton }>("deliberation.reclamations", {
  RECUE: { ton: "bleu" },
  EN_INSTRUCTION: { ton: "orange" },
  ACCEPTEE: { ton: "vert" },
  REJETEE: { ton: "rouge" },
  HORS_DELAI: { ton: "neutre" },
});

