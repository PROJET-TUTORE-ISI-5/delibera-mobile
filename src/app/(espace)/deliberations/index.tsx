import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView } from "react-native";

import { LigneDeliberation } from "@/composants/lignes";
import {
  Chargement,
  Ecran,
  EtatVide,
  Information,
  MessageErreur,
  Pastille,
  Puce,
  Recherche,
  Titre,
  Typo,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { config } from "@/lib/config";
import { dateCourte } from "@/lib/format";
import { lireDeliberations } from "@/modules/deliberation/api";
import { FILTRES_DELIBERATIONS, STATUTS_DELIBERATION, type FiltreDeliberations } from "@/modules/deliberation/libelles";
import { useMoi, useSession } from "@/modules/securite/session";

/** Délai avant d'envoyer la recherche saisie, pour ne pas appeler l'API à chaque lettre. */
const DELAI_RECHERCHE = 300;

/**
 * CU04 – Délibérations (maquette « Délibérations ») : recherche et filtres envoyés à l'API ; un
 * membre de jury ne voit que les délibérations de ses jurys (filtrage par l'API).
 */
export default function ListeDeliberations() {
  const { appeler } = useSession();
  const moi = useMoi();
  const [filtre, setFiltre] = useState<FiltreDeliberations>("TOUTES");
  const [saisie, setSaisie] = useState("");
  const [texte, setTexte] = useState("");

  useEffect(() => {
    const minuterie = setTimeout(() => setTexte(saisie.trim()), DELAI_RECHERCHE);
    return () => clearTimeout(minuterie);
  }, [saisie]);

  const requete = useQuery({
    queryKey: ["deliberations", filtre, texte],
    queryFn: () => lireDeliberations(appeler, moi, { etat: filtre, texte }),
    placeholderData: keepPreviousData,
  });
  const nombre = requete.data?.length ?? 0;
  // Sans permission de consultation, l'utilisateur ne voit que ses jurys : on le lui dit.
  const seulementSesJurys = !moi.permissions.includes("DOSSIER_CONSULTER");

  return (
    <Ecran bordsHaut>
      <Titre>Délibérations</Titre>
      <Recherche indication="Niveau, année…" value={saisie} onChangeText={setSaisie} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
        {FILTRES_DELIBERATIONS.map((f) => (
          <Puce key={f.valeur} libelle={f.libelle} selectionnee={filtre === f.valeur} onPress={() => setFiltre(f.valeur)} />
        ))}
      </ScrollView>

      {requete.data ? (
        <Typo style="petit" accessibilityLiveRegion="polite">
          {nombre} délibération{nombre > 1 ? "s" : ""}
          {seulementSesJurys ? " · vous ne voyez que celles de vos jurys" : ""}
        </Typo>
      ) : null}

      {!config.deliberationDisponible ? (
        <Information>Données fictives : le module de délibération (M7) n’est pas encore dans l’API.</Information>
      ) : null}
      {requete.isPending ? <Chargement /> : null}
      {requete.isError ? <MessageErreur message={messageErreur(requete.error)} reessayer={() => requete.refetch()} /> : null}
      {requete.data?.length === 0 ? (
        <EtatVide
          titre="Aucune délibération"
          description={
            filtre === "TOUTES" && !texte
              ? "Vous verrez ici les délibérations de votre périmètre et celles des jurys où vous êtes désigné."
              : "Aucune délibération ne correspond à ce filtre."
          }
        />
      ) : null}

      {requete.data?.map((d) => {
        const statut = STATUTS_DELIBERATION[d.statut];
        return (
          <LigneDeliberation
            key={d.id}
            titre={d.libelle}
            statut={<Pastille libelle={statut.libelle} ton={statut.ton} />}
            meta={`${d.cycle} · ${dateCourte(d.date)} · ${d.effectif} étudiant${d.effectif > 1 ? "s" : ""}`}
            role={
              d.qualiteJury === "PRESIDENT"
                ? "Vous présidez le jury"
                : d.qualiteJury === "MEMBRE"
                  ? "Vous êtes membre du jury"
                  : undefined
            }
            onPress={() => router.push(`/deliberations/${d.id}`)}
          />
        );
      })}
    </Ecran>
  );
}
