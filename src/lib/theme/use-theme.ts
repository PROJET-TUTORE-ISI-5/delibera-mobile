import { useEffect, useState, useSyncExternalStore } from "react";

import { abonnerTheme, chargerTheme, choisirTheme, themeCourant, type Theme } from "./theme";

/** Choix de thème courant et la fonction qui le change (carte « Apparence » de Mon compte). */
export function useTheme(): [Theme, (theme: Theme) => Promise<void>] {
  const theme = useSyncExternalStore(abonnerTheme, themeCourant, themeCourant);
  return [theme, choisirTheme];
}

/** Vrai une fois le choix gardé lu et appliqué : l'écran de démarrage reste affiché jusque-là. */
export function useThemeCharge(): boolean {
  const [charge, setCharge] = useState(false);
  useEffect(() => {
    let actif = true;
    void chargerTheme().finally(() => {
      if (actif) setCharge(true);
    });
    return () => {
      actif = false;
    };
  }, []);
  return charge;
}
