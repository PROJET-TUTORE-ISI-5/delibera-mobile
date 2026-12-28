import { traduire } from "./traducteur";

/**
 * Table de libellés traduits : chaque entrée reçoit un `libelle` lu au catalogue
 * (`espace.CLE`) au moment où on le lit, donc dans la langue courante (fiche 0019 du site). Les
 * écrans gardent `TABLE[cle].libelle` ; le français du catalogue fait référence.
 */
export function avecLibelles<K extends string, V extends object>(
  espace: string,
  table: Record<K, V>,
): Record<K, V & { readonly libelle: string }> {
  return Object.fromEntries(
    (Object.entries(table) as [K, V][]).map(([cle, valeur]) => [
      cle,
      Object.defineProperty({ ...valeur }, "libelle", {
        enumerable: true,
        get: () => traduire(`${espace}.${cle}`),
      }),
    ]),
  ) as Record<K, V & { readonly libelle: string }>;
}
