import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { BadgeDecision } from "@/composants/badge-decision";
import { Bouton, Carte, Chargement, Champ, Ecran, Information, MessageErreur, SousTitre, Texte } from "@/composants/ui";
import { ErreurApi, messageErreur } from "@/lib/api/probleme";
import { note } from "@/lib/format";
import { peutSurDeliberation } from "@/lib/permissions";
import { deciderDossier, lireDossier, releverNote } from "@/modules/deliberation/api";
import { controlerDecision, controlerRelevement, type ErreursDecision } from "@/modules/deliberation/decision";
import type { Dossier, EtatChoisi } from "@/modules/deliberation/types";
import { useMoi, useSession } from "@/modules/securite/session";

const CHOIX: { etat: EtatChoisi; libelle: string }[] = [
  { etat: "ADMIS", libelle: "Admis" },
  { etat: "SOUS_CONDITION", libelle: "Sous condition" },
  { etat: "AJOURNE", libelle: "Ajourné" },
];

function Option({ libelle, choisi, onPress }: { libelle: string; choisi: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: choisi }}
      onPress={onPress}
      className={`min-h-12 flex-row items-center gap-3 rounded-row border px-3 ${choisi ? "border-brand-blue bg-brand-blue-soft" : "border-border bg-bg-surface"}`}
    >
      <View className={`h-5 w-5 items-center justify-center rounded-round border-2 ${choisi ? "border-brand-blue" : "border-ring"}`}>
        {choisi ? <View className="h-2.5 w-2.5 rounded-round bg-brand-blue" /> : null}
      </View>
      <Text className="flex-1 text-base text-fg-primary">{libelle}</Text>
    </Pressable>
  );
}

/** Formulaire de décision : aucune présélection, motif obligatoire, UE exigées pour « Sous condition ». */
function FormulaireDecision({ dossier, surConflit }: { dossier: Dossier; surConflit: () => void }) {
  const { appeler } = useSession();
  const client = useQueryClient();
  const [etat, setEtat] = useState<EtatChoisi | null>(null);
  const [motif, setMotif] = useState("");
  const [ues, setUes] = useState<string[]>([]);
  const [erreurs, setErreurs] = useState<ErreursDecision>({});
  const [message, setMessage] = useState<string | null>(null);

  const envoi = useMutation({
    mutationFn: (etatChoisi: EtatChoisi) =>
      deciderDossier(appeler, dossier, { etat: etatChoisi, motif: motif.trim(), uesExigees: ues, verrou: dossier.verrou }),
    onSuccess: () => {
      setMessage("Décision enregistrée.");
      client.invalidateQueries({ queryKey: ["deliberation", dossier.deliberationId] });
      client.invalidateQueries({ queryKey: ["dossier", dossier.situationId] });
    },
    onError: (erreur) => {
      // 409 : le dossier a changé ; il est rechargé, le motif saisi est conservé.
      if (erreur instanceof ErreurApi && erreur.code === "MODIFICATION_CONCURRENTE") surConflit();
      const parChamp = erreur instanceof ErreurApi ? erreur.erreursParChamp : {};
      setErreurs(parChamp);
      setMessage(Object.keys(parChamp).length > 0 ? null : messageErreur(erreur));
    },
  });

  function valider() {
    const controle = controlerDecision({ etat, motif, uesExigees: ues });
    setErreurs(controle);
    setMessage(null);
    if (etat && Object.keys(controle).length === 0) envoi.mutate(etat);
  }

  // UE prioritaires (A7) proposées en premier.
  const prioritaires = new Set(dossier.uePrioritaires.map((u) => u.code));
  const uesTriees = [...dossier.uesNonValidees].sort(
    (a, b) => Number(prioritaires.has(b.code)) - Number(prioritaires.has(a.code)),
  );

  return (
    <Carte>
      <SousTitre>Décision du jury</SousTitre>
      <View accessibilityRole="radiogroup" className="gap-2">
        {CHOIX.map((c) => (
          <Option
            key={c.etat}
            libelle={c.libelle}
            choisi={etat === c.etat}
            onPress={() => {
              setEtat(c.etat);
              if (c.etat !== "SOUS_CONDITION") setUes([]);
            }}
          />
        ))}
      </View>
      {erreurs.etat ? <Text className="text-xs text-destructive">{erreurs.etat}</Text> : null}

      {etat === "SOUS_CONDITION" ? (
        <View className="gap-2">
          <Text className="text-sm font-medium text-fg-ink">
            UE exigées<Text className="text-destructive"> *</Text>
          </Text>
          {uesTriees.map((u) => (
            <Option
              key={u.code}
              libelle={`${u.code} ${u.libelle}${prioritaires.has(u.code) ? " · prioritaire" : ""}`}
              choisi={ues.includes(u.code)}
              onPress={() => setUes((v) => (v.includes(u.code) ? v.filter((x) => x !== u.code) : [...v, u.code]))}
            />
          ))}
          {erreurs.uesExigees ? <Text className="text-xs text-destructive">{erreurs.uesExigees}</Text> : null}
        </View>
      ) : null}

      <Champ
        libelle="Motif"
        obligatoire
        multiline
        value={motif}
        onChangeText={setMotif}
        erreur={erreurs.motif}
        textAlignVertical="top"
      />
      {message ? (envoi.isSuccess ? <Information>{message}</Information> : <MessageErreur message={message} />) : null}
      <Bouton libelle="Enregistrer la décision" onPress={valider} chargement={envoi.isPending} />
    </Carte>
  );
}

