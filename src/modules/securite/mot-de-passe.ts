import { traduire } from "@/i18n/traducteur";

/**
 * Règles du mot de passe (politique de delibera-core-api, CU18), cochées au fil de la saisie
 * (maquette « Nouveau mot de passe »). Une aide seulement : l'API reste seule juge. Libellés : clés
 * du catalogue, traduites à l'affichage (`useTexte`).
 */

export const CRITERES_MOT_DE_PASSE = [
  {
    cle: "LONGUEUR_MIN",
    libelle: "auth.motDePasse.criteres.LONGUEUR_MIN",
    respecte: (m: string) => [...m].length >= 10,
  },
  {
    cle: "MAJUSCULE",
    libelle: "auth.motDePasse.criteres.MAJUSCULE",
    respecte: (m: string) => /\p{Lu}/u.test(m),
  },
  {
    cle: "MINUSCULE",
    libelle: "auth.motDePasse.criteres.MINUSCULE",
    respecte: (m: string) => /\p{Ll}/u.test(m),
  },
  {
    cle: "CHIFFRE",
    libelle: "auth.motDePasse.criteres.CHIFFRE",
    respecte: (m: string) => /\p{Nd}/u.test(m),
  },
] as const;

export type CleCritere = (typeof CRITERES_MOT_DE_PASSE)[number]["cle"];

export type Robustesse = {
  remplis: number;
  libelle: string;
  ton: "rouge" | "orange" | "vert";
};

/** Nombre de critères remplis et robustesse affichée sous le champ. */
export function evaluerMotDePasse(m: string): {
  criteres: Record<CleCritere, boolean>;
  robustesse: Robustesse;
} {
  const criteres = Object.fromEntries(
    CRITERES_MOT_DE_PASSE.map((c) => [c.cle, c.respecte(m)]),
  ) as Record<CleCritere, boolean>;
  const remplis = Object.values(criteres).filter(Boolean).length;
  const robustesse: Robustesse =
    remplis === CRITERES_MOT_DE_PASSE.length
      ? { remplis, libelle: traduire("auth.motDePasse.robustesse.tresBonne"), ton: "vert" }
      : remplis === 3
        ? { remplis, libelle: traduire("auth.motDePasse.robustesse.bonne"), ton: "vert" }
        : remplis === 2
          ? { remplis, libelle: traduire("auth.motDePasse.robustesse.moyenne"), ton: "orange" }
          : { remplis, libelle: traduire("auth.motDePasse.robustesse.faible"), ton: "rouge" };
  return { criteres, robustesse };
}

/** Règles connues du refus MOT_DE_PASSE_NON_CONFORME, au catalogue (`auth.motDePasse.regles.*`). */
const REGLES = new Set(["LONGUEUR_MIN", "LONGUEUR_MAX", "MAJUSCULE", "MINUSCULE", "CHIFFRE", "CONTIENT_IDENTITE", "IDENTIQUE_ACTUEL"]);

/** Message d'un refus MOT_DE_PASSE_NON_CONFORME (règles `reglesNonRespectees` de l'API). */
export function messageNonConforme(regles: unknown): string {
  const liste = Array.isArray(regles)
    ? regles.filter((r): r is string => typeof r === "string")
    : [];
  const textes = liste.map((r) => (REGLES.has(r) ? traduire(`auth.motDePasse.regles.${r}`) : r));
  return textes.length > 0
    ? traduire("auth.motDePasse.nonConformeListe", { regles: textes.join(", ") })
    : traduire("auth.motDePasse.nonConforme");
}
