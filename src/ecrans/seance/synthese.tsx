import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";

import { BadgeDecision } from "@/composants/badge-decision";
import { TitreCarte } from "@/composants/seance";
import {
  Alerte,
  Bouton,
  Carte,
  Chargement,
  Feuille,
  MessageErreur,
  Pastille,
  Typo,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { lireSynthese, validerDeliberation } from "@/modules/deliberation/api";
import { ETATS_DECISION } from "@/modules/deliberation/libelles";
import { libelleDeliberation } from "@/modules/deliberation/reperes";
import type {
  DeliberationVue,
  EtatDecision,
  EtudiantSignaleSynthese,
} from "@/modules/deliberation/types";
import { useSession } from "@/modules/securite/session";

/** « Daniel Djomo (ISI24-0104), Joël Jiofack (ISI24-0110) », ou « aucun ». */
function noms(liste: EtudiantSignaleSynthese[]): string {
  return liste.length === 0
    ? "aucun"
    : liste.map((e) => `${e.prenom} ${e.nom} (${e.matricule})`).join(", ");
}

function Chiffre({ valeur, legende }: { valeur: number; legende: string }) {
  return (
    <View
      className="flex-1 gap-0.5 rounded-row border border-border bg-bg-surface p-2.5"
      accessible
      accessibilityLabel={`${legende} : ${valeur}`}
    >
      <Typo style="titre">{valeur}</Typo>
      <Typo style="petit" numberOfLines={1}>
        {legende}
      </Typo>
    </View>
  );
}

/**
 * Onglet « Synthèse » (maquette « Synthèse et clôture ») : chiffres de la séance, dossiers qui
 * bloquent la clôture, résultat retenu, puis « Valider et clôturer » (président du jury).
 */
export function OngletSynthese({
  deliberation,
  peutValider,
}: {
  deliberation: DeliberationVue;
  peutValider: boolean;
}) {
  const { appeler } = useSession();
  const client = useQueryClient();
  const [confirmation, setConfirmation] = useState(false);
  const synthese = useQuery({
    queryKey: ["deliberation", deliberation.id, "synthese"],
    queryFn: () => lireSynthese(appeler, deliberation.id),
  });
  const cloture = useMutation({
    mutationFn: () => validerDeliberation(appeler, deliberation.id),
    onSettled: () => {
      setConfirmation(false);
      client.invalidateQueries({ queryKey: ["deliberation", deliberation.id] });
      client.invalidateQueries({ queryKey: ["deliberations"] });
    },
  });

  if (synthese.isPending) return <Chargement />;
  if (synthese.isError)
    return (
      <MessageErreur
        message={messageErreur(synthese.error)}
        reessayer={() => synthese.refetch()}
      />
    );
  const s = synthese.data;
  const attente = s.enAttente.length + s.sansSituation.length;
  const resultats = (Object.keys(ETATS_DECISION) as EtatDecision[]).filter(
    (e) => (s.parResultat[e] ?? 0) > 0,
  );

  return (
    <>
      <View className="flex-row gap-2">
        <Chiffre valeur={s.inscrits} legende="Inscrits" />
        <Chiffre valeur={s.situations} legende="Situations" />
        <Chiffre
          valeur={s.decisionsJury}
          legende={s.decisionsJury > 1 ? "Décisions" : "Décision"}
        />
        <Chiffre
          valeur={s.relevements}
          legende={s.relevements > 1 ? "Relèvements" : "Relèvement"}
        />
      </View>

      {attente > 0 ? (
        <View className="gap-2 rounded-card bg-status-warning-soft p-4">
          <View className="flex-row items-center justify-between gap-2">
            <TitreCarte>Avant la clôture</TitreCarte>
            <Pastille libelle={`${attente} en attente`} ton="orange" />
          </View>
          <Typo style="corps" couleur="orange">
            Dossiers à délibérer sans décision : {noms(s.enAttente)}.
          </Typo>
          <Typo style="corps" couleur="orange">
            Inscrit sans situation : {noms(s.sansSituation)}.
          </Typo>
        </View>
      ) : null}

      <Carte>
        <TitreCarte>Résultat retenu</TitreCarte>
        {resultats.map((e) => (
          <View key={e} className="flex-row items-center justify-between">
            <BadgeDecision etat={e} />
            <Typo style="libelle" couleur="primaire">
              {s.parResultat[e]}
            </Typo>
          </View>
        ))}
        <Typo style="petit">
          Les propositions sans décision du jury valent décision.
        </Typo>
      </Carte>

      {cloture.isSuccess ? (
        <Alerte ton="info">Délibération validée et clôturée.</Alerte>
      ) : null}
      {cloture.isError ? (
        <MessageErreur message={messageErreur(cloture.error)} />
      ) : null}
      {peutValider && !cloture.isSuccess ? (
        <>
          <Bouton
            libelle="Valider et clôturer"
            disabled={!s.validable}
            onPress={() => setConfirmation(true)}
          />
          <Typo style="petit">
            Possible quand aucun dossier n’est en attente. Président du jury
            seulement.
          </Typo>
        </>
      ) : null}

      <Feuille
        visible={confirmation}
        titre={`Clôturer ${libelleDeliberation(deliberation)} ?`}
        onFermer={() => setConfirmation(false)}
      >
        <Typo style="corps">
          Les résultats retenus deviennent définitifs et les acquis sont
          enregistrés. Seule une réouverture autorisée par le président
          permettra de les modifier.
        </Typo>
        <Bouton
          libelle="Valider et clôturer"
          chargement={cloture.isPending}
          onPress={() => cloture.mutate()}
        />
        <Bouton
          libelle="Annuler"
          variante="secondaire"
          onPress={() => setConfirmation(false)}
        />
      </Feuille>
    </>
  );
}
