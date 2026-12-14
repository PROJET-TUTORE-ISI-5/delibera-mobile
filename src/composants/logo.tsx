import { Text, View } from "react-native";

import { Icone } from "./icone";

/**
 * Logo Délibéra (maquette mobile, composant « Logo ») : monogramme « DB » sur une tuile et coche
 * verte (décision validée). Fond « bleu » sur fond clair, « blanc » sur l'écran de démarrage bleu.
 * 76 px sur l'écran de démarrage, 56 px sur la connexion ; les proportions suivent la maquette.
 */
export function Logo({ taille = 76, fond = "bleu" }: { taille?: number; fond?: "bleu" | "blanc" }) {
  const blanc = fond === "blanc";
  const coche = Math.round(taille * 0.3 + 7);
  const bordure = Math.round(coche / 7.5);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Délibéra"
      style={{ width: taille, height: taille }}
    >
      <View
        className={`flex-1 items-center justify-center ${blanc ? "bg-bg-surface" : "bg-brand-blue"}`}
        style={{ borderRadius: (taille * 24) / 76 }}
      >
        <Text
          className={`font-inter-bold ${blanc ? "text-brand-blue" : "text-fg-inverse"}`}
          style={{ fontSize: (taille * 30) / 76, letterSpacing: (-taille * 0.9) / 76 }}
        >
          DB
        </Text>
      </View>
      <View
        className={`absolute items-center justify-center rounded-round bg-status-success ${blanc ? "border-brand-blue" : "border-bg-app"}`}
        style={{ width: coche, height: coche, right: -6, bottom: -6, borderWidth: bordure }}
      >
        <Icone nom="check" taille={Math.round(coche * 0.54)} couleur="fg-inverse" />
      </View>
    </View>
  );
}
