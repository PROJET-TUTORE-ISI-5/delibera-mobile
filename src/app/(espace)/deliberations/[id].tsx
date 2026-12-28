import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { traducteurDe } from "@/i18n/traducteur";
import { BadgeDecision } from "@/composants/badge-decision";
import { LigneDossier } from "@/composants/lignes";
import {
  Alerte,
  Bouton,
  Chargement,
  Ecran,
  EtatVide,
  Indicateur,
  MessageErreur,
  Puce,
  Recherche,
  Segmente,
  Typo,
  ZoneTexte,
  type Ton,
} from "@/composants/ui";
import { CompositionJury } from "@/ecrans/jury/composition";
import { OngletCycleDeVie } from "@/ecrans/pilotage/cycle-de-vie";
import { OngletProcesVerbaux } from "@/ecrans/seance/proces-verbaux";
import { OngletReclamations } from "@/ecrans/seance/reclamations";
import { OngletStatistiques } from "@/ecrans/seance/statistiques";
import { OngletSynthese } from "@/ecrans/seance/synthese";
import { messageErreur } from "@/lib/api/probleme";
import {
  aUneDesPermissions,
  peutSurDeliberation,
  type Habilitations,
} from "@/lib/permissions";
import { ETATS_DECISION } from "@/modules/deliberation/libelles";
import {
  confirmerEnLot,
  filtrerSituations,
  lireDeliberation,
  lireSituations,
} from "@/modules/deliberation/api";
import {
  dansVue,
  estCasCritique,
  estNonStatue,
  type VueDossiers,
} from "@/modules/deliberation/dossiers";
import {
  libelleDeliberation,
  qualiteDans,
  sousTitreDeliberation,
} from "@/modules/deliberation/reperes";
import type {
  DeliberationVue,
  EtatDecision,
  SituationVue,
} from "@/modules/deliberation/types";
import { useMoi, useSession } from "@/modules/securite/session";

/** Les cinq compteurs de la maquette, dans son ordre et ses couleurs (état retenu). */
const COMPTEURS: { readonly libelle: string; ton: Ton; etats: EtatDecision[] }[] = (
  [
    ["vert", ["ADMIS", "ADMIS_APRES_RATTRAPAGE"]],
    ["orange", ["A_DELIBERER"]],
    ["rouge", ["AJOURNE"]],
    ["orange", ["SOUS_CONDITION"]],
    ["violet", ["BLOQUE_POUR_DETTE"]],
  ] as const
).map(([ton, etats]) => ({
  ton,
  etats: [...etats],
  // Libellé du premier état, lu à l'affichage (langue courante).
  get libelle() {
    return ETATS_DECISION[etats[0]].libelle;
  },
}));

/** Alerte d'une ligne : cas critique (et s'il attend le jury), notes manquantes. */
function alerte(s: SituationVue): string | undefined {
  const t = traducteurDe("seance");
  if (estCasCritique(s))
    return estNonStatue(s) ? t("casCritiqueNonStatue") : t("casCritique");
  if (s.incomplete) return t("notesManquantes");
  return undefined;
}

/**
 * Confirmation en lot (maquette « Décision en lot ») : seules les propositions non statuées et
 * hors « À délibérer » se confirment ensemble ; les autres se tranchent une par une.
 */
const confirmable = (s: SituationVue) => estNonStatue(s) && !estCasCritique(s);

export type Onglet =
  | "cycle"
  | "suivi"
  | "synthese"
  | "proces-verbaux"
  | "statistiques"
  | "reclamations"
  | "jury";

/**
 * Onglets de la délibération, selon le statut et les droits :
 * - Cycle de vie : gestionnaire académique (PREDELIB_LANCER, RATTRAPAGE_SAISIR, PV_GENERER ou
 *   RECLAMATION_TRAITER par un rôle), en premier ;
 * - Suivi : toujours (dossiers et compteurs) ;
 * - Synthèse : séance ouverte, DELIB_VALIDER (président) ;
 * - Procès-verbaux : président du jury (PV_GENERER), en séance ou après ;
 * - Statistiques : STATS_CONSULTER, ou présidence du jury ;
 * - Réclamations : après la clôture, RECLAMATION_TRAITER ou REOUVERTURE_AUTORISER ;
 * - Jury : toujours, en lecture (composition renvoyée avec la délibération).
 */
