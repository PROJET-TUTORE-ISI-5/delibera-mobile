import { ErreurApi } from "@/lib/api/probleme";
import { pdfFictif } from "@/modules/documents/fictif";

import type {
  AnneeEtudiant,
  DepotReclamation,
  DetteEtudiant,
  JetonsEtudiant,
  MoiEtudiant,
  ReclamationEtudiant,
} from "./types";

/**
 * Espace étudiant en mode fictif : une étudiante, deux années, une dette. Matricule quelconque ;
 * code d'activation CODE_ETUDIANT_FICTIF. Données fictives seulement (loi n° 2024/017).
 */
export const CODE_ETUDIANT_FICTIF = "ABCD-EFGH";

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));
const dans = (jours: number) =>
  new Date(Date.now() + jours * 86_400_000).toISOString().slice(0, 10);

const jetons = (): JetonsEtudiant => ({
  jetonAcces: "fictif-etudiant-acces",
  expireDans: 900,
  jetonRenouvellement: "fictif-etudiant-renouvellement",
});

const identifiantsFaux = () =>
  new ErreurApi({
    status: 401,
    code: "IDENTIFIANTS_INVALIDES",
    detail: "Code de l'école, matricule ou mot de passe incorrect.",
  });

export async function connexionEtudiantFictive(
  ecole: string,
  matricule: string,
  motDePasse: string,
): Promise<JetonsEtudiant> {
  await attendre(300);
  if (!ecole || !matricule || !motDePasse) throw identifiantsFaux();
  return jetons();
}

export async function activationEtudiantFictive(code: string): Promise<JetonsEtudiant> {
  await attendre(300);
  if (code.replace(/[\s-]/g, "").toUpperCase() !== CODE_ETUDIANT_FICTIF.replace("-", "")) {
    throw new ErreurApi({
      status: 401,
      code: "CODE_ACCES_INVALIDE",
      detail: `Code incorrect ou expiré (mode fictif : ${CODE_ETUDIANT_FICTIF}).`,
    });
  }
  return jetons();
}

export async function renouvellementEtudiantFictif(jeton: string): Promise<JetonsEtudiant> {
  await attendre(100);
  if (jeton !== jetons().jetonRenouvellement) {
    throw new ErreurApi({ status: 401, code: "SESSION_EXPIREE" });
  }
  return jetons();
}

export async function moiEtudiantFictif(): Promise<MoiEtudiant> {
  await attendre(100);
  return {
    etudiantId: 1,
    matricule: "FX25-0101",
    nom: "Abena",
    prenom: "Alice",
    ecole: { nom: "École d'exemple", sigle: "EDE", code: "EDE" },
  };
}

export async function parcoursFictif(): Promise<AnneeEtudiant[]> {
  await attendre(200);
  return [
    {
      inscriptionAnnuelleId: 12,
      annee: "2026-2027",
      niveau: "ING2",
      niveauLibelle: "Ingénieur 2",
      filiere: "GI",
      publication: "NON_PUBLIE",
      resultat: null,
    },
    {
      inscriptionAnnuelleId: 11,
      annee: "2025-2026",
      niveau: "ING1",
      niveauLibelle: "Ingénieur 1",
      filiere: null,
      publication: "PUBLIE",
      resultat: {
        deliberationId: 1,
        situationId: 101,
        etat: "SOUS_CONDITION",
        creditsAnnuels: 54,
        creditsCumules: 54,
        moyenne: 12.4,
        datePublication: dans(-3),
        finDelaiReclamation: dans(4),
        reclamationPossible: true,
        ecs: [
          { resultatEcId: 1001, code: "INF101", libelle: "Algorithmique", credits: 6, creditsAcquis: 6, note: 14.5 },
          { resultatEcId: 1002, code: "MAT101", libelle: "Analyse", credits: 6, creditsAcquis: 0, note: 8.25 },
          { resultatEcId: 1003, code: "PHY101", libelle: "Physique", credits: 4, creditsAcquis: 4, note: 11 },
        ],
      },
    },
  ];
}

export async function dettesFictives(): Promise<DetteEtudiant[]> {
  await attendre(150);
  return [
    { ec: "MAT101", libelle: "Analyse", credits: 6, niveauOrigine: "ING1", anneeOrigine: "2025-2026" },
  ];
}

const RECLAMATIONS: ReclamationEtudiant[] = [];

export async function reclamationsFictives(): Promise<ReclamationEtudiant[]> {
  await attendre(150);
  return RECLAMATIONS.map((r) => ({ ...r }));
}

export async function depotFictif(d: DepotReclamation): Promise<ReclamationEtudiant> {
  await attendre(300);
  const annee = (await parcoursFictif()).find((a) => a.resultat?.situationId === d.situationId);
  const ec = annee?.resultat?.ecs.find((e) => e.resultatEcId === d.resultatEcId);
  const r: ReclamationEtudiant = {
    id: RECLAMATIONS.length + 1,
    numero: `REC-${String(RECLAMATIONS.length + 1).padStart(4, "0")}`,
    annee: annee?.annee ?? "",
    niveau: annee?.niveau ?? "",
    ec: ec?.code ?? null,
    objet: d.objet,
    motif: d.motif,
    dateDepot: dans(0),
    statut: "RECUE",
    issue: null,
    dateCloture: null,
  };
  RECLAMATIONS.unshift(r);
  return { ...r };
}

export const releveFictif = pdfFictif;
