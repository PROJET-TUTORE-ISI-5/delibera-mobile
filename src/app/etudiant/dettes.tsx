import { useQuery } from "@tanstack/react-query";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import { Carte, Chargement, Ecran, EtatVide, MessageErreur, Typo } from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { lireDettes } from "@/modules/portail/api";
import { useSessionEtudiant } from "@/modules/portail/session";

/** EC à reprendre, d'après le dernier résultat publié. */
export default function DettesEtudiant() {
  const t = useTranslations("etudiant.dettes");
  const { appeler } = useSessionEtudiant();
  const dettes = useQuery({ queryKey: ["etudiant", "dettes"], queryFn: () => lireDettes(appeler) });
  const total = (dettes.data ?? []).reduce((s, d) => s + d.credits, 0);
  return (
    <Ecran bordsHaut>
      <Typo style="titre" accessibilityRole="header">
        {t("titre")}
      </Typo>
      {dettes.isPending ? <Chargement /> : null}
      {dettes.isError ? (
        <MessageErreur message={messageErreur(dettes.error)} reessayer={() => dettes.refetch()} />
      ) : null}
      {dettes.data?.length === 0 ? <EtatVide titre={t("aucune")} description={t("aucuneDetail")} /> : null}
      {dettes.data && dettes.data.length > 0 ? (
        <>
          <Typo style="petit">{t("resume", { nombre: dettes.data.length, credits: total })}</Typo>
          {dettes.data.map((d) => (
            <Carte key={`${d.anneeOrigine}-${d.ec}`} className="flex-row items-center justify-between gap-2">
              <View className="flex-1">
                <Typo style="libelle">{d.ec}</Typo>
                <Typo style="petit">{d.libelle}</Typo>
                <Typo style="petit">
                  {d.niveauOrigine} · {d.anneeOrigine}
                </Typo>
              </View>
              <Typo style="intertitre">{t("credits", { credits: d.credits })}</Typo>
            </Carte>
          ))}
        </>
      ) : null}
    </Ecran>
  );
}
