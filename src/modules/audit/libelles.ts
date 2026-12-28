import type { Ton } from "@/composants/ui";
import { textesTraduits } from "@/i18n/libelles";
import { traduire } from "@/i18n/traducteur";
import { locale } from "@/lib/format";

import type { CategorieAction, EntreeAudit, ValeurJson } from "./types";

/** Ton de la pastille de chaque catégorie d'action (maquette « Journal d'audit »). */
export const TONS_CATEGORIE: Record<CategorieAction, Ton> = {
  DELIBERATION: "bleu",
  NOTE: "orange",
  SECURITE: "rouge",
  AUTRE: "neutre",
};

/** Libellé d'une catégorie (puces, compteurs de l'accueil), au catalogue (`audit.libelles.categories`). */
export const LIBELLES_CATEGORIE = textesTraduits<CategorieAction>("audit.libelles.categories", [
  "SECURITE",
  "NOTE",
  "DELIBERATION",
  "AUTRE",
]);

/** Puces de filtre de la maquette ; libellés lus à l'affichage. */
export const FILTRES_CATEGORIE: { readonly libelle: string; categorie: CategorieAction | null }[] = [
  null,
  "SECURITE" as const,
  "NOTE" as const,
  "DELIBERATION" as const,
  "AUTRE" as const,
].map((categorie) => ({
  categorie,
  get libelle() {
    return categorie ? LIBELLES_CATEGORIE[categorie] : traduire("audit.libelles.filtres.TOUTES");
  },
}));

/** Entités du journal dont le libellé est au catalogue ; une entité inconnue reste telle quelle. */
const ENTITES = new Set([
  "SituationAcademique",
  "DecisionJury",
  "Deliberation",
  "Note",
  "Import",
  "ParametreDeliberation",
  "ReglePassage",
  "Utilisateur",
  "Ecole",
]);

/** « Situation académique n° 5500 », ou null sans objet. */
export function objet(
  e: Pick<EntreeAudit, "entite" | "entiteId">,
): string | null {
  if (!e.entite) return null;
  const libelle = ENTITES.has(e.entite) ? traduire(`audit.libelles.entites.${e.entite}`) : e.entite;
  return e.entiteId !== null ? traduire("audit.libelles.objetNumero", { libelle, id: e.entiteId }) : libelle;
}

/**
 * Auteur affiché : son nom, sinon « Compte inconnu » pour une action de sécurité (connexion
 * refusée) et « Plateforme » pour une action automatique (proposition, calcul).
 */
export function auteur(
  e: Pick<EntreeAudit, "auteur" | "categorieAction">,
): string {
  if (e.auteur) return e.auteur;
  return e.categorieAction === "SECURITE"
    ? traduire("audit.libelles.compteInconnu")
    : traduire("audit.libelles.plateforme");
}

/** Ligne du tableau « Valeurs » : champ, valeur avant, valeur après (« — » si absente). */
export type LigneValeurs = { champ: string; avant: string; apres: string };

function enTexte(v: ValeurJson | undefined): string {
  if (v === undefined || v === null) return "—";
  if (typeof v === "number") return v.toLocaleString(locale());
  if (typeof v === "boolean") return v ? traduire("audit.libelles.oui") : traduire("audit.libelles.non");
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
  return [{ champ: traduire("audit.libelles.valeur"), avant: enTexte(avant), apres: enTexte(apres) }];
}

/** « 16/12 » depuis « 2026-12-16 ». */
const jourMoisCourt = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** Période d'un filtre : « 16/12 → 23/12 », « depuis le 16/12 », « jusqu'au 23/12 », ou null. */
export function libellePeriode(du?: string, au?: string): string | null {
  if (du && au)
    return du === au
      ? traduire("audit.libelles.le", { jour: jourMoisCourt(du) })
      : `${jourMoisCourt(du)} → ${jourMoisCourt(au)}`;
  if (du) return traduire("audit.libelles.depuisLe", { jour: jourMoisCourt(du) });
  if (au) return traduire("audit.libelles.jusquAu", { jour: jourMoisCourt(au) });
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
  if (libelles.action) parties.push(traduire("audit.libelles.action", { action: libelles.action }));
  if (libelles.deliberation) parties.push(libelles.deliberation);
  if (libelles.auteur) parties.push(traduire("audit.libelles.actionsDe", { auteur: libelles.auteur }));
  if (f.du && f.au)
    parties.push(traduire("audit.libelles.duAu", { du: jourMoisCourt(f.du), au: jourMoisCourt(f.au) }));
  else if (f.du) parties.push(traduire("audit.libelles.depuisLe", { jour: jourMoisCourt(f.du) }));
  else if (f.au) parties.push(traduire("audit.libelles.jusquAu", { jour: jourMoisCourt(f.au) }));
  if (f.texte) parties.push(traduire("audit.libelles.recherche", { texte: f.texte }));
  return parties.length > 0 ? parties.join(", ") : traduire("audit.libelles.toutLeJournal");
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
