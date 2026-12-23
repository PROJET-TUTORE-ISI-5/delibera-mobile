/**
 * Configuration lue dans les variables EXPO_PUBLIC_* (modèle : .env.example). Elles sont intégrées
 * au paquet de l'application : jamais de secret ici.
 */

function sansBarreFinale(valeur: string): string {
  return valeur.replace(/\/+$/, "");
}

/**
 * Le mode fictif n'est permis qu'en développement ou dans le build de démonstration ; il faut en
 * plus le demander (EXPO_PUBLIC_MODE_FICTIF=true).
 */
export function modeFictifPermis(dev: boolean, profil: string | undefined, demande: string | undefined): boolean {
  return (dev || profil === "demo") && demande === "true";
}

export const config = {
  /** Adresse de delibera-core-api, sans /api/v1. */
  apiUrl: sansBarreFinale(process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8080"),
  /**
   * Connexion et journal d'audit fictifs, sans API : en développement, ou dans le build de
   * démonstration (profil EAS « demo », EXPO_PUBLIC_PROFIL=demo). Jamais dans un build de
   * production, quelle que soit la variable (AGENT.md, section 5).
   */
  modeFictif: modeFictifPermis(__DEV__, process.env.EXPO_PUBLIC_PROFIL, process.env.EXPO_PUBLIC_MODE_FICTIF),
  /** Délai maximal d'un appel à l'API, en millisecondes. */
  delaiApi: 30_000,
} as const;
