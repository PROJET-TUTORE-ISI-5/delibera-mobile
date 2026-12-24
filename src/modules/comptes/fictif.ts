import { ErreurApi } from "@/lib/api/probleme";
import { deliberationsFictives } from "@/modules/deliberation/fictif";

import type {
  CompteResume,
  FicheCompte,
  PageComptes,
  StatutCompte,
} from "./types";

/** Comptes fictifs de l'école (noms et adresses inventés, loi n° 2024/017). */

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));
const copie = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const plusTard = (h: number) =>
  new Date(Date.now() + h * 3_600_000).toISOString();

type Compte = FicheCompte & { roles: string[] };

function compte(
  id: number,
  prenom: string,
  nom: string,
  statut: StatutCompte,
  roles: string[],
  extra: Partial<Compte> = {},
): Compte {
  const email =
    `${prenom}.${nom}`
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, "") + "@ecole.test";
  return {
    id,
    prenom,
    nom,
    email,
    statut,
    creeLe: "2026-09-01T08:00:00Z",
    derniereConnexion:
      statut === "EN_ATTENTE_ACTIVATION" ? null : "2026-12-22T07:10:00Z",
    nbEchecs: 0,
    verrouilleJusqua: null,
    sessionsOuvertes: statut === "ACTIF" ? 1 : 0,
    doubleAuthentificationExigee: true,
    totpEnregistreLe:
      statut === "EN_ATTENTE_ACTIVATION" ? null : "2026-12-03T09:00:00Z",
    affectations: roles.map((r, i) => ({
      id: id * 10 + i,
      roleId: i + 1,
      roleCode: r,
      roleLibelle: r,
      typePerimetre: "ECOLE" as const,
      perimetreId: null,
      perimetreLibelle: "École d'exemple",
      dateDebut: "2026-09-01",
      dateFin: null,
      valide: true,
    })),
    jurys: [],
    roles,
    ...extra,
  };
}

const COMPTES: Compte[] = [
  compte(36, "Joël", "Nana", "VERROUILLE", ["Gestionnaire académique"], {
    nbEchecs: 5,
    verrouilleJusqua: plusTard(1),
  }),
  compte(12, "Awa", "Ndongo", "ACTIF", ["Auditeur"]),
  compte(31, "Carine", "Chouapi", "ACTIF", ["Gestionnaire académique"]),
  compte(32, "Boris", "Bella", "ACTIF", []),
  compte(37, "Marie", "Tchoua", "EN_ATTENTE_ACTIVATION", ["Auditeur"]),
  compte(35, "Ernest", "Onana", "DESACTIVE", []),
  compte(38, "Daniel", "Fouda", "ACTIF", []),
  compte(39, "Henri", "Mvondo", "ACTIF", []),
  compte(40, "Sylvie", "Ngo Bassa", "ACTIF", ["Gestionnaire académique"]),
  compte(41, "Paul", "Ekane", "ACTIF", ["Administrateur d’école"]),
];

function trouver(id: number): Compte {
  const c = COMPTES.find((x) => x.id === id);
  if (!c) throw new ErreurApi({ status: 404, code: "RESSOURCE_INTROUVABLE" });
  return c;
}

function resume(c: Compte): CompteResume {
  return {
    id: c.id,
    prenom: c.prenom,
    nom: c.nom,
    email: c.email,
    statut: c.statut,
    derniereConnexion: c.derniereConnexion,
    roles: c.roles,
  };
}

export async function comptesFictifs(
  recherche: string,
  statut: StatutCompte | null,
  page: number,
  taille: number,
): Promise<PageComptes> {
  await attendre(200);
  const t = recherche.trim().toLowerCase();
  const retenus = COMPTES.filter((c) => !statut || c.statut === statut)
    .filter(
      (c) => !t || `${c.prenom} ${c.nom} ${c.email}`.toLowerCase().includes(t),
    )
    .sort(
      (a, b) => a.nom.localeCompare(b.nom) || a.prenom.localeCompare(b.prenom),
    );
  const content = retenus.slice(page * taille, (page + 1) * taille).map(resume);
  return {
    content: copie(content),
    totalElements: retenus.length,
    number: page,
    last: (page + 1) * taille >= retenus.length,
  };
}

export async function ficheFictive(id: number): Promise<FicheCompte> {
  await attendre(200);
  const c = trouver(id);
  const deliberations = await deliberationsFictives();
  const jurys = deliberations.flatMap((d) =>
    d.jury
      .filter((m) => m.utilisateurId === id)
      .map((m) => ({
        deliberationId: d.id,
        qualite: m.qualite,
        annee: d.anneeCode,
        niveau: d.niveauCode,
        statut: d.statut,
      })),
  );
  const { roles: _roles, ...fiche } = c;
  return copie({ ...fiche, jurys });
}

export async function actionFictive(
  id: number,
  action:
    | "desactivation"
    | "reactivation"
    | "deverrouillage"
    | "reinitialisation-double-authentification",
): Promise<FicheCompte> {
  await attendre(300);
  const c = trouver(id);
  switch (action) {
    case "desactivation":
      if (c.statut === "DESACTIVE")
        throw new ErreurApi({
          status: 409,
          code: "COMPTE_DEJA_DESACTIVE",
          detail: "Le compte est déjà désactivé.",
        });
      c.statut = "DESACTIVE";
      c.sessionsOuvertes = 0;
      break;
    case "reactivation":
      if (c.statut !== "DESACTIVE")
        throw new ErreurApi({
          status: 409,
          code: "COMPTE_ACTIF",
          detail: "Le compte n’est pas désactivé.",
        });
      c.statut =
        c.totpEnregistreLe || c.derniereConnexion
          ? "ACTIF"
          : "EN_ATTENTE_ACTIVATION";
      break;
    case "deverrouillage":
      if (c.statut !== "VERROUILLE")
        throw new ErreurApi({
          status: 409,
          code: "COMPTE_NON_VERROUILLE",
          detail: "Le compte n’est pas verrouillé.",
        });
      c.statut = "ACTIF";
      c.nbEchecs = 0;
      c.verrouilleJusqua = null;
      break;
    default:
      c.totpEnregistreLe = null;
      c.sessionsOuvertes = 0;
  }
  return ficheFictive(id);
}

export async function lienActivationFictif(id: number): Promise<void> {
  await attendre(300);
  const c = trouver(id);
  if (c.statut !== "EN_ATTENTE_ACTIVATION") {
    throw new ErreurApi({
      status: 409,
      code: "COMPTE_DEJA_ACTIVE",
      detail: "Le compte est déjà activé.",
    });
  }
}

/** Comptes désignables dans un jury : actifs (verrouillés compris), même sans rôle. */
export function comptesDesignablesFictifs(): {
  id: number;
  nomComplet: string;
  email: string;
}[] {
  return COMPTES.filter(
    (c) => c.statut === "ACTIF" || c.statut === "VERROUILLE",
  )
    .sort((a, b) => a.nom.localeCompare(b.nom))
    .map((c) => ({
      id: c.id,
      nomComplet: `${c.prenom} ${c.nom}`,
      email: c.email,
    }));
}

/** Nom d'un compte fictif (composition d'un jury). */
export function nomCompteFictif(id: number): string | null {
  const c = COMPTES.find((x) => x.id === id);
  return c ? `${c.prenom} ${c.nom}` : null;
}

export function compteActifFictif(id: number): boolean {
  const c = COMPTES.find((x) => x.id === id);
  return c !== undefined && c.statut !== "DESACTIVE";
}
