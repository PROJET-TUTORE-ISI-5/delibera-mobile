import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import {
  Alerte,
  Bouton,
  Carte,
  Champ,
  Chargement,
  Ecran,
  MessageErreur,
  OptionRadio,
  Typo,
  ZoneTexte,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { deposerReclamation, lireParcours } from "@/modules/portail/api";
import { useSessionEtudiant } from "@/modules/portail/session";

/**
 * Réclamation de l'étudiant sur une année publiée, dans le délai (décision 0048 de l'API) : elle
 * suit le circuit du guichet, et son suivi est dans l'onglet Réclamations.
 */
export default function NouvelleReclamationEtudiant() {
  const t = useTranslations("etudiant.reclamation");
  const { inscription } = useLocalSearchParams<{ inscription: string }>();
  const { appeler } = useSessionEtudiant();
  const client = useQueryClient();
  const parcours = useQuery({
    queryKey: ["etudiant", "parcours"],
    queryFn: () => lireParcours(appeler),
  });
  const annee = parcours.data?.find((a) => a.inscriptionAnnuelleId === Number(inscription));
  const [ec, setEc] = useState<number | null>(null);
  const [objet, setObjet] = useState("");
  const [motif, setMotif] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);

  const envoi = useMutation({
    mutationFn: () =>
      deposerReclamation(appeler, {
        situationId: annee!.resultat!.situationId,
        ...(ec !== null ? { resultatEcId: ec } : {}),
        objet: objet.trim(),
        motif: motif.trim(),
      }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["etudiant", "reclamations"] });
      setEc(null);
      setObjet("");
      setMotif("");
      router.replace("/etudiant/reclamations");
    },
    onError: (e) => setErreur(messageErreur(e)),
  });

  function deposer() {
    if (!objet.trim() || !motif.trim()) return setErreur(t("champsRequis"));
    setErreur(null);
    envoi.mutate();
  }

  return (
    <Ecran
      entete={{
        titre: t("titre"),
        sousTitre: annee ? `${annee.annee} · ${annee.niveau}` : undefined,
      }}
    >
      {parcours.isPending ? <Chargement /> : null}
      {parcours.isSuccess && !annee?.resultat?.reclamationPossible ? (
        <Alerte ton="avertissement">{t("impossible")}</Alerte>
      ) : null}
      {annee?.resultat?.reclamationPossible ? (
        <>
          <Typo style="corps">{t("description")}</Typo>
          <Carte className="gap-2">
            <Typo style="libelle">{t("ec")}</Typo>
            <OptionRadio
              libelle={t("toutLeResultat")}
              choisie={ec === null}
              onPress={() => setEc(null)}
            />
            {annee.resultat.ecs.map((x) => (
              <OptionRadio
                key={x.resultatEcId}
                libelle={`${x.code} · ${x.libelle}`}
                choisie={ec === x.resultatEcId}
                onPress={() => setEc(x.resultatEcId)}
              />
            ))}
          </Carte>
          <Champ libelle={t("objet")} value={objet} onChangeText={setObjet} maxLength={200} />
          <View className="gap-1.5">
            <Typo style="libelle">{t("motif")}</Typo>
            <ZoneTexte libelle={t("motif")} value={motif} onChangeText={setMotif} maxLength={2000} />
          </View>
          {erreur ? <MessageErreur message={erreur} /> : null}
          <Bouton libelle={t("deposer")} onPress={deposer} chargement={envoi.isPending} />
        </>
      ) : null}
    </Ecran>
  );
}
