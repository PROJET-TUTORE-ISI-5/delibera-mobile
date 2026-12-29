import { View } from "react-native";
import { useTranslations } from "use-intl";

import { Icone } from "@/composants/icone";
import { classes, Typo } from "@/composants/ui";
import { CRITERES_MOT_DE_PASSE } from "@/modules/securite/mot-de-passe";

/** Jauge et critères du mot de passe choisi (réinitialisation, activation étudiant). */

const FOND_TON = {
  rouge: "bg-status-danger",
  orange: "bg-status-warning",
  vert: "bg-status-success",
} as const;
const TEXTE_TON = { rouge: "rouge", orange: "orange", vert: "vert" } as const;

/** Jauge de robustesse en quatre segments (un par critère rempli). */
export function Jauge({
  remplis,
  ton,
  libelle,
}: {
  remplis: number;
  ton: keyof typeof FOND_TON;
  libelle: string;
}) {
  const t = useTranslations("auth");
  return (
    <View
      className="gap-1.5"
      accessible
      accessibilityLabel={t("robustesse", { libelle })}
    >
      <View className="flex-row gap-1">
        {CRITERES_MOT_DE_PASSE.map((c, i) => (
          <View
            key={c.cle}
            className={classes(
              "h-1.5 flex-1 rounded-[3px]",
              i < remplis ? FOND_TON[ton] : "bg-border",
            )}
          />
        ))}
      </View>
      <Typo style="legende" couleur={TEXTE_TON[ton]}>
        Robustesse : {libelle}
      </Typo>
    </View>
  );
}

export function Critere({ libelle, rempli }: { libelle: string; rempli: boolean }) {
  const t = useTranslations("auth");
  return (
    <View
      className="flex-row items-center gap-2"
      accessible
      accessibilityLabel={`${libelle} : ${rempli ? "rempli" : t("remplir")}`}
    >
      <View
        className={classes(
          "h-[18px] w-[18px] items-center justify-center rounded-round",
          rempli
            ? "bg-status-success"
            : "border-[1.5px] border-border bg-bg-surface",
        )}
      >
        {rempli ? <Icone nom="check" taille={12} couleur="fg-inverse" /> : null}
      </View>
      <Typo style="petit" couleur={rempli ? "secondaire" : "tertiaire"}>
        {libelle}
      </Typo>
    </View>
  );
}
