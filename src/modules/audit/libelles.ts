import type { Ton } from "@/composants/ui";

import type { CategorieAction, EntreeAudit, ValeurJson } from "./types";

/** Ton de la pastille de chaque catégorie d'action (maquette « Journal d'audit »). */
export const TONS_CATEGORIE: Record<CategorieAction, Ton> = {
  DELIBERATION: "bleu",
  NOTE: "orange",
  SECURITE: "rouge",
  AUTRE: "neutre",
};

/** Puces de filtre de la maquette. */
export const FILTRES_CATEGORIE: { libelle: string; categorie: CategorieAction | null }[] = [
  { libelle: "Toutes", categorie: null },
  { libelle: "Délibération", categorie: "DELIBERATION" },
  { libelle: "Notes", categorie: "NOTE" },
  { libelle: "Sécurité", categorie: "SECURITE" },
];

/** Libellé lisible des entités du journal ; une entité inconnue reste telle quelle. */
const ENTITES: Record<string, string> = {
  SituationAcademique: "Situation académique",
  DecisionJury: "Décision du jury",
  Deliberation: "Délibération",
  Note: "Note",
  Import: "Import",
  ParametreDeliberation: "Paramètres de délibération",
  ReglePassage: "Règle de passage",
  Utilisateur: "Compte",
  Ecole: "École",
};

/** « Situation académique n° 5500 », ou null sans objet. */
export function objet(e: Pick<EntreeAudit, "entite" | "entiteId">): string | null {
  if (!e.entite) return null;
  const libelle = ENTITES[e.entite] ?? e.entite;
  return e.entiteId !== null ? `${libelle} n° ${e.entiteId}` : libelle;
}

/**
 * Auteur affiché : son nom, sinon « Compte inconnu » pour une action de sécurité (connexion
 * refusée) et « Plateforme » pour une action automatique (proposition, calcul).
 */
export function auteur(e: Pick<EntreeAudit, "auteur" | "categorieAction">): string {
  if (e.auteur) return e.auteur;
  return e.categorieAction === "SECURITE" ? "Compte inconnu" : "Plateforme";
}

/** Ligne du tableau « Valeurs » : champ, valeur avant, valeur après (« — » si absente). */
export type LigneValeurs = { champ: string; avant: string; apres: string };

function enTexte(v: ValeurJson | undefined): string {
  if (v === undefined || v === null) return "—";
  if (typeof v === "number") return v.toLocaleString("fr-FR");
  if (typeof v === "boolean") return v ? "oui" : "non";
  if (typeof v === "string") return v;
  return JSON.stringify(v);
}

function estObjet(v: ValeurJson): v is { [champ: string]: ValeurJson } {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * Valeurs avant et après d'une entrée, champ par champ (maquette « Détail d'une entrée »). Deux
 * objets : une ligne par champ, dans l'ordre d'apparition. Sinon : une seule ligne « valeur ».
 * Aucune valeur : liste vide (la carte est masquée).
 */
export function lignesValeurs(avant: ValeurJson, apres: ValeurJson): LigneValeurs[] {
  if (avant === null && apres === null) return [];
  if ((avant === null || estObjet(avant)) && (apres === null || estObjet(apres))) {
    const a = avant ?? {};
    const b = apres ?? {};
    const champs = [...new Set([...Object.keys(a), ...Object.keys(b)])];
    return champs.map((champ) => ({ champ, avant: enTexte(a[champ]), apres: enTexte(b[champ]) }));
  }
  return [{ champ: "valeur", avant: enTexte(avant), apres: enTexte(apres) }];
}
