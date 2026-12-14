import { Text, View } from "react-native";

import { Icone } from "./icone";

/** Mesures de la maquette : 56 px sur la connexion, 76 px sur l'écran de démarrage. */
const TAILLES = {
  56: { rayon: 16, police: 20, espacement: -0.2, coche: 24, bordure: 3, icone: 13 },
  76: { rayon: 24, police: 30, espacement: -0.9, coche: 30, bordure: 4, icone: 16 },
} as const;

/**
 * Logo Délibéra (maquette mobile, composant « Logo ») : monogramme « DB » sur une tuile et coche
 * verte (décision validée), qui déborde de 6 px en bas à droite. Fond « bleu » sur fond clair,
 * « blanc » sur l'écran de démarrage bleu.
 */
export function Logo({ taille = 76, fond = "bleu" }: { taille?: keyof typeof TAILLES; fond?: "bleu" | "blanc" }) {
  const blanc = fond === "blanc";
  const t = TAILLES[taille];
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Délibéra" style={{ width: taille, height: taille }}>
      <View
        className={`flex-1 items-center justify-center ${blanc ? "bg-bg-surface" : "bg-brand-blue"}`}
        style={{ borderRadius: t.rayon }}
      >
        <Text
          className={`font-inter-bold ${blanc ? "text-brand-blue" : "text-fg-inverse"}`}
          style={{ fontSize: t.police, letterSpacing: t.espacement }}
        >
          DB
        </Text>
      </View>
      <View
        className={`absolute items-center justify-center rounded-round bg-status-success ${blanc ? "border-brand-blue" : "border-bg-app"}`}
        style={{ width: t.coche, height: t.coche, right: -6, bottom: -6, borderWidth: t.bordure }}
      >
        <Icone nom="check" taille={t.icone} couleur="fg-inverse" />
      </View>
    </View>
  );
}
