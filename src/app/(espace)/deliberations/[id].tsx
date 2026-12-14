import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { View } from "react-native";

import { BadgeDecision } from "@/composants/badge-decision";
import { LigneDossier } from "@/composants/lignes";
import { Chargement, Ecran, EtatVide, Indicateur, MessageErreur, type Ton } from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { lireDeliberation, lireSituations } from "@/modules/deliberation/api";
import { STATUTS_DELIBERATION } from "@/modules/deliberation/libelles";
import type { EtatDecision } from "@/modules/deliberation/types";
import { useSession } from "@/modules/securite/session";

/** Les quatre indicateurs de la maquette (« Tableau de bord »), dans son ordre et ses couleurs. */
const FILTRES: { libelle: string; ton: Ton; etats: EtatDecision[] }[] = [
  { libelle: "Admis", ton: "vert", etats: ["ADMIS", "ADMIS_APRES_RATTRAPAGE"] },
  { libelle: "À délibérer", ton: "orange", etats: ["A_DELIBERER"] },
  { libelle: "Sous condition", ton: "orange", etats: ["SOUS_CONDITION"] },
  { libelle: "Ajourné", ton: "rouge", etats: ["AJOURNE", "BLOQUE_POUR_DETTE"] },
];

/** CU05 – Tableau de bord (maquette 1) : indicateurs par état, propositions et décisions du jury. */
export default function TableauDeBord() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const deliberationId = Number(id);
  const { appeler } = useSession();
  const [filtre, setFiltre] = useState<number | null>(null);

  const deliberation = useQuery({
    queryKey: ["deliberation", deliberationId],
    queryFn: () => lireDeliberation(appeler, deliberationId),
  });
  const situations = useQuery({
    queryKey: ["deliberation", deliberationId, "situations"],
    queryFn: () => lireSituations(appeler, deliberationId),
  });

  // État affiché : la décision du jury si elle existe, sinon la proposition de la plateforme.
  const lignes = useMemo(() => {
    const toutes = situations.data ?? [];
    if (filtre === null) return toutes;
    return toutes.filter((l) => FILTRES[filtre].etats.includes(l.decisionJury ?? l.proposition));
  }, [situations.data, filtre]);

  return (
    <Ecran
      entete={{
        titre: deliberation.data?.libelle ?? "Tableau de bord",
        sousTitre: deliberation.data
          ? `${STATUTS_DELIBERATION[deliberation.data.statut]} · ${deliberation.data.effectif} étudiants`
          : undefined,
      }}
    >
      {situations.isPending ? <Chargement /> : null}
      {situations.isError ? (
        <MessageErreur message={messageErreur(situations.error)} reessayer={() => situations.refetch()} />
      ) : null}

      {situations.data ? (
        <View className="gap-2">
          {[FILTRES.slice(0, 2), FILTRES.slice(2)].map((rangee, r) => (
            <View key={r} className="flex-row gap-2">
              {rangee.map((f, j) => {
                const i = r * 2 + j;
                const actif = filtre === i;
                return (
                  <Indicateur
                    key={f.libelle}
                    libelle={f.libelle}
                    ton={f.ton}
                    nombre={situations.data.filter((l) => f.etats.includes(l.decisionJury ?? l.proposition)).length}
                    selectionne={actif}
                    onPress={() => setFiltre(actif ? null : i)}
                  />
                );
              })}
            </View>
          ))}
        </View>
      ) : null}

      {situations.data && lignes.length === 0 ? <EtatVide titre="Aucun dossier pour ce filtre" /> : null}

      {lignes.map((l) => (
        <LigneDossier
          key={l.situationId}
          nom={`${l.prenom} ${l.nom}`}
          etat={<BadgeDecision etat={l.decisionJury ?? l.proposition} />}
          identite={`${l.matricule} · ${l.filiere}`}
          // Écart calculé par l'API (BNF02) ; signe moins typographique, comme la maquette.
          credits={`${l.creditsAnnuels} crédits · écart ${l.ecart > 0 ? "+" : l.ecart < 0 ? "−" : ""}${Math.abs(l.ecart)}`}
          onPress={() => router.push(`/deliberations/dossier/${l.situationId}`)}
        />
      ))}
    </Ecran>
  );
}
