import { ETATS_DECISION } from "@/modules/deliberation/libelles";
import type { EtatDecision } from "@/modules/deliberation/types";

import { Pastille } from "./ui";

/** État de décision : libellé et couleur du DecisionBadge de Délibéra UI, jamais d'autres. */
export function BadgeDecision({ etat }: { etat: EtatDecision }) {
  const { libelle, ton } = ETATS_DECISION[etat];
  return <Pastille libelle={libelle} ton={ton} />;
}