export function onglets(
  d: DeliberationVue,
  h: Habilitations,
): { valeur: Onglet; libelle: string }[] {
  const t = traducteurDe("seance");
  const ouverte = d.statut === "EN_SEANCE" || d.statut === "ROUVERTE";
  const president = qualiteDans(h, d.id) === "PRESIDENT";
  const liste: { valeur: Onglet; libelle: string }[] = [];
  if (gestion(h)) liste.push({ valeur: "cycle", libelle: t("cycleVie") });
  liste.push({ valeur: "suivi", libelle: "Suivi" });
  if (ouverte && peutSurDeliberation(h, "DELIB_VALIDER", d.id))
    liste.push({ valeur: "synthese", libelle: t("synthese") });
  if (
    president &&
    d.statut !== "EN_PREPARATION" &&
    d.statut !== "PRE_DELIBEREE"
  ) {
    liste.push({ valeur: "proces-verbaux", libelle: t("procesVerbaux") });
  }
  const apresCloture = d.statut === "CLOTUREE" || d.statut === "ROUVERTE";
  if (
    apresCloture &&
    (aUneDesPermissions(h, ["RECLAMATION_TRAITER"]) ||
      peutSurDeliberation(h, "REOUVERTURE_AUTORISER", d.id))
  ) {
    liste.push({ valeur: "reclamations", libelle: t("reclamations") });
  }
  if (president || aUneDesPermissions(h, ["STATS_CONSULTER"]))
    liste.push({ valeur: "statistiques", libelle: "Statistiques" });
  liste.push({ valeur: "jury", libelle: "Jury" });
  return liste;
}

/** Droits du gestionnaire académique sur le cycle de vie, accordés par un rôle. */
function gestion(h: Habilitations): boolean {
  return aUneDesPermissions(h, [
    "PREDELIB_LANCER",
    "RATTRAPAGE_SAISIR",
    "PV_GENERER",
    "RECLAMATION_TRAITER",
  ]);
}

/** Onglet ouvert sans demande : le cycle de vie pour le gestionnaire hors jury, sinon le suivi. */
export function ongletParDefaut(d: DeliberationVue, h: Habilitations): Onglet {
  return gestion(h) && qualiteDans(h, d.id) === null ? "cycle" : "suivi";
}

/**
 * CU05 – Tableau de bord (maquette « Tableau de bord ») : compteurs par état (filtre), vues Tous /
 * Cas critiques / Non statués, recherche et filière, puis confirmation en lot avec un motif commun.
 */
