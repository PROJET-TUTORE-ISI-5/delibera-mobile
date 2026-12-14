import { router } from "expo-router";
import { View } from "react-native";

import { Bouton, Carte, Ecran, Information, SousTitre, Texte, Titre } from "@/composants/ui";
import { config } from "@/lib/config";
import { espacesVisibles } from "@/lib/permissions";
import { useMoi } from "@/modules/securite/session";

/** Accueil : raccourcis vers les espaces de l'utilisateur, et ses notifications. */
export default function Accueil() {
  const moi = useMoi();
  const espaces = espacesVisibles(moi);
  const aucunEspace = !espaces.deliberations && !espaces.journal;

  return (
    <Ecran bordsHaut>
      <View className="gap-1 pt-4">
        <Texte secondaire>{moi.ecole ? `${moi.ecole.sigle} · ${moi.ecole.nom}` : "Plateforme"}</Texte>
        <Titre>Bonjour {moi.prenom}</Titre>
      </View>

      {config.modeFictif ? <Information>Mode fictif : aucune donnée réelle, aucun appel à l’API.</Information> : null}

      {espaces.deliberations ? (
        <Carte>
          <SousTitre>Délibérations</SousTitre>
          <Texte>
            {moi.jurys.length > 0
              ? `Vous siégez dans ${moi.jurys.length} jury${moi.jurys.length > 1 ? "s" : ""}.`
              : "Suivez les délibérations de votre périmètre."}
          </Texte>
          <Bouton libelle="Ouvrir" variante="secondaire" onPress={() => router.navigate("/deliberations")} />
        </Carte>
      ) : null}

      {espaces.journal ? (
        <Carte>
          <SousTitre>Journal d’audit</SousTitre>
          <Texte>Consultez les actions enregistrées sur la plateforme.</Texte>
          <Bouton libelle="Ouvrir" variante="secondaire" onPress={() => router.navigate("/journal")} />
        </Carte>
      ) : null}

      <Carte>
        <SousTitre>Notifications</SousTitre>
        <Texte secondaire>
          Les notifications (ouverture de séance, clôture…) arriveront avec une prochaine version, après la
          décision sur les notifications push.
        </Texte>
      </Carte>

      {aucunEspace ? (
        <Texte>Aucun espace n’est ouvert à votre compte sur mobile. Utilisez le site web de Délibéra.</Texte>
      ) : null}
    </Ecran>
  );
}
