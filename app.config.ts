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
 * API : https://api.delibera.space (décision 0053 de l'API) dans les profils « preview » et
 * « production ». Android refuse le http par défaut : il n'est autorisé que pour un APK de test
 * interne (« preview ») qui viserait encore une API en http, jamais en production.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const fichier =
    process.env.GOOGLE_SERVICES_JSON ??
    (existsSync("./google-services.json") ? "./google-services.json" : undefined);
  const httpPermis = permettreHttp(process.env.EXPO_PUBLIC_PROFIL, process.env.EXPO_PUBLIC_API_URL);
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

/** Le http en clair : seulement pour un APK de test interne qui vise une API en http. */
export function permettreHttp(profil: string | undefined, apiUrl: string | undefined): boolean {
  return profil === "preview" && (apiUrl ?? "").startsWith("http://");
}
