import type { Ton } from "@/composants/ui";

import type { EtatDecision, StatutDeliberation, StatutReclamation } from "./types";

/** Libellés et couleurs des états, comme le DecisionBadge de Délibéra UI. Le libellé porte le sens. */
export const ETATS_DECISION: Record<EtatDecision, { libelle: string; ton: Ton }> = {
  ADMIS: { libelle: "Admis", ton: "vert" },
  ADMIS_APRES_RATTRAPAGE: { libelle: "Admis après rattrapage", ton: "vert" },
  SOUS_CONDITION: { libelle: "Sous condition", ton: "orange" },
  A_DELIBERER: { libelle: "À délibérer", ton: "orange" },
  AJOURNE: { libelle: "Ajourné", ton: "rouge" },
  // Violet, distinct d'Ajourné : dette d'une année antérieure (DecisionBadge de Délibéra UI).
  BLOQUE_POUR_DETTE: { libelle: "Bloqué pour dette", ton: "violet" },
};

/** Statut d'une délibération : libellé et ton de la pastille (maquette « Délibérations »). */
export const STATUTS_DELIBERATION: Record<StatutDeliberation, { libelle: string; ton: Ton }> = {
  EN_PREPARATION: { libelle: "En préparation", ton: "neutre" },
  PRE_DELIBEREE: { libelle: "Pré-délibérée", ton: "bleu" },
  EN_SEANCE: { libelle: "En séance", ton: "orange" },
  CLOTUREE: { libelle: "Clôturée", ton: "neutre" },
  ROUVERTE: { libelle: "Rouverte", ton: "orange" },
};

/** Filtres de la liste des délibérations (puces de la maquette), appliqués aux statuts renvoyés. */
export const FILTRES_DELIBERATIONS = [
  { valeur: "TOUTES", libelle: "Toutes", statuts: null },
  { valeur: "EN_COURS", libelle: "En cours", statuts: ["EN_SEANCE", "ROUVERTE"] },
  { valeur: "A_VENIR", libelle: "À venir", statuts: ["EN_PREPARATION", "PRE_DELIBEREE"] },
  { valeur: "CLOTUREES", libelle: "Clôturées", statuts: ["CLOTUREE"] },
] as const satisfies readonly { valeur: string; libelle: string; statuts: readonly StatutDeliberation[] | null }[];

export type FiltreDeliberations = (typeof FILTRES_DELIBERATIONS)[number]["valeur"];

/** Qualité dans le jury, en pastille (maquette « Mon compte »). */
export const QUALITES_JURY = {
  PRESIDENT: { libelle: "Président", ton: "bleu" },
  MEMBRE: { libelle: "Membre", ton: "neutre" },
} as const satisfies Record<string, { libelle: string; ton: Ton }>;

/** Statut d'une réclamation, en pastille (maquette « Réclamations »). */
export const STATUTS_RECLAMATION: Record<StatutReclamation, { libelle: string; ton: Ton }> = {
  RECUE: { libelle: "Reçue", ton: "bleu" },
  EN_INSTRUCTION: { libelle: "En instruction", ton: "orange" },
  ACCEPTEE: { libelle: "Acceptée", ton: "vert" },
  REJETEE: { libelle: "Rejetée", ton: "rouge" },
  HORS_DELAI: { libelle: "Hors délai", ton: "neutre" },
};

