import { Stack } from "expo-router";

/**
 * Pile de l'onglet Écoles (console de la plateforme). Pas d'en-tête natif : la liste a son titre
 * d'écran, les écrans empilés affichent l'en-tête de la maquette (<Ecran entete={…} />).
 */
export default function EcolesLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
