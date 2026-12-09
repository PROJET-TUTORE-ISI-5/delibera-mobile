import { useColorScheme } from "react-native";

import { COULEURS } from "./couleurs";

/**
 * Couleurs du thème en valeurs brutes, pour les props qui n'acceptent pas de className (barre
 * d'onglets, placeholderTextColor, ActivityIndicator). Ailleurs, utilisez les classes NativeWind.
 */
export function useCouleurs() {
  return useColorScheme() === "dark" ? COULEURS.sombre : COULEURS.clair;
}
