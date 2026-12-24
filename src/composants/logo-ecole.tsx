import { useQuery } from "@tanstack/react-query";
import { Image, View } from "react-native";
import { SvgXml } from "react-native-svg";

import { lireEcoleCourante, lireLogo } from "@/modules/ecole/api";
import { useSession } from "@/modules/securite/session";

import { Typo } from "./ui";

/**
 * Logo de l'école dans une tuile de 40 px (en-tête de la maquette « Accueil ») ; le sigle tant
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

  return (
    <View
      className="h-10 w-10 items-center justify-center overflow-hidden rounded-row border border-border bg-bg-surface"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {logo.data?.type === "png" ? (
        <Image
          testID="logo-ecole"
          source={{ uri: logo.data.uri }}
          style={{ width: 32, height: 32 }}
          resizeMode="contain"
        />
      ) : logo.data?.type === "svg" ? (
        <SvgXml
          testID="logo-ecole"
          xml={logo.data.xml}
          width={32}
          height={32}
        />
      ) : (
        <Typo style="legende-forte" couleur="bleu">
          {sigle.slice(0, 4)}
        </Typo>
      )}
    </View>
  );
}
