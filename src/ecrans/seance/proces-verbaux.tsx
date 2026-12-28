import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import { traducteurDe } from "@/i18n/traducteur";
import { ActionsPdf } from "@/composants/pdf";
import { LigneSeparee, TitreCarte } from "@/composants/seance";
import {
  Alerte,
  Bouton,
  Carte,
  Chargement,
  EtatVide,
  Feuille,
  MessageErreur,
  Pastille,
  Typo,
  type Ton,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { dateHeure, dateNumerique, jourMois } from "@/lib/format";
import {
  lireFichierPv,
  lireProcesVerbaux,
  signerProcesVerbal,
} from "@/modules/documents/api";
import type { ProcesVerbalVue } from "@/modules/documents/types";
import { empreinteCourte } from "@/modules/deliberation/reperes";
import type { DeliberationVue } from "@/modules/deliberation/types";
import { useSession } from "@/modules/securite/session";

/** État d'une version : signée, prête (à signer), projet. */
function etatPv(
  pv: ProcesVerbalVue,
  derniere: boolean,
): { libelle: string; ton: Ton } {
  const t = traducteurDe("seance");
  if (pv.dateSignature) return { libelle: t("signe"), ton: "vert" };
  if (pv.projet) return { libelle: "Projet", ton: "neutre" };
  return derniere
    ? { libelle: t("pretSigner"), ton: "bleu" }
    : { libelle: t("prete"), ton: "bleu" };
}

/** « 10/12 · 16:05 ». */
function quand(iso: string): string {
  return `${jourMois(iso)} · ${dateHeure(iso).slice(-5)}`;
}

/**
 * Onglet « Procès-verbaux » (maquettes « Procès-verbaux » et « PV · signature ») : dernière version,
 * aperçu et signature par le président, versions, listes par décision.
 */
export function OngletProcesVerbaux({
  deliberation,
  president,
}: {
  deliberation: DeliberationVue;
  president: boolean;
}) {
  const t = useTranslations("seance");
  const { appeler } = useSession();
  const client = useQueryClient();
  const [confirmation, setConfirmation] = useState(false);
  const pvs = useQuery({
    queryKey: ["deliberation", deliberation.id, "proces-verbaux"],
    queryFn: () => lireProcesVerbaux(appeler, deliberation.id),
  });
  const signature = useMutation({
    mutationFn: (pvId: number) => signerProcesVerbal(appeler, pvId),
    onSettled: () => {
      setConfirmation(false);
      client.invalidateQueries({
        queryKey: ["deliberation", deliberation.id, "proces-verbaux"],
      });
    },
  });

  if (pvs.isPending) return <Chargement />;
  if (pvs.isError)
    return (
      <MessageErreur
        message={messageErreur(pvs.error)}
        reessayer={() => pvs.refetch()}
      />
    );
  const dernier = pvs.data[0];
  if (!dernier) {
    return (
      <EtatVide
        titre={t("aucunProcesVerbal")}
        description={t("pvSeGenereSite")}
      />
    );
  }
  const etat = etatPv(dernier, true);
  const signable =
    president &&
    !dernier.dateSignature &&
    !dernier.projet &&
    (deliberation.statut === "EN_SEANCE" || deliberation.statut === "CLOTUREE");
  const moment = dernier.projet ? t("avantSeance") : t("seance");

  return (
    <>
      <Carte>
        <View className="flex-row items-center justify-between gap-2">
          <TitreCarte>{dernier.numero}</TitreCarte>
          <Pastille libelle={etat.libelle} ton={etat.ton} />
        </View>
        <Typo style="corps">
          {t("versionGeneree", {
            version: dernier.version,
            moment,
            date: dateNumerique(dernier.dateGeneration),
            heure: dateHeure(dernier.dateGeneration).slice(-5),
          })}
        </Typo>
        <Typo style="petit">
          {t("empreinteContenu", { empreinte: empreinteCourte(dernier.empreinteContenu) })}
        </Typo>
        {dernier.dateSignature ? (
          <Typo style="petit">
            {t("signePar", {
              nom: dernier.signePar ?? t("presidentJury"),
              date: dateNumerique(dernier.dateSignature),
            })}
          </Typo>
        ) : null}
        <ActionsPdf
          nom={`${dernier.numero}-v${dernier.version}`}
          libelleOuvrir={t("apercu")}
          charger={() => lireFichierPv(appeler, dernier.id)}
        />
        {signable ? (
          <Bouton libelle={t("signer")} onPress={() => setConfirmation(true)} />
        ) : null}
        {signature.isError ? (
          <MessageErreur message={messageErreur(signature.error)} />
        ) : null}
      </Carte>

      <Alerte ton="neutre">
        {t("seulPresidentSigneSeulement")}
      </Alerte>

      <Carte className="gap-1">
        <TitreCarte>{t("versions")}</TitreCarte>
        {pvs.data.map((pv) => {
          const e = etatPv(pv, false);
          return (
            <LigneSeparee
              key={pv.id}
              libelle={`Version ${pv.version}`}
              detail={`${quand(pv.dateGeneration)} · ${pv.projet ? t("avantSeance") : t("genereeSeance")}`}
              droite={<Pastille libelle={e.libelle} ton={e.ton} />}
            />
          );
        })}
      </Carte>

      <Carte>
        <View className="flex-row items-center justify-between gap-2">
          <TitreCarte>{t("listesDecision")}</TitreCarte>
          <Pastille libelle={t("apresCloture")} ton="neutre" />
        </View>
        <Typo style="corps">
          {t("admisAdmisSousCondition")}
        </Typo>
      </Carte>

      <Feuille
        visible={confirmation}
        titre={t("signerPvVersion", { version: dernier.version })}
        onFermer={() => setConfirmation(false)}
      >
        <Typo style="corps">
          {t("vousSignez")}
        </Typo>
        <View className="flex-row justify-between">
          <Typo style="corps">{t("numero")}</Typo>
          <Typo style="libelle" couleur="primaire">
            {dernier.numero}
          </Typo>
        </View>
        <View className="flex-row justify-between">
          <Typo style="corps">{t("empreinte")}</Typo>
          <Typo style="libelle" couleur="primaire">
            {empreinteCourte(dernier.empreinteContenu)}
          </Typo>
        </View>
        <Bouton
          libelle={t("signerPv")}
          chargement={signature.isPending}
          onPress={() => signature.mutate(dernier.id)}
        />
        <Bouton
          libelle={t("annuler")}
          variante="secondaire"
          onPress={() => setConfirmation(false)}
        />
      </Feuille>
    </>
  );
}
