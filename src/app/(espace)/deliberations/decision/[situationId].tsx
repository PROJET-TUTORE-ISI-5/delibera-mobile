import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { BadgeDecision } from "@/composants/badge-decision";
import { TitreCarte } from "@/composants/seance";
import {
  Alerte,
  Bouton,
  Carte,
  Chargement,
  Ecran,
  MessageErreur,
  OptionCase,
  OptionRadio,
  Typo,
  ZoneTexte,
} from "@/composants/ui";
import { ErreurApi, messageErreur } from "@/lib/api/probleme";
import { peutSurDeliberation } from "@/lib/permissions";
import { lireDeliberation, lireDossier, statuer } from "@/modules/deliberation/api";
import { controlerDecision, type ErreursDecision } from "@/modules/deliberation/decision";
import type { EtatChoisi } from "@/modules/deliberation/types";
import { useMoi, useSession } from "@/modules/securite/session";

/** Les trois états que le jury peut choisir, avec la description de la maquette. */
const CHOIX: { etat: EtatChoisi; libelle: string; description: string }[] = [
  { etat: "ADMIS", libelle: "Admis", description: "Le passage est accordé" },
  { etat: "SOUS_CONDITION", libelle: "Sous condition", description: "Passage si les UE exigées sont validées" },
  { etat: "AJOURNE", libelle: "Ajourné", description: "L’étudiant reprend l’année" },
];

/**
 * CU06 – Décision du jury (maquette « Décision du jury ») : aucune présélection, UE exigées pour
 * « Sous condition », motif obligatoire (journalisé). Sur un 409, le dossier est rechargé et le
 * motif saisi est conservé.
 */
