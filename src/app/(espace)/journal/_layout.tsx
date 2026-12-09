import { Stack } from "expo-router";

import { useCouleurs } from "@/theme/use-couleurs";

export default function JournalLayout() {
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
      <Stack.Screen name="index" options={{ title: "Journal d'audit" }} />
      <Stack.Screen name="[id]" options={{ title: "Entrée du journal" }} />
    </Stack>
  );
}
