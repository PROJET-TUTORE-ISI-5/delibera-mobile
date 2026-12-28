import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Pressable, View } from "react-native";
import { useTranslations } from "use-intl";

import {
  Bouton,
  Chargement,
  Ecran,
  EtatVide,
  MessageErreur,
  Typo,
  classes,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import {
  cheminNotification,
  dateRelative,
  lireNotifications,
  marquerLue,
  marquerToutesLues,
} from "@/modules/notifications/api";
import type { NotificationVue } from "@/modules/notifications/types";
import { useSession } from "@/modules/securite/session";

/**
 * Notifications (cloche de l'accueil, décision 0039 de l'API) : les plus récentes d'abord,
 * conservées 15 jours. Toucher une notification la marque lue et ouvre la délibération.
 */
export default function Notifications() {
  const t = useTranslations("espaces");
  const tc = useTranslations("ui");
  const { appeler } = useSession();
  const client = useQueryClient();
  const notifications = useQuery({
    queryKey: ["notifications"],
    queryFn: () => lireNotifications(appeler),
  });
  const rafraichir = () =>
    client.invalidateQueries({ queryKey: ["notifications"] });
  const lue = useMutation({
    mutationFn: (id: number) => marquerLue(appeler, id),
    onSettled: rafraichir,
  });
  const toutes = useMutation({
    mutationFn: () => marquerToutesLues(appeler),
    onSettled: rafraichir,
  });

  const nonLues = (notifications.data ?? []).filter((n) => !n.lue).length;

  function ouvrir(n: NotificationVue) {
    if (!n.lue) lue.mutate(n.id);
    const chemin = cheminNotification(n);
    if (chemin) router.push(chemin);
  }

  return (
    <Ecran
      entete={{ titre: tc("onglets.notifications"), sousTitre: t("conservees15Jours") }}
    >
      {notifications.isPending ? <Chargement /> : null}
      {notifications.isError ? (
        <MessageErreur
          message={messageErreur(notifications.error)}
          reessayer={() => notifications.refetch()}
        />
      ) : null}
      {nonLues > 0 ? (
        <Bouton
          libelle={t("toutMarquerCommeLu")}
          variante="secondaire"
          chargement={toutes.isPending}
          onPress={() => toutes.mutate()}
        />
      ) : null}
      {notifications.data?.length === 0 ? (
        <EtatVide
          titre={t("aucuneNotification")}
          description={t("vousSerezPrevenuIci")}
        />
      ) : null}
      {notifications.data?.map((n) => (
        <Pressable
          key={n.id}
          accessibilityRole="button"
          accessibilityLabel={`${n.titre}${n.lue ? "" : ", non lue"}. ${n.message}`}
          onPress={() => ouvrir(n)}
          className={classes(
            "flex-row gap-3 rounded-row border px-4 py-3.5 active:bg-bg-inset",
            n.lue
              ? "border-border bg-bg-surface"
              : "border-brand-blue bg-bg-surface",
          )}
        >
          <View
            className={classes(
              "mt-1.5 h-2 w-2 rounded-round",
              n.lue ? "bg-transparent" : "bg-brand-blue",
            )}
          />
          <View className="flex-1 gap-1">
            <View className="flex-row items-baseline justify-between gap-2">
              <Typo
                style={n.lue ? "corps" : "libelle"}
                couleur="primaire"
                numberOfLines={1}
                className="flex-1"
              >
                {n.titre}
              </Typo>
              <Typo style="petit">{dateRelative(n.creeLe)}</Typo>
            </View>
            <Typo style="petit">{n.message}</Typo>
          </View>
        </Pressable>
      ))}
    </Ecran>
  );
}
