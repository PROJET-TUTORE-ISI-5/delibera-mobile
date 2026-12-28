import type { Ton } from "@/composants/ui";
import { avecLibelles } from "@/i18n/libelles";
import { traduire } from "@/i18n/traducteur";

import type { StatutCompte } from "./types";

/** Statut d'un compte : libellé et filtre au catalogue (`comptes.statuts`, `comptes.filtres`), lus à la lecture. */
export const STATUTS_COMPTE = avecLibelles<StatutCompte, { readonly filtre: string; ton: Ton }>(
  "comptes.statuts",
  Object.fromEntries(
    (
      [
        ["ACTIF", "vert"],
        ["EN_ATTENTE_ACTIVATION", "orange"],
        ["VERROUILLE", "rouge"],
        ["DESACTIVE", "neutre"],
        ["INVITATION_ENVOYEE", "bleu"],
      ] as const
    ).map(([statut, ton]) => [
      statut,
      Object.defineProperty({ ton } as { readonly filtre: string; ton: Ton }, "filtre", {
        enumerable: true,
        get: () => traduire(`comptes.filtres.${statut}`),
      }),
    ]),
  ) as Record<StatutCompte, { readonly filtre: string; ton: Ton }>,
);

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
  return roles.length > 0 ? roles.join(", ") : traduire("comptes.aucunRole");
}
