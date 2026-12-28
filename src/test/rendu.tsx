import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { FournisseurLangue } from "@/i18n/fournisseur";

import type { Moi } from "@/modules/securite/types";

/**
 * Outils des tests d'écran. Chaque fichier de test simule lui-même la session
 * (jest.mock("@/modules/securite/session")) et le routeur (jest.mock("expo-router")).
 * Données fictives seulement (loi n° 2024/017).
 */

/** Marges sûres nulles : pas de mesure native dans Jest. */
const METRIQUES = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

/**
 * Rend un écran avec un client de requêtes neuf (sans nouvelle tentative), les marges sûres et la
 * langue courante (français, sauf si le test en choisit une autre avec `choisirLangue`).
 */
export function rendre(element: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <SafeAreaProvider initialMetrics={METRIQUES}>
      <QueryClientProvider client={client}>
        <FournisseurLangue>{element}</FournisseurLangue>
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

/** Compte connecté fictif : président des jurys 1 et 3, membre du 2, auditeur. */
export const MOI_FICTIF: Moi = {
  id: 12,
  prenom: "Awa",
  nom: "Ndongo",
  email: "a.ndongo@ecole.test",
  creeLe: "2026-09-01T08:00:00Z",
  ecole: { id: 3, nom: "École d'exemple", sigle: "EDE" },
  administrateurPlateforme: false,
  roles: [
    {
      code: "AUDITEUR",
      libelle: "Auditeur",
      perimetre: { type: "ECOLE", id: null, libelle: "École d'exemple" },
      dateDebut: "2026-09-01",
      dateFin: null,
    },
  ],
  permissions: ["DOSSIER_CONSULTER", "AUDIT_CONSULTER"],
  jurys: [
    { deliberationId: 1, qualite: "PRESIDENT", annee: "2025-2026", niveau: "ING1", statut: "EN_SEANCE" },
    { deliberationId: 2, qualite: "MEMBRE", annee: "2025-2026", niveau: "ING3", statut: "PRE_DELIBEREE" },
    { deliberationId: 3, qualite: "PRESIDENT", annee: "2024-2025", niveau: "ING2", statut: "CLOTUREE" },
  ],
  motDePasseModifieLe: null,
  doubleAuthentification: { exigee: true, enregistreeLe: null },
};
