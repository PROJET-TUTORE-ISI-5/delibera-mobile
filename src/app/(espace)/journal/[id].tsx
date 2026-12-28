import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import type { ReactNode } from "react";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import { TitreCarte } from "@/composants/seance";
import { Carte, Chargement, Ecran, MessageErreur, Pastille, Typo } from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { dateHeure, jourHeure } from "@/lib/format";
import { lireEntree } from "@/modules/audit/api";
import { auteur, lignesValeurs, objet, TONS_CATEGORIE } from "@/modules/audit/libelles";
import { useSession } from "@/modules/securite/session";

/** Ligne libellé / valeur de la carte de l'entrée (libellé sur 96 px, comme la maquette). */
function Propriete({ libelle, children }: { libelle: string; children: ReactNode }) {
  return (
    <View className="flex-row items-start gap-3 py-1.5">
      <View className="w-24 pt-0.5">
        <Typo style="petit">{libelle}</Typo>
      </View>
      <View className="flex-1">{children}</View>
    </View>
  );
}

/** Texte d'une valeur de la carte de l'entrée (14 px, couleur primaire). */
function Valeur({ children }: { children: ReactNode }) {
  return (
    <Typo style="corps" couleur="primaire" selectable>
      {children}
    </Typo>
  );
}

/**
 * CU11 – Détail d'une entrée (maquette « Détail d'une entrée ») : action, auteur, adresse IP, objet,
 * motif ; valeurs avant et après champ par champ ; historique de l'objet. Lecture seule.
 */
export default function EntreeJournal() {
  const t = useTranslations("espaces");
  const { id } = useLocalSearchParams<{ id: string }>();
  const { appeler } = useSession();
  const detail = useQuery({ queryKey: ["journal", Number(id)], queryFn: () => lireEntree(appeler, Number(id)) });
  const e = detail.data?.entree;
  const valeurs = detail.data ? lignesValeurs(detail.data.ancienneValeur, detail.data.nouvelleValeur) : [];
  const objetEntree = e ? objet(e) : null;

  return (
    <Ecran entete={{ titre: e?.libelleAction ?? t("entreeJournal"), sousTitre: e ? dateHeure(e.dateAction) : undefined }}>
      {detail.isPending ? <Chargement /> : null}
      {detail.isError ? <MessageErreur message={messageErreur(detail.error)} reessayer={() => detail.refetch()} /> : null}

      {detail.data && e ? (
        <>
          <Carte className="gap-0">
            <Propriete libelle={t("action")}>
              <Pastille libelle={e.libelleAction} ton={TONS_CATEGORIE[e.categorieAction]} />
            </Propriete>
            <Propriete libelle={t("auteur")}>
              <Valeur>{auteur(e)}</Valeur>
            </Propriete>
            {e.adresseIp ? (
              <Propriete libelle={t("adresseIp")}>
                <Valeur>{e.adresseIp}</Valeur>
              </Propriete>
            ) : null}
            {objetEntree ? (
              <Propriete libelle={t("objet")}>
                <Valeur>{objetEntree}</Valeur>
              </Propriete>
            ) : null}
            {e.resume ? (
              <Propriete libelle={t("resume")}>
                <Valeur>{e.resume}</Valeur>
              </Propriete>
            ) : null}
            {e.motif ? (
              <Propriete libelle={t("motif")}>
                <Valeur>{e.motif}</Valeur>
              </Propriete>
            ) : null}
          </Carte>

          {valeurs.length > 0 ? (
            <Carte>
              <TitreCarte>{t("valeurs")}</TitreCarte>
              <View className="gap-2">
                <View className="flex-row gap-2">
                  <View className="w-[72px]">
                    <Typo style="petit">{t("champ")}</Typo>
                  </View>
                  <Typo style="petit" className="flex-1">
                    {t("avant")}
                  </Typo>
                  <Typo style="petit" className="flex-1">
                    {t("apres")}
                  </Typo>
                </View>
                {valeurs.map((l) => (
                  <View
                    key={l.champ}
                    className="flex-row gap-2"
                    accessible
                    accessibilityLabel={t("avantApres", { champ: l.champ, avant: l.avant, apres: l.apres })}
                  >
                    <View className="w-[72px]">
                      <Typo style="petit" couleur="primaire">
                        {l.champ}
                      </Typo>
                    </View>
                    <Typo style="petit" className="flex-1">
                      {l.avant}
                    </Typo>
                    <Typo style="petit-fort" className="flex-1">
                      {l.apres}
                    </Typo>
                  </View>
                ))}
              </View>
            </Carte>
          ) : null}

          {detail.data.historique.length > 0 ? (
            <Carte className="gap-[14px]">
              <TitreCarte>{t("historiqueObjet")}</TitreCarte>
              {detail.data.historique.map((h) => (
                <View key={h.id} className="flex-row items-start gap-3">
                  <View className="mt-1 h-3 w-3 rounded-round border-2 border-brand-blue" />
                  <View className="flex-1 gap-0.5">
                    <Typo style="libelle" couleur="primaire">
                      {h.libelleAction}
                    </Typo>
                    <Typo style="petit">
                      {jourHeure(h.dateAction)} · {auteur(h)}
                    </Typo>
                  </View>
                </View>
              ))}
            </Carte>
          ) : null}
        </>
      ) : null}
    </Ecran>
  );
}
