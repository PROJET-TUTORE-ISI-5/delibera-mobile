import { useQuery } from "@tanstack/react-query";
import { Image, View } from "react-native";
import { SvgXml } from "react-native-svg";

import { lireEcoleCourante, lireLogo } from "@/modules/ecole/api";
import { tailleLogo } from "@/modules/ecole/proportion-logo";
import { useSession } from "@/modules/securite/session";

import { Typo } from "./ui";

/**
 * Logo de l'école dans une tuile de 40 px de haut (en-tête de la maquette « Accueil »), qui
 * s'élargit selon les proportions du logo (décision 0052) ; le sigle, dans une tuile carrée, tant
 * qu'il n'y a pas de logo, pendant le chargement ou si sa lecture échoue (décision 0034).
 */
export function LogoEcole({ sigle }: { sigle: string }) {
  const { appeler } = useSession();
  const ecole = useQuery({
    queryKey: ["ecole", "courante"],
    queryFn: () => lireEcoleCourante(appeler),
  });
  const logo = useQuery({
    queryKey: ["ecole", "courante", "logo"],
    queryFn: () => lireLogo(appeler),
    enabled: ecole.data?.logo === true,
    staleTime: 30 * 60_000,
  });

  const taille = tailleLogo(32, logo.data?.proportion);
  return (
    <View
      className="h-10 min-w-10 items-center justify-center overflow-hidden rounded-row border border-border bg-bg-surface px-1"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {logo.data?.type === "png" ? (
        <Image
          testID="logo-ecole"
          source={{ uri: logo.data.uri }}
          style={taille}
          resizeMode="contain"
        />
      ) : logo.data?.type === "svg" ? (
        <SvgXml
          testID="logo-ecole"
          xml={logo.data.xml}
          width={taille.width}
          height={taille.height}
        />
      ) : (
        <Typo style="legende-forte" couleur="bleu">
          {sigle.slice(0, 4)}
        </Typo>
      )}
    </View>
  );
}
