import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { NativeTabs } from "expo-router/native-tabs";
import type { ComponentProps } from "react";
import { Platform } from "react-native";

import { espacesVisibles } from "@/lib/permissions";
import { useSession } from "@/modules/securite/session";
import { useCouleurs } from "@/theme/use-couleurs";

/**
 * Icône d'onglet. VectorIcon dessine la police en image, ce que le web ne sait pas faire : l'aperçu
 * web garde les libellés seuls. Une fonction, pas un composant : NativeTabs repère ses icônes au
 * type exact de l'élément enfant.
 */
function icone(nom: ComponentProps<typeof MaterialIcons>["name"]) {
  if (Platform.OS === "web") return null;
  return <NativeTabs.Trigger.Icon src={<NativeTabs.Trigger.VectorIcon family={MaterialIcons} name={nom} />} />;
}

/**
 * Espace connecté : un onglet par espace, affiché selon les permissions de /moi. Ce n'est qu'un
 * confort : l'API contrôle chaque requête (A8).
 */
export default function EspaceLayout() {
  const { etat } = useSession();
  const couleurs = useCouleurs();

  // Gardé par la mise en page racine ; null le temps que le routeur quitte l'espace (déconnexion).
  if (etat.statut !== "connecte") return null;

  const espaces = espacesVisibles(etat.moi);

  return (
    <NativeTabs
      backgroundColor={couleurs["bg-surface"]}
      indicatorColor={couleurs["brand-blue-soft"]}
      labelStyle={{ selected: { color: couleurs["brand-blue-deep"] } }}
    >
      <NativeTabs.Trigger name="accueil">
        <NativeTabs.Trigger.Label>Accueil</NativeTabs.Trigger.Label>
        {icone("home")}
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="deliberations" hidden={!espaces.deliberations}>
        <NativeTabs.Trigger.Label>Délibérations</NativeTabs.Trigger.Label>
        {icone("gavel")}
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="gestion" hidden={!espaces.gestion}>
        <NativeTabs.Trigger.Label>Gestion</NativeTabs.Trigger.Label>
        {icone("tune")}
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="journal" hidden={!espaces.journal}>
        <NativeTabs.Trigger.Label>Journal</NativeTabs.Trigger.Label>
        {icone("history")}
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="compte">
        <NativeTabs.Trigger.Label>Compte</NativeTabs.Trigger.Label>
        {icone("person")}
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
