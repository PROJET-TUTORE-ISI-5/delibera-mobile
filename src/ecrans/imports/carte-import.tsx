import { View } from "react-native";

import { traducteurDe } from "@/i18n/traducteur";
import { Pastille, Typo } from "@/composants/ui";
import { jourMois } from "@/lib/format";
import { heuresRestantes } from "@/modules/importation/api";
import { STATUTS_IMPORT, TYPES_DONNEES } from "@/modules/importation/libelles";
import type { ImportVue } from "@/modules/importation/types";

/** « rat-ing3.xlsx · 21/12 · 12 lignes ». */
export function origineImport(i: ImportVue): string {
  const t = traducteurDe("espaces");
  return t("origineImport", { fichier: i.nomFichier, date: jourMois(i.dateImport), lignes: t("lignes", { n: i.nbLignes }) });
}

/** Bilan d'un import : compteurs de l'API, ou durée de conservation de l'aperçu. */
export function bilanImport(i: ImportVue, maintenant = new Date()): string {
  const t = traducteurDe("espaces");
  if (i.statut === "EN_ATTENTE") {
    const h = heuresRestantes(i, maintenant);
    return h === null
      ? t("attenteValidation")
      : h === 0
        ? t("apercuExpire")
        : t("apercuConserveEncoreH", { h });
  }
  const parties = [t("importees", { n: i.nbImportees })];
  if (i.nbExclues > 0 || i.nbAnomalies > 0) {
    parties.push(t("exclues", { n: i.nbExclues }), t("anomalies", { n: i.nbAnomalies }));
  }
  return parties.join(" · ");
}

/** Carte d'un import (maquette « Imports ») : type, état, fichier, bilan. Lecture seule. */
export function CarteImport({ item }: { item: ImportVue }) {
  const statut = STATUTS_IMPORT[item.statut];
  return (
    <View
      className="gap-1 rounded-card border border-border bg-bg-surface p-4"
      accessible
      accessibilityLabel={`${TYPES_DONNEES[item.type]}, ${statut.libelle}. ${origineImport(item)}. ${bilanImport(item)}`}
    >
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1">
          <Typo style="intertitre" numberOfLines={1}>
            {TYPES_DONNEES[item.type]}
          </Typo>
        </View>
        <Pastille libelle={statut.libelle} ton={statut.ton} />
      </View>
      <Typo style="petit">{origineImport(item)}</Typo>
      <Typo style="corps">{bilanImport(item)}</Typo>
    </View>
  );
}
