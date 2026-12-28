import { getLocales } from "expo-localization";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { estLangue, LANGUE_PAR_DEFAUT, type Langue } from "./langues";

/**
 * Langue de l'interface (même réglage que le site, fiche 0019 de delibera-frontoffice) : celle
 * choisie dans Mon compte, sinon celle du téléphone si elle est proposée, sinon le français. Le
 * choix est gardé sur le téléphone ; aucune donnée n'est envoyée à l'API. Les PDF officiels et
 * les e-mails restent en français.
 */

export const CLE_LANGUE = "delibera.langue";

async function lireStocke(): Promise<string | null> {
  if (Platform.OS === "web") return globalThis.localStorage?.getItem(CLE_LANGUE) ?? null;
  return SecureStore.getItemAsync(CLE_LANGUE);
}

async function ecrireStocke(langue: Langue): Promise<void> {
  if (Platform.OS === "web") {
    globalThis.localStorage?.setItem(CLE_LANGUE, langue);
    return;
  }
  await SecureStore.setItemAsync(CLE_LANGUE, langue);
}

/** Première langue du téléphone proposée par l'application, sinon le français. */
export function langueDuTelephone(): Langue {
  try {
    for (const locale of getLocales()) {
      if (estLangue(locale.languageCode)) return locale.languageCode;
    }
  } catch {
    // Langue par défaut.
  }
  return LANGUE_PAR_DEFAUT;
}

// Choix courant, partagé par les écrans (useLangue) et les formats (lib/format).
let courante: Langue = langueDuTelephone();
const abonnes = new Set<() => void>();

export function langueCourante(): Langue {
  return courante;
}

export function abonnerLangue(rappel: () => void): () => void {
  abonnes.add(rappel);
  return () => {
    abonnes.delete(rappel);
  };
}

function changer(langue: Langue): void {
  if (langue === courante) return;
  courante = langue;
  abonnes.forEach((rappel) => rappel());
}

/** Lit le choix gardé, au démarrage. Un stockage illisible laisse la langue du téléphone. */
export async function chargerLangue(): Promise<Langue> {
  let langue = langueDuTelephone();
  try {
    const stocke = await lireStocke();
    if (estLangue(stocke)) langue = stocke;
  } catch {
    // Langue du téléphone.
  }
  changer(langue);
  return langue;
}

/** Applique aussitôt le choix, puis le garde (un échec d'écriture ne vaut que pour cette fois). */
export async function choisirLangue(langue: Langue): Promise<void> {
  changer(langue);
  try {
    await ecrireStocke(langue);
  } catch {
    // Choix appliqué jusqu'à la fermeture de l'application.
  }
}
