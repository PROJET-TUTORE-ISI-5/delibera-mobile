import type { Ton } from "@/composants/ui";

import type { EtatDecision, StatutDeliberation } from "./types";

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

export const STATUTS_DELIBERATION: Record<StatutDeliberation, string> = {
  EN_PREPARATION: "En préparation",
  PRE_DELIBEREE: "Pré-délibérée",
  EN_SEANCE: "En séance",
  CLOTUREE: "Clôturée",
  ROUVERTE: "Rouverte",
};
