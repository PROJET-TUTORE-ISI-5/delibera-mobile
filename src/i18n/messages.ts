import en from "@/messages/en.json";
import fr from "@/messages/fr.json";

import type { Langue } from "./langues";

/** Catalogues de l'interface ; le français fait référence (types de use-intl, global.d.ts). */
export const MESSAGES: Record<Langue, typeof fr> = { fr, en };
