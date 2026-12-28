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
