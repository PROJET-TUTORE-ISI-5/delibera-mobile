import { useQuery } from "@tanstack/react-query";
import { View } from "react-native";

import { TitreCarte } from "@/composants/seance";
import {
  Alerte,
  Carte,
  Chargement,
  classes,
  MessageErreur,
  Typo,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { lireStatistiques } from "@/modules/documents/api";
import { ETATS_DECISION } from "@/modules/deliberation/libelles";
import type {
  DeliberationVue,
  EtatDecision,
} from "@/modules/deliberation/types";
import { useSession } from "@/modules/securite/session";

/** Ordre et couleur des états dans la barre de répartition (comme la maquette). */
const ORDRE: { etats: EtatDecision[]; libelle: string; fond: string }[] = [
  {
    etats: ["ADMIS", "ADMIS_APRES_RATTRAPAGE"],
    libelle: "Admis",
    fond: "bg-badge-green",
  },
  {
    etats: ["A_DELIBERER"],
    libelle: ETATS_DECISION.A_DELIBERER.libelle,
    fond: "bg-badge-orange",
  },
  {
    etats: ["SOUS_CONDITION"],
    libelle: ETATS_DECISION.SOUS_CONDITION.libelle,
    fond: "bg-badge-orange/60",
  },
  {
    etats: ["AJOURNE"],
    libelle: ETATS_DECISION.AJOURNE.libelle,
    fond: "bg-badge-red",
  },
  {
    etats: ["BLOQUE_POUR_DETTE"],
    libelle: ETATS_DECISION.BLOQUE_POUR_DETTE.libelle,
    fond: "bg-badge-violet",
  },
];

const nombre = (n: number) => String(n).replace(".", ",");
const pluriel = (n: number, mot: string) =>
  `${nombre(n)} ${mot}${n > 1 ? "s" : ""}`;

/**
 * Onglet « Statistiques » (maquette « Statistiques ») : taux d'admission et répartition, rattrapage,
 * décisions du jury. Tous les chiffres viennent de l'API (GET /statistiques…), aucun n'est calculé.
 */
export function OngletStatistiques({
  deliberation,
}: {
  deliberation: DeliberationVue;
}) {
  const { appeler } = useSession();
  const stats = useQuery({
    queryKey: ["deliberation", deliberation.id, "statistiques"],
    queryFn: () => lireStatistiques(appeler, deliberation),
  });

  if (stats.isPending) return <Chargement />;
  if (stats.isError)
    return (
      <MessageErreur
        message={messageErreur(stats.error)}
        reessayer={() => stats.refetch()}
      />
    );
  const { ensemble, rattrapage, jury } = stats.data;
  const l = ensemble.synthese;
  const r = l.repartition;
  const apresRattrapage = r.ADMIS_APRES_RATTRAPAGE ?? 0;
  const parts = ORDRE.map((o) => ({
    ...o,
    n: o.etats.reduce((t, e) => t + (r[e] ?? 0), 0),
  }));
  const total = parts.reduce((t, p) => t + p.n, 0);

  return (
    <>
      {ensemble.provisoire ? (
        <Alerte ton="avertissement">
          Chiffres provisoires : la délibération n’est pas clôturée.
        </Alerte>
      ) : null}

      <Carte>
        <Typo style="petit">Taux d’admission</Typo>
        <Typo style="titre-ecran">
          {l.tauxAdmission === null ? "—" : `${nombre(l.tauxAdmission)} %`}
        </Typo>
        <Typo style="corps">
          {l.admis} admis sur {pluriel(l.deliberes, "délibéré")}
          {apresRattrapage > 0
            ? ` (dont ${apresRattrapage} après rattrapage)`
            : ""}{" "}
          · effectif {l.effectif}
        </Typo>
        {total > 0 ? (
          <View
            className="h-2.5 flex-row gap-0.5 overflow-hidden rounded-round"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {parts
              .filter((p) => p.n > 0)
              .map((p) => (
                <View
                  key={p.libelle}
                  className={classes("h-full", p.fond)}
                  style={{ flex: p.n }}
                />
              ))}
          </View>
        ) : null}
        {parts.map((p) => (
          <View
            key={p.libelle}
            className="flex-row items-center justify-between"
            accessible
            accessibilityLabel={`${p.libelle} : ${p.n}`}
          >
            <View className="flex-row items-center gap-2">
              <View className={classes("h-2 w-2 rounded-round", p.fond)} />
              <Typo style="corps" couleur="primaire">
                {p.libelle}
              </Typo>
            </View>
            <Typo style="corps" couleur="primaire">
              {p.n}
            </Typo>
          </View>
        ))}
      </Carte>

      <Carte>
        <TitreCarte>Rattrapage</TitreCarte>
        <Typo style="corps">
          {pluriel(rattrapage.etudiantsAuRattrapage, "étudiant")} au rattrapage
          {rattrapage.creditsGagnesMoyenne !== null
            ? ` · ${nombre(rattrapage.creditsGagnesMoyenne)} crédits gagnés en moyenne`
            : ""}{" "}
          · {rattrapage.admisGraceAuRattrapage} admis grâce au rattrapage
        </Typo>
      </Carte>

      <Carte>
        <TitreCarte>Décisions du jury</TitreCarte>
        <Typo style="corps">
          {pluriel(l.decisionsJury, "décision")} ·{" "}
          {pluriel(jury.modifieesAvecRelevement, "proposition")} modifiée
          {jury.modifieesAvecRelevement > 1 ? "s" : ""} avec relèvement ·{" "}
          {pluriel(jury.relevements, "relèvement")} de note
        </Typo>
      </Carte>
    </>
  );
}
