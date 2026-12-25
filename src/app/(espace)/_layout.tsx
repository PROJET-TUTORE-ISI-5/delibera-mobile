import { Tabs } from "expo-router/js-tabs";

import { BarreOnglets } from "@/composants/barre-onglets";
import { ongletsDeLaBarre, type NomOnglet } from "@/lib/permissions";
import { useSession } from "@/modules/securite/session";

/** Onglets centraux dont la route existe, avec leur titre (maquette mobile v2). */
const TITRES: Partial<Record<NomOnglet, string>> = {
  deliberations: "Délibérations",
  imports: "Imports",
  comptes: "Comptes",
  jurys: "Jurys",
  ecoles: "Écoles",
  journal: "Journal",
};

/**
 * Espace connecté : Accueil, jusqu'à trois onglets selon les rôles de /moi (ongletsDeLaBarre :
 * union des rôles, par priorité), puis Compte. Ce n'est qu'un confort : l'API contrôle chaque
 * requête (A8). Barre maison (BarreOnglets) pour un rendu identique sur Android et iOS.
 */
export default function EspaceLayout() {
  const { etat } = useSession();

  // Gardé par la mise en page racine ; null le temps que le routeur quitte l'espace (déconnexion).
  if (etat.statut !== "connecte") return null;

  const barre = ongletsDeLaBarre(etat.moi);

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <BarreOnglets {...props} />}
    >
      <Tabs.Screen
        name="accueil"
        options={{
          title: etat.moi.administrateurPlateforme
            ? "Tableau de bord"
            : "Accueil",
        }}
      />
      {(Object.keys(TITRES) as NomOnglet[]).map((nom) => (
        <Tabs.Screen
          key={nom}
          name={nom}
          options={{
            title: TITRES[nom],
            href: barre.includes(nom) ? undefined : null,
          }}
        />
      ))}
      <Tabs.Screen name="compte" options={{ title: "Compte" }} />
      {/* Ouvert par la cloche de l'accueil, hors barre (décision 0039 de l'API). */}
      <Tabs.Screen
        name="notifications"
        options={{ title: "Notifications", href: null }}
      />
    </Tabs>
  );
}
