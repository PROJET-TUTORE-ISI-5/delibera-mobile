import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
} from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { FlatList, Platform, Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslations } from "use-intl";

import { Icone } from "@/composants/icone";
import { EntreeJournal } from "@/composants/lignes";
import {
  Bouton,
  Chargement,
  EtatVide,
  IntituleSection,
  MessageErreur,
  Pastille,
  Recherche,
  Texte,
  Titre,
  Typo,
} from "@/composants/ui";
import {
  FeuilleExport,
  FeuilleFiltres,
  type CriteresJournal,
} from "@/ecrans/journal/feuilles";
import { messageErreur } from "@/lib/api/probleme";
import { partagerFichier } from "@/lib/fichiers";
import {
  aujourdhuiIso,
  debutSemaine,
  intituleSemaine,
  jourPointHeure,
} from "@/lib/format";
import { espacesVisibles } from "@/lib/permissions";
import { exporterJournal, lireActions, lireJournal } from "@/modules/audit/api";
import {
  auteur,
  descriptionFiltre,
  libellePeriode,
  LIBELLES_CATEGORIE,
  nomExport,
  TONS_CATEGORIE,
} from "@/modules/audit/libelles";
import type {
  CategorieAction,
  EntreeAudit,
  FiltreJournal,
} from "@/modules/audit/types";
import { lireDeliberations } from "@/modules/deliberation/api";
import { libelleDeliberation } from "@/modules/deliberation/reperes";
import { useMoi, useSession } from "@/modules/securite/session";

/** Délai avant d'envoyer la recherche saisie. */
const DELAI_RECHERCHE = 300;

/** Élément de la liste : intitulé d'une semaine, ou entrée. */
type Element =
  | { type: "semaine"; cle: string; libelle: string }
  | { type: "entree"; cle: string; entree: EntreeAudit };

/** Intercale l'intitulé de la semaine avant la première entrée de chaque semaine (entrées triées). */
function parSemaine(entrees: EntreeAudit[]): Element[] {
  const elements: Element[] = [];
  let semaineCourante = "";
  for (const e of entrees) {
    const semaine = debutSemaine(new Date(e.dateAction));
    if (semaine !== semaineCourante) {
      semaineCourante = semaine;
      elements.push({
        type: "semaine",
        cle: `semaine-${semaine}`,
        libelle: intituleSemaine(e.dateAction),
      });
    }
    elements.push({ type: "entree", cle: String(e.id), entree: e });
  }
  return elements;
}

/** Paramètres d'adresse du journal : les filtres y vivent (retour arrière, liens de l'accueil). */
type Parametres = {
  du?: string;
  au?: string;
  categorie?: string;
  action?: string;
  deliberation?: string;
  utilisateur?: string;
  nom?: string;
};

const CATEGORIES: CategorieAction[] = [
  "SECURITE",
  "NOTE",
  "DELIBERATION",
  "AUTRE",
];

/** Puce d'un filtre actif ; la croix le retire. */
function FiltreActif({
  libelle,
  retirer,
}: {
  libelle: string;
  retirer: () => void;
}) {
  const t = useTranslations("espaces");
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("retirerFiltre", { libelle })}
      onPress={retirer}
      hitSlop={{ top: 6, bottom: 6 }}
      className="h-8 flex-row items-center gap-1.5 rounded-round border border-brand-blue bg-brand-blue-soft pl-3 pr-2.5"
    >
      <Typo style="libelle" couleur="bleu">
        {libelle}
      </Typo>
      <Icone nom="x" taille={14} couleur="badge-blue" />
    </Pressable>
  );
}

/** Bouton de la barre (Filtres, Exporter). */
function BoutonBarre({
  libelle,
  icone,
  onPress,
}: {
  libelle: string;
  icone: "filter" | "download";
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={libelle}
      onPress={onPress}
      className="h-10 flex-row items-center gap-1.5 rounded-control border border-border bg-bg-surface px-3 active:bg-bg-inset"
    >
      <Icone nom={icone} taille={16} couleur="fg-secondary" />
      <Typo style="libelle" couleur="primaire">
        {libelle}
      </Typo>
    </Pressable>
  );
}

/**
 * CU11 – Journal d'audit (maquettes « Journal d'audit », « Journal · recherche et filtres »,
 * « Journal · filtres », « Journal · export ») : lecture seule. Recherche, période, catégorie,
 * action, délibération et auteur envoyés à l'API ; les filtres vivent dans l'adresse. Entrées
 * groupées par semaine, pages de 50 ; export XLSX du résultat filtré.
 */
