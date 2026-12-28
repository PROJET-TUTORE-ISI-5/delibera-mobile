import type { Ton } from "@/composants/ui";

import type { StatutCompte } from "./types";

export const STATUTS_COMPTE: Record<
  StatutCompte,
  { libelle: string; filtre: string; ton: Ton }
> = {
  ACTIF: { libelle: "Actif", filtre: "Actifs", ton: "vert" },
  EN_ATTENTE_ACTIVATION: {
    libelle: "En attente",
    filtre: "En attente",
    ton: "orange",
  },
  VERROUILLE: { libelle: "Verrouillé", filtre: "Verrouillés", ton: "rouge" },
  DESACTIVE: { libelle: "Désactivé", filtre: "Désactivés", ton: "neutre" },
  INVITATION_ENVOYEE: {
    libelle: "Invitation envoyée",
    filtre: "Invitations",
    ton: "bleu",
  },
};

/** Ordre des filtres et des compteurs (maquettes « Comptes » et « Accueil · administrateur »). */
export const ORDRE_STATUTS: readonly Exclude<
  StatutCompte,
  "INVITATION_ENVOYEE"
>[] = [
  "ACTIF",
  "EN_ATTENTE_ACTIVATION",
  "VERROUILLE",
  "DESACTIVE",
];

/** « Gestionnaire académique, Auditeur », ou « Aucun rôle ». */
export function texteRoles(roles: readonly string[]): string {
  return roles.length > 0 ? roles.join(", ") : "Aucun rôle";
}
