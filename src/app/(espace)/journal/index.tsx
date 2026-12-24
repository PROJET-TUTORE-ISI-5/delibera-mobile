import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { FlatList, Platform, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EntreeJournal } from "@/composants/lignes";
import {
  Bouton,
  Chargement,
  EtatVide,
  IntituleSection,
  MessageErreur,
  Pastille,
  Puce,
  Recherche,
  Texte,
  Titre,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { debutSemaine, intituleSemaine, jourPointHeure } from "@/lib/format";
import { lireJournal } from "@/modules/audit/api";
import {
  auteur,
  FILTRES_CATEGORIE,
  TONS_CATEGORIE,
} from "@/modules/audit/libelles";
import type { CategorieAction, EntreeAudit } from "@/modules/audit/types";
import { useSession } from "@/modules/securite/session";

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

/**
 * CU11 – Journal d'audit (maquette « Journal d'audit ») : lecture seule, recherche et catégories
 * envoyées à l'API (catégorie : décision 0035 de l'API), entrées groupées par semaine, pages de 50 de la plus récente à la plus ancienne.
 */
export default function Journal() {
  const { appeler } = useSession();
  // Depuis la fiche d'un compte : actions de ce compte seulement (puce pour retirer le filtre).
  const { utilisateur, nom } = useLocalSearchParams<{
    utilisateur?: string;
    nom?: string;
  }>();
  const utilisateurId = utilisateur ? Number(utilisateur) : undefined;
  const [categorie, setCategorie] = useState<CategorieAction | null>(null);
  const [saisie, setSaisie] = useState("");
  const [texte, setTexte] = useState("");

  useEffect(() => {
    const minuterie = setTimeout(
      () => setTexte(saisie.trim()),
      DELAI_RECHERCHE,
    );
    return () => clearTimeout(minuterie);
  }, [saisie]);

  const journal = useInfiniteQuery({
    queryKey: ["journal", categorie, texte, utilisateurId],
    queryFn: ({ pageParam }) =>
      lireJournal(appeler, pageParam, {
        texte: texte || undefined,
        categorie: categorie ?? undefined,
        utilisateurId,
      }),
    initialPageParam: 0,
    getNextPageParam: (page) =>
      page.number + 1 < page.totalPages ? page.number + 1 : undefined,
    placeholderData: keepPreviousData,
  });

  const entrees = useMemo(
    () => journal.data?.pages.flatMap((p) => p.content) ?? [],
    [journal.data],
  );
  const elements = useMemo(() => parSemaine(entrees), [entrees]);
  const total = journal.data?.pages[0].totalElements;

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
              <Titre>Journal d’audit</Titre>
              <Texte secondaire>
                Lecture seule
                {total !== undefined
                  ? ` · ${total} entrée${total > 1 ? "s" : ""}`
                  : ""}
              </Texte>
            </View>
            <Recherche
              indication="Auteur, objet, motif…"
              value={saisie}
              onChangeText={setSaisie}
            />
            {utilisateurId ? (
              <View className="flex-row">
                <Puce
                  libelle={`Actions de ${nom ?? `compte n° ${utilisateurId}`} ×`}
                  selectionnee
                  onPress={() =>
                    router.setParams({ utilisateur: undefined, nom: undefined })
                  }
                />
              </View>
            ) : null}
            <View className="flex-row flex-wrap gap-2">
              {FILTRES_CATEGORIE.map((f) => (
                <Puce
                  key={f.libelle}
                  libelle={f.libelle}
                  selectionnee={categorie === f.categorie}
                  onPress={() => setCategorie(f.categorie)}
                />
              ))}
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
              titre="Aucune entrée"
              description={
                texte || categorie || utilisateurId
                  ? "Aucune entrée ne correspond à ce filtre."
                  : undefined
              }
            />
          )
        }
        ListFooterComponent={
          journal.isFetchingNextPage ? (
            <Chargement message="Entrées suivantes…" />
          ) : journal.isError && entrees.length > 0 ? (
            <Bouton
              libelle="Réessayer"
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
            />
          )
        }
      />
    </SafeAreaView>
  );
}
