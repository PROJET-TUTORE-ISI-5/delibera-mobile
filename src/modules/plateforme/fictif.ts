import { ErreurApi } from "@/lib/api/probleme";

import type {
  AdministrateurEcole,
  EcoleCliente,
  FicheEcole,
  IdentiteAdministrateur,
  ModificationEcole,
  NouvelleEcole,
  PageEcoles,
  UtilisationPlateforme,
} from "./types";

/** Écoles fictives (mode fictif seulement). Noms, codes et adresses inventés (loi n° 2024/017). */

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

const comptes = (
  actifs: number,
  enAttenteActivation: number,
  desactives: number,
) => ({
  actifs,
  enAttenteActivation,
  desactives,
  total: actifs + enAttenteActivation + desactives,
});

const ecole = (
  id: number,
  code: string,
  nom: string,
  sigle: string,
  statut: EcoleCliente["statut"],
  c: EcoleCliente["comptes"],
  doubleAuthentification: boolean,
): EcoleCliente => ({
  id,
  code,
  nom,
  sigle,
  statut,
  dateAdhesion: "2026-09-03",
  fuseauHoraire: "Africa/Douala",
  doubleAuthentification,
  comptes: c,
  logo: id === 1,
});

let ECOLES: EcoleCliente[] = [
  ecole(
    1,
    "SJI-001",
    "Saint Jean Ingénieur",
    "SJI",
    "ACTIVE",
    comptes(48, 2, 1),
    true,
  ),
  ecole(
    2,
    "IPL-002",
    "Institut Polytechnique du Littoral",
    "IPL",
    "ACTIVE",
    comptes(58, 4, 2),
    true,
  ),
  ecole(
    3,
    "ECN-003",
    "École de Commerce du Nord",
    "ECN",
    "ACTIVE",
    comptes(41, 0, 3),
    false,
  ),
  ecole(
    4,
    "ESG-004",
    "École Supérieure de Gestion",
    "ESG",
    "SUSPENDUE",
    comptes(0, 0, 38),
    false,
  ),
  ecole(
    5,
    "ISTA-005",
    "Institut des Sciences et Techniques",
    "ISTA",
    "ACTIVE",
    comptes(25, 1, 1),
    false,
  ),
];

const ADMINS: Record<number, AdministrateurEcole[]> = {
  1: [
    {
      id: 101,
      prenom: "Paul",
      nom: "Ekane",
      email: "paul.ekane@sji.test",
      statut: "ACTIF",
      derniereConnexion: "2026-12-23T10:40:00Z",
      applicationEnregistree: true,
      enAttente: false,
    },
  ],
  2: [
    {
      id: 201,
      prenom: "Rose",
      nom: "Ekotto",
      email: "rose.ekotto@ipl.test",
      statut: "ACTIF",
      derniereConnexion: "2026-12-23T10:40:00Z",
      applicationEnregistree: true,
      enAttente: false,
    },
  ],
  4: [
    {
      id: 401,
      prenom: "Luc",
      nom: "Abena",
      email: "luc.abena@esg.test",
      statut: "DESACTIVE",
      derniereConnexion: "2026-11-02T08:15:00Z",
      applicationEnregistree: false,
      enAttente: false,
    },
  ],
};

const enAttente = (
  id: number,
  a: IdentiteAdministrateur,
): AdministrateurEcole => ({
  id,
  prenom: a.prenom.trim(),
  nom: a.nom.trim(),
  email: a.email.trim().toLowerCase(),
  statut: "EN_ATTENTE_ACTIVATION",
  derniereConnexion: null,
  applicationEnregistree: false,
  enAttente: true,
});

const adressePrise = (email: string, sauf?: number) =>
  Object.values(ADMINS)
    .flat()
    .some((a) => a.email === email.trim().toLowerCase() && a.id !== sauf);

function administrateurFictif(
  ecoleId: number,
  id: number,
): AdministrateurEcole {
  trouver(ecoleId);
  const a = (ADMINS[ecoleId] ?? []).find((x) => x.id === id);
  if (!a) throw new ErreurApi({ status: 404, code: "RESSOURCE_INTROUVABLE" });
  if (!a.enAttente)
    throw new ErreurApi({
      status: 409,
      code: "ADMINISTRATEUR_DEJA_ACTIF",
      detail: "Cet administrateur a déjà rejoint l’école.",
    });
  return a;
}

/** Décision 0045 : un administrateur de plus, en attente de son lien. */
export async function inviterAdministrateurFictif(
  ecoleId: number,
  a: IdentiteAdministrateur,
): Promise<AdministrateurEcole> {
  await attendre(250);
  const e = trouver(ecoleId);
  if (adressePrise(a.email))
    throw new ErreurApi({
      status: 409,
      code: "COMPTE_DEJA_DANS_L_ECOLE",
      detail: "Ce compte est déjà dans l’école.",
    });
  const nouveau = enAttente(
    ecoleId * 100 + (ADMINS[ecoleId]?.length ?? 0) + 1,
    a,
  );
  ADMINS[ecoleId] = [...(ADMINS[ecoleId] ?? []), nouveau];
  remplacer({
    ...e,
    comptes: comptes(
      e.comptes.actifs,
      e.comptes.enAttenteActivation + 1,
      e.comptes.desactives,
    ),
  });
  return nouveau;
}

