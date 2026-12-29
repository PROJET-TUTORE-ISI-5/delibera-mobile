import { useQuery } from "@tanstack/react-query";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import { Carte, Chargement, Ecran, EtatVide, MessageErreur, Pastille, Typo, type Ton } from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { dateNumerique } from "@/lib/format";
import { lireReclamations } from "@/modules/portail/api";
import { useSessionEtudiant } from "@/modules/portail/session";
import type { StatutReclamationEtudiant } from "@/modules/portail/types";

const TONS: Record<StatutReclamationEtudiant, Ton> = {
  RECUE: "bleu",
  EN_INSTRUCTION: "orange",
  ACCEPTEE: "vert",
  REJETEE: "rouge",
};

/** Réclamations de l'étudiant, déposées ici ou au guichet, et leur issue. */
export default function ReclamationsEtudiant() {
  const t = useTranslations("etudiant.reclamations");
  const { appeler } = useSessionEtudiant();
  const liste = useQuery({
    queryKey: ["etudiant", "reclamations"],
    queryFn: () => lireReclamations(appeler),
  });
  return (
    <Ecran bordsHaut>
      <Typo style="titre" accessibilityRole="header">
        {t("titre")}
      </Typo>
      {liste.isPending ? <Chargement /> : null}
      {liste.isError ? (
        <MessageErreur message={messageErreur(liste.error)} reessayer={() => liste.refetch()} />
      ) : null}
      {liste.data?.length === 0 ? <EtatVide titre={t("aucune")} description={t("aucuneDetail")} /> : null}
      {liste.data?.map((r) => (
        <Carte key={r.id} className="gap-2">
          <View className="flex-row items-start justify-between gap-2">
            <View className="flex-1 gap-0.5">
              <Typo style="intertitre">{r.objet}</Typo>
              <Typo style="petit">
                {r.numero} · {r.annee} · {r.niveau}
                {r.ec ? ` · ${r.ec}` : ""}
              </Typo>
              <Typo style="petit">{t("deposeeLe", { date: dateNumerique(`${r.dateDepot}T12:00:00Z`) })}</Typo>
            </View>
            <Pastille libelle={t(`statuts.${r.statut}`)} ton={TONS[r.statut]} />
          </View>
          <Typo style="corps">{r.motif}</Typo>
          {r.issue ? (
            <Typo style="corps">
              {t("issue")} {r.issue}
            </Typo>
          ) : null}
        </Carte>
      ))}
    </Ecran>
  );
}
