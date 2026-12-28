import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { useTranslations } from "use-intl";

import { BadgeDecision } from "@/composants/badge-decision";
import { TitreCarte } from "@/composants/seance";
import {
  Alerte,
  Bouton,
  Carte,
  Chargement,
  Ecran,
  MessageErreur,
  OptionCase,
  OptionRadio,
  Typo,
  ZoneTexte,
} from "@/composants/ui";
import { CODES_CLIENT, ErreurApi, messageErreur } from "@/lib/api/probleme";
import { peutSurDeliberation } from "@/lib/permissions";
import { lireDeliberation, lireDossier, statuer } from "@/modules/deliberation/api";
import { credits } from "@/lib/format";
import { controlerDecision, type ErreursDecision } from "@/modules/deliberation/decision";
import { ETATS_DECISION } from "@/modules/deliberation/libelles";
import type { DonneesDecision, EtatChoisi } from "@/modules/deliberation/types";
import { useMoi, useSession } from "@/modules/securite/session";

/** Les trois états que le jury peut choisir ; libellé de l'état, description de la maquette (`seance.choix`). */
const CHOIX: EtatChoisi[] = ["ADMIS", "SOUS_CONDITION", "AJOURNE"];

/** Délai avant de renvoyer seule une décision gardée après une perte de connexion. */
export const DELAI_RENVOI = 10;

/**
 * CU06 – Décision du jury (maquette « Décision du jury ») : aucune présélection, UE exigées pour
 * « Sous condition », motif obligatoire (journalisé). Sur un 409, le dossier est rechargé et le
 * motif saisi est conservé. Si le serveur est injoignable (maquette « Décision · connexion
 * perdue »), la décision est gardée en mémoire et renvoyée seule après DELAI_RENVOI secondes.
 */
