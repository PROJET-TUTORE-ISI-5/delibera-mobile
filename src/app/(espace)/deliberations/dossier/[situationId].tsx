import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { BadgeDecision } from "@/composants/badge-decision";
import { ActionsPdf } from "@/composants/pdf";
import {
  ChiffreDossier,
  couleurDuTon,
  JaugeCredits,
  LigneSeparee,
  TitreCarte,
} from "@/composants/seance";
import {
  Alerte,
  Bouton,
  Carte,
  Champ,
  Chargement,
  Ecran,
  MessageErreur,
  OptionRadio,
  Pastille,
  Puce,
  Typo,
  ZoneTexte,
} from "@/composants/ui";
import { ErreurApi, messageErreur } from "@/lib/api/probleme";
import { credits, jourMois, note } from "@/lib/format";
import { peutSurDeliberation } from "@/lib/permissions";
import {
  lireDeliberation,
  lireDossier,
  relever,
} from "@/modules/deliberation/api";
import { lireReleve } from "@/modules/documents/api";
import {
  controlerRelevement,
  lireNoteRelevee,
} from "@/modules/deliberation/decision";
import { ETATS_DECISION } from "@/modules/deliberation/libelles";
import { seuilCommun } from "@/modules/deliberation/reperes";
import type { DossierVue, ECVue } from "@/modules/deliberation/types";
import { useMoi, useSession } from "@/modules/securite/session";

/** « +0,75 point », « +2,00 points ». */
function points(valeur: number): string {
  return `+${note(valeur)} point${valeur >= 2 ? "s" : ""}`;
}

/** Choix en cours : une option calculée, ou « une autre note » (EC et note saisis). */
type Choix = { type: "option"; resultatEcId: number } | { type: "autre" };

/**
 * Options de relèvement (maquette) : calculées par l'API (A6), le jury en choisit une ; il peut
 * aussi relever une autre note d'EC non validé (20 au plus). Motif obligatoire dans les deux cas.
 */
