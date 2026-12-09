import { View } from "react-native";

import { Carte, Ecran, Pastille, SousTitre, Texte, Titre } from "@/composants/ui";
import { aUneDesPermissions } from "@/lib/permissions";
import { useMoi } from "@/modules/securite/session";

/**
 * Gestion (gestionnaire) : imports (M5) et paramètres (M4). Écrans à construire : ils suivront les
 * SPEC.md « importation » et « regles » du client web, adaptés au mobile (docs/perimetre.md).
 */
export default function Gestion() {
  const moi = useMoi();
  return (
    <Ecran bordsHaut>
      <View className="pt-4">
        <Titre>Gestion</Titre>
      </View>
      {aUneDesPermissions(moi, ["DONNEES_IMPORTER"]) ? (
        <Carte>
          <SousTitre>Import des notes</SousTitre>
          <Pastille libelle="À venir" ton="neutre" />
          <Texte>Suivi des imports et de leurs anomalies.</Texte>
        </Carte>
      ) : null}
      {aUneDesPermissions(moi, ["PARAM_GERER", "REGLE_GERER"]) ? (
        <Carte>
          <SousTitre>Paramètres et règles</SousTitre>
          <Pastille libelle="À venir" ton="neutre" />
          <Texte>Consultation des paramètres de délibération et des règles de passage actifs.</Texte>
        </Carte>
      ) : null}
    </Ecran>
  );
}
