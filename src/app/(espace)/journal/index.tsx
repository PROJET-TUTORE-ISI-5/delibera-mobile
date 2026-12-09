import { useInfiniteQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { FlatList, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Bouton, Chargement, EtatVide, LigneListe, MessageErreur, Pastille, Texte, type Ton } from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { dateHeure } from "@/lib/format";
import { lireJournal } from "@/modules/audit/api";
import type { CategorieAction } from "@/modules/audit/types";
import { useSession } from "@/modules/securite/session";

const TONS: Record<CategorieAction, Ton> = { SECURITE: "rouge", NOTE: "orange", DELIBERATION: "bleu", AUTRE: "neutre" };

/** CU11 – Journal d'audit, par pages de 50 (GET /journal-audit), de la plus récente à la plus ancienne. */
export default function Journal() {
  const { appeler } = useSession();
  const journal = useInfiniteQuery({
    queryKey: ["journal"],
    queryFn: ({ pageParam }) => lireJournal(appeler, pageParam),
    initialPageParam: 0,
    getNextPageParam: (page) => (page.number + 1 < page.totalPages ? page.number + 1 : undefined),
  });

  const entrees = journal.data?.pages.flatMap((p) => p.content) ?? [];

  return (
    <SafeAreaView className="flex-1 bg-bg-app" edges={["left", "right"]}>
      <FlatList
        data={entrees}
        keyExtractor={(e) => String(e.id)}
        contentContainerClassName="gap-2 p-4 pb-10"
        refreshing={journal.isRefetching}
        onRefresh={() => journal.refetch()}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (journal.hasNextPage && !journal.isFetchingNextPage) journal.fetchNextPage();
        }}
        ListHeaderComponent={
          journal.data ? <Texte secondaire>{journal.data.pages[0].totalElements} entrées</Texte> : undefined
        }
        ListEmptyComponent={
          journal.isPending ? (
            <Chargement />
          ) : journal.isError ? (
            <MessageErreur message={messageErreur(journal.error)} reessayer={() => journal.refetch()} />
          ) : (
            <EtatVide titre="Aucune entrée" />
          )
        }
        ListFooterComponent={
          journal.isFetchingNextPage ? (
            <Chargement message="Entrées suivantes…" />
          ) : journal.isError && entrees.length > 0 ? (
            <Bouton libelle="Réessayer" variante="secondaire" onPress={() => journal.fetchNextPage()} />
          ) : undefined
        }
        renderItem={({ item: e }) => (
          <LigneListe libelle={e.libelleAction} onPress={() => router.push(`/journal/${e.id}`)}>
            <View className="flex-row items-center justify-between gap-2">
              <Pastille libelle={e.libelleAction} ton={TONS[e.categorieAction]} />
              <Texte secondaire>{dateHeure(e.dateAction)}</Texte>
            </View>
            <Texte>{e.auteur ?? "Auteur non identifié"}</Texte>
            {e.resume ? <Texte secondaire>{e.resume}</Texte> : null}
          </LigneListe>
        )}
      />
    </SafeAreaView>
  );
}