export default function DecisionJury() {
  const { situationId } = useLocalSearchParams<{ situationId: string }>();
  const id = Number(situationId);
  const { appeler } = useSession();
  const moi = useMoi();
  const client = useQueryClient();

  const dossier = useQuery({ queryKey: ["dossier", id], queryFn: () => lireDossier(appeler, id) });
  const d = dossier.data;
  const s = d?.situation;
  const deliberation = useQuery({
    queryKey: ["deliberation", d?.deliberationId],
    queryFn: () => lireDeliberation(appeler, d!.deliberationId),
    enabled: d !== undefined,
  });
  const ouverte = deliberation.data ? ["EN_SEANCE", "ROUVERTE"].includes(deliberation.data.statut) : false;

  const [etat, setEtat] = useState<EtatChoisi | null>(null);
  const [motif, setMotif] = useState("");
  const [ues, setUes] = useState<number[]>([]);
  const [erreurs, setErreurs] = useState<ErreursDecision>({});
  const [message, setMessage] = useState<string | null>(null);
  const [conflit, setConflit] = useState(false);

  const envoi = useMutation({
    mutationFn: (choisi: EtatChoisi) => {
      if (!s) throw new Error("Dossier absent");
      return statuer(appeler, s.propositionId, {
        etat: choisi,
        motif: motif.trim(),
        maquetteUeIds: choisi === "SOUS_CONDITION" ? ues : [],
        verrou: s.verrou,
      });
    },
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["dossier", id] });
      if (d) client.invalidateQueries({ queryKey: ["deliberation", d.deliberationId] });
      router.back();
    },
    onError: (erreur) => {
      if (erreur instanceof ErreurApi && erreur.code === "MODIFICATION_CONCURRENTE") {
        setConflit(true);
        dossier.refetch();
      }
      const parChamp = erreur instanceof ErreurApi ? erreur.erreursParChamp : {};
      setErreurs(parChamp);
      setMessage(Object.keys(parChamp).length > 0 ? null : messageErreur(erreur));
    },
  });

  function enregistrer() {
    const controle = controlerDecision({ etat, motif, uesExigees: ues });
    setErreurs(controle);
    setMessage(null);
    if (etat && Object.keys(controle).length === 0) envoi.mutate(etat);
  }

  const peutStatuer = d ? ouverte && d.enVigueur && peutSurDeliberation(moi, "DOSSIER_STATUER", d.deliberationId) : false;
  // UE non validées, les prioritaires (A7) en premier avec leur rang.
  const rangs = new Map(d?.uesPrioritaires.map((u) => [u.maquetteUeId, u.rang]) ?? []);
  const uesTriees = (d?.ues ?? [])
    .filter((u) => !u.valide)
    .sort((a, b) => (rangs.get(a.maquetteUeId) ?? Infinity) - (rangs.get(b.maquetteUeId) ?? Infinity));

  return (
    <Ecran
      entete={{ titre: "Décision du jury", sousTitre: s ? `${s.prenom} ${s.nom} · ${s.matricule}` : undefined }}
    >
      {dossier.isPending ? <Chargement /> : null}
      {dossier.isError ? <MessageErreur message={messageErreur(dossier.error)} reessayer={() => dossier.refetch()} /> : null}
      {conflit ? (
        <Alerte ton="avertissement">
          Le dossier a été modifié par quelqu’un d’autre. Il a été rechargé ; votre motif est conservé : vérifiez
          puis enregistrez de nouveau.
        </Alerte>
      ) : null}
      {d && deliberation.data && !peutStatuer ? (
        <Alerte ton="info">
          {!ouverte ? "La séance n’est pas ouverte : dossier en lecture seule." : "Vous ne pouvez pas statuer sur ce dossier."}
        </Alerte>
      ) : null}

      {s && peutStatuer ? (
        <>
          <View className="flex-row items-center justify-between rounded-row border border-border bg-bg-surface px-3.5 py-2.5">
            <Typo style="corps">Proposition</Typo>
            <BadgeDecision etat={s.etatPropose} />
          </View>

          <Carte>
            <TitreCarte obligatoire>État décidé</TitreCarte>
            <Typo style="petit">Aucun état n’est présélectionné.</Typo>
            <View accessibilityRole="radiogroup" className="gap-2.5">
              {CHOIX.map((c) => (
                <OptionRadio
                  key={c.etat}
                  libelle={c.libelle}
                  description={c.description}
                  choisie={etat === c.etat}
                  onPress={() => {
                    setEtat(c.etat);
                    if (c.etat !== "SOUS_CONDITION") setUes([]);
                  }}
                />
              ))}
            </View>
            {erreurs.etat ? (
              <Typo style="petit" couleur="erreur">
                {erreurs.etat}
              </Typo>
            ) : null}
          </Carte>

          {etat === "SOUS_CONDITION" ? (
            <Carte>
              <TitreCarte obligatoire>UE exigées</TitreCarte>
              <Typo style="petit">Au moins une UE pour « Sous condition ».</Typo>
              {uesTriees.map((u) => {
                const rang = rangs.get(u.maquetteUeId);
                const id = u.maquetteUeId;
                return (
                  <OptionCase
                    key={id}
                    libelle={`${u.code} ${u.libelle}`}
                    description={rang ? `Prioritaire · rang ${rang}` : `${u.credits} crédit${u.credits > 1 ? "s" : ""}`}
                    choisie={ues.includes(id)}
                    onPress={() => setUes((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]))}
                  />
                );
              })}
              {erreurs.uesExigees ? (
                <Typo style="petit" couleur="erreur">
                  {erreurs.uesExigees}
                </Typo>
              ) : null}
            </Carte>
          ) : null}

          <Carte>
            <TitreCarte obligatoire>Motif</TitreCarte>
            <ZoneTexte libelle="Motif" value={motif} onChangeText={setMotif} erreur={erreurs.motif} />
            <Typo style="petit">Le motif est enregistré au journal d’audit.</Typo>
          </Carte>

          {message ? <MessageErreur message={message} /> : null}
          <Bouton libelle="Enregistrer la décision" onPress={enregistrer} chargement={envoi.isPending} />
          <Bouton libelle="Annuler" variante="secondaire" onPress={() => router.back()} />
        </>
      ) : null}
    </Ecran>
  );
}
