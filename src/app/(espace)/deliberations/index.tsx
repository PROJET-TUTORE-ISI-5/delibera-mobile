import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { LigneDeliberation } from "@/composants/lignes";
import { Chargement, Ecran, EtatVide, Information, MessageErreur, Pastille, Titre } from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { config } from "@/lib/config";
import { dateLongue } from "@/lib/format";
import { lireDeliberations } from "@/modules/deliberation/api";
import { STATUTS_DELIBERATION } from "@/modules/deliberation/libelles";
import { useMoi, useSession } from "@/modules/securite/session";

/** CU04 – Liste des délibérations ; un membre de jury ne voit que les siennes (filtrage par l'API). */
export default function ListeDeliberations() {
  const { appeler } = useSession();
  const moi = useMoi();
  const requete = useQuery({
    queryKey: ["deliberations"],
    queryFn: () => lireDeliberations(appeler, moi),
  });

  return (
    <Ecran bordsHaut>
      <Titre>Délibérations</Titre>
      {!config.deliberationDisponible ? (
        <Information>Données fictives : le module de délibération (M7) n’est pas encore dans l’API.</Information>
      ) : null}
      {requete.isPending ? <Chargement /> : null}
      {requete.isError ? <MessageErreur message={messageErreur(requete.error)} reessayer={() => requete.refetch()} /> : null}
      {requete.data?.length === 0 ? (
        <EtatVide
          titre="Aucune délibération disponible"
          description="Vous verrez ici les délibérations de votre périmètre et celles des jurys où vous êtes désigné."
        />
      ) : null}
      {requete.data?.map((d) => (
        <LigneDeliberation
          key={d.id}
          titre={d.libelle}
          statut={
            <Pastille
              libelle={STATUTS_DELIBERATION[d.statut]}
              ton={d.statut === "EN_SEANCE" ? "orange" : d.statut === "CLOTUREE" ? "neutre" : "bleu"}
            />
          }
          meta={`${d.cycle} · ${dateLongue(d.date)} · ${d.effectif} étudiants`}
          role={
            d.qualiteJury === "PRESIDENT"
              ? "Vous présidez le jury"
              : d.qualiteJury
                ? "Vous êtes membre du jury"
                : undefined
          }
          onPress={() => router.push(`/deliberations/${d.id}`)}
        />
      ))}
    </Ecran>
  );
}
