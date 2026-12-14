import { Tabs } from "expo-router/js-tabs";

import { BarreOnglets } from "@/composants/barre-onglets";
import { espacesVisibles } from "@/lib/permissions";
import { useSession } from "@/modules/securite/session";

/**
 * Espace connecté : quatre onglets de la maquette (Accueil, Délibérations, Journal, Compte),
 * affichés selon les permissions de /moi. Ce n'est qu'un confort : l'API contrôle chaque
 * requête (A8). Barre maison (BarreOnglets) pour un rendu identique sur Android et iOS.
 */
export default function EspaceLayout() {
  const { etat } = useSession();

  // Gardé par la mise en page racine ; null le temps que le routeur quitte l'espace (déconnexion).
  if (etat.statut !== "connecte") return null;

  const espaces = espacesVisibles(etat.moi);

  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <BarreOnglets {...props} />}>
      <Tabs.Screen name="accueil" options={{ title: "Accueil" }} />
      <Tabs.Screen
        name="deliberations"
        options={{ title: "Délibérations", href: espaces.deliberations ? undefined : null }}
      />
      <Tabs.Screen name="journal" options={{ title: "Journal", href: espaces.journal ? undefined : null }} />
      <Tabs.Screen name="compte" options={{ title: "Compte" }} />
    </Tabs>
  );
}
