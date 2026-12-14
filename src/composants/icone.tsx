import { SvgXml } from "react-native-svg";

import { useCouleurs } from "@/theme/use-couleurs";
import type { NomCouleur } from "@/theme/couleurs";

import { ICONES_SVG, type NomIcone } from "./icones-svg";

export type { NomIcone };

/**
 * Icône linéaire de la maquette (trait 1,8 sur 24 px), recolorée avec un jeton du thème.
 * Les tracés viennent de assets/icones (pnpm icones) ; la taille suit la maquette (14 à 24 px).
 * Décorative par défaut : le libellé du bouton ou de la ligne porte le sens.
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
  return (
    <SvgXml
      xml={ICONES_SVG[nom]}
      width={taille}
      height={taille}
      color={couleurs[couleur]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    />
  );
}
