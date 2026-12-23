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
import { credits, note } from "@/lib/format";
import { peutSurDeliberation } from "@/lib/permissions";
import { lireDeliberation, lireDossier, relever } from "@/modules/deliberation/api";
import { controlerRelevement } from "@/modules/deliberation/decision";
import { ETATS_DECISION } from "@/modules/deliberation/libelles";
import { seuilCommun } from "@/modules/deliberation/reperes";
import type { DossierVue } from "@/modules/deliberation/types";
import { useMoi, useSession } from "@/modules/securite/session";

/** « +0,75 point », « +2,00 points ». */
function points(valeur: number): string {
  return `+${note(valeur)} point${valeur >= 2 ? "s" : ""}`;
}

/**
 * Options de relèvement (maquette) : calculées par l'API (A6), le jury en choisit une. La suite
 * n'est pas dessinée : motif obligatoire et bouton « Relever la note » sous l'option choisie.
 */
function Relevement({ dossier, surConflit }: { dossier: DossierVue; surConflit: () => void }) {
  const { appeler } = useSession();
  const client = useQueryClient();
  const [choix, setChoix] = useState<number | null>(null);
  const [motif, setMotif] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);

  const options = dossier.options;
  const envoi = useMutation({
    mutationFn: (resultatEcId: number) => {
      const option = options.find((o) => o.resultatEcId === resultatEcId);
      if (!option) throw new Error("Option absente");
      return relever(appeler, resultatEcId, {
        nouvelleNote: option.noteCible,
        motif: motif.trim(),
        verrou: dossier.situation.verrou,
      });
    },
    onSuccess: () => {
      setChoix(null);
      setMotif("");
      client.invalidateQueries({ queryKey: ["dossier", dossier.situation.id] });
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
        {options.map((o) => (
          <OptionRadio
            key={o.resultatEcId}
            libelle={`${o.ec.split(" ")[0]} : ${note(o.noteActuelle)} → ${note(o.noteCible)}`}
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
  const s = d?.situation;
  const deliberation = useQuery({
    queryKey: ["deliberation", d?.deliberationId],
    queryFn: () => lireDeliberation(appeler, d!.deliberationId),
    enabled: d !== undefined,
  });
  const ouverte = deliberation.data ? ["EN_SEANCE", "ROUVERTE"].includes(deliberation.data.statut) : false;
  const seuils = deliberation.data ? seuilCommun(deliberation.data.regles) : undefined;
  // Bornes de la jauge : crédits de la maquette (somme des UE), pas un résultat calculé.
  const creditsMax = d ? d.ues.reduce((t, u) => t + u.credits, 0) : 0;
  const ecNonValides = d ? d.ues.flatMap((u) => u.ecs.filter((ec) => !ec.valide)) : [];
  const surConflit = () => {
    setConflit(true);
    dossier.refetch();
  };

  const peutStatuer = d ? ouverte && d.enVigueur && peutSurDeliberation(moi, "DOSSIER_STATUER", d.deliberationId) : false;
  const ton = s ? ETATS_DECISION[s.etatRetenu].ton : "neutre";

  return (
    <Ecran
      entete={{
        titre: s ? `${s.prenom} ${s.nom}` : "Dossier étudiant",
        sousTitre: s ? [s.matricule, s.filiere].filter(Boolean).join(" · ") : undefined,
      }}
    >
      {dossier.isPending ? <Chargement /> : null}
      {dossier.isError ? <MessageErreur message={messageErreur(dossier.error)} reessayer={() => dossier.refetch()} /> : null}
      {conflit ? (
        <Alerte ton="avertissement">
          Le dossier a été modifié par quelqu’un d’autre. Il a été rechargé : vérifiez puis recommencez.
        </Alerte>
      ) : null}

      {d && s ? (
        <>
          <Carte>
            <View className="flex-row items-center justify-between gap-2">
              <Typo style="petit">Proposition de la plateforme</Typo>
              <BadgeDecision etat={s.etatPropose} />
            </View>
            {s.etatDecide ? (
              <View className="flex-row items-center justify-between gap-2">
                <Typo style="petit">Décision du jury</Typo>
                <BadgeDecision etat={s.etatDecide} />
              </View>
            ) : null}
            <View className="flex-row gap-6">
              <ChiffreDossier valeur={String(s.creditsAnnuels)} legende="crédits annuels" couleur={couleurDuTon(ton)} />
              <ChiffreDossier valeur={String(s.creditsCumules)} legende="crédits cumulés" />
              <ChiffreDossier valeur={String(s.detteTotale)} legende="crédits de dette" />
            </View>
            {seuils && creditsMax > 0 ? (
              <JaugeCredits
                credits={s.creditsAnnuels}
                seuil={seuils.seuil}
                seuilLimite={seuils.seuilLimite}
                max={creditsMax}
                ton={ton}
              />
            ) : null}
          </Carte>

          <Carte>
            <TitreCarte>Règle appliquée</TitreCarte>
            <Typo style="corps">
              {s.regle} · version {s.regleVersion}
            </Typo>
            {s.explication ? <Typo style="corps">{s.explication}</Typo> : null}
            <Typo style="petit">Version {s.version} du dossier</Typo>
            {d.decision ? <Typo style="petit">Motif de la décision : {d.decision.motif}</Typo> : null}
          </Carte>

          {ecNonValides.length > 0 ? (
            <Carte className="gap-1">
              <TitreCarte>EC non validés</TitreCarte>
              {ecNonValides.map((ec) => (
                <LigneSeparee
                  key={ec.resultatEcId}
                  libelle={`${ec.code} ${ec.libelle}`}
                  detail={credits(ec.credits)}
                  droite={
                    <Typo style="intertitre" couleur="rouge">
                      {ec.noteRetenue === null ? "—" : note(ec.noteRetenue)}
                    </Typo>
                  }
                />
              ))}
            </Carte>
          ) : null}

          {d.uesPrioritaires.map((ue) => (
            <Carte key={ue.maquetteUeId}>
              <View className="flex-row items-center justify-between gap-2">
                <TitreCarte>UE prioritaire</TitreCarte>
                <Pastille libelle={`Rang ${ue.rang}`} ton="bleu" />
              </View>
              <Typo style="corps">
                <Text className="font-inter-semibold text-fg-primary">{ue.ue}</Text> : l’UE qui rapproche le plus
                l’étudiant du seuil au rattrapage.
              </Typo>
            </Carte>
          ))}

          {deliberation.data && !ouverte ? (
            <Alerte ton="info">La séance n’est pas ouverte : dossier en lecture seule.</Alerte>
          ) : null}

          {peutStatuer && d.options.length > 0 ? <Relevement dossier={d} surConflit={surConflit} /> : null}
          {peutStatuer ? (
            <Bouton libelle="Statuer sur le dossier" onPress={() => router.push(`/deliberations/decision/${s.id}`)} />
          ) : null}
        </>
      ) : null}
    </Ecran>
  );
}
