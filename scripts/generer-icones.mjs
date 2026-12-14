/**
 * Génère src/composants/icones-svg.ts depuis les SVG exportés de la maquette Figma
 * « Délibéra Mobile – Maquettes » (page Composants, cadre « Icônes ») rangés dans assets/icones.
 *
 *   pnpm icones
 *
 * Le trait est remplacé par currentColor : la couleur vient du composant <Icone couleur=… />.
 * Ne modifiez pas le fichier généré à la main ; ajoutez ou remplacez un SVG, puis relancez.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const dossier = join(racine, "assets", "icones");

const icones = readdirSync(dossier)
  .filter((f) => f.endsWith(".svg"))
  .sort()
  .map((f) => {
    const xml = readFileSync(join(dossier, f), "utf8")
      // Attributs propres au rendu web de Figma, sans effet (ou gênants) dans react-native-svg.
      .replace(/\s(preserveAspectRatio|overflow|style)="[^"]*"/g, "")
      .replace(/\sid="[^"]*"/g, "")
      .replace(/stroke="#[0-9A-Fa-f]{3,8}"/g, 'stroke="currentColor"')
      .replace(/\s+/g, " ")
      .replace(/> </g, "><")
      .trim();
    return [basename(f, ".svg"), xml];
  });

const corps = icones.map(([nom, xml]) => `  ${JSON.stringify(nom)}: ${JSON.stringify(xml)},`).join("\n");

writeFileSync(
  join(racine, "src", "composants", "icones-svg.ts"),
  `// Fichier généré par scripts/generer-icones.mjs depuis assets/icones : ne pas modifier.

export const ICONES_SVG = {
${corps}
} as const;

export type NomIcone = keyof typeof ICONES_SVG;
`,
);

console.log(`Icônes générées : ${icones.length}.`);
