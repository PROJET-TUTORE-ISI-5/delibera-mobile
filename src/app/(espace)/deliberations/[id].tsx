import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { View } from "react-native";

import { BadgeDecision } from "@/composants/badge-decision";
import { LigneDossier } from "@/composants/lignes";
import {
  Chargement,
  Ecran,
  EtatVide,
  Indicateur,
  IntituleSection,
  MessageErreur,
  Recherche,
  type Ton,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { filtrerSituations, lireDeliberation, lireSituations } from "@/modules/deliberation/api";
import { libelleDeliberation, sousTitreDeliberation } from "@/modules/deliberation/reperes";
import type { EtatDecision } from "@/modules/deliberation/types";
import { useSession } from "@/modules/securite/session";

/** Les quatre indicateurs de la maquette (« Tableau de bord »), dans son ordre et ses couleurs. */
const FILTRES: { libelle: string; ton: Ton; etats: EtatDecision[] }[] = [
  { libelle: "Admis", ton: "vert", etats: ["ADMIS", "ADMIS_APRES_RATTRAPAGE"] },
  { libelle: "À délibérer", ton: "orange", etats: ["A_DELIBERER"] },
  { libelle: "Sous condition", ton: "orange", etats: ["SOUS_CONDITION"] },
  { libelle: "Ajourné", ton: "rouge", etats: ["AJOURNE", "BLOQUE_POUR_DETTE"] },
];

/**
 * CU05 – Tableau de bord (maquette « Tableau de bord ») : seuils, indicateurs par état (filtre),
 * recherche par matricule ou nom, dossiers avec la décision du jury ou la proposition.
 */
export default function TableauDeBord() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const deliberationId = Number(id);
  const { appeler } = useSession();
  const [filtre, setFiltre] = useState<number | null>(null);
  const [texte, setTexte] = useState("");

  const deliberation = useQuery({
    queryKey: ["deliberation", deliberationId],
    queryFn: () => lireDeliberation(appeler, deliberationId),
  });
  const situations = useQuery({
    queryKey: ["deliberation", deliberationId, "situations"],
    queryFn: () => lireSituations(appeler, deliberationId),
  });
  // État affiché : l'état retenu (décision du jury, sinon proposition), fourni par l'API.
  const lignes = useMemo(() => {
    const toutes = filtrerSituations(situations.data ?? [], texte);
    if (filtre === null) return toutes;
    return toutes.filter((l) => FILTRES[filtre]!.etats.includes(l.etatRetenu));
  }, [situations.data, texte, filtre]);
  const d = deliberation.data;

  return (
    <Ecran
      entete={{
        titre: d ? libelleDeliberation(d) : "Tableau de bord",
        sousTitre: d ? sousTitreDeliberation(d) : undefined,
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
                    nombre={situations.data.filter((l) => f.etats.includes(l.etatRetenu)).length}
                    selectionne={actif}
                    onPress={() => setFiltre(actif ? null : i)}
                  />
                );
              })}
            </View>
          ))}
        </View>
      ) : null}

      {situations.data ? <Recherche indication="Matricule ou nom" value={texte} onChangeText={setTexte} /> : null}
      {situations.data ? (
        <IntituleSection>
          {filtre === null ? "Tous les dossiers" : FILTRES[filtre]!.libelle} · {lignes.length} dossier
          {lignes.length > 1 ? "s" : ""}
        </IntituleSection>
      ) : null}
      {situations.data && lignes.length === 0 ? <EtatVide titre="Aucun dossier" description="Aucun dossier ne correspond à ce filtre ou à cette recherche." /> : null}

      {lignes.map((l) => (
        <LigneDossier
          key={l.id}
          nom={`${l.prenom} ${l.nom}`}
          etat={<BadgeDecision etat={l.etatRetenu} />}
          identite={[l.matricule, l.filiere].filter(Boolean).join(" · ")}
          // Crédits calculés par l'API (BNF02).
          credits={`${l.creditsAnnuels} crédits · ${l.creditsCumules} cumulés`}
          onPress={() => router.push(`/deliberations/dossier/${l.id}`)}
        />
      ))}
    </Ecran>
  );
}
