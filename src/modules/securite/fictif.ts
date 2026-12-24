import { ErreurApi } from "@/lib/api/probleme";
import type { CodePermission } from "@/lib/permissions";

import type { ConnexionReponse, JetonsMobile, Moi } from "./types";

/**
 * Connexion fictive (EXPO_PUBLIC_MODE_FICTIF=true, développement seulement). Le profil dépend du
 * début de l'adresse : jury@…, gestion@…, audit@… ; toute autre adresse a les trois profils.
 * Mot de passe quelconque (au moins un caractère) ; code de l'application : 123456.
 * Données entièrement fictives (loi n° 2024/017).
 */

export const CODE_FICTIF = "123456";

type Profil = "jury" | "gestion" | "audit" | "tous";

const PERMISSIONS: Record<Profil, CodePermission[]> = {
  jury: [],
  gestion: ["DOSSIER_CONSULTER", "PREDELIB_LANCER", "DONNEES_IMPORTER", "PARAM_GERER", "STATS_CONSULTER"],
  audit: ["AUDIT_CONSULTER"],
  tous: ["DOSSIER_CONSULTER", "DOSSIER_STATUER", "DONNEES_IMPORTER", "PARAM_GERER", "AUDIT_CONSULTER"],
};

const ROLES: Record<Profil, { code: string; libelle: string }[]> = {
  jury: [],
  gestion: [{ code: "GESTIONNAIRE_ACADEMIQUE", libelle: "Gestionnaire académique" }],
  audit: [{ code: "AUDITEUR", libelle: "Auditeur" }],
  tous: [
    { code: "GESTIONNAIRE_ACADEMIQUE", libelle: "Gestionnaire académique" },
    { code: "AUDITEUR", libelle: "Auditeur" },
  ],
};

let profilCourant: Profil = "tous";
let compteur = 0;

function profilDe(email: string): Profil {
  const debut = email.trim().toLowerCase().split("@")[0];
  return debut === "jury" || debut === "gestion" || debut === "audit" ? debut : "tous";
}

function jetons(): JetonsMobile {
  compteur += 1;
  return {
    jetonAcces: `fictif-acces-${compteur}`,
    expireDans: 900,
    jetonRenouvellement: `fictif-renouvellement-${profilCourant}-${compteur}`,
    sessionExpireDans: 12 * 3600,
  };
}

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function connexionFictive(email: string, motDePasse: string): Promise<ConnexionReponse> {
  await attendre(400);
  if (!email.includes("@") || motDePasse.length === 0) {
    throw new ErreurApi({ status: 401, code: "IDENTIFIANTS_INVALIDES", detail: "Adresse ou mot de passe incorrect." });
  }
  profilCourant = profilDe(email);
  return {
    statut: "ETAPE_REQUISE",
    etape: "CODE_TOTP",
    jetonEtape: "fictif-etape",
    jetonEtapeExpireDans: 300,
    identite: { prenom: "Awa", nom: "Ndongo", email, nomEcole: "École d'exemple", sigleEcole: "EDE" },
    tentativesRestantes: 5,
  };
}

export async function codeFictif(code: string): Promise<ConnexionReponse> {
  await attendre(300);
  if (code !== CODE_FICTIF) {
    throw new ErreurApi({ status: 422, code: "CODE_INVALIDE", detail: `Code incorrect (mode fictif : ${CODE_FICTIF}).` });
  }
  return { statut: "SESSION_OUVERTE", session: jetons() };
}

export async function renouvellementFictif(jeton: string): Promise<JetonsMobile> {
  await attendre(150);
  const profil = jeton.split("-")[2] as Profil | undefined;
  if (!profil || !(profil in PERMISSIONS)) {
    throw new ErreurApi({ status: 401, code: "SESSION_EXPIREE" });
  }
  profilCourant = profil;
  return jetons();
}

export async function moiFictif(): Promise<Moi> {
  await attendre(150);
  return {
    id: 12,
    prenom: "Awa",
    nom: "Ndongo",
    email: `${profilCourant === "tous" ? "a.ndongo" : profilCourant}@ecole.test`,
    creeLe: "2026-09-01T08:00:00Z",
    ecole: { id: 3, nom: "École d'exemple", sigle: "EDE" },
    administrateurPlateforme: false,
    roles: ROLES[profilCourant].map((r) => ({
      ...r,
      perimetre: { type: "ECOLE", id: null, libelle: "École d'exemple" },
      dateDebut: "2026-09-01",
      dateFin: null,
    })),
    permissions: PERMISSIONS[profilCourant],
    // Jurys fictifs (deliberation/fictif.ts) : présidence des délibérations 1 et 3, membre de la 2.
    jurys:
      profilCourant === "jury" || profilCourant === "tous"
        ? [
            { deliberationId: 1, qualite: "PRESIDENT", annee: "2025-2026", niveau: "ING1", statut: "EN_SEANCE" },
            { deliberationId: 2, qualite: "MEMBRE", annee: "2025-2026", niveau: "ING3", statut: "PRE_DELIBEREE" },
            { deliberationId: 3, qualite: "PRESIDENT", annee: "2024-2025", niveau: "ING2", statut: "CLOTUREE" },
          ]
        : [],
    motDePasseModifieLe: "2026-09-02T10:15:00Z",
    doubleAuthentification: { exigee: true, enregistreeLe: "2026-09-02T10:20:00Z" },
  };
}
