import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { traduire } from "@/i18n/traducteur";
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
  // Pluriel à partir de 2 (« 1,50 point ») : `n` vaut 1 en dessous.
  return traduire("seance.points", { valeur: note(valeur), n: valeur >= 2 ? 2 : 1 });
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
  const tx = useTranslations("seance");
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
      ? tx("choisissezEcRelever")
      : "erreur" in lu
        ? lu.erreur
        : undefined;
    setErreurs({ note: erreurNote, motif: erreurMotif });
    if (ec && "note" in lu && !erreurMotif)
      envoi.mutate({ resultatEcId: ec.resultatEcId, nouvelleNote: lu.note });
  }

  return (
    <Carte>
      <TitreCarte>{tx("optionsRelevement")}</TitreCarte>
      <Typo style="petit">
        {tx("optionsCalculeesPlateformeJury")}
      </Typo>
      <View accessibilityRole="radiogroup" className="gap-2.5">
        {options.map((o) => (
          <OptionRadio
            key={o.resultatEcId}
            libelle={`${o.ec.split(" ")[0]} : ${note(o.noteActuelle)} → ${note(o.noteCible)}`}
            description={tx("pointsCredits", { points: points(o.pointsAjoutes), credits: credits(o.creditsObtenus), n: o.creditsObtenus })}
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
          libelle={tx("releverAutreNote")}
          variante="secondaire"
          onPress={() => choisir({ type: "autre" })}
        />
      ) : null}
      {choix?.type === "autre" ? (
        <>
          <Typo style="libelle">
            {tx("ecARelever")}<Text className="text-destructive"> *</Text>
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
            libelle={tx("nouvelleNote")}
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
            {tx("motifRelevement")}<Text className="text-destructive"> *</Text>
          </Typo>
          <ZoneTexte
            libelle={tx("motifRelevement")}
            value={motif}
            onChangeText={setMotif}
            erreur={erreurs.motif}
          />
          {erreurs.general ? <MessageErreur message={erreurs.general} /> : null}
          <Bouton
            libelle={tx("releverNote")}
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
  const tx = useTranslations("seance");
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
        titre: s ? `${s.prenom} ${s.nom}` : tx("dossierEtudiant"),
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
          {tx("conflitDossier")}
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
                    libelle={tx("versionPuce", { numero: v.numero, enVigueur: v.enVigueur ? "oui" : "non" })}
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
                  ? tx("versionRelevement", {
                      version: s.version,
                      relevement: relevement ? relevement.ec.split(" ")[0] : "aucun",
                      date: relevement ? jourMois(relevement.dateRelevement) : "",
                    })
                  : tx("versionRemplaceeConsultableLecture", { version: s.version })}
              </Typo>
            </>
          ) : null}

          <Carte>
            <View className="flex-row items-center justify-between gap-2">
              <Typo style="petit">{tx("propositionPlateforme")}</Typo>
              <BadgeDecision etat={s.etatPropose} />
            </View>
            <View className="flex-row items-center justify-between gap-2">
              <Typo style="petit">{tx("decisionJury")}</Typo>
              {s.etatDecide ? (
                <BadgeDecision etat={s.etatDecide} />
              ) : (
                <Typo style="corps" couleur="primaire">
                  {tx("nonStatue")}
                </Typo>
              )}
            </View>
            <View className="flex-row gap-6">
              <ChiffreDossier
                valeur={String(s.creditsAnnuels)}
                legende={tx("creditsAnnuels")}
                couleur={couleurDuTon(ton)}
              />
              <ChiffreDossier
                valeur={String(s.creditsCumules)}
                legende={
                  s.creditsReputes > 0
                    ? tx("creditsCumulesDontReputes", { creditsReputes: s.creditsReputes })
                    : tx("creditsCumules")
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
            <TitreCarte>{tx("regleAppliquee")}</TitreCarte>
            <Typo style="corps">
              {s.regle}
              {s.explication
                ? ` · ${s.explication}`
                : tx("regleVersion", { version: s.regleVersion })}
            </Typo>
            {s.incomplete ? (
              <Alerte ton="avertissement">
                {tx("notesManquentDansDossier")}
              </Alerte>
            ) : null}
            {d.dettes.map((dette) => (
              <Typo key={`${dette.ec}-${dette.anneeOrigine}`} style="petit">
                {tx("detteAnterieure", { ec: dette.ec, annee: dette.anneeOrigine })}
              </Typo>
            ))}
            {d.decision ? (
              <Typo style="petit">
                {tx("motifDecision", { motif: d.decision.motif })}
              </Typo>
            ) : null}
          </Carte>

          {ecNonValides.length > 0 ? (
            <Carte className="gap-1">
              <TitreCarte>{tx("ecNonValides")}</TitreCarte>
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
                <TitreCarte>{tx("uePrioritaire")}</TitreCarte>
                <Pastille libelle={tx("rang", { rang: ue.rang })} ton="bleu" />
              </View>
              <Typo style="corps">
                <Text className="font-inter-semibold text-fg-primary">
                  {ue.ue}
                </Text>
                {tx("uePrioritaireExplication")}
              </Typo>
            </Carte>
          ))}

          {deliberation.data && !ouverte ? (
            <Alerte ton="info">
              {tx("seanceOuverteDossierLecture")}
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
              libelle={tx("statuerDossier")}
              onPress={() => router.push(`/deliberations/decision/${s.id}`)}
            />
          ) : null}
          <ActionsPdf
            nom={`releve-${s.matricule}-v${s.version}`}
            libelleOuvrir={tx("releveSituationPdf")}
            charger={() => lireReleve(appeler, s.id, s.version)}
          />
        </>
      ) : null}
    </Ecran>
  );
}
