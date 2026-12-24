import type { Ton } from "@/composants/ui";

import type { EcoleCliente, StatutEcole } from "./types";

export const STATUTS_ECOLE: Record<StatutEcole, { libelle: string; ton: Ton }> =
  {
    ACTIVE: { libelle: "Active", ton: "vert" },
    SUSPENDUE: { libelle: "Suspendue", ton: "rouge" },
  };

/** « SJI-001 · 51 comptes · 2FA exigée » (maquette « Écoles clientes »). */
export function resumeEcole(
  e: Pick<EcoleCliente, "code" | "comptes" | "doubleAuthentification">,
): string {
  const n = e.comptes.total;
  return [
    e.code,
    `${n} compte${n > 1 ? "s" : ""}`,
    e.doubleAuthentification ? "2FA exigée" : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** « 48 Mo », « 820 Ko », « 0 o ». */
export function volume(octets: number): string {
  if (octets >= 1024 * 1024)
    return `${Math.round(octets / (1024 * 1024)).toLocaleString("fr-FR")} Mo`;
  if (octets >= 1024)
    return `${Math.round(octets / 1024).toLocaleString("fr-FR")} Ko`;
  return `${octets} o`;
}

const STATUTS_DELIBERATION: Record<string, [string, string]> = {
  EN_PREPARATION: ["en préparation", "en préparation"],
  PRE_DELIBEREE: ["pré-délibérée", "pré-délibérées"],
  EN_SEANCE: ["en séance", "en séance"],
  ROUVERTE: ["rouverte", "rouvertes"],
  CLOTUREE: ["clôturée", "clôturées"],
};

/** « 2 en séance · 3 pré-délibérées », ou « Aucune ». */
export function texteDeliberations(parStatut: Record<string, number>): string {
  const parties = Object.entries(parStatut)
    .filter(([, n]) => n > 0)
    .map(([s, n]) => {
      const [un, plusieurs] = STATUTS_DELIBERATION[s] ?? [
        s.toLowerCase(),
        s.toLowerCase(),
      ];
      return `${n} ${n > 1 ? plusieurs : un}`;
    });
  return parties.length > 0 ? parties.join(" · ") : "Aucune";
}

/** « déc. » depuis « 2026-12 ». */
export function moisCourt(mois: string): string {
  const [a, m] = mois.split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", { month: "short" }).format(
    new Date(a!, m! - 1, 1),
  );
}

/** « Décembre » depuis « 2026-12 ». */
export function moisLong(mois: string): string {
  const [a, m] = mois.split("-").map(Number);
  const texte = new Intl.DateTimeFormat("fr-FR", { month: "long" }).format(
    new Date(a!, m! - 1, 1),
  );
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}
