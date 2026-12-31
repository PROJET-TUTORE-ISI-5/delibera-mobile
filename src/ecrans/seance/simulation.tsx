import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import { TitreCarte } from "@/composants/seance";
import {
  Bouton,
  Carte,
  Champ,
  Feuille,
  MessageErreur,
  Typo,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { lireSimulation, simulerSeuils } from "@/modules/deliberation/api";
import { ETATS_DECISION } from "@/modules/deliberation/libelles";
import type {
  EtatDecision,
  SeuilSimule,
  SyntheseDeliberation,
} from "@/modules/deliberation/types";
import { useSession } from "@/modules/securite/session";

/** Part d'un résultat, en pour cent d'un effectif (0 sans effectif). */
export function taux(nombre: number | undefined, effectif: number): number {
  return effectif > 0 ? ((nombre ?? 0) * 100) / effectif : 0;
}

const ETATS = Object.keys(ETATS_DECISION) as EtatDecision[];

/**
 * Comparaison avec la délibération clôturée N-1 du même niveau (décision 0047 de l'API) : part
 * de chaque résultat, cette année et l'an dernier, et l'écart en points.
 */
export function CarteComparaison({
  synthese: s,
}: {
  synthese: SyntheseDeliberation;
}) {
  const t = useTranslations("seance.comparaison");
  const n1 = s.anneePrecedente;
  if (!n1) return null;
  const etats = ETATS.filter(
    (e) => (s.parResultat[e] ?? 0) > 0 || (n1.parResultat[e] ?? 0) > 0,
  );
  return (
    <Carte>
      <TitreCarte>{t("titre", { annee: n1.anneeCode })}</TitreCarte>
      {etats.map((e) => {
        const maintenant = Math.round(taux(s.parResultat[e], s.situations));
        const avant = Math.round(taux(n1.parResultat[e], n1.situations));
        const ecart = maintenant - avant;
        return (
          <View key={e} className="flex-row items-center justify-between gap-2">
            <Typo style="corps" className="flex-1">
              {ETATS_DECISION[e].libelle}
            </Typo>
            <Typo style="libelle" couleur="primaire">
              {t("ligne", {
                maintenant,
                avant,
                ecart: ecart > 0 ? `+${ecart}` : String(ecart),
              })}
            </Typo>
          </View>
        );
      })}
      <Typo style="petit">
        {t("effectifs", { maintenant: s.situations, avant: n1.situations })}
      </Typo>
    </Carte>
  );
}

const nombre = (texte: string): number | null => {
  const n = Number(texte.trim().replace(",", "."));
  return texte.trim() === "" || !Number.isFinite(n) ? null : n;
};

/**
 * « Simuler des seuils » (décision 0047 de l'API) : le jury change les seuils de la règle figée
 * et voit les propositions qui changeraient. Rien n'est enregistré.
 */
export function SimulationSeuils({
  deliberationId,
}: {
  deliberationId: number;
}) {
  const t = useTranslations("seance.simulation");
  const { appeler } = useSession();
  const [visible, setVisible] = useState(false);
  const [saisies, setSaisies] = useState<
    Record<number, { valeur: string; seuilLimite: string }>
  >({});
  const [erreur, setErreur] = useState<string>();
  const actuelle = useQuery({
    queryKey: ["deliberation", deliberationId, "simulation"],
    queryFn: async () => {
      const s = await lireSimulation(appeler, deliberationId);
      setSaisies(
        Object.fromEntries(
          s.regles.flatMap((r) =>
            r.conditions.map((c) => [
              c.id,
              {
                valeur: String(c.valeur),
                seuilLimite: c.seuilLimite?.toString() ?? "",
              },
            ]),
          ),
        ),
      );
      return s;
    },
    enabled: visible,
    retry: false,
  });
  const simulation = useMutation({
    mutationFn: (seuils: SeuilSimule[]) =>
      simulerSeuils(appeler, deliberationId, seuils),
  });

  function simuler() {
    const conditions = actuelle.data?.regles.flatMap((r) => r.conditions) ?? [];
    const seuils: SeuilSimule[] = [];
    for (const c of conditions) {
      const s = saisies[c.id];
      if (!s) continue;
      const valeur = nombre(s.valeur);
      const seuilLimite = nombre(s.seuilLimite);
      if (
        valeur === null ||
        (s.seuilLimite.trim() !== "" && seuilLimite === null)
      ) {
        setErreur(t("nombreAttendu"));
        return;
      }
      if (valeur !== c.valeur || seuilLimite !== c.seuilLimite) {
        seuils.push({ conditionId: c.id, valeur, seuilLimite });
      }
    }
    if (seuils.length === 0) {
      setErreur(t("aucunChangement"));
      return;
    }
    setErreur(undefined);
    simulation.mutate(seuils);
  }

  const r = simulation.data;
  const etats = r
    ? ETATS.filter((e) => (r.avant[e] ?? 0) > 0 || (r.apres[e] ?? 0) > 0)
    : [];

  return (
    <>
      <Bouton
        libelle={t("ouvrir")}
        variante="secondaire"
        onPress={() => {
          simulation.reset();
          setErreur(undefined);
          setVisible(true);
        }}
      />
      <Feuille
        visible={visible}
        titre={t("titre")}
        onFermer={() => setVisible(false)}
      >
        <Typo style="corps">{t("description")}</Typo>
        {actuelle.isError ? (
          <MessageErreur message={messageErreur(actuelle.error)} />
        ) : null}
        {actuelle.data?.regles.map((regle) => (
          <View key={regle.code} className="gap-2">
            <Typo style="libelle" couleur="primaire">
              {t("regle", { code: regle.code, version: regle.version })}
            </Typo>
            {regle.conditions.map((c) => (
              <View key={c.id} className="gap-2">
                <Typo style="petit">
                  {c.variable}
                  {c.cible ? ` ${c.cible}` : ""} {c.operateur}
                </Typo>
                <View className="flex-row gap-2">
                  <View className="flex-1">
                    <Champ
                      libelle={t("valeur")}
                      keyboardType="decimal-pad"
                      value={saisies[c.id]?.valeur ?? ""}
                      onChangeText={(v) =>
                        setSaisies((s) => ({
                          ...s,
                          [c.id]: { ...s[c.id]!, valeur: v },
                        }))
                      }
                    />
                  </View>
                  {c.derogeable ? (
                    <View className="flex-1">
                      <Champ
                        libelle={t("seuilLimite")}
                        keyboardType="decimal-pad"
                        value={saisies[c.id]?.seuilLimite ?? ""}
                        onChangeText={(v) =>
                          setSaisies((s) => ({
                            ...s,
                            [c.id]: { ...s[c.id]!, seuilLimite: v },
                          }))
                        }
                      />
                    </View>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        ))}
        {erreur ? <MessageErreur message={erreur} /> : null}
        {simulation.isError ? (
          <MessageErreur message={messageErreur(simulation.error)} />
        ) : null}
        {r ? (
          <View className="gap-1.5">
            <Typo style="libelle" couleur="primaire">
              {t("effet")}
            </Typo>
            {etats.map((e) => (
              <View key={e} className="flex-row items-center justify-between">
                <Typo style="corps">{ETATS_DECISION[e].libelle}</Typo>
                <Typo style="libelle" couleur="primaire">
                  {t("avantApres", {
                    avant: r.avant[e] ?? 0,
                    apres: r.apres[e] ?? 0,
                  })}
                </Typo>
              </View>
            ))}
            {r.changements.length === 0 ? (
              <Typo style="petit">{t("aucunEtudiant")}</Typo>
            ) : (
              r.changements.map((c) => (
                <Typo key={c.situationId} style="petit">
                  {t("changement", {
                    nom: `${c.prenom} ${c.nom}`,
                    avant: ETATS_DECISION[c.avant].libelle,
                    apres: ETATS_DECISION[c.apres].libelle,
                  })}
                </Typo>
              ))
            )}
            <Typo style="petit">{t("rienEnregistre")}</Typo>
          </View>
        ) : null}
        <Bouton
          libelle={t("simuler")}
          chargement={simulation.isPending}
          disabled={!actuelle.data}
          onPress={simuler}
        />
        <Bouton
          libelle={t("fermer")}
          variante="secondaire"
          onPress={() => setVisible(false)}
        />
      </Feuille>
    </>
  );
}