function Relevement({
  dossier,
  ecNonValides,
  surConflit,
}: {
  dossier: DossierVue;
  ecNonValides: ECVue[];
  surConflit: () => void;
}) {
  const { appeler } = useSession();
  const client = useQueryClient();
  const [choix, setChoix] = useState<Choix | null>(null);
  const [ecAutre, setEcAutre] = useState<number | null>(null);
  const [saisieNote, setSaisieNote] = useState("");
  const [motif, setMotif] = useState("");
  const [erreurs, setErreurs] = useState<{
    note?: string;
    motif?: string;
    general?: string;
  }>({});
  const options = dossier.options;

  const envoi = useMutation({
    mutationFn: ({
      resultatEcId,
      nouvelleNote,
    }: {
      resultatEcId: number;
      nouvelleNote: number;
    }) =>
      relever(appeler, resultatEcId, {
        nouvelleNote,
        motif: motif.trim(),
        verrou: dossier.situation.verrou,
      }),
    onSuccess: (nouveau) => {
      client.invalidateQueries({ queryKey: ["dossier"] });
      client.invalidateQueries({
        queryKey: ["deliberation", dossier.deliberationId],
      });
      // Le relèvement crée une nouvelle version : on l'ouvre (l'ancienne reste consultable).
      router.replace(`/deliberations/dossier/${nouveau.situation.id}`);
    },
    onError: (e) => {
      if (e instanceof ErreurApi && e.code === "MODIFICATION_CONCURRENTE")
        surConflit();
      setErreurs({ general: messageErreur(e) });
    },
  });

  function choisir(c: Choix) {
    setChoix(c);
    setErreurs({});
  }

  function envoyer() {
    if (!choix) return;
    const erreurMotif = controlerRelevement(motif) ?? undefined;
    if (choix.type === "option") {
      const option = options.find((o) => o.resultatEcId === choix.resultatEcId);
      setErreurs({ motif: erreurMotif });
      if (option && !erreurMotif)
        envoi.mutate({
          resultatEcId: option.resultatEcId,
          nouvelleNote: option.noteCible,
        });
      return;
    }
    const ec = ecNonValides.find((e) => e.resultatEcId === ecAutre);
    const lu = lireNoteRelevee(saisieNote, ec?.noteRetenue ?? null);
    const erreurNote = !ec
      ? "Choisissez l’EC à relever."
      : "erreur" in lu
        ? lu.erreur
        : undefined;
    setErreurs({ note: erreurNote, motif: erreurMotif });
    if (ec && "note" in lu && !erreurMotif)
      envoi.mutate({ resultatEcId: ec.resultatEcId, nouvelleNote: lu.note });
  }

  return (
    <Carte>
      <TitreCarte>Options de relèvement</TitreCarte>
      <Typo style="petit">
        Options calculées par la plateforme. Le jury peut aussi relever une
        autre note d’EC non validé (20 au plus), avec un motif.
      </Typo>
      <View accessibilityRole="radiogroup" className="gap-2.5">
        {options.map((o) => (
          <OptionRadio
            key={o.resultatEcId}
            libelle={`${o.ec.split(" ")[0]} : ${note(o.noteActuelle)} → ${note(o.noteCible)}`}
            description={`${points(o.pointsAjoutes)} · ${credits(o.creditsObtenus)} obtenu${o.creditsObtenus > 1 ? "s" : ""}`}
            choisie={
              choix?.type === "option" && choix.resultatEcId === o.resultatEcId
            }
            onPress={() =>
              choisir({ type: "option", resultatEcId: o.resultatEcId })
            }
          />
        ))}
      </View>
      {choix?.type !== "autre" && ecNonValides.length > 0 ? (
        <Bouton
          libelle="Relever une autre note"
          variante="secondaire"
          onPress={() => choisir({ type: "autre" })}
        />
      ) : null}
      {choix?.type === "autre" ? (
        <>
          <Typo style="libelle">
            EC à relever<Text className="text-destructive"> *</Text>
          </Typo>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2"
          >
            {ecNonValides.map((ec) => (
              <Puce
                key={ec.resultatEcId}
                libelle={`${ec.code} · ${ec.noteRetenue === null ? "—" : note(ec.noteRetenue)}`}
                selectionnee={ecAutre === ec.resultatEcId}
                onPress={() => setEcAutre(ec.resultatEcId)}
              />
            ))}
          </ScrollView>
          <Champ
            libelle="Nouvelle note"
            obligatoire
            value={saisieNote}
            onChangeText={setSaisieNote}
            keyboardType="decimal-pad"
            inputMode="decimal"
            erreur={erreurs.note}
          />
        </>
      ) : null}
      {choix ? (
        <>
          <Typo style="libelle">
            Motif du relèvement<Text className="text-destructive"> *</Text>
          </Typo>
          <ZoneTexte
            libelle="Motif du relèvement"
            value={motif}
            onChangeText={setMotif}
            erreur={erreurs.motif}
          />
          {erreurs.general ? <MessageErreur message={erreurs.general} /> : null}
          <Bouton
            libelle="Relever la note"
            variante="secondaire"
            chargement={envoi.isPending}
            onPress={envoyer}
          />
        </>
      ) : null}
    </Carte>
  );
}

/**
 * CU05 – Dossier étudiant (maquette « Dossier étudiant ») : versions, proposition et décision,
 * jauge, règle appliquée, dettes, EC non validés, UE prioritaire, relèvement.
 */
