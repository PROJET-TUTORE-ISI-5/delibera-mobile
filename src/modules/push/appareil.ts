import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

/**
 * Accès au service push d'Expo sur ce téléphone (décision 0051 de l'API). Les push exigent un
 * vrai téléphone, un projet EAS (`extra.eas.projectId`) et, sur Android, un build de
 * développement (pas Expo Go).
 */

export type Permission = "accordee" | "refusee" | "a-demander";

/** Notification reçue application ouverte : affichée en bannière, avec le son. */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function projectId(): string | undefined {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId ?? undefined;
}

/** Faux sur le web, sur un simulateur, ou sans projet EAS : l'interrupteur l'explique. */
export function pushDisponible(): boolean {
  return Platform.OS !== "web" && Device.isDevice && projectId() !== undefined;
}

function lirePermission(reponse: Notifications.NotificationPermissionsStatus): Permission {
  if (reponse.granted) return "accordee";
  return reponse.canAskAgain ? "a-demander" : "refusee";
}

export async function permission(): Promise<Permission> {
  return lirePermission(await Notifications.getPermissionsAsync());
}

/** Demande la permission du système ; un refus est respecté (rien n'est redemandé ensuite). */
export async function demanderPermission(): Promise<Permission> {
  const actuelle = await Notifications.getPermissionsAsync();
  if (actuelle.granted || !actuelle.canAskAgain) return lirePermission(actuelle);
  return lirePermission(await Notifications.requestPermissionsAsync());
}

/** Jeton Expo de ce téléphone, permission accordée ; null si les push y sont indisponibles. */
export async function jetonExpo(): Promise<string | null> {
  const id = projectId();
  if (!pushDisponible() || !id) return null;
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Délibéra",
      importance: AndroidImportance.HIGH,
    });
  }
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId: id });
  return data;
}

/** Nom lisible du téléphone, pour la personne. */
export function libelleAppareil(): string | null {
  return Device.deviceName ?? Device.modelName ?? null;
}
