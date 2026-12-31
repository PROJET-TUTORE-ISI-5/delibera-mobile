import { Tabs } from "expo-router/js-tabs";
import { useTranslations } from "use-intl";

import { BarreOnglets } from "@/composants/barre-onglets";
import { ongletsDeLaBarre, type NomOnglet } from "@/lib/permissions";
import { usePushAuDemarrage } from "@/modules/push/use-push";
import { useSession } from "@/modules/securite/session";

/** Onglets centraux dont la route existe (maquette mobile v2) ; titres dans `ui.onglets`. */
const CENTRAUX: NomOnglet[] = ["deliberations", "imports", "comptes", "jurys", "ecoles", "journal"];

/**
 * Espace connecté : Accueil, jusqu'à trois onglets selon les rôles de /moi (ongletsDeLaBarre :
 * union des rôles, par priorité), puis Compte. Ce n'est qu'un confort : l'API contrôle chaque
 * requête (A8). Barre maison (BarreOnglets) pour un rendu identique sur Android et iOS.
 */
export default function EspaceLayout() {
  const { etat } = useSession();

  // Gardé par la mise en page racine ; null le temps que le routeur quitte l'espace (déconnexion).
  if (etat.statut !== "connecte") return null;

  return <Onglets />;
}

/** Barre d'onglets du compte connecté ; branche aussi les notifications push (décision 0051). */
function Onglets() {
  const t = useTranslations("ui");
  const { etat } = useSession();
  usePushAuDemarrage();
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
            ? t("tableauBord")
            : t("onglets.accueil"),
        }}
      />
      {CENTRAUX.map((nom) => (
        <Tabs.Screen
          key={nom}
          name={nom}
          options={{
            title: t(`onglets.${nom}`),
            href: barre.includes(nom) ? undefined : null,
          }}
        />
      ))}
      <Tabs.Screen name="compte" options={{ title: t("onglets.compte") }} />
      {/* Ouvert par la cloche de l'accueil, hors barre (décision 0039 de l'API). */}
      <Tabs.Screen
        name="notifications"
        options={{ title: t("onglets.notifications"), href: null }}
      />
    </Tabs>
  );
}
