import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/**
 * Seule donnée sensible gardée sur le téléphone (l'autre est le choix du thème, src/lib/theme) :
 * le jeton de renouvellement (décision 0008 de
 * delibera-core-api). Keychain (iOS) ou Keystore (Android), lisible seulement appareil déverrouillé,
 * jamais sauvegardé ni transféré sur un autre appareil. Le jeton d'accès reste en mémoire.
 */
const CLE = "delibera.jetonRenouvellement";

const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

/** Sur le web (aperçu de développement seulement), pas de stockage sûr : mémoire uniquement. */
let memoireWeb: string | null = null;

export async function lireJetonRenouvellement(): Promise<string | null> {
  if (Platform.OS === "web") return memoireWeb;
  return SecureStore.getItemAsync(CLE, OPTIONS);
}

export async function enregistrerJetonRenouvellement(jeton: string): Promise<void> {
  if (Platform.OS === "web") {
    memoireWeb = jeton;
    return;
  }
  await SecureStore.setItemAsync(CLE, jeton, OPTIONS);
}

export async function effacerJetonRenouvellement(): Promise<void> {
  if (Platform.OS === "web") {
    memoireWeb = null;
    return;
  }
  await SecureStore.deleteItemAsync(CLE, OPTIONS);
}

/**
 * Jeton de renouvellement de l'espace étudiant (décision 0048 de l'API) : même stockage sûr, clé
 * distincte. Les deux sessions ne se mêlent jamais.
 */
const CLE_ETUDIANT = "delibera.etudiant.jetonRenouvellement";
let memoireWebEtudiant: string | null = null;

export async function lireJetonEtudiant(): Promise<string | null> {
  if (Platform.OS === "web") return memoireWebEtudiant;
  return SecureStore.getItemAsync(CLE_ETUDIANT, OPTIONS);
}

export async function enregistrerJetonEtudiant(jeton: string): Promise<void> {
  if (Platform.OS === "web") {
    memoireWebEtudiant = jeton;
    return;
  }
  await SecureStore.setItemAsync(CLE_ETUDIANT, jeton, OPTIONS);
}

export async function effacerJetonEtudiant(): Promise<void> {
  if (Platform.OS === "web") {
    memoireWebEtudiant = null;
    return;
  }
  await SecureStore.deleteItemAsync(CLE_ETUDIANT, OPTIONS);
}
