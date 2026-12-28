import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Pressable, View } from "react-native";
import { useTranslations } from "use-intl";

import { traduire } from "@/i18n/traducteur";
import { Icone, type NomIcone } from "@/composants/icone";
import { IntituleSection, Typo } from "@/composants/ui";
import { aujourdhuiIso, heure } from "@/lib/format";
import { lireJournal } from "@/modules/audit/api";
import { LIBELLES_CATEGORIE } from "@/modules/audit/libelles";
import type { CategorieAction } from "@/modules/audit/types";
import { useSession } from "@/modules/securite/session";

const CATEGORIES: CategorieAction[] = [
  "SECURITE",
  "NOTE",
  "DELIBERATION",
  "AUTRE",
];

/** Point de couleur de chaque catégorie (mêmes tons que les pastilles du journal). */
const POINTS: Record<CategorieAction, string> = {
  SECURITE: "bg-badge-red",
  NOTE: "bg-badge-orange",
  DELIBERATION: "bg-badge-blue",
  AUTRE: "bg-badge-neutral",
};

/** Actions de sécurité suivies dans « À surveiller » (codes du catalogue de l'API). */
const SURVEILLEES: {
  action: string;
  icone: NomIcone;
  titre: (n: number) => string;
}[] = [
  { action: "REFUS_ACCES", icone: "alert", titre: (n) => traduire("espaces.refusAcces", { n }) },
  {
    action: "CONNEXION_ECHOUEE",
    icone: "key",
    titre: (n) => traduire("espaces.echecsConnexion", { n }),
  },
];

function useJour() {
  const { appeler } = useSession();
  const jour = aujourdhuiIso();
  return { appeler, jour };
}

/**
 * Accueil de l'auditeur (maquette « Accueil · auditeur ») : entrées du jour par catégorie, puis
 * les refus d'accès et échecs de connexion du jour. Chaque bloc ouvre le journal filtré.
 */
export function ActiviteDuJour() {
  const t = useTranslations("espaces");
  const { appeler, jour } = useJour();
  const nombres = useQuery({
    queryKey: ["journal", "accueil", jour, "categories"],
    queryFn: async () => {
      const pages = await Promise.all(
        CATEGORIES.map((categorie) =>
          lireJournal(appeler, 0, { du: jour, au: jour, categorie }),
        ),
      );
      return Object.fromEntries(
        CATEGORIES.map((c, i) => [c, pages[i]!.totalElements]),
      ) as Record<CategorieAction, number>;
    },
  });
  const surveillees = useQuery({
    queryKey: ["journal", "accueil", jour, "surveillance"],
    queryFn: () =>
      Promise.all(
        SURVEILLEES.map((s) =>
          lireJournal(appeler, 0, { du: jour, au: jour, action: s.action }),
        ),
      ),
  });
  if (!nombres.data) return null;
  const total = Object.values(nombres.data).reduce((a, b) => a + b, 0);
  const alertes = SURVEILLEES.map((s, i) => ({
    ...s,
    page: surveillees.data?.[i],
  })).filter((s) => (s.page?.totalElements ?? 0) > 0);

  return (
    <>
      <IntituleSection>{t("aujourdhuiEntrees", { n: total })}</IntituleSection>
      <View className="flex-row flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <Pressable
            key={c}
            accessibilityRole="button"
            accessibilityLabel={t("categorieAujourdhui", { libelle: LIBELLES_CATEGORIE[c], n: nombres.data[c] })}
            onPress={() =>
              router.push(`/journal?categorie=${c}&du=${jour}&au=${jour}`)
            }
            className="min-w-[45%] flex-1 gap-0.5 rounded-card border border-border bg-bg-surface p-2.5 active:bg-bg-inset"
          >
            <View className="flex-row items-center gap-1.5">
              <View className={`h-2 w-2 rounded-round ${POINTS[c]}`} />
              <Typo style="libelle">{LIBELLES_CATEGORIE[c]}</Typo>
            </View>
            <Typo style="chiffre" couleur="primaire">
              {nombres.data[c]}
            </Typo>
          </Pressable>
        ))}
      </View>
      {alertes.length > 0 ? (
        <View className="gap-2">
          <IntituleSection>{t("surveiller")}</IntituleSection>
          {alertes.map((s) => {
            const n = s.page!.totalElements;
            const derniere = s.page!.content[0];
            const detail = derniere
              ? `${n > 1 ? "Dernier" : "Le"} : ${derniere.resume ?? derniere.libelleAction}, ${heure(derniere.dateAction)}`
              : "";
            return (
              <Pressable
                key={s.action}
                accessibilityRole="button"
                accessibilityLabel={`${s.titre(n)}. ${detail}`}
                onPress={() =>
                  router.push(
                    `/journal?action=${s.action}&du=${jour}&au=${jour}`,
                  )
                }
                className="flex-row items-center gap-3 rounded-card border border-border bg-bg-surface px-3.5 py-3 active:bg-bg-inset"
              >
                <Icone nom={s.icone} taille={20} couleur="badge-red" />
                <View className="flex-1 gap-0.5">
                  <Typo style="libelle" couleur="primaire">
                    {s.titre(n)}
                  </Typo>
                  <Typo style="petit" numberOfLines={2}>
                    {detail}
                  </Typo>
                </View>
                <Icone nom="chevron" taille={20} couleur="fg-quaternary" />
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </>
  );
}
