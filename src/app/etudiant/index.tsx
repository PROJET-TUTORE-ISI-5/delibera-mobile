import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import { BadgeDecision } from "@/composants/badge-decision";
import { ActionsPdf } from "@/composants/pdf";
import { Alerte, Bouton, Carte, Chargement, Ecran, EtatVide, MessageErreur, Typo } from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { credits, dateNumerique, note } from "@/lib/format";
import { lireParcours, lireReleve } from "@/modules/portail/api";
import { useSessionEtudiant } from "@/modules/portail/session";
import type { AnneeEtudiant } from "@/modules/portail/types";

/** Mes résultats : une carte par année, le résultat seulement une fois publié. */
export default function ResultatsEtudiant() {
  const t = useTranslations("etudiant.resultats");
  const { appeler } = useSessionEtudiant();
  const parcours = useQuery({
    queryKey: ["etudiant", "parcours"],
    queryFn: () => lireParcours(appeler),
  });
  return (
    <Ecran bordsHaut>
      <Typo style="titre" accessibilityRole="header">
        {t("titre")}
      </Typo>
      {parcours.isPending ? <Chargement /> : null}
      {parcours.isError ? (
        <MessageErreur message={messageErreur(parcours.error)} reessayer={() => parcours.refetch()} />
      ) : null}
      {parcours.data?.length === 0 ? <EtatVide titre={t("aucuneAnnee")} /> : null}
      {parcours.data?.map((a) => <CarteAnnee key={a.inscriptionAnnuelleId} annee={a} />)}
    </Ecran>
  );
}

function CarteAnnee({ annee }: { annee: AnneeEtudiant }) {
  const t = useTranslations("etudiant.resultats");
  const { appeler } = useSessionEtudiant();
  const r = annee.resultat;
  return (
    <Carte className="gap-3">
      <View className="flex-row items-start justify-between gap-2">
        <View className="flex-1 gap-0.5">
          <Typo style="intertitre">
            {annee.annee} · {annee.niveau}
            {annee.filiere ? ` ${annee.filiere}` : ""}
          </Typo>
          <Typo style="petit">{annee.niveauLibelle}</Typo>
        </View>
        {r ? <BadgeDecision etat={r.etat} /> : null}
      </View>
      {!r ? (
        <Alerte ton="info">{annee.publication === "EN_REVISION" ? t("enRevision") : t("nonPublie")}</Alerte>
      ) : (
        <>
          <View className="flex-row flex-wrap gap-4">
            <Mesure libelle={t("moyenne")} valeur={r.moyenne === null ? "—" : note(r.moyenne)} />
            <Mesure libelle={t("creditsAnnee")} valeur={credits(r.creditsAnnuels)} />
            <Mesure libelle={t("creditsCumules")} valeur={credits(r.creditsCumules)} />
          </View>
          <View className="gap-2">
            {r.ecs.map((ec) => (
              <View key={ec.resultatEcId} className="flex-row items-center justify-between gap-2">
                <View className="flex-1">
                  <Typo style="libelle">{ec.code}</Typo>
                  <Typo style="petit">{ec.libelle}</Typo>
                </View>
                <View className="items-end">
                  <Typo style="libelle">{ec.note === null ? "—" : note(ec.note)}</Typo>
                  <Typo style="petit">
                    {ec.creditsAcquis} / {ec.credits}
                  </Typo>
                </View>
              </View>
            ))}
          </View>
          <ActionsPdf
            nom={`releve-${annee.annee}-${annee.niveau}`}
            libelleOuvrir={t("releve")}
            charger={() => lireReleve(appeler, r.situationId)}
          />
          {r.reclamationPossible ? (
            <View className="gap-1">
              <Bouton
                libelle={t("reclamer")}
                variante="lien"
                onPress={() =>
                  router.push({
                    pathname: "/etudiant/reclamation",
                    params: { inscription: String(annee.inscriptionAnnuelleId) },
                  })
                }
              />
              {r.finDelaiReclamation ? (
                <Typo style="petit" className="text-center">
                  {t("delai", { date: dateNumerique(`${r.finDelaiReclamation}T12:00:00Z`) })}
                </Typo>
              ) : null}
            </View>
          ) : r.finDelaiReclamation ? (
            <Typo style="petit">{t("delaiPasse")}</Typo>
          ) : null}
        </>
      )}
    </Carte>
  );
}

function Mesure({ libelle, valeur }: { libelle: string; valeur: string }) {
  return (
    <View className="gap-0.5">
      <Typo style="petit">{libelle}</Typo>
      <Typo style="intertitre">{valeur}</Typo>
    </View>
  );
}
