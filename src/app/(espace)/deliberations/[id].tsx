import { useQuery } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { BadgeDecision } from "@/composants/badge-decision";
import { Chargement, Ecran, EtatVide, LigneListe, MessageErreur, Texte } from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { lireDeliberation, lireSituations } from "@/modules/deliberation/api";
import { ETATS_DECISION } from "@/modules/deliberation/libelles";
import type { EtatDecision } from "@/modules/deliberation/types";
import { useSession } from "@/modules/securite/session";

const FILTRES: { libelle: string; etats: EtatDecision[] }[] = [
  { libelle: "Admis", etats: ["ADMIS", "ADMIS_APRES_RATTRAPAGE"] },
  { libelle: "À délibérer", etats: ["A_DELIBERER"] },
  { libelle: "Sous condition", etats: ["SOUS_CONDITION"] },
  { libelle: "Ajourné", etats: ["AJOURNE", "BLOQUE_POUR_DETTE"] },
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
    <Ecran>
      <Stack.Screen options={{ title: deliberation.data?.libelle ?? "Tableau de bord" }} />
      {situations.isPending ? <Chargement /> : null}
      {situations.isError ? (
        <MessageErreur message={messageErreur(situations.error)} reessayer={() => situations.refetch()} />
      ) : null}

      {situations.data ? (
        <View className="flex-row flex-wrap gap-2">
          {FILTRES.map((f, i) => {
            const nombre = situations.data.filter((l) => f.etats.includes(l.decisionJury ?? l.proposition)).length;
            const actif = filtre === i;
            return (
              <Pressable
                key={f.libelle}
                accessibilityRole="button"
                accessibilityState={{ selected: actif }}
                onPress={() => setFiltre(actif ? null : i)}
                className={`min-w-[47%] flex-1 gap-1 rounded-card border p-3 ${actif ? "border-brand-blue bg-brand-blue-soft" : "border-border bg-bg-surface"}`}
              >
                <Text className="text-2xl font-semibold text-fg-primary">{nombre}</Text>
                <Text className="text-sm text-fg-secondary">{f.libelle}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {situations.data && lignes.length === 0 ? <EtatVide titre="Aucun dossier pour ce filtre" /> : null}

      {lignes.map((l) => (
        <LigneListe
          key={l.situationId}
          libelle={`${l.prenom} ${l.nom}`}
          onPress={() => router.push(`/deliberations/dossier/${l.situationId}`)}
        >
          <View className="flex-row items-start justify-between gap-2">
            <View className="flex-1 gap-0.5">
              <Text className="text-base font-medium text-fg-primary">
                {l.prenom} {l.nom}
              </Text>
              <Texte secondaire>
                {l.matricule} · {l.filiere}
              </Texte>
            </View>
            <BadgeDecision etat={l.decisionJury ?? l.proposition} />
          </View>
          <Texte>
            {l.creditsAnnuels} crédits (seuil {l.seuil}
            {l.seuilLimite !== null ? `, limite ${l.seuilLimite}` : ""}) · écart {l.ecart > 0 ? "+" : ""}
            {l.ecart}
          </Texte>
          {l.decisionJury ? (
            <Texte secondaire>Proposition : {ETATS_DECISION[l.proposition].libelle} · décision du jury saisie</Texte>
          ) : null}
        </LigneListe>
      ))}
    </Ecran>
  );
}
