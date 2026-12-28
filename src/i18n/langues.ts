/** Langues de l'interface (même choix que le site, fiche 0019 de delibera-frontoffice). */
export const LANGUES = ["fr", "en"] as const;
export type Langue = (typeof LANGUES)[number];

export const LANGUE_PAR_DEFAUT: Langue = "fr";

export function estLangue(valeur: unknown): valeur is Langue {
  return typeof valeur === "string" && (LANGUES as readonly string[]).includes(valeur);
}

/** Nom de chaque langue dans sa propre langue : le sélecteur ne se traduit pas. */
export const NOMS_LANGUES: Record<Langue, string> = { fr: "Français", en: "English" };
