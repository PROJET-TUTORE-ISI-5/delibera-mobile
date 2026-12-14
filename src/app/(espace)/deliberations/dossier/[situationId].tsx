import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { BadgeDecision } from "@/composants/badge-decision";
import { ChiffreDossier, couleurDuTon, JaugeCredits, LigneSeparee, TitreCarte } from "@/composants/seance";
import {
  Alerte,
  Bouton,
  Carte,
  Chargement,
  Ecran,
  MessageErreur,
  OptionRadio,
  Pastille,
  Typo,
  ZoneTexte,
} from "@/composants/ui";
import { ErreurApi, messageErreur } from "@/lib/api/probleme";
import { credits, ecart, note } from "@/lib/format";
import { peutSurDeliberation } from "@/lib/permissions";
import { lireDossier, releverNote } from "@/modules/deliberation/api";
import { controlerRelevement } from "@/modules/deliberation/decision";
import { ETATS_DECISION } from "@/modules/deliberation/libelles";
import type { Dossier } from "@/modules/deliberation/types";
import { useMoi, useSession } from "@/modules/securite/session";

/** « +0,75 point », « +2,00 points ». */
function points(valeur: number): string {
  return `+${note(valeur)} point${valeur >= 2 ? "s" : ""}`;
}

/**
 * Options de relèvement (maquette) : calculées par l'API (A6), le jury en choisit une. La suite
 * n'est pas dessinée : motif obligatoire et bouton « Relever la note » sous l'option choisie.
 */
function Relevement({ dossier, surConflit }: { dossier: Dossier; surConflit: () => void }) {
  const { appeler } = useSession();
  const client = useQueryClient();
  const [choix, setChoix] = useState<number | null>(null);
  const [motif, setMotif] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);

  const envoi = useMutation({
    mutationFn: (resultatEcId: number) =>
      releverNote(appeler, dossier.situationId, { resultatEcId, motif: motif.trim(), verrou: dossier.verrou }),
    onSuccess: () => {
      setChoix(null);
      setMotif("");
      client.invalidateQueries({ queryKey: ["dossier", dossier.situationId] });
      client.invalidateQueries({ queryKey: ["deliberation", dossier.deliberationId] });
    },
    onError: (e) => {
      if (e instanceof ErreurApi && e.code === "MODIFICATION_CONCURRENTE") surConflit();
      setErreur(messageErreur(e));
    },
  });

  return (
    <Carte>
      <TitreCarte>Options de relèvement</TitreCarte>
      <Typo style="petit">Calculées par la plateforme ; le jury choisit, avec un motif.</Typo>
      <View accessibilityRole="radiogroup" className="gap-2.5">
        {dossier.optionsRelevement.map((o) => (
          <OptionRadio
            key={o.resultatEcId}
            libelle={`${o.codeEc} : ${note(o.noteActuelle)} → ${note(o.noteCible)}`}
            description={`${points(o.pointsAjoutes)} · ${credits(o.creditsObtenus)} obtenu${o.creditsObtenus > 1 ? "s" : ""}`}
            choisie={choix === o.resultatEcId}
            onPress={() => {
              setChoix(o.resultatEcId);
              setErreur(null);
            }}
          />
        ))}
      </View>
      {choix !== null ? (
        <>
          <Typo style="libelle">
            Motif du relèvement<Text className="text-destructive"> *</Text>
          </Typo>
          <ZoneTexte libelle="Motif du relèvement" value={motif} onChangeText={setMotif} erreur={erreur ?? undefined} />
          <Bouton
            libelle="Relever la note"
            variante="secondaire"
            chargement={envoi.isPending}
            onPress={() => {
              const controle = controlerRelevement(motif);
              setErreur(controle);
              if (!controle) envoi.mutate(choix);
            }}
          />
        </>
      ) : null}
    </Carte>
  );
}