/** Décision 0045 : corrige un administrateur qui n'a pas encore rejoint l'école. */
export async function remplacerAdministrateurFictif(
  ecoleId: number,
  id: number,
  a: IdentiteAdministrateur,
): Promise<AdministrateurEcole> {
  await attendre(250);
  administrateurFictif(ecoleId, id);
  if (adressePrise(a.email, id))
    throw new ErreurApi({
      status: 409,
      code: "COMPTE_DEJA_DANS_L_ECOLE",
      detail: "Ce compte est déjà dans l’école.",
    });
  const corrige = enAttente(id, a);
  ADMINS[ecoleId] = (ADMINS[ecoleId] ?? []).map((x) =>
    x.id === id ? corrige : x,
  );
  return corrige;
}

/** Décision 0045 : renvoie le lien d'un administrateur en attente. */
export async function renvoyerLienAdministrateurFictif(
  ecoleId: number,
  id: number,
): Promise<AdministrateurEcole> {
  await attendre(250);
  return administrateurFictif(ecoleId, id);
}

let suivant = 6;

export async function ecolesFictives(): Promise<PageEcoles> {
  await attendre(200);
  return { content: [...ECOLES], totalElements: ECOLES.length };
}

function trouver(id: number): EcoleCliente {
  const e = ECOLES.find((x) => x.id === id);
  if (!e) throw new ErreurApi({ status: 404, code: "RESSOURCE_INTROUVABLE" });
  return e;
}

function remplacer(e: EcoleCliente): EcoleCliente {
  ECOLES = ECOLES.map((x) => (x.id === e.id ? e : x));
  return e;
}

export async function ficheFictive(id: number): Promise<FicheEcole> {
  await attendre(200);
  const e = trouver(id);
  return {
    ecole: e,
    administrateur: ADMINS[id]?.[0] ?? null,
    administrateurs: ADMINS[id] ?? [],
    utilisation: {
      comptes: e.comptes,
      connexions30Jours: e.statut === "ACTIVE" ? e.comptes.actifs * 21 : 0,
      deliberationsParStatut:
        e.statut === "ACTIVE" && id <= 2
          ? { EN_SEANCE: 2, PRE_DELIBEREE: 3 }
          : {},
      volumeDocumentsOctets: e.comptes.total * 760_000,
      sourcesEnAttente: [],
    },
    historique: [],
  };
}

export async function suspendreFictive(
  id: number,
  motif: string,
): Promise<EcoleCliente> {
  await attendre(250);
  const e = trouver(id);
  if (!motif.trim())
    throw new ErreurApi({ status: 400, detail: "Le motif est obligatoire." });
  return remplacer({
    ...e,
    statut: "SUSPENDUE",
  });
}

export async function reactiverFictive(id: number): Promise<EcoleCliente> {
  await attendre(250);
  return remplacer({ ...trouver(id), statut: "ACTIVE" });
}

export async function modifierFictive(
  id: number,
  m: ModificationEcole,
): Promise<EcoleCliente> {
  await attendre(250);
  const e = trouver(id);
  return remplacer({
    ...e,
    nom: m.nom ?? e.nom,
    fuseauHoraire: m.fuseauHoraire ?? e.fuseauHoraire,
    doubleAuthentification:
      m.doubleAuthentification ?? e.doubleAuthentification,
  });
}

export async function creerFictive(n: NouvelleEcole): Promise<EcoleCliente> {
  await attendre(300);
  const code = n.code.trim().toUpperCase();
  if (ECOLES.some((e) => e.code === code))
    throw new ErreurApi({
      status: 409,
      code: "CODE_ECOLE_DEJA_UTILISE",
      detail: "Ce code est déjà utilisé.",
    });
  const creee: EcoleCliente = {
    id: suivant++,
    code,
    nom: n.nom.trim(),
    sigle: n.sigle.trim(),
    statut: "ACTIVE",
    dateAdhesion: new Date().toISOString().slice(0, 10),
    fuseauHoraire: n.fuseauHoraire.trim() || "Africa/Douala",
    doubleAuthentification: n.doubleAuthentification,
    comptes: comptes(0, 1, 0),
    logo: false,
  };
  ECOLES = [...ECOLES, creee];
  ADMINS[creee.id] = [enAttente(creee.id * 100 + 1, n.administrateur)];
  return creee;
}

/** Six mois glissants jusqu'au mois courant. */
function sixMois(maintenant = new Date()): string[] {
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(
      maintenant.getFullYear(),
      maintenant.getMonth() - 5 + i,
      1,
    );
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
}

const PROFIL = [0.25, 0.1, 0.72, 0.9, 1, 0.84];

export async function utilisationFictive(): Promise<UtilisationPlateforme> {
  await attendre(250);
  return {
    ecolesParStatut: {
      ACTIVE: ECOLES.filter((e) => e.statut === "ACTIVE").length,
      SUSPENDUE: ECOLES.filter((e) => e.statut === "SUSPENDUE").length,
    },
    mois: sixMois(),
    ecoles: ECOLES.map((e) => ({
      id: e.id,
      code: e.code,
      nom: e.nom,
      statut: e.statut,
      comptes: e.comptes,
      deliberationsEnCours:
        e.statut === "ACTIVE" && e.id <= 3 ? [2, 2, 1][e.id - 1]! : 0,
      connexionsParMois: PROFIL.map((p) =>
        Math.round(p * e.comptes.actifs * 8),
      ),
    })),
    sourcesEnAttente: [],
  };
}
