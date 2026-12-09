/**
 * Thème Tailwind (NativeWind v4) tiré des jetons de Délibéra UI (tokens/tokens.json).
 * Chaque couleur renvoie à sa variable CSS (src/global.css), qui change en mode sombre.
 * Exemple : className="bg-bg-surface text-fg-primary border-border rounded-card".
 */
const jetons = require("./tokens/tokens.json");

const colors = Object.fromEntries(
  jetons.color.tokens.map((c) => [c.name, `var(--${c.name})`]),
);

const borderRadius = Object.fromEntries(
  jetons.radius.tokens.map((r) => [r.name.replace(/^radius-?/, "") || "DEFAULT", r.value]),
);

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  // « class » : avec « media », NativeWind 4.2 lève une erreur au démarrage sur le web. Sur iOS et
  // Android, le @media (prefers-color-scheme: dark) de global.css suit toujours le système ; seul
  // l'aperçu web reste en clair (sauf classe « dark » sur <html>).
  darkMode: "class",
  theme: {
    extend: { colors, borderRadius },
  },
  plugins: [],
};
