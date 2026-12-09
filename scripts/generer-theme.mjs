/**
 * Génère le thème de l'application à partir des jetons du design system Délibéra UI.
 *
 *   pnpm theme            relit tokens/tokens.json
 *   pnpm theme --sync     recopie d'abord ../delibera-ui/tokens/tokens.json
 *
 * Écrit :
 *   - src/global.css         variables CSS (clair, puis sombre) lues par NativeWind ;
 *   - src/theme/couleurs.ts  mêmes valeurs en JavaScript, pour les props qui n'acceptent pas
 *                            une classe (barre d'onglets, placeholderTextColor, ActivityIndicator).
 * tailwind.config.js lit tokens/tokens.json pour créer une classe par couleur (bg-bg-app…).
 * Ne modifiez pas les fichiers générés à la main.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const fichierJetons = join(racine, "tokens", "tokens.json");

if (process.argv.includes("--sync")) {
  const source = join(racine, "..", "delibera-ui", "tokens", "tokens.json");
  if (!existsSync(source)) {
    console.error(`Introuvable : ${source}. Clonez delibera-ui à côté de ce dépôt.`);
    process.exit(1);
  }
  copyFileSync(source, fichierJetons);
  console.log("tokens/tokens.json recopié depuis delibera-ui.");
}

const jetons = JSON.parse(readFileSync(fichierJetons, "utf8"));
const couleurs = jetons.color.tokens;

const ligne = (nom, valeur) => `  --${nom}: ${valeur};`;
const clair = couleurs.map((c) => ligne(c.name, c.value.light));
// Un jeton sans valeur sombre garde sa valeur claire.
const sombre = couleurs.filter((c) => c.value.dark).map((c) => ligne(c.name, c.value.dark));

const entete =
  "/* Fichier généré par scripts/generer-theme.mjs depuis tokens/tokens.json : ne pas modifier. */";

writeFileSync(
  join(racine, "src", "global.css"),
  `${entete}
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
${clair.join("\n")}
}

@media (prefers-color-scheme: dark) {
  :root {
${sombre.map((l) => `  ${l}`).join("\n")}
  }
}
`,
);

const versObjet = (theme) =>
  Object.fromEntries(couleurs.map((c) => [c.name, c.value[theme] ?? c.value.light]));

mkdirSync(join(racine, "src", "theme"), { recursive: true });
writeFileSync(
  join(racine, "src", "theme", "couleurs.ts"),
  `// Fichier généré par scripts/generer-theme.mjs depuis tokens/tokens.json : ne pas modifier.

export const COULEURS = ${JSON.stringify({ clair: versObjet("light"), sombre: versObjet("dark") }, null, 2)} as const;

export type NomCouleur = keyof typeof COULEURS.clair;
`,
);

console.log(`Thème généré : ${couleurs.length} couleurs (${sombre.length} avec une valeur sombre).`);
