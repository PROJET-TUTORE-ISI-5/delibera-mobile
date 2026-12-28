/**
 * Configuration commune des tests : téléphone en français, la langue de référence des tests
 * d'écran (un test de l'anglais choisit la langue lui-même).
 */
jest.mock("expo-localization", () => ({
  getLocales: () => [{ languageCode: "fr", languageTag: "fr-FR" }],
}));
