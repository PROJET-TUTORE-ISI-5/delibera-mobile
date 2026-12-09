import "../global.css";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { useColorScheme } from "react-native";

import { FournisseurSession, useSession } from "@/modules/securite/session";

SplashScreen.preventAutoHideAsync();

/**
 * Écrans accessibles selon l'état de la session (Stack.Protected). Aucune redirection manuelle :
 * quand l'état change (connexion, code validé, déconnexion, session expirée), le routeur quitte
 * l'écran devenu inaccessible pour le premier écran permis.
 */
function Navigation() {
  const { etat } = useSession();

  useEffect(() => {
    if (etat.statut !== "chargement") SplashScreen.hideAsync();
  }, [etat.statut]);

  // Reprise de la session en cours : l'écran de démarrage reste affiché.
  if (etat.statut === "chargement") return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={etat.statut === "connecte"}>
        <Stack.Screen name="(espace)" />
        <Stack.Screen name="index" />
        <Stack.Screen name="explore" />
      </Stack.Protected>
      <Stack.Protected guard={etat.statut === "etape"}>
        <Stack.Screen name="code" />
      </Stack.Protected>
      <Stack.Protected guard={etat.statut === "deconnecte"}>
        <Stack.Screen name="connexion" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RacineLayout() {
  const schema = useColorScheme();
  // En ligne seulement : aucun cache persistant ; données vivantes en séance, d'où un staleTime court.
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 15_000, retry: 1 } } }),
  );

  return (
    <QueryClientProvider client={client}>
      <FournisseurSession>
        <ThemeProvider value={schema === "dark" ? DarkTheme : DefaultTheme}>
          <StatusBar style="auto" />
          <Navigation />
        </ThemeProvider>
      </FournisseurSession>
    </QueryClientProvider>
  );
}
