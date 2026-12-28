import * as SecureStore from "expo-secure-store";
import { colorScheme } from "nativewind";
import { Platform } from "react-native";

/**
 * Thème de l'application (même réglage que le site, fiche 0018 de delibera-frontoffice) : clair,
 * sombre, ou celui du téléphone (par défaut). Le choix est gardé sur le téléphone ; aucune donnée
 * n'est envoyée à l'API. Il passe par `colorScheme.set` de NativeWind, qui règle
 * `Appearance.setColorScheme` : `useColorScheme` (donc `useCouleurs`, la navigation) et le
 * `@media (prefers-color-scheme: dark)` de global.css le suivent.
 */

export const THEMES = ["clair", "sombre", "systeme"] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_PAR_DEFAUT: Theme = "systeme";
export const CLE_THEME = "delibera.theme";

export function estTheme(valeur: unknown): valeur is Theme {
  return typeof valeur === "string" && (THEMES as readonly string[]).includes(valeur);
}

async function lireStocke(): Promise<string | null> {
  if (Platform.OS === "web") return globalThis.localStorage?.getItem(CLE_THEME) ?? null;
  return SecureStore.getItemAsync(CLE_THEME);
}

async function ecrireStocke(theme: Theme): Promise<void> {
  if (Platform.OS === "web") {
    if (theme === THEME_PAR_DEFAUT) globalThis.localStorage?.removeItem(CLE_THEME);
    else globalThis.localStorage?.setItem(CLE_THEME, theme);
    return;
  }
  if (theme === THEME_PAR_DEFAUT) await SecureStore.deleteItemAsync(CLE_THEME);
  else await SecureStore.setItemAsync(CLE_THEME, theme);
}

function appliquer(theme: Theme): void {
  try {
    colorScheme.set(theme === "clair" ? "light" : theme === "sombre" ? "dark" : "system");
  } catch {
    // Aperçu web (développement seulement) : NativeWind peut refuser ; le thème du système reste.
  }
}

// Choix courant, partagé par les écrans (useTheme).
let courant: Theme = THEME_PAR_DEFAUT;
const abonnes = new Set<() => void>();

export function themeCourant(): Theme {
  return courant;
}

export function abonnerTheme(rappel: () => void): () => void {
  abonnes.add(rappel);
  return () => {
    abonnes.delete(rappel);
  };
}

function changer(theme: Theme): void {
  courant = theme;
  appliquer(theme);
  abonnes.forEach((rappel) => rappel());
}

/**
 * Lit le choix gardé et l'applique, au démarrage, pendant l'écran de démarrage. Un stockage
 * illisible laisse le thème du téléphone.
 */
export async function chargerTheme(): Promise<Theme> {
  let theme: Theme = THEME_PAR_DEFAUT;
  try {
    const stocke = await lireStocke();
    if (estTheme(stocke)) theme = stocke;
  } catch {
    // Thème du téléphone.
  }
  if (theme === THEME_PAR_DEFAUT) courant = theme;
  else changer(theme);
  return theme;
}

/** Applique aussitôt le choix, puis le garde (un échec d'écriture ne vaut que pour cette fois). */
export async function choisirTheme(theme: Theme): Promise<void> {
  changer(theme);
  try {
    await ecrireStocke(theme);
  } catch {
    // Choix appliqué jusqu'à la fermeture de l'application.
  }
}
