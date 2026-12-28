import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Pressable, View } from "react-native";
import { useTranslations } from "use-intl";

import {
  Alerte,
  Carte,
  Chargement,
  MessageErreur,
  Typo,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { lireUtilisation } from "@/modules/plateforme/api";
import { moisCourt, moisLong } from "@/modules/plateforme/libelles";
import { useSession } from "@/modules/securite/session";

const HAUTEUR_GRAPHIQUE = 80;

function Chiffre({
  valeur,
  libelle,
  alerte,
  onPress,
}: {
  valeur: number;
  libelle: string;
  alerte?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={`${libelle} : ${valeur}`}
      disabled={!onPress}
      onPress={onPress}
      className="min-w-[45%] flex-1 gap-0.5 rounded-card border border-border bg-bg-surface p-2.5 active:bg-bg-inset"
    >
      <Typo style="chiffre" couleur={alerte ? "rouge" : "primaire"}>
        {valeur.toLocaleString("fr-FR")}
      </Typo>
      <Typo style="petit">{libelle}</Typo>
    </Pressable>
  );
}

/**
 * Console de la plateforme (maquette « Console · tableau de bord », ECOLE_GERER) : écoles par
 * statut, comptes, délibérations en cours, connexions réussies des six derniers mois. Des volumes
 * seulement : aucune donnée académique (BNF13).
 */
export function ConsolePlateforme() {
  const tx = useTranslations("espaces");
  const { appeler } = useSession();
  const utilisation = useQuery({
    queryKey: ["plateforme", "utilisation"],
    queryFn: () => lireUtilisation(appeler),
  });
  const u = utilisation.data;
  if (utilisation.isPending) return <Chargement />;
  if (utilisation.isError || !u)
    return (
      <MessageErreur
        message={messageErreur(utilisation.error)}
        reessayer={() => utilisation.refetch()}
      />
    );

  const actives = u.ecolesParStatut.ACTIVE ?? 0;
  const suspendues = u.ecolesParStatut.SUSPENDUE ?? 0;
  const comptes = u.ecoles.reduce((n, e) => n + e.comptes.total, 0);
  const enCours = u.ecoles.reduce((n, e) => n + e.deliberationsEnCours, 0);
  const parMois = u.mois.map((m, i) => ({
    mois: m,
    n: u.ecoles.reduce((t, e) => t + (e.connexionsParMois[i] ?? 0), 0),
  }));
  const max = Math.max(1, ...parMois.map((p) => p.n));
  const dernier = parMois[parMois.length - 1];

  return (
    <>
      <Typo style="petit">
        Délibéra · {actives + suspendues} école
        {actives + suspendues > 1 ? "s" : ""} cliente
        {actives + suspendues > 1 ? "s" : ""}
      </Typo>
      <Alerte ton="neutre">
        {tx("aucuneDonneeAcademiqueConsole")}
      </Alerte>
      <View className="flex-row flex-wrap gap-2">
        <Chiffre
          valeur={actives}
          libelle={actives > 1 ? tx("ecolesActives") : tx("ecoleActive")}
          onPress={() => router.push("/ecoles")}
        />
        <Chiffre
          valeur={suspendues}
          libelle={suspendues > 1 ? tx("ecolesSuspendues") : tx("ecoleSuspendue")}
          alerte={suspendues > 0}
          onPress={() => router.push("/ecoles")}
        />
        <Chiffre valeur={comptes} libelle={tx("comptes")} />
        <Chiffre
          valeur={enCours}
          libelle={
            enCours > 1 ? tx("deliberationsCours") : tx("deliberationCours")
          }
        />
      </View>
      <Carte>
        <Typo style="intertitre" accessibilityRole="header">
          Connexions réussies · {parMois.length} mois
        </Typo>
        <View
          className="flex-row items-end justify-between gap-2"
          accessible
          accessibilityLabel={parMois
            .map((p) => `${moisLong(p.mois)} : ${p.n}`)
            .join(", ")}
        >
          {parMois.map((p, i) => {
            const courant = i === parMois.length - 1;
            return (
              <View key={p.mois} className="flex-1 items-center gap-1">
                <View
                  style={{ height: HAUTEUR_GRAPHIQUE }}
                  className="w-7 justify-end"
                >
                  <View
                    style={{
                      height: Math.max(
                        4,
                        Math.round((p.n / max) * HAUTEUR_GRAPHIQUE),
                      ),
                    }}
                    className={
                      courant
                        ? "rounded-[6px] bg-brand-blue"
                        : "rounded-[6px] border border-brand-blue bg-brand-blue-soft"
                    }
                  />
                </View>
                <Typo style="petit">{moisCourt(p.mois)}</Typo>
              </View>
            );
          })}
        </View>
        {dernier ? (
          <Typo style="petit">
            {moisLong(dernier.mois)} : {dernier.n.toLocaleString("fr-FR")}{" "}
            connexion{dernier.n > 1 ? "s" : ""} (mois en cours)
          </Typo>
        ) : null}
      </Carte>
    </>
  );
}
