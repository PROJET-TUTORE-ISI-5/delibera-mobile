import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState, type ReactNode } from "react";
import { Text, View } from "react-native";

import { TitreCarte } from "@/composants/seance";
import {
  Alerte,
  Bouton,
  Carte,
  Chargement,
  Ecran,
  MessageErreur,
  Pastille,
  Typo,
  ZoneTexte,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { dateNumerique } from "@/lib/format";
import { peutSurDeliberation } from "@/lib/permissions";
import {
  autoriserReouverture,
  demandeEnAttente,
  lireDeliberation,
  lireReclamations,
} from "@/modules/deliberation/api";
import { STATUTS_RECLAMATION } from "@/modules/deliberation/libelles";
import { useMoi, useSession } from "@/modules/securite/session";

/** Ligne libellé · valeur de la carte de la réclamation. */
function Champ({
  libelle,
  children,
}: {
  libelle: string;
  children: ReactNode;
}) {
  return (
    <View className="flex-row gap-3">
      <Typo style="petit" className="w-24">
        {libelle}
      </Typo>
      <View className="flex-1">{children}</View>
    </View>
  );
}

/**
 * CU14 – Réclamation (maquette « Réclamation · autoriser la réouverture ») : la réclamation, la
 * demande de réouverture du gestionnaire et, pour le président du jury, son autorisation motivée.
 */
export default function Reclamation() {
  const { reclamationId, deliberation: idDeliberation } = useLocalSearchParams<{
    reclamationId: string;
    deliberation: string;
  }>();
  const id = Number(reclamationId);
  const deliberationId = Number(idDeliberation);
  const { appeler } = useSession();
  const moi = useMoi();
  const client = useQueryClient();
  const [motif, setMotif] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);

  const deliberation = useQuery({
    queryKey: ["deliberation", deliberationId],
    queryFn: () => lireDeliberation(appeler, deliberationId),
  });
  const reclamations = useQuery({
    queryKey: ["deliberation", deliberationId, "reclamations"],
    queryFn: () => lireReclamations(appeler, deliberationId),
  });
  const r = reclamations.data?.find((x) => x.id === id);
  const d = deliberation.data;

  const autorisation = useMutation({
    mutationFn: () =>
      autoriserReouverture(appeler, deliberationId, id, motif.trim()),
    onSuccess: () => {
      setMotif("");
      client.invalidateQueries({ queryKey: ["deliberation", deliberationId] });
      client.invalidateQueries({ queryKey: ["deliberations"] });
    },
    onError: (e) => setErreur(messageErreur(e)),
  });

  const peutAutoriser =
    r !== undefined &&
    d?.statut === "CLOTUREE" &&
    demandeEnAttente(r) &&
    peutSurDeliberation(moi, "REOUVERTURE_AUTORISER", deliberationId);

  function autoriser() {
    if (!motif.trim()) {
      setErreur("Le motif de l’autorisation est obligatoire.");
      return;
    }
    setErreur(null);
    autorisation.mutate();
  }

  return (
    <Ecran
      entete={{
        titre: r?.numero ?? "Réclamation",
        sousTitre: r ? `${r.prenom} ${r.nom} · ${r.matricule}` : undefined,
      }}
    >
      {reclamations.isPending ? <Chargement /> : null}
      {reclamations.isError ? (
        <MessageErreur
          message={messageErreur(reclamations.error)}
          reessayer={() => reclamations.refetch()}
        />
      ) : null}
      {reclamations.data && !r ? (
        <MessageErreur message="Cette réclamation est introuvable." />
      ) : null}

      {r ? (
        <>
          <Carte>
            <Champ libelle="Statut">
              <Pastille
                libelle={STATUTS_RECLAMATION[r.statut].libelle}
                ton={STATUTS_RECLAMATION[r.statut].ton}
              />
            </Champ>
            <Champ libelle="Objet">
              <Typo style="corps" couleur="primaire">
                {r.objet}
              </Typo>
            </Champ>
            <Champ libelle="Déposée">
              <Typo style="corps" couleur="primaire">
                {dateNumerique(r.dateDepot)},{" "}
                {r.statut === "HORS_DELAI" ? "hors délai" : "dans le délai"}
              </Typo>
            </Champ>
            {r.enregistreePar ? (
              <Champ libelle="Enregistrée par">
                <Typo style="corps" couleur="primaire">
                  {r.enregistreePar}
                </Typo>
              </Champ>
            ) : null}
            {r.issue ? (
              <Champ libelle="Issue">
                <Typo style="corps" couleur="primaire">
                  {r.issue}
                </Typo>
              </Champ>
            ) : null}
          </Carte>

          {r.motifDemande ? (
            <View className="gap-2 rounded-card bg-status-warning-soft p-4">
              <TitreCarte>Demande de réouverture</TitreCarte>
              <Typo style="petit" couleur="orange">
                {r.demandeePar ?? "Le gestionnaire"} (gestionnaire)
                {r.dateDemande ? `, le ${dateNumerique(r.dateDemande)}` : ""}
              </Typo>
              <Typo style="corps" couleur="orange">
                « {r.motifDemande} »
              </Typo>
            </View>
          ) : null}

          {r.dateReouverture ? (
            <Alerte ton="info">
              Réouverture autorisée par{" "}
              {r.autoriseePar ?? "le président du jury"} le{" "}
              {dateNumerique(r.dateReouverture)}
              {r.motifReouverture ? ` : « ${r.motifReouverture} »` : ""}.
            </Alerte>
          ) : null}

          {peutAutoriser ? (
            <Carte>
              <TitreCarte>Autoriser la réouverture</TitreCarte>
              <Typo style="libelle">
                Motif de l’autorisation
                <Text className="text-destructive"> *</Text>
              </Typo>
              <ZoneTexte
                libelle="Motif de l’autorisation"
                value={motif}
                onChangeText={setMotif}
                erreur={erreur ?? undefined}
              />
              <Typo style="petit">
                La délibération passera « Rouverte » : le jury pourra statuer,
                relever ou recalculer. La nouvelle clôture effacera la
                publication et le délai de réclamation repartira.
              </Typo>
              <Bouton
                libelle="Autoriser la réouverture"
                chargement={autorisation.isPending}
                onPress={autoriser}
              />
            </Carte>
          ) : null}
        </>
      ) : null}
    </Ecran>
  );
}
