import { Stack } from "expo-router";

import { useCouleurs } from "@/theme/use-couleurs";

export default function DeliberationsLayout() {
  const couleurs = useCouleurs();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: couleurs["bg-surface"] },
        headerTintColor: couleurs["brand-blue-deep"],
        headerTitleStyle: { color: couleurs["fg-primary"] },
        headerBackTitle: "Retour",
      }}
    >
      <Stack.Screen name="index" options={{ title: "Délibérations" }} />
      <Stack.Screen name="[id]" options={{ title: "Tableau de bord" }} />
      <Stack.Screen name="dossier/[situationId]" options={{ title: "Dossier" }} />
    </Stack>
  );
}
