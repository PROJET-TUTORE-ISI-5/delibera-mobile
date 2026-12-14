import { Stack } from "expo-router";

/**
 * Pile de l'onglet Journal. Pas d'en-tête natif : la liste a son titre d'écran, le détail affiche
 * l'en-tête de la maquette (<Ecran entete={…} />).
 */
export default function JournalLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
