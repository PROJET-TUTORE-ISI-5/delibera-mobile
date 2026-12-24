import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";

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
  if (pv.dateSignature) return { libelle: "Signé", ton: "vert" };
  if (pv.projet) return { libelle: "Projet", ton: "neutre" };
  return derniere
    ? { libelle: "Prêt à signer", ton: "bleu" }
    : { libelle: "Prête", ton: "bleu" };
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
        titre="Aucun procès-verbal"
        description="Le PV se génère sur le site web, pendant la séance."
      />
    );
  }
  const etat = etatPv(dernier, true);
  const signable =
    president &&
    !dernier.dateSignature &&
    !dernier.projet &&
    (deliberation.statut === "EN_SEANCE" || deliberation.statut === "CLOTUREE");
  const moment = dernier.projet ? "avant la séance" : "en séance";

  return (
    <>
      <Carte>
        <View className="flex-row items-center justify-between gap-2">
          <TitreCarte>{dernier.numero}</TitreCarte>
          <Pastille libelle={etat.libelle} ton={etat.ton} />
        </View>
        <Typo style="corps">
          Version {dernier.version} · générée {moment} le{" "}
          {dateNumerique(dernier.dateGeneration)} à{" "}
          {dateHeure(dernier.dateGeneration).slice(-5)}
        </Typo>
        <Typo style="petit">
          Empreinte du contenu : {empreinteCourte(dernier.empreinteContenu)}
        </Typo>
        {dernier.dateSignature ? (
          <Typo style="petit">
            Signé par {dernier.signePar ?? "le président du jury"} le{" "}
            {dateNumerique(dernier.dateSignature)}.
          </Typo>
        ) : null}
        <ActionsPdf
          nom={`${dernier.numero}-v${dernier.version}`}
          libelleOuvrir="Aperçu"
          charger={() => lireFichierPv(appeler, dernier.id)}
        />
        {signable ? (
          <Bouton libelle="Signer" onPress={() => setConfirmation(true)} />
        ) : null}
        {signature.isError ? (
          <MessageErreur message={messageErreur(signature.error)} />
        ) : null}
      </Carte>

      <Alerte ton="neutre">
        Seul le président signe, et seulement la dernière version. Un PV signé
        ne change plus.
      </Alerte>

      <Carte className="gap-1">
        <TitreCarte>Versions</TitreCarte>
        {pvs.data.map((pv) => {
          const e = etatPv(pv, false);
          return (
            <LigneSeparee
              key={pv.id}
              libelle={`Version ${pv.version}`}
              detail={`${quand(pv.dateGeneration)} · ${pv.projet ? "avant la séance" : "générée en séance"}`}
              droite={<Pastille libelle={e.libelle} ton={e.ton} />}
            />
          );
        })}
      </Carte>

      <Carte>
        <View className="flex-row items-center justify-between gap-2">
          <TitreCarte>Listes par décision</TitreCarte>
          <Pastille libelle="Après la clôture" ton="neutre" />
        </View>
        <Typo style="corps">
          Admis, admis sous condition, ajournés, bloqués pour dette : en PDF ou
          XLSX sur le site web dès la clôture.
        </Typo>
      </Carte>

      <Feuille
        visible={confirmation}
        titre={`Signer le PV, version ${dernier.version} ?`}
        onFermer={() => setConfirmation(false)}
      >
        <Typo style="corps">
          Vous signez en tant que président du jury. Le PV ne changera plus :
          une nouvelle version sera refusée tant que les résultats n’ont pas
          changé.
        </Typo>
        <View className="flex-row justify-between">
          <Typo style="corps">Numéro</Typo>
          <Typo style="libelle" couleur="primaire">
            {dernier.numero}
          </Typo>
        </View>
        <View className="flex-row justify-between">
          <Typo style="corps">Empreinte</Typo>
          <Typo style="libelle" couleur="primaire">
            {empreinteCourte(dernier.empreinteContenu)}
          </Typo>
        </View>
        <Bouton
          libelle="Signer le PV"
          chargement={signature.isPending}
          onPress={() => signature.mutate(dernier.id)}
        />
        <Bouton
          libelle="Annuler"
          variante="secondaire"
          onPress={() => setConfirmation(false)}
        />
      </Feuille>
    </>
  );
}
