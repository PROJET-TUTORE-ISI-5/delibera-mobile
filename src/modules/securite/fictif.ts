import { ErreurApi } from "@/lib/api/probleme";
import type { CodePermission } from "@/lib/permissions";

import type { ConnexionReponse, JetonsMobile, Moi } from "./types";

/**
 * Connexion fictive (EXPO_PUBLIC_MODE_FICTIF=true, développement seulement). Le profil dépend du
 * début de l'adresse : jury@…, gestion@…, admin@… (administrateur d'école), audit@…,
 * plateforme@… ; toute autre adresse a les profils jury, gestion et audit. Permissions des rôles
 * prédéfinis de l'API (migration V5).
 * Mot de passe quelconque (au moins un caractère) ; code de l'application : 123456.
 * Données entièrement fictives (loi n° 2024/017).
 */

export const CODE_FICTIF = "123456";

type Profil = "jury" | "gestion" | "admin" | "audit" | "plateforme" | "tous";

const PROFILS: readonly Profil[] = [
  "jury",
  "gestion",
  "admin",
  "audit",
  "plateforme",
];

const PERMISSIONS: Record<Profil, CodePermission[]> = {
  jury: [],
  gestion: [
    "REGLE_GERER",
    "DONNEES_IMPORTER",
    "PREDELIB_LANCER",
    "RATTRAPAGE_SAISIR",
    "DOSSIER_CONSULTER",
    "PV_GENERER",
    "RECLAMATION_TRAITER",
    "STATS_CONSULTER",
  ],
  admin: [
    "REFERENTIEL_GERER",
    "PARAM_GERER",
    "UTILISATEUR_GERER",
    "ROLE_GERER",
    "JURY_CONSTITUER",
    "STATS_CONSULTER",
    "AUDIT_CONSULTER",
  ],
  audit: ["AUDIT_CONSULTER"],
  plateforme: ["ECOLE_GERER"],
  tous: [
    "DOSSIER_CONSULTER",
    "DOSSIER_STATUER",
    "DONNEES_IMPORTER",
    "PARAM_GERER",
    "AUDIT_CONSULTER",
  ],
};

const ROLES: Record<Profil, { code: string; libelle: string }[]> = {
  jury: [],
  gestion: [
    { code: "GESTIONNAIRE_ACADEMIQUE", libelle: "Gestionnaire académique" },
  ],
  admin: [{ code: "ADMIN_ECOLE", libelle: "Administrateur d’école" }],
  audit: [{ code: "AUDITEUR", libelle: "Auditeur" }],
  plateforme: [
    { code: "ADMIN_PLATEFORME", libelle: "Administrateur de la plateforme" },
  ],
  tous: [
    { code: "GESTIONNAIRE_ACADEMIQUE", libelle: "Gestionnaire académique" },
    { code: "AUDITEUR", libelle: "Auditeur" },
  ],
};

let profilCourant: Profil = "tous";

/** Écoles fictives du compte (décision 0044 de l'API) : la session s'ouvre dans la première. */
const ECOLES_FICTIVES = [
  { id: 3, nom: "École d'exemple", sigle: "EDE" },
  { id: 4, nom: "École d'exemple B", sigle: "EDB" },
];
let ecoleCourante = ECOLES_FICTIVES[0]!;
let compteur = 0;

