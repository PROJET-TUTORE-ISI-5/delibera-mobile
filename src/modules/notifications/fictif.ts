import type { NotificationVue } from "./types";

/** Notifications fictives (inventées, aucune donnée réelle), en mémoire jusqu'au rechargement. */

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

function ilYA(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString().slice(0, 19);
}

const NOTIFICATIONS: NotificationVue[] = [
  {
    id: 3,
    type: "REOUVERTURE_DEMANDEE",
    titre: "Réouverture à autoriser",
    message:
      "La réouverture de ING1 2026-2027 est demandée pour la réclamation REC-2026-2027-0001.",
    deliberationId: 1,
    lue: false,
    creeLe: ilYA(12),
  },
  {
    id: 2,
    type: "SEANCE_OUVERTE",
    titre: "Séance ouverte",
    message: "La séance du jury de ING1 2026-2027 est ouverte.",
    deliberationId: 1,
    lue: false,
    creeLe: ilYA(180),
  },
  {
    id: 1,
    type: "JURY_DESIGNATION",
    titre: "Désignation dans un jury",
    message: "Vous présidez le jury de ING1 2026-2027.",
    deliberationId: 1,
    lue: true,
    creeLe: ilYA(3 * 24 * 60),
  },
];

export async function notificationsFictives(): Promise<NotificationVue[]> {
  await attendre(200);
  return structuredClone(NOTIFICATIONS);
}

export async function nonLuesFictives(): Promise<number> {
  await attendre(100);
  return NOTIFICATIONS.filter((n) => !n.lue).length;
}

export async function marquerLueFictive(id: number): Promise<void> {
  await attendre(100);
  const n = NOTIFICATIONS.find((x) => x.id === id);
  if (n) n.lue = true;
}

export async function marquerToutesLuesFictives(): Promise<number> {
  await attendre(150);
  const nonLues = NOTIFICATIONS.filter((n) => !n.lue);
  for (const n of nonLues) n.lue = true;
  return nonLues.length;
}
