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
export const FILTRES_CATEGORIE: {
  libelle: string;
  categorie: CategorieAction | null;
}[] = [
  { libelle: "Toutes", categorie: null },
  { libelle: "Sécurité", categorie: "SECURITE" },
  { libelle: "Notes", categorie: "NOTE" },
  { libelle: "Délibération", categorie: "DELIBERATION" },
  { libelle: "Autre", categorie: "AUTRE" },
];

/** Libellé d'une catégorie (puces, compteurs de l'accueil). */
export const LIBELLES_CATEGORIE: Record<CategorieAction, string> = {
  SECURITE: "Sécurité",
  NOTE: "Notes",
  DELIBERATION: "Délibération",
  AUTRE: "Autre",
};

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
export function objet(
  e: Pick<EntreeAudit, "entite" | "entiteId">,
): string | null {
  if (!e.entite) return null;
  const libelle = ENTITES[e.entite] ?? e.entite;
  return e.entiteId !== null ? `${libelle} n° ${e.entiteId}` : libelle;
}

/**
 * Auteur affiché : son nom, sinon « Compte inconnu » pour une action de sécurité (connexion
 * refusée) et « Plateforme » pour une action automatique (proposition, calcul).
 */
export function auteur(
  e: Pick<EntreeAudit, "auteur" | "categorieAction">,
): string {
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
export function lignesValeurs(
  avant: ValeurJson,
  apres: ValeurJson,
): LigneValeurs[] {
  if (avant === null && apres === null) return [];
  if (
    (avant === null || estObjet(avant)) &&
    (apres === null || estObjet(apres))
  ) {
    const a = avant ?? {};
    const b = apres ?? {};
    const champs = [...new Set([...Object.keys(a), ...Object.keys(b)])];
    return champs.map((champ) => ({
      champ,
      avant: enTexte(a[champ]),
      apres: enTexte(b[champ]),
    }));
  }
  return [{ champ: "valeur", avant: enTexte(avant), apres: enTexte(apres) }];
}

/** « 16/12 » depuis « 2026-12-16 ». */
const jourMoisCourt = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** Période d'un filtre : « 16/12 → 23/12 », « depuis le 16/12 », « jusqu'au 23/12 », ou null. */
export function libellePeriode(du?: string, au?: string): string | null {
  if (du && au)
    return du === au
      ? `le ${jourMoisCourt(du)}`
      : `${jourMoisCourt(du)} → ${jourMoisCourt(au)}`;
  if (du) return `depuis le ${jourMoisCourt(du)}`;
  if (au) return `jusqu’au ${jourMoisCourt(au)}`;
  return null;
}

/**
 * Description du résultat exporté (maquette « Journal · export ») : « sécurité, du 16/12 au
 * 23/12, recherche « Ing 3 » », ou « tout le journal ».
 */
export function descriptionFiltre(
  f: { du?: string; au?: string; categorie?: CategorieAction; texte?: string },
  libelles: { action?: string; auteur?: string; deliberation?: string } = {},
): string {
  const parties: string[] = [];
  if (f.categorie) parties.push(LIBELLES_CATEGORIE[f.categorie].toLowerCase());
  if (libelles.action) parties.push(`action « ${libelles.action} »`);
  if (libelles.deliberation) parties.push(libelles.deliberation);
  if (libelles.auteur) parties.push(`actions de ${libelles.auteur}`);
  if (f.du && f.au)
    parties.push(`du ${jourMoisCourt(f.du)} au ${jourMoisCourt(f.au)}`);
  else if (f.du) parties.push(`depuis le ${jourMoisCourt(f.du)}`);
  else if (f.au) parties.push(`jusqu’au ${jourMoisCourt(f.au)}`);
  if (f.texte) parties.push(`recherche « ${f.texte} »`);
  return parties.length > 0 ? parties.join(", ") : "tout le journal";
}

/** Nom du classeur : « journal-audit-SJI-2026-12-16_2026-12-23.xlsx » (sans période : la date du jour). */
export function nomExport(
  sigle: string,
  du: string | undefined,
  au: string | undefined,
  aujourdhui: string,
): string {
  const periode =
    du || au ? `${du ?? "debut"}_${au ?? aujourdhui}` : aujourdhui;
  return `journal-audit-${sigle.replace(/[^\w-]+/g, "")}-${periode}.xlsx`;
}

/** « 23/12/2026 » -> « 2026-12-23 » ; null si la date est mal écrite ou n'existe pas. */
export function lireDateSaisie(texte: string): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(texte.trim());
  if (!m) return null;
  const [j, mo, a] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(a, mo - 1, j));
  if (
    d.getUTCFullYear() !== a ||
    d.getUTCMonth() !== mo - 1 ||
    d.getUTCDate() !== j
  )
    return null;
  return `${a}-${String(mo).padStart(2, "0")}-${String(j).padStart(2, "0")}`;
}