export default function TableauDeBord() {
  const t = useTranslations("seance");
  const { id, onglet: ongletDemande } = useLocalSearchParams<{
    id: string;
    onglet?: string;
  }>();
  const deliberationId = Number(id);
  const { appeler } = useSession();
  const moi = useMoi();
  const client = useQueryClient();

  const [compteur, setCompteur] = useState<number | null>(null);
  const [vue, setVue] = useState<VueDossiers>("tous");
  const [texte, setTexte] = useState("");
  const [filiere, setFiliere] = useState<string | null>(null);
  const [choixFiliere, setChoixFiliere] = useState(false);
  const [selection, setSelection] = useState<number[] | null>(null);
  const [motif, setMotif] = useState("");
  const [erreurLot, setErreurLot] = useState<string | null>(null);

  const deliberation = useQuery({
    queryKey: ["deliberation", deliberationId],
    queryFn: () => lireDeliberation(appeler, deliberationId),
  });
  const situations = useQuery({
    queryKey: ["deliberation", deliberationId, "situations"],
    queryFn: () => lireSituations(appeler, deliberationId),
  });
  const d = deliberation.data;
  const ongletsVisibles = d ? onglets(d, moi) : [];
  const onglet: Onglet =
    ongletsVisibles.find((o) => o.valeur === ongletDemande)?.valeur ??
    (d ? ongletParDefaut(d, moi) : "suivi");
  const toutes = useMemo(() => situations.data ?? [], [situations.data]);
  const ouverte = d
    ? d.statut === "EN_SEANCE" || d.statut === "ROUVERTE"
    : false;
  const peutStatuer =
    ouverte && peutSurDeliberation(moi, "DOSSIER_STATUER", deliberationId);
  const filieres = useMemo(
    () =>
      [
        ...new Set(
          toutes.map((s) => s.filiere).filter((f): f is string => Boolean(f)),
        ),
      ].sort(),
    [toutes],
  );

  const lignes = useMemo(() => {
    const etats = compteur === null ? null : COMPTEURS[compteur]!.etats;
    return filtrerSituations(toutes, texte)
      .filter((s) => dansVue(s, vue))
      .filter((s) => !filiere || s.filiere === filiere)
      .filter((s) => !etats || etats.includes(s.etatRetenu));
  }, [toutes, texte, vue, filiere, compteur]);

  const lot = useMutation({
    mutationFn: (ids: number[]) =>
      confirmerEnLot(appeler, deliberationId, ids, motif.trim()),
    onSuccess: () => {
      setSelection(null);
      setMotif("");
      client.invalidateQueries({ queryKey: ["deliberation", deliberationId] });
      client.invalidateQueries({ queryKey: ["dossier"] });
    },
    onError: (e) => {
      setErreurLot(messageErreur(e));
      situations.refetch();
    },
  });

  const enSelection = selection !== null;
  const choisis = selection ?? [];
  const nb = choisis.length;
  const pluriel = nb > 1 ? "s" : "";

  function basculer(s: SituationVue) {
    setSelection((v) =>
      v === null
        ? v
        : v.includes(s.propositionId)
          ? v.filter((x) => x !== s.propositionId)
          : [...v, s.propositionId],
    );
  }

  function confirmer() {
    if (!motif.trim()) {
      setErreurLot(t("motifObligatoire"));
      return;
    }
    setErreurLot(null);
    lot.mutate(choisis);
  }

  const pied =
    onglet === "suivi" && enSelection && nb > 0 ? (
      <>
        <Typo style="intertitre" accessibilityRole="header">
          Confirmer {nb} proposition{pluriel}
        </Typo>
        <Typo style="libelle">
          Motif commun<Text className="text-destructive"> *</Text>
        </Typo>
        <ZoneTexte
          libelle={t("motifCommun")}
          value={motif}
          onChangeText={setMotif}
          erreur={erreurLot ?? undefined}
        />
        <Typo style="petit">
          {t("dossiersDelibererOuDeja")}
        </Typo>
        <Bouton
          libelle={t("confirmerPropositions", { n: nb })}
          onPress={confirmer}
          chargement={lot.isPending}
        />
      </>
    ) : undefined;

  return (
    <Ecran
      entete={{
        titre: d ? libelleDeliberation(d) : t("tableauBord"),
        sousTitre: d ? sousTitreDeliberation(d) : undefined,
      }}
      pied={pied}
    >
      {ongletsVisibles.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-2"
          accessibilityRole="tablist"
        >
          {ongletsVisibles.map((o) => (
            <Puce
              key={o.valeur}
              libelle={o.libelle}
              selectionnee={onglet === o.valeur}
              onPress={() => router.setParams({ onglet: o.valeur })}
            />
          ))}
        </ScrollView>
      ) : null}
      {d && onglet === "synthese" ? (
        <OngletSynthese
          deliberation={d}
          peutValider={peutSurDeliberation(moi, "DELIB_VALIDER", d.id)}
        />
      ) : null}
      {d && onglet === "proces-verbaux" ? (
        <OngletProcesVerbaux
          deliberation={d}
          president={
            qualiteDans(moi, d.id) === "PRESIDENT" &&
            peutSurDeliberation(moi, "PV_GENERER", d.id)
          }
        />
      ) : null}
      {d && onglet === "reclamations" ? (
        <OngletReclamations deliberation={d} />
      ) : null}
      {d && onglet === "statistiques" ? (
        <OngletStatistiques deliberation={d} />
      ) : null}
      {d && onglet === "cycle" ? (
        <OngletCycleDeVie
          deliberation={d}
          voirJury={() => router.setParams({ onglet: "jury" })}
        />
      ) : null}
      {d && onglet === "jury" ? <CompositionJury jury={d.jury} /> : null}
      {onglet === "suivi" ? suivi() : null}
    </Ecran>
  );

  /** Contenu de l'onglet « Suivi » (fonction de rendu, pas un composant : pas de remontage). */
  function suivi() {
    return (
      <>
        {situations.isPending ? <Chargement /> : null}
        {situations.isError ? (
          <MessageErreur
            message={messageErreur(situations.error)}
            reessayer={() => situations.refetch()}
          />
        ) : null}

        {situations.data && !enSelection ? (
          <View className="gap-2">
            {[COMPTEURS.slice(0, 3), COMPTEURS.slice(3)].map((rangee, r) => (
              <View key={r} className="flex-row gap-2">
                {rangee.map((c, j) => {
                  const i = r * 3 + j;
                  const actif = compteur === i;
                  return (
                    <Indicateur
                      key={c.libelle}
                      libelle={c.libelle}
                      ton={c.ton}
                      nombre={
                        toutes.filter((s) => c.etats.includes(s.etatRetenu))
                          .length
                      }
                      selectionne={actif}
                      onPress={() => setCompteur(actif ? null : i)}
                    />
                  );
                })}
              </View>
            ))}
          </View>
        ) : null}

        {situations.data ? (
          <Segmente
            segments={[
              { valeur: "tous", libelle: "Tous", nombre: toutes.length },
              {
                valeur: "critiques",
                libelle: t("casCritiques"),
                nombre: toutes.filter(estCasCritique).length,
              },
              {
                valeur: "non-statues",
                libelle: t("nonStatues"),
                nombre: toutes.filter(estNonStatue).length,
              },
            ]}
            valeur={vue}
            onChange={setVue}
          />
        ) : null}

        {situations.data && !enSelection ? (
          <>
            <View className="flex-row gap-2">
              <View className="flex-1">
                <Recherche
                  indication={t("matriculeOuNom")}
                  value={texte}
                  onChangeText={setTexte}
                />
              </View>
              {filieres.length > 1 ? (
                <Puce
                  libelle={filiere ?? t("filiere")}
                  selectionnee={filiere !== null || choixFiliere}
                  onPress={() => setChoixFiliere((v) => !v)}
                />
              ) : null}
            </View>
            {choixFiliere ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerClassName="gap-2"
              >
                {[null, ...filieres].map((f) => (
                  <Puce
                    key={f ?? "toutes"}
                    libelle={f ?? t("toutesFilieres")}
                    selectionnee={filiere === f}
                    onPress={() => {
                      setFiliere(f);
                      setChoixFiliere(false);
                    }}
                  />
                ))}
              </ScrollView>
            ) : null}
          </>
        ) : null}

        {situations.data ? (
          <View className="flex-row items-center justify-between">
            <Typo style="section" accessibilityLiveRegion="polite">
              {enSelection
                ? t("selectionne", { nb, pluriel })
                : `${lignes.length} dossier${lignes.length > 1 ? "s" : ""}`}
            </Typo>
            {peutStatuer ? (
              <Pressable
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => {
                  setSelection(enSelection ? null : []);
                  setErreurLot(null);
                }}
              >
                <Typo style="libelle" couleur="lien">
                  {enSelection ? "Annuler" : t("selectionner")}
                </Typo>
              </Pressable>
            ) : null}
          </View>
        ) : null}
        {enSelection ? (
          <Typo style="petit">
            {t("seulesPropositionsNonStatuees")}
          </Typo>
        ) : null}
        {lot.isSuccess && !enSelection ? (
          <Alerte ton="info">
            {t("propositionsConfirmees", { n: lot.data })}
          </Alerte>
        ) : null}
        {situations.data && lignes.length === 0 ? (
          <EtatVide
            titre={t("aucunDossier")}
            description={t("aucunDossierCorrespondFiltre")}
          />
        ) : null}

        {lignes.map((s) => (
          <LigneDossier
            key={s.id}
            nom={`${s.prenom} ${s.nom}`}
            etat={<BadgeDecision etat={s.etatRetenu} />}
            identite={[s.matricule, s.filiere].filter(Boolean).join(" · ")}
            // Crédits calculés par l'API (BNF02) ; pas d'écart au seuil (non fourni par l'API).
            credits={t("credits", { creditsAnnuels: s.creditsAnnuels })}
            alerte={alerte(s)}
            selection={
              enSelection
                ? {
                    choisie: choisis.includes(s.propositionId),
                    possible: confirmable(s),
                  }
                : undefined
            }
            onPress={() =>
              enSelection
                ? basculer(s)
                : router.push(`/deliberations/dossier/${s.id}`)
            }
          />
        ))}
      </>
    );
  }
}