/** Relèvement d'une note, parmi les options calculées par l'API (A6), avec motif obligatoire. */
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

  if (dossier.optionsRelevement.length === 0) return null;

  return (
    <Carte>
      <SousTitre>Options de relèvement</SousTitre>
      <Texte secondaire>Calculées par la plateforme ; le jury choisit.</Texte>
      {dossier.optionsRelevement.map((o) => (
        <Option
          key={o.resultatEcId}
          libelle={`${o.ec} : ${note(o.noteActuelle)} → ${note(o.noteCible)} (+${note(o.pointsAjoutes)}, ${o.creditsObtenus} crédits)`}
          choisi={choix === o.resultatEcId}
          onPress={() => setChoix(o.resultatEcId)}
        />
      ))}
      {choix !== null ? (
        <>
          <Champ
            libelle="Motif du relèvement"
            obligatoire
            multiline
            value={motif}
            onChangeText={setMotif}
            textAlignVertical="top"
          />
          {erreur ? <MessageErreur message={erreur} /> : null}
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

/** CU05/CU06 – Dossier étudiant (maquette 2) : situation, EC non validés, relèvement, décision. */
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

  return (
    <Ecran
      entete={{
        titre: d ? `${d.prenom} ${d.nom}` : "Dossier étudiant",
        sousTitre: d ? `${d.matricule} · ${d.filiere}` : undefined,
      }}
    >
      {dossier.isPending ? <Chargement /> : null}
      {dossier.isError ? (
        <MessageErreur message={messageErreur(dossier.error)} reessayer={() => dossier.refetch()} />
      ) : null}
      {conflit ? (
        <Information>
          Le dossier a été modifié par quelqu&apos;un d&apos;autre. Il a été rechargé : vérifiez puis recommencez.
        </Information>
      ) : null}

      {d ? (
        <>
          <Carte>
            <View className="flex-row items-start justify-between gap-2">
              <View className="flex-1">
                <SousTitre>
                  {d.prenom} {d.nom}
                </SousTitre>
                <Texte secondaire>
                  {d.matricule} · {d.filiere} · version {d.version}
                </Texte>
              </View>
              <BadgeDecision etat={d.decisionJury ?? d.proposition} />
            </View>
            <Texte>
              {d.creditsAnnuels} crédits annuels, {d.creditsCumules} cumulés · seuil {d.seuil}
              {d.seuilLimite !== null ? `, seuil limite ${d.seuilLimite}` : ""}
            </Texte>
            <Texte secondaire>Règle appliquée : {d.regleAppliquee}</Texte>
            {d.conditionEnEchec ? <Texte>Condition en échec : {d.conditionEnEchec}</Texte> : null}
            {d.dettes > 0 ? <Texte>Dettes : {d.dettes}</Texte> : null}
            {d.motifDecision ? <Texte secondaire>Motif de la décision : {d.motifDecision}</Texte> : null}
          </Carte>

          {d.ecNonValides.length > 0 ? (
            <Carte>
              <SousTitre>EC non validés</SousTitre>
              {d.ecNonValides.map((ec) => (
                <View key={ec.resultatEcId} className="flex-row justify-between gap-2">
                  <Texte className="flex-1">
                    {ec.code} {ec.libelle}
                  </Texte>
                  <Texte>
                    {note(ec.note)} · {ec.credits} cr.
                  </Texte>
                </View>
              ))}
            </Carte>
          ) : null}

          {d.deliberationCloturee ? <Information>Délibération clôturée : dossier en lecture seule.</Information> : null}
          {peutStatuer ? (
            <>
              <Relevement dossier={d} surConflit={surConflit} />
              {/* Pas de key sur le verrou : après un 409, le dossier est rechargé sans perdre le motif saisi. */}
              <FormulaireDecision dossier={d} surConflit={surConflit} />
            </>
          ) : null}
        </>
      ) : null}
    </Ecran>
  );
}