/** CU05 – Dossier étudiant (maquette « Dossier étudiant ») : situation, règle, EC, UE, relèvement. */
export default function DossierEtudiant() {
  const { situationId } = useLocalSearchParams<{ situationId: string }>();
  const id = Number(situationId);
  const { appeler } = useSession();
  const moi = useMoi();
  const [conflit, setConflit] = useState(false);

  const dossier = useQuery({ queryKey: ["dossier", id], queryFn: () => lireDossier(appeler, id) });
  const d = dossier.data;
  const surConflit = () => {
    setConflit(true);
    dossier.refetch();
  };

  const peutStatuer = d
    ? !d.deliberationCloturee && peutSurDeliberation(moi, "DOSSIER_STATUER", d.deliberationId)
    : false;
  const ton = d ? ETATS_DECISION[d.decisionJury ?? d.proposition].ton : "neutre";

  return (
    <Ecran
      entete={{
        titre: d ? `${d.prenom} ${d.nom}` : "Dossier étudiant",
        sousTitre: d ? `${d.matricule} · ${d.filiere}` : undefined,
      }}
    >
      {dossier.isPending ? <Chargement /> : null}
      {dossier.isError ? <MessageErreur message={messageErreur(dossier.error)} reessayer={() => dossier.refetch()} /> : null}
      {conflit ? (
        <Alerte ton="avertissement">
          Le dossier a été modifié par quelqu’un d’autre. Il a été rechargé : vérifiez puis recommencez.
        </Alerte>
      ) : null}

      {d ? (
        <>
          <Carte>
            <View className="flex-row items-center justify-between gap-2">
              <Typo style="petit">Proposition de la plateforme</Typo>
              <BadgeDecision etat={d.proposition} />
            </View>
            {d.decisionJury ? (
              <View className="flex-row items-center justify-between gap-2">
                <Typo style="petit">Décision du jury</Typo>
                <BadgeDecision etat={d.decisionJury} />
              </View>
            ) : null}
            <View className="flex-row gap-6">
              <ChiffreDossier valeur={String(d.creditsAnnuels)} legende="crédits annuels" />
              <ChiffreDossier valeur={String(d.creditsCumules)} legende="crédits cumulés" />
              <ChiffreDossier valeur={ecart(d.ecart)} legende="écart au seuil" couleur={couleurDuTon(ton)} />
            </View>
            <JaugeCredits
              credits={d.creditsAnnuels}
              seuil={d.seuil}
              seuilLimite={d.seuilLimite}
              max={d.creditsMax}
              ton={ton}
            />
          </Carte>

          <Carte>
            <TitreCarte>Règle appliquée</TitreCarte>
            <Typo style="corps">{d.regleAppliquee}</Typo>
            {d.conditionEnEchec ? <Alerte ton="avertissement">Condition en échec : {d.conditionEnEchec}.</Alerte> : null}
            <Typo style="petit">
              Dettes : {d.dettes} · version {d.version} du dossier
            </Typo>
            {d.motifDecision ? <Typo style="petit">Motif de la décision : {d.motifDecision}</Typo> : null}
          </Carte>

          {d.ecNonValides.length > 0 ? (
            <Carte className="gap-1">
              <TitreCarte>EC non validés</TitreCarte>
              {d.ecNonValides.map((ec) => (
                <LigneSeparee
                  key={ec.resultatEcId}
                  libelle={`${ec.code} ${ec.libelle}`}
                  detail={credits(ec.credits)}
                  droite={
                    <Typo style="intertitre" couleur="rouge">
                      {note(ec.note)}
                    </Typo>
                  }
                />
              ))}
            </Carte>
          ) : null}

          {d.uePrioritaires.map((ue, i) => (
            <Carte key={ue.code}>
              <View className="flex-row items-center justify-between gap-2">
                <TitreCarte>UE prioritaire</TitreCarte>
                <Pastille libelle={`Rang ${i + 1}`} ton="bleu" />
              </View>
              <Typo style="corps">
                <Text className="font-inter-semibold text-fg-primary">
                  {ue.code} {ue.libelle}
                </Text>{" "}
                : l’UE qui rapproche le plus l’étudiant du seuil au rattrapage.
              </Typo>
            </Carte>
          ))}

          {d.deliberationCloturee ? <Alerte ton="info">Délibération clôturée : dossier en lecture seule.</Alerte> : null}

          {peutStatuer && d.optionsRelevement.length > 0 ? <Relevement dossier={d} surConflit={surConflit} /> : null}
          {peutStatuer ? (
            <Bouton libelle="Statuer sur le dossier" onPress={() => router.push(`/deliberations/decision/${d.situationId}`)} />
          ) : null}
        </>
      ) : null}
    </Ecran>
  );
}
