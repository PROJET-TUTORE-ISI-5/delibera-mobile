import { useCouleurs } from "@/theme/use-couleurs";
import type { NomCouleur } from "@/theme/couleurs";

import { ICONES_SVG, type NomIcone } from "./icones-svg";

export type { NomIcone };

/**
 * Variante web (aperçu de développement) de <Icone /> : react-native-svg plante sur le web quand
 * NativeWind enrobe ses composants, et l'Image de React Native Web n'affiche pas un SVG en URI de
 * données. Le même tracé est affiché dans une balise <img> du DOM, couleur déjà appliquée.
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
    <img
      src={`data:image/svg+xml;utf8,${encodeURIComponent(xml)}`}
      width={taille}
      height={taille}
      alt=""
      aria-hidden
      style={{ display: "block", flexShrink: 0 }}
    />
  );
}
