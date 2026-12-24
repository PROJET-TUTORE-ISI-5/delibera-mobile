import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { View } from "react-native";

import {
  LigneListe,
  Alerte,
  Chargement,
  EtatVide,
  Information,
  MessageErreur,
  Pastille,
  Typo,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { jourMois } from "@/lib/format";
import { demandeEnAttente, lireReclamations } from "@/modules/deliberation/api";
import { STATUTS_RECLAMATION } from "@/modules/deliberation/libelles";
import { texteDelai } from "@/modules/deliberation/reperes";
import type {
  DeliberationVue,
  ReclamationVue,
  StatutReclamation,
} from "@/modules/deliberation/types";
import { useSession } from "@/modules/securite/session";

/** Les quatre compteurs de la maquette ; « Rejetée » compte aussi les réclamations hors délai. */
const COMPTEURS: { libelle: string; statuts: StatutReclamation[] }[] = [
  { libelle: "Reçue", statuts: ["RECUE"] },
  { libelle: "En cours", statuts: ["EN_INSTRUCTION"] },
  { libelle: "Acceptée", statuts: ["ACCEPTEE"] },
  { libelle: "Rejetée", statuts: ["REJETEE", "HORS_DELAI"] },
];

/** Dernière ligne d'une réclamation : ce qui attend, ou son issue. */
function suite(r: ReclamationVue): string | undefined {
  if (demandeEnAttente(r)) return "Réouverture demandée : à autoriser";
  if (r.dateReouverture) return "Réouverture autorisée";
  if (r.issue)
    return `Close : ${r.issue.charAt(0).toLowerCase()}${r.issue.slice(1)}`;
  return undefined;
}

/** Chemin du détail d'une réclamation. */
export function cheminReclamation(
  r: Pick<ReclamationVue, "id" | "deliberationId">,
) {
  return `/deliberations/reclamation/${r.id}?deliberation=${r.deliberationId}` as const;
}

/**
 * Onglet « Réclamations » (maquette « Réclamations ») : délai, compteurs, liste. L'enregistrement
 * et l'instruction se font sur le site web ; le président autorise ici la réouverture demandée.
 */
export function OngletReclamations({
  deliberation,
}: {
  deliberation: DeliberationVue;
}) {
  const { appeler } = useSession();
  const reclamations = useQuery({
    queryKey: ["deliberation", deliberation.id, "reclamations"],
    queryFn: () => lireReclamations(appeler, deliberation.id),
  });
  const delai = texteDelai(deliberation);

  return (
    <>
      {delai ? (
        delai.ouvert ? (
          <Information>{delai.texte}</Information>
        ) : (
          <Alerte ton="neutre">{delai.texte}</Alerte>
        )
      ) : null}
      {reclamations.isPending ? <Chargement /> : null}
      {reclamations.isError ? (
        <MessageErreur
          message={messageErreur(reclamations.error)}
          reessayer={() => reclamations.refetch()}
        />
      ) : null}
      {reclamations.data ? (
        <View className="flex-row gap-2">
          {COMPTEURS.map((c) => {
            const n = reclamations.data.filter((r) =>
              c.statuts.includes(r.statut),
            ).length;
            return (
              <View
                key={c.libelle}
                className="flex-1 gap-0.5 rounded-row border border-border bg-bg-surface p-2.5"
                accessible
                accessibilityLabel={`${c.libelle} : ${n}`}
              >
                <Typo style="titre">{n}</Typo>
                <Typo style="petit">{c.libelle}</Typo>
              </View>
            );
          })}
        </View>
      ) : null}
      {reclamations.data?.length === 0 ? (
        <EtatVide
          titre="Aucune réclamation"
          description="Les réclamations s’enregistrent sur le site web."
        />
      ) : null}
      {reclamations.data?.map((r) => {
        const statut = STATUTS_RECLAMATION[r.statut];
        const fin = suite(r);
        return (
          <LigneListe
            key={r.id}
            libelle={`${r.numero}, ${statut.libelle}`}
            onPress={() => router.push(cheminReclamation(r))}
          >
            <View className="flex-row items-center justify-between gap-2">
              <Typo style="nom-ligne" className="flex-1" numberOfLines={1}>
                {r.numero}
              </Typo>
              <Pastille libelle={statut.libelle} ton={statut.ton} />
            </View>
            <Typo style="petit">
              {r.prenom} {r.nom} ·{" "}
              {r.ec ? r.ec.split(" ")[0] : "décision du jury"} · déposée le{" "}
              {jourMois(r.dateDepot)}
            </Typo>
            {fin ? <Typo style="corps">{fin}</Typo> : null}
          </LigneListe>
        );
      })}
    </>
  );
}