export default function DecisionJury() {
  const t = useTranslations("seance");
  const { situationId } = useLocalSearchParams<{ situationId: string }>();
  const id = Number(situationId);
  const { appeler } = useSession();
  const moi = useMoi();
  const client = useQueryClient();

  const dossier = useQuery({ queryKey: ["dossier", id], queryFn: () => lireDossier(appeler, id) });
  const d = dossier.data;
  const s = d?.situation;
  const deliberation = useQuery({
    queryKey: ["deliberation", d?.deliberationId],
    queryFn: () => lireDeliberation(appeler, d!.deliberationId),
    enabled: d !== undefined,
  });
  const ouverte = deliberation.data ? ["EN_SEANCE", "ROUVERTE"].includes(deliberation.data.statut) : false;

  const [etat, setEtat] = useState<EtatChoisi | null>(null);
  const [motif, setMotif] = useState("");
  const [ues, setUes] = useState<number[]>([]);
  const [erreurs, setErreurs] = useState<ErreursDecision>({});
  const [message, setMessage] = useState<string | null>(null);
  const [conflit, setConflit] = useState(false);
  /** Décision gardée après une perte de connexion, et secondes avant le renvoi. */
  const [enAttente, setEnAttente] = useState<DonneesDecision | null>(null);
  const [reste, setReste] = useState(DELAI_RENVOI);

  const envoi = useMutation({
    mutationFn: (donnees: DonneesDecision) => {
      if (!s) throw new Error(t("dossierAbsent"));
      return statuer(appeler, s.propositionId, donnees);
    },
    onMutate: () => setReste(DELAI_RENVOI),
    onSuccess: () => {
      setEnAttente(null);
      client.invalidateQueries({ queryKey: ["dossier", id] });
      if (d) client.invalidateQueries({ queryKey: ["deliberation", d.deliberationId] });
      router.back();
    },
    onError: (erreur, donnees) => {
      if (erreur instanceof ErreurApi && erreur.code === CODES_CLIENT.API_INJOIGNABLE) {
        setEnAttente(donnees);
        setMessage(null);
        return;
      }
      setEnAttente(null);
      if (erreur instanceof ErreurApi && erreur.code === "MODIFICATION_CONCURRENTE") {
        setConflit(true);
        dossier.refetch();
      }
      const parChamp = erreur instanceof ErreurApi ? erreur.erreursParChamp : {};
      setErreurs(parChamp);
      setMessage(Object.keys(parChamp).length > 0 ? null : messageErreur(erreur));
    },
  });

  // Compte à rebours du renvoi : à zéro, la décision gardée repart seule.
  const attente = enAttente !== null && !envoi.isPending;
  const renvoyer = envoi.mutate;
  useEffect(() => {
    if (!attente || !enAttente) return;
    if (reste <= 0) {
      renvoyer(enAttente);
      return;
    }
    const minuterie = setTimeout(() => setReste((r) => r - 1), 1000);
    return () => clearTimeout(minuterie);
  }, [attente, reste, enAttente, renvoyer]);

  function enregistrer() {
    const controle = controlerDecision({ etat, motif, uesExigees: ues });
    setErreurs(controle);
    setMessage(null);
    if (!s || !etat || Object.keys(controle).length > 0) return;
    envoi.mutate({
      etat,
      motif: motif.trim(),
      maquetteUeIds: etat === "SOUS_CONDITION" ? ues : [],
      verrou: s.verrou,
    });
  }

  const peutStatuer = d ? ouverte && d.enVigueur && peutSurDeliberation(moi, "DOSSIER_STATUER", d.deliberationId) : false;
  // UE non validées, les prioritaires (A7) en premier avec leur rang.
  const rangs = new Map(d?.uesPrioritaires.map((u) => [u.maquetteUeId, u.rang]) ?? []);
  const uesTriees = (d?.ues ?? [])
    .filter((u) => !u.valide)
    .sort((a, b) => (rangs.get(a.maquetteUeId) ?? Infinity) - (rangs.get(b.maquetteUeId) ?? Infinity));

  return (
    <Ecran
      entete={{ titre: t("decisionJury"), sousTitre: s ? `${s.prenom} ${s.nom} · ${s.matricule}` : undefined }}
    >
      {dossier.isPending ? <Chargement /> : null}
      {dossier.isError ? <MessageErreur message={messageErreur(dossier.error)} reessayer={() => dossier.refetch()} /> : null}
      {conflit ? (
        <Alerte ton="avertissement">
          {t("conflitDecision")}
        </Alerte>
      ) : null}
      {d && deliberation.data && !peutStatuer ? (
        <Alerte ton="info">
          {!ouverte ? t("seanceOuverteDossierLecture") : t("vousPouvezStatuerDossier")}
        </Alerte>
      ) : null}

      {enAttente ? (
        <>
          <Alerte ton="avertissement">
            {envoi.isPending
              ? t("connexionPerdueNouvelEnvoi")
              : t("connexionPerdueVotreDecision", { reste })}
          </Alerte>
          <View className="flex-row items-center gap-4">
            <Bouton libelle={t("reessayerMaintenant")} variante="secondaire" onPress={() => envoi.mutate(enAttente)} />
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setEnAttente(null)}>
              <Typo style="libelle" couleur="lien">
                {t("modifierSaisie")}
              </Typo>
            </Pressable>
          </View>
        </>
      ) : null}

      {s && peutStatuer ? (
        <View
          className={enAttente ? "gap-[14px] opacity-50" : "gap-[14px]"}
          pointerEvents={enAttente ? "none" : "auto"}
          accessibilityElementsHidden={enAttente !== null}
          importantForAccessibility={enAttente ? "no-hide-descendants" : "auto"}
        >
          <View className="flex-row items-center justify-between rounded-row border border-border bg-bg-surface px-3.5 py-2.5">
            <Typo style="corps">{t("proposition")}</Typo>
            <BadgeDecision etat={s.etatPropose} />
          </View>

          <Carte>
            <TitreCarte obligatoire>{t("etatDecide")}</TitreCarte>
            <Typo style="petit">
              {t("aucunEtatPreselectionne")}
            </Typo>
            <View accessibilityRole="radiogroup" className="gap-2.5">
              {CHOIX.map((c) => (
                <OptionRadio
                  key={c}
                  libelle={ETATS_DECISION[c].libelle}
                  description={t(`choix.${c}`)}
                  choisie={etat === c}
                  onPress={() => {
                    setEtat(c);
                    if (c !== "SOUS_CONDITION") setUes([]);
                  }}
                />
              ))}
            </View>
            {erreurs.etat ? (
              <Typo style="petit" couleur="erreur">
                {erreurs.etat}
              </Typo>
            ) : null}
          </Carte>

          {etat === "SOUS_CONDITION" ? (
            <Carte>
              <TitreCarte obligatoire>{t("ueExigees")}</TitreCarte>
              <Typo style="petit">{t("moinsUeSousCondition")}</Typo>
              {uesTriees.map((u) => {
                const rang = rangs.get(u.maquetteUeId);
                const id = u.maquetteUeId;
                return (
                  <OptionCase
                    key={id}
                    libelle={`${u.code} ${u.libelle}`}
                    description={rang ? t("prioritaireRang", { rang }) : credits(u.credits)}
                    choisie={ues.includes(id)}
                    onPress={() => setUes((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]))}
                  />
                );
              })}
              {erreurs.uesExigees ? (
                <Typo style="petit" couleur="erreur">
                  {erreurs.uesExigees}
                </Typo>
              ) : null}
            </Carte>
          ) : null}

          <Carte>
            <TitreCarte obligatoire>{t("motif")}</TitreCarte>
            <ZoneTexte libelle={t("motif")} value={motif} onChangeText={setMotif} erreur={erreurs.motif} />
            <Typo style="petit">{t("motifEnregistreJournalAudit")}</Typo>
          </Carte>

          {message ? <MessageErreur message={message} /> : null}
        </View>
      ) : null}
      {s && peutStatuer ? (
        <>
          <Bouton
            libelle={enAttente ? t("envoiAttente") : t("enregistrerDecision")}
            onPress={enregistrer}
            chargement={envoi.isPending && !enAttente}
            disabled={enAttente !== null}
          />
          {enAttente ? null : <Bouton libelle={t("annuler")} variante="secondaire" onPress={() => router.back()} />}
        </>
      ) : null}
    </Ecran>
  );
}
