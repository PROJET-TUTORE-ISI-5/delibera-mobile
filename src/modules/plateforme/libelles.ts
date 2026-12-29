import type { Ton } from "@/composants/ui";
import { avecLibelles } from "@/i18n/libelles";
import { traduire } from "@/i18n/traducteur";
import { locale, nombre } from "@/lib/format";

import type { EcoleCliente, StatutEcole } from "./types";

export const STATUTS_ECOLE = avecLibelles<StatutEcole, { ton: Ton }>(
  "plateforme.statuts",
  {
    ACTIVE: { ton: "vert" },
    SUSPENDUE: { ton: "rouge" },
  },
);

/** « SJI-001 · 51 comptes · 2FA exigée » (maquette « Écoles clientes »). */
export function resumeEcole(
  e: Pick<EcoleCliente, "code" | "comptes" | "doubleAuthentification">,
): string {
  const n = e.comptes.total;
  return [
    e.code,
    traduire("plateforme.comptes", { n }),
    e.doubleAuthentification ? traduire("plateforme.deuxFAExigee") : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** « 48 Mo », « 820 Ko », « 0 o ». */
export function volume(octets: number): string {
  if (octets >= 1024 * 1024)
    return traduire("plateforme.volume.mo", {
      n: nombre(Math.round(octets / (1024 * 1024))),
    });
  if (octets >= 1024)
    return traduire("plateforme.volume.ko", {
      n: nombre(Math.round(octets / 1024)),
    });
  return traduire("plateforme.volume.o", { n: octets });
}

/** Statuts dont le compte a un libellé au catalogue (`plateforme.deliberations.*`). */
const STATUTS_DELIBERATION = new Set([
  "EN_PREPARATION",
  "PRE_DELIBEREE",
  "EN_SEANCE",
  "ROUVERTE",
  "CLOTUREE",
]);

/** « 2 en séance · 3 pré-délibérées », ou « Aucune ». */
export function texteDeliberations(parStatut: Record<string, number>): string {
  const parties = Object.entries(parStatut)
    .filter(([, n]) => n > 0)
    .map(([s, n]) =>
      STATUTS_DELIBERATION.has(s)
        ? traduire(`plateforme.deliberations.${s}`, { n })
        : `${n} ${s.toLowerCase()}`,
    );
  return parties.length > 0
    ? parties.join(" · ")
    : traduire("plateforme.aucune");
}

/** « déc. » depuis « 2026-12 ». */
export function moisCourt(mois: string): string {
  const [a, m] = mois.split("-").map(Number);
  return new Intl.DateTimeFormat(locale(), { month: "short" }).format(
    new Date(a!, m! - 1, 1),
  );
}

/** « Décembre » depuis « 2026-12 ». */
export function moisLong(mois: string): string {
  const [a, m] = mois.split("-").map(Number);
  const texte = new Intl.DateTimeFormat(locale(), { month: "long" }).format(
    new Date(a!, m! - 1, 1),
  );
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}