export default function Journal() {
  const t = useTranslations("espaces");
  const { appeler } = useSession();
  const moi = useMoi();
  const p = useLocalSearchParams<Parametres>();
  const [saisie, setSaisie] = useState("");
  const [texte, setTexte] = useState("");
  const [feuille, setFeuille] = useState<"filtres" | "export" | null>(null);

  const categorie = CATEGORIES.includes(p.categorie as CategorieAction)
    ? (p.categorie as CategorieAction)
    : undefined;
  const filtre: FiltreJournal = {
    du: p.du || undefined,
    au: p.au || undefined,
    categorie,
    action: p.action || undefined,
    deliberationId: p.deliberation ? Number(p.deliberation) : undefined,
    utilisateurId: p.utilisateur ? Number(p.utilisateur) : undefined,
    texte: texte || undefined,
  };

  useEffect(() => {
    const minuterie = setTimeout(
      () => setTexte(saisie.trim()),
      DELAI_RECHERCHE,
    );
    return () => clearTimeout(minuterie);
  }, [saisie]);

  const journal = useInfiniteQuery({
    queryKey: ["journal", filtre],
    queryFn: ({ pageParam }) => lireJournal(appeler, pageParam, filtre),
    initialPageParam: 0,
    getNextPageParam: (page) =>
      page.number + 1 < page.totalPages ? page.number + 1 : undefined,
    placeholderData: keepPreviousData,
  });
  const actions = useQuery({
    queryKey: ["journal", "actions"],
    queryFn: () => lireActions(appeler),
    enabled: Boolean(filtre.action),
  });
  // Filtre par délibération : seulement si l'utilisateur en lit (un auditeur seul n'en lit aucune).
  const avecDeliberations =
    espacesVisibles(moi).deliberations || espacesVisibles(moi).jurys;
  const deliberations = useQuery({
    queryKey: ["deliberations"],
    queryFn: () => lireDeliberations(appeler),
    enabled: avecDeliberations,
  });

  const entrees = useMemo(
    () => journal.data?.pages.flatMap((pg) => pg.content) ?? [],
    [journal.data],
  );
  const elements = useMemo(() => parSemaine(entrees), [entrees]);
  const total = journal.data?.pages[0].totalElements;

  const libelleAction =
    actions.data?.find((a) => a.code === filtre.action)?.libelle ??
    filtre.action;
  const deliberation = deliberations.data?.find(
    (d) => d.id === filtre.deliberationId,
  );
  const libelleDelib = deliberation
    ? libelleDeliberation(deliberation)
    : filtre.deliberationId
      ? t("deliberationQ2", { deliberationId: filtre.deliberationId })
      : undefined;
  const libelleAuteur = filtre.utilisateurId
    ? (p.nom ?? t("compteNumero", { id: filtre.utilisateurId }))
    : undefined;
  const periode = libellePeriode(filtre.du, filtre.au);
  const avecPuces = Boolean(
    periode ||
    categorie ||
    filtre.action ||
    filtre.deliberationId ||
    filtre.utilisateurId,
  );
  const filtrage = avecPuces || Boolean(texte);

  const retirer = (...cles: (keyof Parametres)[]) =>
    router.setParams(
      Object.fromEntries(cles.map((c) => [c, undefined])) as Parametres,
    );
  function appliquer(c: CriteresJournal) {
    router.setParams({
      du: c.du,
      au: c.au,
      categorie: c.categorie,
      action: c.action,
      deliberation: c.deliberationId ? String(c.deliberationId) : undefined,
    });
    setFeuille(null);
  }

  const nomFichier = nomExport(
    moi.ecole?.sigle ?? "ecole",
    filtre.du,
    filtre.au,
    aujourdhuiIso(),
  );
  const exportation = useMutation({
    mutationFn: async () =>
      partagerFichier(
        nomFichier,
        await exporterJournal(appeler, filtre),
        "xlsx",
      ),
    onSuccess: () => setFeuille(null),
  });

  return (
    <SafeAreaView
      className={`flex-1 bg-bg-app ${Platform.OS === "web" ? "pt-6" : ""}`}
      edges={["top", "left", "right"]}
    >
      <FlatList
        data={elements}
        keyExtractor={(e) => e.cle}
        contentContainerClassName="gap-2.5 px-4 pb-10 pt-5"
        keyboardShouldPersistTaps="handled"
        refreshing={journal.isRefetching && !journal.isFetchingNextPage}
        onRefresh={() => journal.refetch()}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (journal.hasNextPage && !journal.isFetchingNextPage)
            journal.fetchNextPage();
        }}
        ListHeaderComponent={
          <View className="mb-1 gap-[14px]">
            <View className="gap-0.5">
              <Titre>{t("journalAudit")}</Titre>
              <Texte secondaire>
                {t("lectureSeuleRienPeut")}
              </Texte>
            </View>
            <Recherche
              indication={t("auteurObjetMotif")}
              value={saisie}
              onChangeText={setSaisie}
            />
            {avecPuces ? (
              <View className="flex-row flex-wrap gap-2">
                {categorie ? (
                  <FiltreActif
                    libelle={LIBELLES_CATEGORIE[categorie]}
                    retirer={() => retirer("categorie")}
                  />
                ) : null}
                {periode ? (
                  <FiltreActif
                    libelle={periode}
                    retirer={() => retirer("du", "au")}
                  />
                ) : null}
                {libelleAction ? (
                  <FiltreActif
                    libelle={libelleAction}
                    retirer={() => retirer("action")}
                  />
                ) : null}
                {libelleDelib ? (
                  <FiltreActif
                    libelle={libelleDelib}
                    retirer={() => retirer("deliberation")}
                  />
                ) : null}
                {libelleAuteur ? (
                  <FiltreActif
                    libelle={libelleAuteur}
                    retirer={() => retirer("utilisateur", "nom")}
                  />
                ) : null}
              </View>
            ) : null}
            <View className="flex-row items-center gap-2">
              <View className="flex-1">
                <Typo style="libelle">
                  {total !== undefined
                    ? t("nEntrees", { n: total })
                    : ""}
                </Typo>
              </View>
              <BoutonBarre
                libelle={t("filtres")}
                icone="filter"
                onPress={() => setFeuille("filtres")}
              />
              <BoutonBarre
                libelle={t("exporter")}
                icone="download"
                onPress={() => {
                  exportation.reset();
                  setFeuille("export");
                }}
              />
            </View>
          </View>
        }
        ListEmptyComponent={
          journal.isPending ? (
            <Chargement />
          ) : journal.isError ? (
            <MessageErreur
              message={messageErreur(journal.error)}
              reessayer={() => journal.refetch()}
            />
          ) : (
            <EtatVide
              titre={t("aucuneEntree")}
              description={
                filtrage
                  ? t("aucuneEntreeCorrespondFiltre")
                  : undefined
              }
            />
          )
        }
        ListFooterComponent={
          journal.isFetchingNextPage ? (
            <Chargement message={t("entreesSuivantes")} />
          ) : journal.isError && entrees.length > 0 ? (
            <Bouton
              libelle={t("reessayer")}
              variante="secondaire"
              onPress={() => journal.fetchNextPage()}
            />
          ) : undefined
        }
        renderItem={({ item }) =>
          item.type === "semaine" ? (
            <View className="pt-1">
              <IntituleSection>{item.libelle}</IntituleSection>
            </View>
          ) : (
            <EntreeJournal
              categorie={
                <Pastille
                  libelle={item.entree.libelleAction}
                  ton={TONS_CATEGORIE[item.entree.categorieAction]}
                />
              }
              heure={jourPointHeure(item.entree.dateAction)}
              resume={item.entree.resume ?? item.entree.libelleAction}
              auteur={auteur(item.entree)}
              onPress={() => router.push(`/journal/${item.entree.id}`)}
              surAuteur={
                item.entree.utilisateurId !== null && item.entree.auteur
                  ? () =>
                      router.setParams({
                        utilisateur: String(item.entree.utilisateurId),
                        nom: item.entree.auteur ?? undefined,
                      })
                  : undefined
              }
            />
          )
        }
      />
      {feuille === "filtres" ? (
        <FeuilleFiltres
          visible
          criteres={{
            du: filtre.du,
            au: filtre.au,
            categorie,
            action: filtre.action,
            deliberationId: filtre.deliberationId,
          }}
          deliberations={deliberations.data ?? []}
          onFermer={() => setFeuille(null)}
          onAppliquer={appliquer}
        />
      ) : null}
      <FeuilleExport
        visible={feuille === "export"}
        nombre={total ?? 0}
        description={descriptionFiltre(filtre, {
          action: libelleAction,
          deliberation: libelleDelib,
          auteur: libelleAuteur,
        })}
        nomFichier={nomFichier}
        enCours={exportation.isPending}
        erreur={
          exportation.isError ? messageErreur(exportation.error) : undefined
        }
        onFermer={() => setFeuille(null)}
        onExporter={() => exportation.mutate()}
      />
    </SafeAreaView>
  );
}
