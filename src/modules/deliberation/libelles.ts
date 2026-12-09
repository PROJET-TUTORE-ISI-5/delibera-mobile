import type { EtatDecision, StatutDeliberation } from "./types";

/** Libellés et couleurs des états, comme le DecisionBadge de Délibéra UI. Le libellé porte le sens. */
export const ETATS_DECISION: Record<EtatDecision, { libelle: string; ton: "vert" | "orange" | "rouge" }> = {
  ADMIS: { libelle: "Admis", ton: "vert" },
  ADMIS_APRES_RATTRAPAGE: { libelle: "Admis après rattrapage", ton: "vert" },
  SOUS_CONDITION: { libelle: "Sous condition", ton: "orange" },
  A_DELIBERER: { libelle: "À délibérer", ton: "orange" },
  AJOURNE: { libelle: "Ajourné", ton: "rouge" },
  BLOQUE_POUR_DETTE: { libelle: "Bloqué pour dette", ton: "rouge" },
};

export const STATUTS_DELIBERATION: Record<StatutDeliberation, string> = {
  EN_PREPARATION: "En préparation",
  PRE_DELIBEREE: "Pré-délibérée",
  EN_SEANCE: "En séance",
  CLOTUREE: "Clôturée",
  ROUVERTE: "Rouverte",
};
