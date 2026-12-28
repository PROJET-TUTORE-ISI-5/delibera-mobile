import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState, type ReactNode } from "react";
import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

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
  const t = useTranslations("seance");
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
      setErreur(t("motifAutorisationObligatoire"));
      return;
    }
    setErreur(null);
    autorisation.mutate();
  }

  return (
    <Ecran
      entete={{
        titre: r?.numero ?? t("reclamation"),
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
        <MessageErreur message={t("reclamationIntrouvable")} />
      ) : null}

      {r ? (
        <>
          <Carte>
            <Champ libelle={t("statut")}>
              <Pastille
                libelle={STATUTS_RECLAMATION[r.statut].libelle}
                ton={STATUTS_RECLAMATION[r.statut].ton}
              />
            </Champ>
            <Champ libelle={t("objet")}>
              <Typo style="corps" couleur="primaire">
                {r.objet}
              </Typo>
            </Champ>
            <Champ libelle={t("deposee")}>
              <Typo style="corps" couleur="primaire">
                {dateNumerique(r.dateDepot)},{" "}
                {r.statut === "HORS_DELAI" ? t("horsDelai") : t("dansDelai")}
              </Typo>
            </Champ>
            {r.enregistreePar ? (
              <Champ libelle={t("enregistree")}>
                <Typo style="corps" couleur="primaire">
                  {r.enregistreePar}
                </Typo>
              </Champ>
            ) : null}
            {r.issue ? (
              <Champ libelle={t("issue")}>
                <Typo style="corps" couleur="primaire">
                  {r.issue}
                </Typo>
              </Champ>
            ) : null}
          </Carte>

          {r.motifDemande ? (
            <View className="gap-2 rounded-card bg-status-warning-soft p-4">
              <TitreCarte>{t("demandeReouverture")}</TitreCarte>
              <Typo style="petit" couleur="orange">
                {r.demandeePar ? t("demandeePar", { nom: r.demandeePar }) : t("gestionnaire")}
                {r.dateDemande ? t("le", { dateNumerique: dateNumerique(r.dateDemande) }) : ""}
              </Typo>
              <Typo style="corps" couleur="orange">
                {t("citation", { texte: r.motifDemande ?? "" })}
              </Typo>
            </View>
          ) : null}

          {r.dateReouverture ? (
            <Alerte ton="info">
              {t("reouvertureAutoriseePar", {
                nom: r.autoriseePar ?? t("presidentJury"),
                date: dateNumerique(r.dateReouverture),
                motif: r.motifReouverture || "aucun",
              })}
            </Alerte>
          ) : null}

          {peutAutoriser ? (
            <Carte>
              <TitreCarte>{t("autoriserReouverture")}</TitreCarte>
              <Typo style="libelle">
                {t("motifAutorisation")}
                <Text className="text-destructive"> *</Text>
              </Typo>
              <ZoneTexte
                libelle={t("motifAutorisation")}
                value={motif}
                onChangeText={setMotif}
                erreur={erreur ?? undefined}
              />
              <Typo style="petit">
                {t("passeraRouverte")}
              </Typo>
              <Bouton
                libelle={t("autoriserReouverture")}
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
