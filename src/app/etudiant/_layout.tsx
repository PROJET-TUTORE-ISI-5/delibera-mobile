import { Tabs } from "expo-router/js-tabs";
import { useTranslations } from "use-intl";

import { BarreOnglets } from "@/composants/barre-onglets";
import { useSessionEtudiant } from "@/modules/portail/session";

/** Espace étudiant (décision 0048 de l'API) : résultats, dettes, réclamations, profil. */
export default function EspaceEtudiantLayout() {
  const t = useTranslations("etudiant.onglets");
  const { etat } = useSessionEtudiant();
  // Gardé par la mise en page racine ; null le temps que le routeur quitte l'espace.
  if (etat.statut !== "connecte") return null;
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <BarreOnglets {...props} />}>
      <Tabs.Screen name="index" options={{ title: t("resultats") }} />
      <Tabs.Screen name="dettes" options={{ title: t("dettes") }} />
      <Tabs.Screen name="reclamations" options={{ title: t("reclamations") }} />
      <Tabs.Screen name="profil" options={{ title: t("profil") }} />
      {/* Ouvert depuis une année publiée, hors barre. */}
      <Tabs.Screen name="reclamation" options={{ title: t("reclamation"), href: null }} />
    </Tabs>
  );
}
