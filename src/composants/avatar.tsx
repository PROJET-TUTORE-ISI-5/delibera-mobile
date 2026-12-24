import { View } from "react-native";

import { Typo } from "@/composants/ui";
import { initiales } from "@/ecrans/jury/composition";

/** Avatar à initiales (maquettes « Comptes » et « Jury ») ; décoratif, le nom est écrit à côté. */
export function Avatar({
  nom,
  taille = 40,
}: {
  nom: string;
  taille?: 36 | 40;
}) {
  return (
    <View
      className={
        taille === 40
          ? "h-10 w-10 items-center justify-center rounded-round bg-brand-blue-soft"
          : "h-9 w-9 items-center justify-center rounded-round bg-brand-blue-soft"
      }
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Typo style={taille === 40 ? "libelle" : "legende"} couleur="bleu">
        {initiales(nom) || "?"}
      </Typo>
    </View>
  );
}
