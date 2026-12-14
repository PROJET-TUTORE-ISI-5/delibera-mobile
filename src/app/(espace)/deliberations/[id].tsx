import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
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
  Typo,
  type Ton,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { ecart } from "@/lib/format";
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

/** Délai avant d'envoyer la recherche saisie. */
const DELAI_RECHERCHE = 300;

/**
 * CU05 – Tableau de bord (maquette « Tableau de bord ») : seuils, indicateurs par état (filtre),
 * recherche par matricule ou nom (API), dossiers avec la décision du jury ou la proposition.
 */
export default function TableauDeBord() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const deliberationId = Number(id);
  const { appeler } = useSession();
  const [filtre, setFiltre] = useState<number | null>(null);
  const [saisie, setSaisie] = useState("");
  const [texte, setTexte] = useState("");

  useEffect(() => {
    const minuterie = setTimeout(() => setTexte(saisie.trim()), DELAI_RECHERCHE);
    return () => clearTimeout(minuterie);
  }, [saisie]);

  const deliberation = useQuery({
    queryKey: ["deliberation", deliberationId],
    queryFn: () => lireDeliberation(appeler, deliberationId),
  });
  const situations = useQuery({
    queryKey: ["deliberation", deliberationId, "situations"],
    queryFn: () => lireSituations(appeler, deliberationId),
  });
  // Recherche envoyée à l'API ; les indicateurs restent ceux de toute la délibération.
  const recherche = useQuery({
    queryKey: ["deliberation", deliberationId, "situations", texte],
    queryFn: () => lireSituations(appeler, deliberationId, { texte }),
    enabled: texte.length > 0,
    placeholderData: keepPreviousData,
  });

  // État affiché : la décision du jury si elle existe, sinon la proposition de la plateforme.
  const lignes = useMemo(() => {
    const toutes = (texte ? recherche.data : situations.data) ?? [];
    if (filtre === null) return toutes;
    return toutes.filter((l) => FILTRES[filtre].etats.includes(l.decisionJury ?? l.proposition));
  }, [situations.data, recherche.data, texte, filtre]);
  const d = deliberation.data;

  return (
    <Ecran
      entete={{
        titre: deliberation.data?.libelle ?? "Tableau de bord",
        sousTitre: deliberation.data
          ? `${STATUTS_DELIBERATION[deliberation.data.statut].libelle} · ${deliberation.data.effectif} étudiants`
          : undefined,
      }}
    >
      {d ? (
        <View className="flex-row items-center justify-between gap-2 rounded-row border border-border bg-bg-surface px-3.5 py-2.5">
          <Typo style="corps">
            Seuil {d.seuil} crédits{d.seuilLimite !== null ? ` · limite ${d.seuilLimite}` : ""}
          </Typo>
          <Typo style="petit">Version {d.versionRegles} des règles</Typo>
        </View>
      ) : null}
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

      {situations.data ? <Recherche indication="Matricule ou nom" value={saisie} onChangeText={setSaisie} /> : null}
      {situations.data ? (
        <IntituleSection>
          {filtre === null ? "Tous les dossiers" : FILTRES[filtre].libelle} · {lignes.length} dossier
          {lignes.length > 1 ? "s" : ""}
        </IntituleSection>
      ) : null}
      {situations.data && lignes.length === 0 ? <EtatVide titre="Aucun dossier" description="Aucun dossier ne correspond à ce filtre ou à cette recherche." /> : null}

      {lignes.map((l) => (
        <LigneDossier
          key={l.situationId}
          nom={`${l.prenom} ${l.nom}`}
          etat={<BadgeDecision etat={l.decisionJury ?? l.proposition} />}
          identite={`${l.matricule} · ${l.filiere}`}
          // Crédits et écart calculés par l'API (BNF02).
          credits={`${l.creditsAnnuels} crédits · écart ${ecart(l.ecart)}`}
          onPress={() => router.push(`/deliberations/dossier/${l.situationId}`)}
        />
      ))}
    </Ecran>
  );
}
