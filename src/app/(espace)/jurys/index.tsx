import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import {
  Chargement,
  Ecran,
  EtatVide,
  LigneListe,
  MessageErreur,
  Pastille,
  Segmente,
  Typo,
  type Ton,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { lireDeliberations } from "@/modules/deliberation/api";
import {
  etatJury,
  texteComposition,
  type EtatJury,
} from "@/modules/deliberation/jurys";
import { STATUTS_DELIBERATION } from "@/modules/deliberation/libelles";
import { libelleDeliberation } from "@/modules/deliberation/reperes";
import type { DeliberationVue } from "@/modules/deliberation/types";
import { useSession } from "@/modules/securite/session";

type Vue = "a-constituer" | "a-corriger" | "complets";

const DANS_VUE: Record<Vue, EtatJury[]> = {
  "a-constituer": ["a-constituer"],
  "a-corriger": ["a-corriger"],
  complets: ["complet", "fige"],
};

type T = ReturnType<typeof useTranslations<"seance">>;

function presentation(t: T, d: DeliberationVue): {
  pastille: string;
  ton: Ton;
  action: string;
  detail: string;
} {
  const statut = STATUTS_DELIBERATION[d.statut].libelle;
  const inactifs = d.jury.filter((m) => !m.compteActif).length;
  switch (etatJury(d)) {
    case "a-constituer":
      return {
        pastille: t("constituer"),
        ton: "orange",
        action: t("actions.constituer"),
        detail: `${statut} · ${texteComposition(d)}`,
      };
    case "a-corriger":
      return {
        pastille: `${inactifs} compte${inactifs > 1 ? "s" : ""} inactif${inactifs > 1 ? "s" : ""}`,
        ton: "rouge",
        action: t("actions.corriger"),
        detail: `${statut} · ${texteComposition(d)}`,
      };
    case "complet":
      return {
        pastille: "Complet",
        ton: "vert",
        action: t("actions.modifier"),
        detail: `${statut} · ${texteComposition(d)}`,
      };
    default:
      return {
        pastille: t("fige"),
        ton: "neutre",
        action: t("actions.voir"),
        detail: t("compositionFigee", { statut }),
      };
  }
}

/**
 * Composition des jurys (maquette « Composition des jurys », JURY_CONSTITUER) : délibérations
 * à constituer, à corriger (compte désactivé), complètes ou figées (clôturées).
 */
export default function Jurys() {
  const t = useTranslations("seance");
  const { appeler } = useSession();
  const [vue, setVue] = useState<Vue | null>(null);
  const deliberations = useQuery({
    queryKey: ["deliberations"],
    queryFn: () => lireDeliberations(appeler),
  });
  const liste = deliberations.data ?? [];
  const nombre = (v: Vue) =>
    liste.filter((d) => DANS_VUE[v].includes(etatJury(d))).length;
  // Vue par défaut : la première qui a quelque chose à faire.
  const active: Vue =
    vue ??
    (nombre("a-constituer") > 0
      ? "a-constituer"
      : nombre("a-corriger") > 0
        ? "a-corriger"
        : "complets");
  const annee = liste.find((d) => d.anneeStatut === "OUVERTE")?.anneeCode;
  const lignes = liste.filter((d) => DANS_VUE[active].includes(etatJury(d)));

  return (
    <Ecran bordsHaut>
      <View className="gap-0.5">
        <Typo style="titre-ecran" accessibilityRole="header">
          {t("jurys")}
        </Typo>
        <Typo style="petit">
          {t("compositionJurys", { annee: annee || "aucun" })}
        </Typo>
      </View>
      {deliberations.isPending ? <Chargement /> : null}
      {deliberations.isError ? (
        <MessageErreur
          message={messageErreur(deliberations.error)}
          reessayer={() => deliberations.refetch()}
        />
      ) : null}
      {deliberations.data ? (
        <Segmente
          segments={[
            {
              valeur: "a-constituer",
              libelle: t("constituer"),
              nombre: nombre("a-constituer"),
            },
            {
              valeur: "a-corriger",
              libelle: t("corriger"),
              nombre: nombre("a-corriger"),
            },
            {
              valeur: "complets",
              libelle: "Complets",
              nombre: nombre("complets"),
            },
          ]}
          valeur={active}
          onChange={setVue}
        />
      ) : null}
      {deliberations.data && lignes.length === 0 ? (
        <EtatVide titre={t("aucunJuryDansListe")} />
      ) : null}
      {lignes.map((d) => {
        const p = presentation(t, d);
        return (
          <LigneListe
            key={d.id}
            libelle={`${libelleDeliberation(d)}, ${p.pastille}. ${p.detail}. ${p.action}`}
            onPress={() => router.push(`/jurys/${d.id}`)}
          >
            <View className="flex-row items-center justify-between gap-2">
              <Typo style="intertitre">{libelleDeliberation(d)}</Typo>
              <Pastille libelle={p.pastille} ton={p.ton} />
            </View>
            <Typo style="petit">{p.detail}</Typo>
            <Typo style="corps">{p.action}</Typo>
          </LigneListe>
        );
      })}
    </Ecran>
  );
}