function profilDe(email: string): Profil {
  const debut = email.trim().toLowerCase().split("@")[0];
  return (PROFILS as readonly string[]).includes(debut)
    ? (debut as Profil)
    : "tous";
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

export async function connexionFictive(
  email: string,
  motDePasse: string,
): Promise<ConnexionReponse> {
  await attendre(400);
  if (!email.includes("@") || motDePasse.length === 0) {
    throw new ErreurApi({
      status: 401,
      code: "IDENTIFIANTS_INVALIDES",
      detail: "Adresse ou mot de passe incorrect.",
    });
  }
  profilCourant = profilDe(email);
  // Une adresse qui contient « email » simule un compte sans application (code par e-mail).
  etapeFictive = email.toLowerCase().includes("email")
    ? "CODE_EMAIL"
    : "CODE_TOTP";
  return {
    statut: "ETAPE_REQUISE",
    etape: etapeFictive,
    jetonEtape: "fictif-etape",
    jetonEtapeExpireDans: 300,
    identite:
      profilCourant === "plateforme"
        ? { prenom: "Awa", nom: "Ndongo", email }
        : {
            prenom: "Awa",
            nom: "Ndongo",
            email,
            nomEcole: "École d'exemple",
            sigleEcole: "EDE",
          },
    tentativesRestantes: 5,
  };
}

let etapeFictive: "CODE_TOTP" | "CODE_EMAIL" = "CODE_TOTP";

export async function renvoiFictif(): Promise<ConnexionReponse> {
  await attendre(300);
  return {
    statut: "ETAPE_REQUISE",
    etape: "CODE_EMAIL",
    jetonEtape: "fictif-etape-renvoi",
    jetonEtapeExpireDans: 300,
    tentativesRestantes: 5,
  };
}

export async function codeFictif(code: string): Promise<ConnexionReponse> {
  await attendre(300);
  if (code !== CODE_FICTIF) {
    throw new ErreurApi({
      status: 422,
      code: "CODE_INVALIDE",
      detail: `Code incorrect (mode fictif : ${CODE_FICTIF}).`,
    });
  }
  return { statut: "SESSION_OUVERTE", session: jetons() };
}

export async function renouvellementFictif(
  jeton: string,
): Promise<JetonsMobile> {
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
    // L'administrateur de la plateforme n'a pas d'école (décision 0003 de l'API).
    ecole: profilCourant === "plateforme" ? null : ecoleCourante,
    autresEcoles:
      profilCourant === "plateforme"
        ? []
        : ECOLES_FICTIVES.filter((e) => e.id !== ecoleCourante.id),
    administrateurPlateforme: profilCourant === "plateforme",
    roles: ROLES[profilCourant].map((r) => ({
      ...r,
      perimetre: {
        type: "ECOLE",
        id: null,
        libelle: profilCourant === "plateforme" ? null : "École d'exemple",
      },
      dateDebut: "2026-09-01",
      dateFin: null,
    })),
    permissions: PERMISSIONS[profilCourant],
    // Jurys fictifs (deliberation/fictif.ts) : présidence des délibérations 1 et 3, membre de la 2.
    jurys:
      profilCourant === "jury" || profilCourant === "tous"
        ? [
            {
              deliberationId: 1,
              qualite: "PRESIDENT",
              annee: "2025-2026",
              niveau: "ING1",
              statut: "EN_SEANCE",
            },
            {
              deliberationId: 2,
              qualite: "MEMBRE",
              annee: "2025-2026",
              niveau: "ING3",
              statut: "PRE_DELIBEREE",
            },
            {
              deliberationId: 3,
              qualite: "PRESIDENT",
              annee: "2024-2025",
              niveau: "ING2",
              statut: "CLOTUREE",
            },
          ]
        : [],
    motDePasseModifieLe: "2026-09-02T10:15:00Z",
    doubleAuthentification: {
      exigee: true,
      enregistreeLe: "2026-09-02T10:20:00Z",
    },
  };
}

/** POST /moi/ecole-active fictif : nouvelle école active, nouveau jeton d'accès. */
export async function ecoleFictive(
  ecoleId: number,
): Promise<{ jetonAcces: string; expireDans: number }> {
  await attendre(150);
  const ecole = ECOLES_FICTIVES.find((e) => e.id === ecoleId);
  if (!ecole) throw new ErreurApi({ status: 422, code: "ECOLE_INACCESSIBLE" });
  ecoleCourante = ecole;
  const { jetonAcces, expireDans } = jetons();
  return { jetonAcces, expireDans };
}
