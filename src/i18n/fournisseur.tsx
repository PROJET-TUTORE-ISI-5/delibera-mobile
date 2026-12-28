import type { ReactNode } from "react";
import { IntlProvider } from "use-intl";

import { MESSAGES } from "./messages";
import { useLangue } from "./use-langue";

/** Fuseau du téléphone : les dates s'affichent à l'heure locale, comme avant la traduction. */
const FUSEAU = Intl.DateTimeFormat().resolvedOptions().timeZone;

/**
 * Fournit la langue et ses messages à tout l'écran (`useTranslations` de use-intl). Changer de
 * langue dans Mon compte re-rend aussitôt les écrans, sans recharger l'application.
 */
export function FournisseurLangue({ children }: { children: ReactNode }) {
  const [langue] = useLangue();
  return (
    <IntlProvider
      locale={langue}
      messages={MESSAGES[langue]}
      timeZone={FUSEAU}
      onError={(erreur) => {
        if (__DEV__) console.warn(erreur.message);
      }}
    >
      {children}
    </IntlProvider>
  );
}
