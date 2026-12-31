import type { AppelAuthentifie } from "@/lib/api/client";
import { config } from "@/lib/config";

/** Notifications push de l'API (décision 0051) : inscrire ou retirer ce téléphone. */

/** PUT /notifications/appareils : inscrit ce téléphone pour le compte connecté. */
export async function inscrireAppareil(
  appeler: AppelAuthentifie,
  jeton: string,
  libelle: string | null,
): Promise<void> {
  if (config.modeFictif) return;
  await appeler("/notifications/appareils", {
    methode: "PUT",
    corps: { canal: "EXPO", jeton, libelle },
  });
}

/** POST /notifications/appareils/retrait : retire ce téléphone du compte connecté. */
export async function retirerAppareil(appeler: AppelAuthentifie, jeton: string): Promise<void> {
  if (config.modeFictif) return;
  await appeler("/notifications/appareils/retrait", { methode: "POST", corps: { jeton } });
}
