/** Proportions d'un logo d'école, de toutes formes depuis la décision 0052 de l'API. */

/** Proportion valide (finie, positive), sinon rien. */
export function proportion(
  largeur: number,
  hauteur: number,
): number | undefined {
  const p = largeur / hauteur;
  return Number.isFinite(p) && p > 0 ? p : undefined;
}

/**
 * Largeur sur hauteur d'un SVG : sa `viewBox`, sinon ses attributs `width` et `height`
 * (l'API exige l'un ou l'autre, décision 0052).
 */
export function proportionSvg(xml: string): number | undefined {
  const racine = /<svg\b[^>]*>/i.exec(xml)?.[0];
  if (!racine) return undefined;
  const viewBox = /\bviewBox\s*=\s*["']([^"']*)["']/i.exec(racine)?.[1];
  if (viewBox !== undefined) {
    const v = viewBox
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    return v.length === 4 ? proportion(v[2]!, v[3]!) : undefined;
  }
  const dimension = (nom: string) =>
    parseFloat(
      new RegExp(`\\b${nom}\\s*=\\s*["']([^"']*)["']`, "i").exec(racine)?.[1] ??
        "",
    );
  return proportion(dimension("width"), dimension("height"));
}

/**
 * Taille d'affichage d'un logo de hauteur `hauteur` : largeur selon sa proportion, trois fois la
 * hauteur au plus (un bandeau très large est alors moins haut) ; carré sans proportion connue.
 */
export function tailleLogo(
  hauteur: number,
  p: number | undefined,
): { width: number; height: number } {
  const r = p ?? 1;
  if (r > 3) return { width: 3 * hauteur, height: (3 * hauteur) / r };
  return { width: hauteur * r, height: hauteur };
}
