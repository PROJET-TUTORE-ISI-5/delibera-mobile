import { traduire } from "@/i18n/traducteur";
import { locale } from "@/lib/format";
import type { AppelAuthentifie } from "@/lib/api/client";
import { config } from "@/lib/config";

import {
  marquerLueFictive,
  marquerToutesLuesFictives,
  nonLuesFictives,
  notificationsFictives,
} from "./fictif";
import type { NotificationVue, PageNotifications } from "./types";

/**
 * Cloche (API M10, décision 0039) : chacun ne lit que ses notifications, conservées 15 jours. Un
 * compte de la plateforme, sans école, n'a pas de cloche (403).
 */

/** GET /notifications : les plus récentes d'abord. */
export async function lireNotifications(
  appeler: AppelAuthentifie,
  taille = 30,
): Promise<NotificationVue[]> {
  if (config.modeFictif) return notificationsFictives();
  const page = await appeler<PageNotifications>("/notifications", {
    parametres: { page: 0, size: taille },
  });
  return page.content;
}

/** GET /notifications/non-lues : nombre de la pastille. */
export async function lireNombreNonLues(
  appeler: AppelAuthentifie,
): Promise<number> {
  if (config.modeFictif) return nonLuesFictives();
  const { nombre } = await appeler<{ nombre: number }>(
    "/notifications/non-lues",
  );
  return nombre;
}

/** POST /notifications/{id}/lue. */
export async function marquerLue(
  appeler: AppelAuthentifie,
  id: number,
): Promise<void> {
  if (config.modeFictif) return marquerLueFictive(id);
  await appeler(`/notifications/${id}/lue`, { methode: "POST" });
}

/** POST /notifications/lues : rend le nombre de notifications marquées. */
export async function marquerToutesLues(
  appeler: AppelAuthentifie,
): Promise<number> {
  if (config.modeFictif) return marquerToutesLuesFictives();
  const { nombre } = await appeler<{ nombre: number }>("/notifications/lues", {
    methode: "POST",
  });
  return nombre;
}

/** Écran ouvert au toucher : le suivi de la délibération concernée, ou rien. */
export function cheminNotification(
  n: Pick<NotificationVue, "deliberationId">,
): `/deliberations/${number}` | null {
  return n.deliberationId ? `/deliberations/${n.deliberationId}` : null;
}

/** Date relative courte : « à l'instant », « il y a 5 min », « il y a 3 h », « hier », la date. */
export function dateRelative(
  creeLe: string,
  maintenant: Date = new Date(),
): string {
  const date = new Date(creeLe);
  if (Number.isNaN(date.getTime())) return "";
  const minutes = Math.floor((maintenant.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return traduire("notifications.instant");
  if (minutes < 60) return traduire("notifications.minutes", { n: minutes });
  const heures = Math.floor(minutes / 60);
  if (heures < 24) return traduire("notifications.heures", { n: heures });
  if (heures < 48) return traduire("notifications.hier");
  return date.toLocaleDateString(locale());
}
