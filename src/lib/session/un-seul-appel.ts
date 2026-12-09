/**
 * Partage une même promesse entre les appels simultanés : tant qu'un renouvellement de session est
 * en cours, les autres attendent son résultat au lieu d'en lancer un second. Sans cela, deux appels
 * présenteraient le même jeton de renouvellement et l'API répondrait RENOUVELLEMENT_CONCURRENT
 * (décision 0008 de delibera-core-api, point 6).
 */
export function unSeulAppel<T>(fonction: () => Promise<T>): () => Promise<T> {
  let enCours: Promise<T> | null = null;
  return () => {
    if (!enCours) {
      enCours = fonction().finally(() => {
        enCours = null;
      });
    }
    return enCours;
  };
}
