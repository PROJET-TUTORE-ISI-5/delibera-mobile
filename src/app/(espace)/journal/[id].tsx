import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";

import { Carte, Chargement, Ecran, MessageErreur, SousTitre, Texte } from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { dateHeure } from "@/lib/format";
import { lireEntree } from "@/modules/audit/api";
import type { ValeurJson } from "@/modules/audit/types";
import { useSession } from "@/modules/securite/session";

function Valeur({ titre, valeur }: { titre: string; valeur: ValeurJson }) {
  if (valeur === null) return null;
  return (
    <Carte>
      <SousTitre>{titre}</SousTitre>
      <Text selectable className="font-mono text-xs text-fg-secondary">
        {JSON.stringify(valeur, null, 2)}
      </Text>
    </Carte>
  );
}

/** CU11 – Détail d'une entrée : valeurs avant et après, historique de l'objet (lecture seule). */
export default function EntreeJournal() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { appeler } = useSession();
  const detail = useQuery({ queryKey: ["journal", Number(id)], queryFn: () => lireEntree(appeler, Number(id)) });
  const e = detail.data?.entree;

  return (
    <Ecran
      entete={{
        titre: e?.libelleAction ?? "Entrée du journal",
        sousTitre: e ? dateHeure(e.dateAction) : undefined,
      }}
    >
      {detail.isPending ? <Chargement /> : null}
      {detail.isError ? <MessageErreur message={messageErreur(detail.error)} reessayer={() => detail.refetch()} /> : null}
      {detail.data && e ? (
        <>
          <Carte>
            <SousTitre>{e.libelleAction}</SousTitre>
            <Texte secondaire>
              {dateHeure(e.dateAction)}
              {e.adresseIp ? ` · ${e.adresseIp}` : ""}
            </Texte>
            <Texte>{e.auteur ?? "Auteur non identifié"}</Texte>
            {e.entite ? (
              <Texte secondaire>
                {e.entite} n° {e.entiteId}
              </Texte>
            ) : null}
            {e.resume ? <Texte>{e.resume}</Texte> : null}
            {e.motif ? <Texte>Motif : {e.motif}</Texte> : null}
          </Carte>
          <Valeur titre="Avant" valeur={detail.data.ancienneValeur} />
          <Valeur titre="Après" valeur={detail.data.nouvelleValeur} />
          {detail.data.historique.length > 1 ? (
            <Carte>
              <SousTitre>Historique de l’objet</SousTitre>
              {detail.data.historique.map((h) => (
                <View key={h.id} className="gap-0.5">
                  <Texte>{h.libelleAction}</Texte>
                  <Texte secondaire>
                    {dateHeure(h.dateAction)} · {h.auteur ?? "Auteur non identifié"}
                  </Texte>
                </View>
              ))}
            </Carte>
          ) : null}
        </>
      ) : null}
    </Ecran>
  );
}
