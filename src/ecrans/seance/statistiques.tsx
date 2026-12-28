import { useQuery } from "@tanstack/react-query";
import { View } from "react-native";
import { useTranslations } from "use-intl";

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
import { nombre, pourcentage } from "@/lib/format";
import { useSession } from "@/modules/securite/session";

/** Ordre et couleur des états dans la barre de répartition (comme la maquette) ; libellés lus à l'affichage. */
const ORDRE: { etats: EtatDecision[]; libelle: string; fond: string }[] = [
  {
    etats: ["ADMIS", "ADMIS_APRES_RATTRAPAGE"],
    get libelle() {
      return ETATS_DECISION.ADMIS.libelle;
    },
    fond: "bg-badge-green",
  },
  {
    etats: ["A_DELIBERER"],
    get libelle() {
      return ETATS_DECISION.A_DELIBERER.libelle;
    },
    fond: "bg-badge-orange",
  },
  {
    etats: ["SOUS_CONDITION"],
    get libelle() {
      return ETATS_DECISION.SOUS_CONDITION.libelle;
    },
    fond: "bg-badge-orange/60",
  },
  {
    etats: ["AJOURNE"],
    get libelle() {
      return ETATS_DECISION.AJOURNE.libelle;
    },
    fond: "bg-badge-red",
  },
  {
    etats: ["BLOQUE_POUR_DETTE"],
    get libelle() {
      return ETATS_DECISION.BLOQUE_POUR_DETTE.libelle;
    },
    fond: "bg-badge-violet",
  },
];


/**
 * Onglet « Statistiques » (maquette « Statistiques ») : taux d'admission et répartition, rattrapage,
 * décisions du jury. Tous les chiffres viennent de l'API (GET /statistiques…), aucun n'est calculé.
 */
export function OngletStatistiques({
  deliberation,
}: {
  deliberation: DeliberationVue;
}) {
  const tx = useTranslations("seance");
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
          {tx("chiffresProvisoiresDeliberationCloturee")}
        </Alerte>
      ) : null}

      <Carte>
        <Typo style="petit">{tx("tauxAdmission")}</Typo>
        <Typo style="titre-ecran">
          {l.tauxAdmission === null ? "—" : pourcentage(l.tauxAdmission)}
        </Typo>
        <Typo style="corps">
          {tx("admisSurDeliberes", { admis: l.admis, deliberes: l.deliberes })}
          {apresRattrapage > 0
            ? tx("dontApresRattrapage", { apresRattrapage })
            : ""}
          {tx("effectif", { effectif: l.effectif })}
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
            accessibilityLabel={tx("partEtat", { libelle: p.libelle, n: p.n })}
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
        <TitreCarte>{tx("rattrapage")}</TitreCarte>
        <Typo style="corps">
          {tx("etudiantsAuRattrapage", { n: rattrapage.etudiantsAuRattrapage })}
          {rattrapage.creditsGagnesMoyenne !== null
            ? tx("creditsGagnesMoyenne", { nombre: nombre(rattrapage.creditsGagnesMoyenne) })
            : ""}
          {tx("admisGraceRattrapage", { n: rattrapage.admisGraceAuRattrapage })}
        </Typo>
      </Carte>

      <Carte>
        <TitreCarte>{tx("decisionsJury")}</TitreCarte>
        <Typo style="corps">
          {tx("resumeJury", {
            decisions: l.decisionsJury,
            modifiees: jury.modifieesAvecRelevement,
            relevements: jury.relevements,
          })}
        </Typo>
      </Carte>
    </>
  );
}
