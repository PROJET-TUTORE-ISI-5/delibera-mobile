import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { View } from "react-native";

import { Chargement, Ecran, EtatVide, Information, LigneListe, MessageErreur, Pastille, SousTitre, Texte } from "@/composants/ui";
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
    <Ecran>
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
        <LigneListe key={d.id} libelle={d.libelle} onPress={() => router.push(`/deliberations/${d.id}`)}>
          <View className="flex-row items-center justify-between gap-2">
            <SousTitre>{d.libelle}</SousTitre>
            <Pastille
              libelle={STATUTS_DELIBERATION[d.statut]}
              ton={d.statut === "EN_SEANCE" ? "orange" : d.statut === "CLOTUREE" ? "neutre" : "bleu"}
            />
          </View>
          <Texte secondaire>
            {d.cycle} · {dateLongue(d.date)} · {d.effectif} étudiants
          </Texte>
          {d.qualiteJury ? (
            <Texte>{d.qualiteJury === "PRESIDENT" ? "Vous présidez le jury" : "Vous êtes membre du jury"}</Texte>
          ) : null}
        </LigneListe>
      ))}
    </Ecran>
  );
}
