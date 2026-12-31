import "../global.css";
import "@/i18n/polyfill";

import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { useColorScheme } from "react-native";

import { EcranReprise } from "@/composants/acces";
import { FournisseurLangue } from "@/i18n/fournisseur";
import { useLangueChargee } from "@/i18n/use-langue";
import { useThemeCharge } from "@/lib/theme/use-theme";
import { FournisseurSessionEtudiant, useSessionEtudiant } from "@/modules/portail/session";
import { FournisseurSession, useSession } from "@/modules/securite/session";

SplashScreen.preventAutoHideAsync();

/** Au-delà, la reprise de session est « lente » : l'application affiche EcranReprise (maquette). */
const DELAI_REPRISE_LENTE = 1500;

/**
 * Écrans accessibles selon l'état de la session (Stack.Protected). Aucune redirection manuelle :
 * quand l'état change (connexion, code validé, déconnexion, session expirée), le routeur quitte
 * l'écran devenu inaccessible pour le premier écran permis.
 */
function Navigation() {
  const { etat } = useSession();
  // Espace étudiant (décision 0048 de l'API) : session à part, ouverte seulement hors session du
  // personnel.
  const { etat: etatEtudiant } = useSessionEtudiant();
  const etudiant = etatEtudiant.statut === "connecte";
  // Inter, police de la maquette : seules les quatre graisses utilisées sont embarquées.
  const [policesChargees, erreurPolices] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  // Sans police (erreur de chargement), l'application reste utilisable avec celle du système.
  const polices = policesChargees || erreurPolices !== null;
  // Thème choisi dans Mon compte : appliqué avant de quitter l'écran de démarrage, sans éclair.
  const themeCharge = useThemeCharge();
  // Langue choisie dans Mon compte (sinon celle du téléphone) : lue avant le premier écran.
  const langueChargee = useLangueChargee();
  const theme = themeCharge && langueChargee;
  const reprise = etat.statut === "chargement" || etatEtudiant.statut === "chargement";
  const pret = polices && theme && !reprise;
  // Reprise lente : au-delà de DELAI_REPRISE_LENTE, l'écran système cède la place à EcranReprise.
  const [lente, setLente] = useState(false);

  useEffect(() => {
    if (!polices || !theme || !reprise) return;
    const minuterie = setTimeout(() => setLente(true), DELAI_REPRISE_LENTE);
    return () => clearTimeout(minuterie);
  }, [polices, theme, reprise]);

  useEffect(() => {
    if (pret || (polices && theme && lente)) SplashScreen.hideAsync();
  }, [pret, polices, theme, lente]);

  if (polices && theme && reprise && lente) return <EcranReprise />;
  // Reprise de la session en cours ou chargement des polices : l'écran de démarrage reste affiché.
  if (!pret) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={etat.statut === "connecte"}>
        <Stack.Screen name="(espace)" />
        <Stack.Screen name="index" />
        <Stack.Screen name="parametres-ecole" />
      </Stack.Protected>
      <Stack.Protected guard={etat.statut === "etape"}>
        <Stack.Screen name="code" />
      </Stack.Protected>
      <Stack.Protected guard={etat.statut === "deconnecte" && etudiant}>
        <Stack.Screen name="etudiant" />
      </Stack.Protected>
      <Stack.Protected guard={etat.statut === "deconnecte" && !etudiant}>
        <Stack.Screen name="connexion" />
        <Stack.Screen name="mot-de-passe-oublie" />
        <Stack.Screen name="etudiant-connexion" />
        <Stack.Screen name="etudiant-activation" />
      </Stack.Protected>
      {/* Lien de l'e-mail (delibera://reinitialisation?jeton=…) : ouvert quel que soit l'état. */}
      <Stack.Screen name="reinitialisation" />
    </Stack>
  );
}

export default function RacineLayout() {
  const schema = useColorScheme();
  // En ligne seulement : aucun cache persistant ; données vivantes en séance, d'où un staleTime court.
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 15_000, retry: 1 } },
      }),
  );

  return (
    <QueryClientProvider client={client}>
      <FournisseurLangue>
        <FournisseurSession>
          <FournisseurSessionEtudiant>
            <ThemeProvider value={schema === "dark" ? DarkTheme : DefaultTheme}>
              <StatusBar style="auto" />
              <Navigation />
            </ThemeProvider>
          </FournisseurSessionEtudiant>
        </FournisseurSession>
      </FournisseurLangue>
    </QueryClientProvider>
  );
}
