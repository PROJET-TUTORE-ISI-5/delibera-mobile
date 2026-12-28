import { useEffect, useState, useSyncExternalStore } from "react";

import { abonnerLangue, chargerLangue, choisirLangue, langueCourante } from "./langue";
import type { Langue } from "./langues";

/** Langue courante et la fonction qui la change (carte « Langue » de Mon compte). */
export function useLangue(): [Langue, (langue: Langue) => Promise<void>] {
  const langue = useSyncExternalStore(abonnerLangue, langueCourante, langueCourante);
  return [langue, choisirLangue];
}

/** Vrai une fois le choix gardé lu : l'écran de démarrage reste affiché jusque-là. */
export function useLangueChargee(): boolean {
  const [chargee, setChargee] = useState(false);
  useEffect(() => {
    let actif = true;
    void chargerLangue().finally(() => {
      if (actif) setChargee(true);
    });
    return () => {
      actif = false;
    };
  }, []);
  return chargee;
}
