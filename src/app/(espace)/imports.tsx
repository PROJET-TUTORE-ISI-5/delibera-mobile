import { useQuery } from "@tanstack/react-query";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import {
  Alerte,
  Chargement,
  Ecran,
  EtatVide,
  MessageErreur,
  Typo,
} from "@/composants/ui";
import { CarteImport } from "@/ecrans/imports/carte-import";
import { messageErreur } from "@/lib/api/probleme";
import { lireImports } from "@/modules/importation/api";
import { useSession } from "@/modules/securite/session";

/**
 * Imports (maquette « Imports ») : historique des fichiers importés, du plus récent au plus
 * ancien, en lecture seule. Le téléversement et le contrôle des colonnes restent sur le site web.
 */
export default function Imports() {
  const t = useTranslations("espaces");
  const { appeler } = useSession();
  const imports = useQuery({
    queryKey: ["imports"],
    queryFn: () => lireImports(appeler),
  });

  return (
    <Ecran bordsHaut>
      <View className="gap-0.5">
        <Typo style="titre-ecran" accessibilityRole="header">
          {t("imports")}
        </Typo>
        <Typo style="petit">{t("historiqueFichiersImportes")}</Typo>
      </View>
      <Alerte ton="neutre">
        {t("televersementFichierControleColonnes")}
      </Alerte>
      {imports.isPending ? <Chargement /> : null}
      {imports.isError ? (
        <MessageErreur
          message={messageErreur(imports.error)}
          reessayer={() => imports.refetch()}
        />
      ) : null}
      {imports.data?.length === 0 ? (
        <EtatVide
          titre={t("aucunImport")}
          description={t("aucunFichierImporteInstant")}
        />
      ) : null}
      {imports.data?.map((i) => (
        <CarteImport key={i.id} item={i} />
      ))}
    </Ecran>
  );
}
