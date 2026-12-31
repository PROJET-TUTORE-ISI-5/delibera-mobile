import { existsSync } from "node:fs";

import type { ConfigContext, ExpoConfig } from "expo/config";

/**
 * Configuration dynamique, au-dessus d'app.json : seulement le fichier Firebase d'Android (push
 * FCM, décision 0051 de l'API). Il n'est jamais dans le dépôt, qui est public :
 * - sur EAS, la variable secrète de type fichier GOOGLE_SERVICES_JSON en donne le chemin ;
 * - en local, `google-services.json` à la racine, ignoré par git.
 * Sans l'un ni l'autre, l'application se construit, mais sans push sur Android.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const fichier =
    process.env.GOOGLE_SERVICES_JSON ??
    (existsSync("./google-services.json") ? "./google-services.json" : undefined);
  return {
    ...(config as ExpoConfig),
    android: {
      ...config.android,
      ...(fichier ? { googleServicesFile: fichier } : {}),
    },
  };
};
