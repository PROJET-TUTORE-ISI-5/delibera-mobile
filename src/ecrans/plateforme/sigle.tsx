import { View } from "react-native";

import { Typo } from "@/composants/ui";

/** Tuile 40 px au sigle de l'école (liste des écoles de la console ; décorative). */
export function TuileSigle({ sigle }: { sigle: string }) {
  return (
    <View
      className="h-10 w-10 items-center justify-center rounded-row border border-border bg-bg-surface"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Typo style="legende-forte">{sigle.slice(0, 4)}</Typo>
    </View>
  );
}
