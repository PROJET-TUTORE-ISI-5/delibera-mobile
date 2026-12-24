/**
 * Règles du mot de passe (politique de delibera-core-api, CU18), cochées au fil de la saisie
 * (maquette « Nouveau mot de passe »). Une aide seulement : l'API reste seule juge.
 */

export const CRITERES_MOT_DE_PASSE = [
  {
    cle: "LONGUEUR_MIN",
    libelle: "10 caractères au minimum",
    respecte: (m: string) => [...m].length >= 10,
  },
  {
    cle: "MAJUSCULE",
    libelle: "Une majuscule",
    respecte: (m: string) => /\p{Lu}/u.test(m),
  },
  {
    cle: "MINUSCULE",
    libelle: "Une minuscule",
    respecte: (m: string) => /\p{Ll}/u.test(m),
  },
  {
    cle: "CHIFFRE",
    libelle: "Un chiffre",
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
      ? { remplis, libelle: "très bonne", ton: "vert" }
      : remplis === 3
        ? { remplis, libelle: "bonne", ton: "vert" }
        : remplis === 2
          ? { remplis, libelle: "moyenne", ton: "orange" }
          : { remplis, libelle: "faible", ton: "rouge" };
  return { criteres, robustesse };
}

const REGLES: Record<string, string> = {
  LONGUEUR_MIN: "10 caractères au minimum",
  LONGUEUR_MAX: "trop long",
  MAJUSCULE: "une majuscule",
  MINUSCULE: "une minuscule",
  CHIFFRE: "un chiffre",
  CONTIENT_IDENTITE: "ne contient ni votre nom ni votre adresse",
  IDENTIQUE_ACTUEL: "différent du mot de passe actuel",
};

/** Message d'un refus MOT_DE_PASSE_NON_CONFORME (règles `reglesNonRespectees` de l'API). */
export function messageNonConforme(regles: unknown): string {
  const liste = Array.isArray(regles)
    ? regles.filter((r): r is string => typeof r === "string")
    : [];
  const textes = liste.map((r) => REGLES[r] ?? r);
  return textes.length > 0
    ? `Le mot de passe ne respecte pas ces règles : ${textes.join(", ")}.`
    : "Le mot de passe ne respecte pas toutes les règles.";
}
