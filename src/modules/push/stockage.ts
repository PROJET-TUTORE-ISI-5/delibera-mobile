import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/**
 * Réglages push de ce téléphone (décision 0051 de l'API) : le choix de chaque compte, le fait que
 * la permission a déjà été demandée une fois, et le dernier jeton inscrit (pour le retirer à la
 * déconnexion). Rien de sensible : le jeton n'ouvre aucun accès.
 */
const DEMANDEE = "delibera.push.demandee";
const JETON = "delibera.push.jeton";
const choix = (compteId: number) => `delibera.push.choix.${compteId}`;

const memoireWeb = new Map<string, string>();

async function lire(cle: string): Promise<string | null> {
  if (Platform.OS === "web") return memoireWeb.get(cle) ?? null;
  return SecureStore.getItemAsync(cle);
}

async function ecrire(cle: string, valeur: string | null): Promise<void> {
  if (Platform.OS === "web") {
    if (valeur === null) memoireWeb.delete(cle);
    else memoireWeb.set(cle, valeur);
    return;
  }
  if (valeur === null) await SecureStore.deleteItemAsync(cle);
  else await SecureStore.setItemAsync(cle, valeur);
}

/** Choix du compte sur ce téléphone : activé, coupé, ou jamais fait (null). */
export async function lireChoix(compteId: number): Promise<boolean | null> {
  const valeur = await lire(choix(compteId));
  return valeur === null ? null : valeur === "oui";
}

export async function enregistrerChoix(compteId: number, actif: boolean): Promise<void> {
  await ecrire(choix(compteId), actif ? "oui" : "non");
}

/** La permission du système a-t-elle déjà été demandée sur ce téléphone ? */
export async function permissionDejaDemandee(): Promise<boolean> {
  return (await lire(DEMANDEE)) === "oui";
}

export async function noterPermissionDemandee(): Promise<void> {
  await ecrire(DEMANDEE, "oui");
}

export async function lireJetonInscrit(): Promise<string | null> {
  return lire(JETON);
}

export async function enregistrerJetonInscrit(jeton: string | null): Promise<void> {
  await ecrire(JETON, jeton);
}
