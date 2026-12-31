import { existsSync } from "node:fs";

import type { ConfigContext, ExpoConfig } from "expo/config";

/**
 * Configuration dynamique, au-dessus d'app.json.
 *
 * Fichier Firebase d'Android (push FCM, décision 0051 de l'API) : jamais dans le dépôt, qui est
 * public.
 * - Sur EAS, la variable secrète de type fichier GOOGLE_SERVICES_JSON en donne le chemin.
 * - En local, `google-services.json` à la racine, ignoré par git.
 * - Sans l'un ni l'autre, l'application se construit, mais sans push sur Android.
 *
 * Profil EAS « preview » (APK de test interne) : il parle à une API de test servie en http, ce
 * qu'Android refuse par défaut. Le http n'est autorisé que dans ce profil, jamais en production.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const fichier =
    process.env.GOOGLE_SERVICES_JSON ??
    (existsSync("./google-services.json") ? "./google-services.json" : undefined);
  const httpPermis = process.env.EXPO_PUBLIC_PROFIL === "preview";
  return {
    ...(config as ExpoConfig),
    android: {
      ...config.android,
      ...(fichier ? { googleServicesFile: fichier } : {}),
    },
    plugins: [
      ...(config.plugins ?? []),
      ...(httpPermis
        ? [["expo-build-properties", { android: { usesCleartextTraffic: true } }] as [string, unknown]]
        : []),
    ],
  };
};
