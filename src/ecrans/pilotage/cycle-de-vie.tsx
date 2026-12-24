import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { Icone } from "@/composants/icone";
import {
  Alerte,
  Bouton,
  Carte,
  Feuille,
  LigneListe,
  MessageErreur,
  Pastille,
  Typo,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { dateNumerique, jourMois } from "@/lib/format";
import { peutSurDeliberation, type Habilitations } from "@/lib/permissions";
import {
  lancerPreDeliberation,
  lireRattrapage,
  lireSituations,
  ouvrirSeance,
  publier,
} from "@/modules/deliberation/api";
import {
  libelleDeliberation,
  qualiteDans,
  texteDelai,
} from "@/modules/deliberation/reperes";
import type {
  DeliberationVue,
  RattrapageVue,
} from "@/modules/deliberation/types";
import { lireProcesVerbaux } from "@/modules/documents/api";
import { useMoi, useSession } from "@/modules/securite/session";

type Etape = { libelle: string; detail: string };

/** Les cinq étapes du cycle de vie (maquette « Délibération · actions »), datées par l'API. */
function etapes(d: DeliberationVue, situations: number | undefined): Etape[] {
  const calcul = d.datePreDeliberation
    ? [
        `Calcul du ${jourMois(d.datePreDeliberation)}`,
        situations !== undefined ? `${situations} situations` : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : "Calcul des propositions par les règles";
  const fin = texteDelai(d);
  return [
    { libelle: "En préparation", detail: "Données importées, jury désigné" },
    { libelle: "Pré-délibérée", detail: calcul },
    {
      libelle: d.statut === "ROUVERTE" ? "Rouverte" : "En séance",
      detail: d.dateSeance
        ? `Ouverte le ${jourMois(d.dateSeance)}`
        : "Ouverte par le gestionnaire ou le président",
    },
    {
      libelle: "Clôturée",
      detail: d.dateCloture
        ? `Clôturée le ${jourMois(d.dateCloture)}`
        : "Validation par le président du jury",
    },
    {
      libelle: "Publiée",
      detail: d.datePublication
        ? `Publiée le ${jourMois(d.datePublication)}${fin ? ` · ${fin.texte.replace(/\.$/, "")}` : ""}`
        : "Ouvre le délai de réclamation",
    },
  ];
}

/** Rang de l'étape en cours (0 à 4) ; une délibération publiée a terminé son cycle. */
export function etapeCourante(d: DeliberationVue): number {
  switch (d.statut) {
    case "EN_PREPARATION":
      return 0;
    case "PRE_DELIBEREE":
      return 1;
    case "EN_SEANCE":
    case "ROUVERTE":
      return 2;
    default:
      return d.datePublication ? 4 : 3;
  }
}

function Jalon({ faite, courante }: { faite: boolean; courante: boolean }) {
  if (faite) {
    return (
      <View className="h-5 w-5 items-center justify-center rounded-round bg-badge-green">
        <Icone nom="check" taille={14} couleur="fg-inverse" />
      </View>
    );
  }
  return (
    <View
      className={
        courante
          ? "h-5 w-5 items-center justify-center rounded-round border-2 border-brand-blue"
          : "h-5 w-5 rounded-round border-2 border-ring"
      }
    >
      {courante ? (
        <View className="h-2.5 w-2.5 rounded-round bg-brand-blue" />
      ) : null}
    </View>
  );
}

function CycleDeVie({
  d,
  situations,
}: {
  d: DeliberationVue;
  situations?: number;
}) {
  const courante = etapeCourante(d);
  const publiee = Boolean(d.datePublication);
  return (
    <Carte>
      <Typo style="titre" accessibilityRole="header">
        Cycle de vie
      </Typo>
      {etapes(d, situations).map((e, i) => {
        const faite = i < courante || (publiee && i === courante);
        const enCours = i === courante && !faite;
        return (
          <View
            key={e.libelle}
            className="flex-row gap-3"
            accessible
            accessibilityLabel={`${e.libelle}, ${faite ? "fait" : enCours ? "en cours" : "à venir"} : ${e.detail}`}
          >
            <View className="pt-0.5">
              <Jalon faite={faite} courante={enCours} />
            </View>
            <View className="flex-1 gap-0.5">
              <Typo
                style={enCours ? "intertitre" : "libelle"}
                couleur={faite || enCours ? "primaire" : "secondaire"}
              >
                {e.libelle}
              </Typo>
              <Typo style="petit">{e.detail}</Typo>
            </View>
          </View>
        );
      })}
    </Carte>
  );
}

/** Jury complet : un président, au moins un membre, tous les comptes actifs. */
export function juryComplet(d: DeliberationVue): boolean {
  const president = d.jury.some((m) => m.qualite === "PRESIDENT");
  const membres = d.jury.filter((m) => m.qualite === "MEMBRE").length;
  return president && membres > 0 && d.jury.every((m) => m.compteActif);
}

function CarteJury({ d, voir }: { d: DeliberationVue; voir: () => void }) {
  const presidents = d.jury.filter((m) => m.qualite === "PRESIDENT").length;
  const membres = d.jury.length - presidents;
  const complet = juryComplet(d);
  const detail =
    d.jury.length === 0
      ? "Pas encore constitué"
      : `${presidents} président, ${membres} membre${membres > 1 ? "s" : ""}`;
  return (
    <LigneListe
      libelle={`Jury ${complet ? "complet" : "incomplet"}, ${detail}`}
      onPress={voir}
    >
      <View className="flex-row items-center justify-between gap-2">
        <Typo style="libelle" couleur="primaire">
          {complet ? "Jury complet" : "Jury incomplet"}
        </Typo>
        <Pastille
          libelle={complet ? "Prêt" : "À compléter"}
          ton={complet ? "vert" : "orange"}
        />
      </View>
      <Typo style="petit">{detail}</Typo>
    </LigneListe>
  );
}

function compter(
  r: RattrapageVue,
  etat: RattrapageVue["lignes"][number]["etat"],
): number {
  return r.lignes.filter((l) => l.etat === etat).length;
}

/**
 * Onglet « Cycle de vie » (maquettes « Délibération · actions » et « Publication ») du
 * gestionnaire académique : étapes, jury, rattrapage, puis l'action de l'étape (lancer ou
 * relancer la pré-délibération, ouvrir la séance, publier, enregistrer une réclamation).
 */
export function OngletCycleDeVie({
  deliberation: d,
  voirJury,
}: {
  deliberation: DeliberationVue;
  voirJury: () => void;
}) {
  const { appeler } = useSession();
  const moi = useMoi();
  const client = useQueryClient();
  const [ouverture, setOuverture] = useState(false);
  const [publication, setPublication] = useState(false);

  const avantSeance =
    d.statut === "EN_PREPARATION" || d.statut === "PRE_DELIBEREE";
  const droits = droitsCycle(moi, d);
  const situations = useQuery({
    queryKey: ["deliberation", d.id, "situations"],
    queryFn: () => lireSituations(appeler, d.id),
    enabled: d.datePreDeliberation !== null,
  });
  const rattrapage = useQuery({
    queryKey: ["deliberation", d.id, "rattrapage"],
    queryFn: () => lireRattrapage(appeler, d.id),
    enabled: droits.rattrapage,
    retry: false,
  });
  const pvs = useQuery({
    queryKey: ["deliberation", d.id, "proces-verbaux"],
    queryFn: () => lireProcesVerbaux(appeler, d.id),
    enabled: droits.publier,
  });
  const pvSigne = pvs.data?.find((p) => p.dateSignature);

  const rafraichir = () => {
    client.invalidateQueries({ queryKey: ["deliberation", d.id] });
    client.invalidateQueries({ queryKey: ["deliberations"] });
  };
  const calcul = useMutation({
    mutationFn: () => lancerPreDeliberation(appeler, d.id),
    onSuccess: rafraichir,
  });
  const seance = useMutation({
    mutationFn: () => ouvrirSeance(appeler, d.id),
    onSuccess: rafraichir,
    onSettled: () => setOuverture(false),
  });
  const publiee = useMutation({
    mutationFn: () => publier(appeler, d.id),
    onSuccess: rafraichir,
    onSettled: () => setPublication(false),
  });

  const r = rattrapage.data;
  const aRelancer = avantSeance && r !== undefined && r.notesApresCalcul > 0;
  // « Ing 3 » : le niveau seul, sans l'année (titres des confirmations).
  const niveau = libelleDeliberation(d).split(" · ")[0];
  const erreur = calcul.error ?? seance.error ?? publiee.error;

  return (
    <>
      <CycleDeVie d={d} situations={situations.data?.length} />
      <CarteJury d={d} voir={voirJury} />

      {r && r.lignes.length > 0 ? (
        <LigneListe
          libelle={`Résultats de rattrapage : ${compter(r, "A_SAISIR")} à saisir, ${compter(r, "SIGNALEE")} signalées`}
          onPress={() => router.push(`/deliberations/rattrapage/${d.id}`)}
        >
          <Typo style="libelle" couleur="primaire">
            Résultats de rattrapage
          </Typo>
          <Typo style="petit">
            {compter(r, "A_SAISIR")} à saisir · {compter(r, "SIGNALEE")}{" "}
            signalée{compter(r, "SIGNALEE") > 1 ? "s" : ""} · {r.lignes.length}{" "}
            attendue{r.lignes.length > 1 ? "s" : ""}
          </Typo>
        </LigneListe>
      ) : null}

      {aRelancer ? (
        <Alerte ton="avertissement">
          {r.notesApresCalcul === 1
            ? "1 note de rattrapage saisie après le calcul : relancez la pré-délibération avant la séance."
            : `${r.notesApresCalcul} notes de rattrapage saisies après le calcul : relancez la pré-délibération avant la séance.`}
        </Alerte>
      ) : null}
      {d.statut === "PRE_DELIBEREE" && !juryComplet(d) ? (
        <Alerte ton="neutre">
          Complétez le jury avant d’ouvrir la séance (site web ou administrateur
          d’école).
        </Alerte>
      ) : null}
      {calcul.data ? (
        <Alerte ton="info">
          {`Pré-délibération lancée : ${calcul.data.situations} situation${calcul.data.situations > 1 ? "s" : ""} calculée${calcul.data.situations > 1 ? "s" : ""}.`}
          {calcul.data.sansRegle.length > 0
            ? ` ${calcul.data.sansRegle.length} étudiant(s) sans règle applicable : voir le site web.`
            : ""}
        </Alerte>
      ) : null}
      {publiee.isSuccess ? (
        <Alerte ton="info">
          Résultats publiés : le délai de réclamation est ouvert.
        </Alerte>
      ) : null}
      {erreur ? <MessageErreur message={messageErreur(erreur)} /> : null}

      {droits.lancer && avantSeance ? (
        <Bouton
          libelle={
            d.datePreDeliberation
              ? "Relancer la pré-délibération"
              : "Lancer la pré-délibération"
          }
          variante={d.datePreDeliberation ? "secondaire" : "primaire"}
          chargement={calcul.isPending}
          onPress={() => calcul.mutate()}
        />
      ) : null}
      {droits.ouvrir && d.statut === "PRE_DELIBEREE" ? (
        <Bouton libelle="Ouvrir la séance" onPress={() => setOuverture(true)} />
      ) : null}
      {droits.publier && d.statut === "CLOTUREE" && !d.datePublication ? (
        <Bouton
          libelle="Publier les résultats"
          onPress={() => setPublication(true)}
        />
      ) : null}
      {droits.reclamation && d.datePublication ? (
        <Bouton
          libelle="Nouvelle réclamation"
          variante="secondaire"
          onPress={() =>
            router.push(
              `/deliberations/reclamation/nouvelle?deliberation=${d.id}`,
            )
          }
        />
      ) : null}

      <Feuille
        visible={ouverture}
        titre={`Ouvrir la séance d’${niveau} ?`}
        onFermer={() => setOuverture(false)}
      >
        <Typo style="corps">
          Le jury pourra statuer sur les dossiers. Le rattrapage ne se saisit
          plus une fois la séance ouverte.
        </Typo>
        <Bouton
          libelle="Ouvrir la séance"
          chargement={seance.isPending}
          onPress={() => seance.mutate()}
        />
        <Bouton
          libelle="Annuler"
          variante="secondaire"
          onPress={() => setOuverture(false)}
        />
      </Feuille>

      <Feuille
        visible={publication}
        titre={`Publier les résultats d’${niveau} ?`}
        onFermer={() => setPublication(false)}
      >
        <Typo style="corps">
          Les résultats deviennent officiels et le délai de réclamation commence
          aujourd’hui.
        </Typo>
        <Detail
          libelle="Clôturée le"
          valeur={d.dateCloture ? dateNumerique(d.dateCloture) : "—"}
        />
        <Detail
          libelle="PV signé"
          valeur={pvSigne ? `${pvSigne.numero} · v${pvSigne.version}` : "Aucun"}
        />
        {d.delaiReclamationJours ? (
          <Detail
            libelle="Délai de réclamation"
            valeur={`${d.delaiReclamationJours} jours`}
          />
        ) : null}
        <Bouton
          libelle="Publier les résultats"
          chargement={publiee.isPending}
          onPress={() => publiee.mutate()}
        />
        <Bouton
          libelle="Annuler"
          variante="secondaire"
          onPress={() => setPublication(false)}
        />
      </Feuille>
    </>
  );
}

function Detail({ libelle, valeur }: { libelle: string; valeur: string }) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <Typo style="corps">{libelle}</Typo>
      <Typo style="libelle" couleur="primaire">
        {valeur}
      </Typo>
    </View>
  );
}

/** Actions du cycle permises sur cette délibération (rôle, ou jury pour l'ouverture). */
export function droitsCycle(h: Habilitations, d: DeliberationVue) {
  return {
    lancer: peutSurDeliberation(h, "PREDELIB_LANCER", d.id),
    ouvrir:
      peutSurDeliberation(h, "PREDELIB_LANCER", d.id) ||
      qualiteDans(h, d.id) === "PRESIDENT",
    rattrapage: peutSurDeliberation(h, "RATTRAPAGE_SAISIR", d.id),
    publier: h.permissions.includes("PV_GENERER"),
    reclamation: peutSurDeliberation(h, "RECLAMATION_TRAITER", d.id),
  };
}
