import { useQuery } from "@tanstack/react-query";
import { View } from "react-native";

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
  const { appeler } = useSession();
  const imports = useQuery({
    queryKey: ["imports"],
    queryFn: () => lireImports(appeler),
  });

  return (
    <Ecran bordsHaut>
      <View className="gap-0.5">
        <Typo style="titre-ecran" accessibilityRole="header">
          Imports
        </Typo>
        <Typo style="petit">Historique des fichiers importés</Typo>
      </View>
      <Alerte ton="neutre">
        Le téléversement d’un fichier et le contrôle des colonnes se font sur le
        site web.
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
          titre="Aucun import"
          description="Aucun fichier importé pour l’instant."
        />
      ) : null}
      {imports.data?.map((i) => (
        <CarteImport key={i.id} item={i} />
      ))}
    </Ecran>
  );
}
