import type { ImportVue, PageImports } from "./types";

/** Historique fictif des imports (noms de fichiers inventés, aucune donnée réelle). */

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

function dansHeures(h: number): string {
  return new Date(Date.now() + h * 3_600_000).toISOString().slice(0, 19);
}

const IMPORTS: ImportVue[] = [
  {
    id: 14,
    type: "INSCRIPTIONS_PEDAGOGIQUES",
    nomFichier: "ip-ing1.csv",
    anneeId: 26,
    statut: "EN_ATTENTE",
    dateImport: "2026-12-20T09:12:00",
    dateValidation: null,
    expireLe: null,
    nbLignes: 214,
    nbImportees: 0,
    nbExclues: 0,
    nbAnomalies: 0,
  },
  {
    id: 13,
    type: "NOTES_RATTRAPAGE",
    nomFichier: "rat-ing3.xlsx",
    anneeId: 26,
    statut: "VALIDE",
    dateImport: "2026-12-21T08:40:00",
    dateValidation: "2026-12-21T08:55:00",
    expireLe: null,
    nbLignes: 12,
    nbImportees: 11,
    nbExclues: 0,
    nbAnomalies: 1,
  },
  {
    id: 12,
    type: "NOTES",
    nomFichier: "notes-sn-ing1.xlsx",
    anneeId: 26,
    statut: "VALIDE",
    dateImport: "2026-12-15T14:02:00",
    dateValidation: "2026-12-15T14:20:00",
    expireLe: null,
    nbLignes: 480,
    nbImportees: 478,
    nbExclues: 2,
    nbAnomalies: 0,
  },
  {
    id: 11,
    type: "MAQUETTE",
    nomFichier: "maquette-2025.xlsx",
    anneeId: 26,
    statut: "VALIDE",
    dateImport: "2026-12-02T10:00:00",
    dateValidation: "2026-12-02T10:06:00",
    expireLe: null,
    nbLignes: 96,
    nbImportees: 96,
    nbExclues: 0,
    nbAnomalies: 0,
  },
];

export async function importsFictifs(taille: number): Promise<PageImports> {
  await attendre(250);
  // L'aperçu d'un import en attente expire 6 h après la lecture de la page (démonstration).
  const content = IMPORTS.map((i) =>
    i.statut === "EN_ATTENTE" ? { ...i, expireLe: dansHeures(6) } : { ...i },
  )
    .sort((a, b) => b.dateImport.localeCompare(a.dateImport))
    .slice(0, taille);
  return {
    content,
    page: {
      size: taille,
      number: 0,
      totalElements: IMPORTS.length,
      totalPages: 1,
    },
  };
}