export default function DossierEtudiant() {
  const { situationId } = useLocalSearchParams<{ situationId: string }>();
  const id = Number(situationId);
  const { appeler } = useSession();
  const moi = useMoi();
  const [conflit, setConflit] = useState(false);

  const dossier = useQuery({
    queryKey: ["dossier", id],
    queryFn: () => lireDossier(appeler, id),
  });
  const d = dossier.data;
  const s = d?.situation;
  const deliberation = useQuery({
    queryKey: ["deliberation", d?.deliberationId],
    queryFn: () => lireDeliberation(appeler, d!.deliberationId),
    enabled: d !== undefined,
  });
  const ouverte = deliberation.data
    ? ["EN_SEANCE", "ROUVERTE"].includes(deliberation.data.statut)
    : false;
  const seuils = deliberation.data
    ? seuilCommun(deliberation.data.regles)
    : undefined;
  // Borne de la jauge : crédits de la maquette (somme des UE), pas un résultat calculé.
  const creditsMax = d ? d.ues.reduce((t, u) => t + u.credits, 0) : 0;
  const ecNonValides = d
    ? d.ues.flatMap((u) => u.ecs.filter((ec) => !ec.valide))
    : [];
  const versions = d ? [...d.versions].sort((a, b) => a.numero - b.numero) : [];
  const surConflit = () => {
    setConflit(true);
    dossier.refetch();
  };

  const peutStatuer = d
    ? ouverte &&
      d.enVigueur &&
      peutSurDeliberation(moi, "DOSSIER_STATUER", d.deliberationId)
    : false;
  const ton = s ? ETATS_DECISION[s.etatRetenu].ton : "neutre";
  const relevement = d?.relevements[0];

  return (
    <Ecran
      entete={{
        titre: s ? `${s.prenom} ${s.nom}` : "Dossier étudiant",
        sousTitre: s
          ? [s.matricule, s.filiere].filter(Boolean).join(" · ")
          : undefined,
      }}
    >
      {dossier.isPending ? <Chargement /> : null}
      {dossier.isError ? (
        <MessageErreur
          message={messageErreur(dossier.error)}
          reessayer={() => dossier.refetch()}
        />
      ) : null}
      {conflit ? (
        <Alerte ton="avertissement">
          Le dossier a été modifié par quelqu’un d’autre. Il a été rechargé :
          vérifiez puis recommencez.
        </Alerte>
      ) : null}

      {d && s ? (
        <>
          {versions.length > 1 ? (
            <>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerClassName="gap-2"
              >
                {versions.map((v) => (
                  <Puce
                    key={v.situationId}
                    libelle={`Version ${v.numero}${v.enVigueur ? " · en vigueur" : ""}`}
                    selectionnee={v.situationId === s.id}
                    onPress={() => {
                      if (v.situationId !== s.id)
                        router.replace(
                          `/deliberations/dossier/${v.situationId}`,
                        );
                    }}
                  />
                ))}
              </ScrollView>
              <Typo style="petit">
                {d.enVigueur
                  ? `Version ${s.version}${relevement ? ` : relèvement de ${relevement.ec.split(" ")[0]} le ${jourMois(relevement.dateRelevement)}` : ""}. Les versions précédentes restent consultables, en lecture seule.`
                  : `Version ${s.version}, remplacée : consultable en lecture seule.`}
              </Typo>
            </>
          ) : null}

          <Carte>
            <View className="flex-row items-center justify-between gap-2">
              <Typo style="petit">Proposition de la plateforme</Typo>
              <BadgeDecision etat={s.etatPropose} />
            </View>
            <View className="flex-row items-center justify-between gap-2">
              <Typo style="petit">Décision du jury</Typo>
              {s.etatDecide ? (
                <BadgeDecision etat={s.etatDecide} />
              ) : (
                <Typo style="corps" couleur="primaire">
                  Non statué
                </Typo>
              )}
            </View>
            <View className="flex-row gap-6">
              <ChiffreDossier
                valeur={String(s.creditsAnnuels)}
                legende="crédits annuels"
                couleur={couleurDuTon(ton)}
              />
              <ChiffreDossier
                valeur={String(s.creditsCumules)}
                legende={
                  s.creditsReputes > 0
                    ? `crédits cumulés, dont ${s.creditsReputes} réputés acquis`
                    : "crédits cumulés"
                }
              />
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
              {s.regle}
              {s.explication
                ? ` · ${s.explication}`
                : ` · version ${s.regleVersion}`}
            </Typo>
            {s.incomplete ? (
              <Alerte ton="avertissement">
                Des notes manquent dans ce dossier.
              </Alerte>
            ) : null}
            {d.dettes.map((dette) => (
              <Typo key={`${dette.ec}-${dette.anneeOrigine}`} style="petit">
                Dette antérieure : {dette.ec} ({dette.anneeOrigine}), reportée
                cette année.
              </Typo>
            ))}
            {d.decision ? (
              <Typo style="petit">
                Motif de la décision : {d.decision.motif}
              </Typo>
            ) : null}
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
                <Text className="font-inter-semibold text-fg-primary">
                  {ue.ue}
                </Text>{" "}
                : l’UE qui rapproche le plus l’étudiant du seuil au rattrapage.
              </Typo>
            </Carte>
          ))}

          {deliberation.data && !ouverte ? (
            <Alerte ton="info">
              La séance n’est pas ouverte : dossier en lecture seule.
            </Alerte>
          ) : null}

          {peutStatuer && (d.options.length > 0 || ecNonValides.length > 0) ? (
            <Relevement
              dossier={d}
              ecNonValides={ecNonValides}
              surConflit={surConflit}
            />
          ) : null}
          {peutStatuer ? (
            <Bouton
              libelle="Statuer sur le dossier"
              onPress={() => router.push(`/deliberations/decision/${s.id}`)}
            />
          ) : null}
          <ActionsPdf
            nom={`releve-${s.matricule}-v${s.version}`}
            libelleOuvrir="Relevé de situation (PDF)"
            charger={() => lireReleve(appeler, s.id, s.version)}
          />
        </>
      ) : null}
    </Ecran>
  );
}
