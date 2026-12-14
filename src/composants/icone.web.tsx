import { Image } from "react-native";

import { useCouleurs } from "@/theme/use-couleurs";
import type { NomCouleur } from "@/theme/couleurs";

import { ICONES_SVG, type NomIcone } from "./icones-svg";

export type { NomIcone };

/**
 * Variante web (aperçu de développement) de <Icone /> : react-native-svg plante sur le web quand
 * NativeWind enrobe ses composants. Le même tracé est affiché en image, couleur déjà appliquée.
 * Sur Android et iOS, icone.tsx (react-native-svg) est utilisé.
 */
export function Icone({
  nom,
  taille = 24,
  couleur = "fg-secondary",
}: {
  nom: NomIcone;
  taille?: number;
  couleur?: NomCouleur;
}) {
  const couleurs = useCouleurs();
  const xml = ICONES_SVG[nom].replace(/currentColor/g, couleurs[couleur]);
  return (
    <Image
      source={{ uri: `data:image/svg+xml;utf8,${encodeURIComponent(xml)}` }}
      style={{ width: taille, height: taille }}
      accessible={false}
    />
  );
}
