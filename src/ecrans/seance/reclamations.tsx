import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import { traducteurDe } from "@/i18n/traducteur";
import {
  LigneListe,
  Alerte,
  Chargement,
  EtatVide,
  Information,
  MessageErreur,
  Pastille,
  Typo,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { jourMois } from "@/lib/format";
import { demandeEnAttente, lireReclamations } from "@/modules/deliberation/api";
import { STATUTS_RECLAMATION } from "@/modules/deliberation/libelles";
import { texteDelai } from "@/modules/deliberation/reperes";
import type {
  DeliberationVue,
  ReclamationVue,
  StatutReclamation,
} from "@/modules/deliberation/types";
import { useSession } from "@/modules/securite/session";

/** Les quatre compteurs de la maquette ; « Rejetée » compte aussi les réclamations hors délai. */
const COMPTEURS: { cle: "RECUE" | "EN_COURS" | "ACCEPTEE" | "REJETEE"; statuts: StatutReclamation[] }[] = [
  { cle: "RECUE", statuts: ["RECUE"] },
  { cle: "EN_COURS", statuts: ["EN_INSTRUCTION"] },
  { cle: "ACCEPTEE", statuts: ["ACCEPTEE"] },
  { cle: "REJETEE", statuts: ["REJETEE", "HORS_DELAI"] },
];

/** Dernière ligne d'une réclamation : ce qui attend, ou son issue. */
function suite(r: ReclamationVue): string | undefined {
  const t = traducteurDe("seance");
  if (demandeEnAttente(r)) return t("reouvertureDemandeeAutoriser");
  if (r.dateReouverture) return t("reouvertureAutorisee");
  if (r.issue)
    return t("closeIssue", { issue: `${r.issue.charAt(0).toLowerCase()}${r.issue.slice(1)}` });
  return undefined;
}

/** Chemin du détail d'une réclamation. */
export function cheminReclamation(
  r: Pick<ReclamationVue, "id" | "deliberationId">,
) {
  return `/deliberations/reclamation/${r.id}?deliberation=${r.deliberationId}` as const;
}

/**
 * Onglet « Réclamations » (maquette « Réclamations ») : délai, compteurs, liste. L'enregistrement
 * et l'instruction se font sur le site web ; le président autorise ici la réouverture demandée.
 */
export function OngletReclamations({
  deliberation,
}: {
  deliberation: DeliberationVue;
}) {
  const t = useTranslations("seance");
  const { appeler } = useSession();
  const reclamations = useQuery({
    queryKey: ["deliberation", deliberation.id, "reclamations"],
    queryFn: () => lireReclamations(appeler, deliberation.id),
  });
  const delai = texteDelai(deliberation);

  return (
    <>
      {delai ? (
        delai.ouvert ? (
          <Information>{delai.texte}</Information>
        ) : (
          <Alerte ton="neutre">{delai.texte}</Alerte>
        )
      ) : null}
      {reclamations.isPending ? <Chargement /> : null}
      {reclamations.isError ? (
        <MessageErreur
          message={messageErreur(reclamations.error)}
          reessayer={() => reclamations.refetch()}
        />
      ) : null}
      {reclamations.data ? (
        <View className="flex-row gap-2">
          {COMPTEURS.map((c) => {
            const n = reclamations.data.filter((r) =>
              c.statuts.includes(r.statut),
            ).length;
            return (
              <View
                key={c.cle}
                className="flex-1 gap-0.5 rounded-row border border-border bg-bg-surface p-2.5"
                accessible
                accessibilityLabel={t("partEtat", { libelle: t(`reclamationsCompteurs.${c.cle}`), n })}
              >
                <Typo style="titre">{n}</Typo>
                <Typo style="petit">{t(`reclamationsCompteurs.${c.cle}`)}</Typo>
              </View>
            );
          })}
        </View>
      ) : null}
      {reclamations.data?.length === 0 ? (
        <EtatVide
          titre={t("aucuneReclamation")}
          description={t("reclamationsEnregistrentSiteWeb")}
        />
      ) : null}
      {reclamations.data?.map((r) => {
        const statut = STATUTS_RECLAMATION[r.statut];
        const fin = suite(r);
        return (
          <LigneListe
            key={r.id}
            libelle={`${r.numero}, ${statut.libelle}`}
            onPress={() => router.push(cheminReclamation(r))}
          >
            <View className="flex-row items-center justify-between gap-2">
              <Typo style="nom-ligne" className="flex-1" numberOfLines={1}>
                {r.numero}
              </Typo>
              <Pastille libelle={statut.libelle} ton={statut.ton} />
            </View>
            <Typo style="petit">
              {t("deposeeLe", {
                etudiant: `${r.prenom} ${r.nom}`,
                objet: r.ec ? r.ec.split(" ")[0] : t("decisionJury2"),
                date: jourMois(r.dateDepot),
              })}
            </Typo>
            {fin ? <Typo style="corps">{fin}</Typo> : null}
          </LigneListe>
        );
      })}
    </>
  );
}
