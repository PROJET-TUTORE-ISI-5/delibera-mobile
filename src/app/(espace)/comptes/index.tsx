import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { Avatar } from "@/composants/avatar";
import {
  Bouton,
  Chargement,
  Ecran,
  EtatVide,
  MessageErreur,
  Pastille,
  Puce,
  Recherche,
  Typo,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { compterComptes, lireComptes } from "@/modules/comptes/api";
import {
  ORDRE_STATUTS,
  STATUTS_COMPTE,
  texteRoles,
} from "@/modules/comptes/libelles";
import type { CompteResume, StatutCompte } from "@/modules/comptes/types";
import { useSession } from "@/modules/securite/session";

const DELAI_RECHERCHE = 300;

function LigneCompte({ compte }: { compte: CompteResume }) {
  const nom = `${compte.prenom} ${compte.nom}`;
  const statut = STATUTS_COMPTE[compte.statut];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${nom}, ${statut.libelle}, ${compte.email}, ${texteRoles(compte.roles)}`}
      onPress={() => router.push(`/comptes/${compte.id}`)}
      className="flex-row items-center gap-3 rounded-row border border-border bg-bg-surface px-4 py-3 active:bg-bg-inset"
    >
      <Avatar nom={nom} />
      <View className="flex-1 gap-0.5">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-1">
            <Typo style="libelle" couleur="primaire" numberOfLines={1}>
              {nom}
            </Typo>
          </View>
          <Pastille libelle={statut.libelle} ton={statut.ton} />
        </View>
        <Typo style="petit" numberOfLines={1}>
          {compte.email}
        </Typo>
        <Typo style="petit" numberOfLines={1}>
          {texteRoles(compte.roles)}
        </Typo>
      </View>
    </Pressable>
  );
}

/**
 * Comptes (maquette « Comptes », UTILISATEUR_GERER) : recherche et état envoyés à l'API
 * (décision 0036), nombres par état, pages de 30. La création d'un compte reste sur le site web.
 */
export default function Comptes() {
  const { appeler } = useSession();
  const { statut: demande } = useLocalSearchParams<{ statut?: string }>();
  const [texte, setTexte] = useState("");
  const [recherche, setRecherche] = useState("");
  const [statut, setStatut] = useState<StatutCompte | null>(
    (ORDRE_STATUTS as readonly string[]).includes(demande ?? "")
      ? (demande as StatutCompte)
      : null,
  );

  useEffect(() => {
    const minuterie = setTimeout(
      () => setRecherche(texte.trim()),
      DELAI_RECHERCHE,
    );
    return () => clearTimeout(minuterie);
  }, [texte]);

  const nombres = useQuery({
    queryKey: ["comptes", "nombres"],
    queryFn: () => compterComptes(appeler),
  });
  const comptes = useInfiniteQuery({
    queryKey: ["comptes", "liste", recherche, statut],
    queryFn: ({ pageParam }) =>
      lireComptes(appeler, { recherche, statut, page: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (p) => (p.last ? undefined : p.number + 1),
    placeholderData: keepPreviousData,
  });
  const liste = comptes.data?.pages.flatMap((p) => p.content) ?? [];
  const total = nombres.data
    ? Object.values(nombres.data).reduce((a, b) => a + b, 0)
    : undefined;

  return (
    <Ecran bordsHaut>
      <View className="gap-0.5">
        <Typo style="titre-ecran" accessibilityRole="header">
          Comptes
        </Typo>
        {total !== undefined ? (
          <Typo style="petit">{`${total} compte${total > 1 ? "s" : ""} de l’école`}</Typo>
        ) : null}
      </View>
      <Recherche
        indication="Nom ou adresse e-mail"
        value={texte}
        onChangeText={setTexte}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2"
      >
        <Puce
          libelle="Tous"
          selectionnee={statut === null}
          onPress={() => setStatut(null)}
        />
        {ORDRE_STATUTS.map((s) => (
          <Puce
            key={s}
            libelle={
              nombres.data
                ? `${STATUTS_COMPTE[s].filtre} · ${nombres.data[s]}`
                : STATUTS_COMPTE[s].filtre
            }
            selectionnee={statut === s}
            onPress={() => setStatut(statut === s ? null : s)}
          />
        ))}
      </ScrollView>
      {comptes.isPending ? <Chargement /> : null}
      {comptes.isError ? (
        <MessageErreur
          message={messageErreur(comptes.error)}
          reessayer={() => comptes.refetch()}
        />
      ) : null}
      {comptes.data && liste.length === 0 ? (
        <EtatVide
          titre="Aucun compte"
          description="Aucun compte ne correspond à cette recherche ou à ce filtre."
        />
      ) : null}
      {liste.map((c) => (
        <LigneCompte key={c.id} compte={c} />
      ))}
      {comptes.hasNextPage ? (
        <Bouton
          libelle="Afficher plus"
          variante="secondaire"
          chargement={comptes.isFetchingNextPage}
          onPress={() => comptes.fetchNextPage()}
        />
      ) : null}
    </Ecran>
  );
}
