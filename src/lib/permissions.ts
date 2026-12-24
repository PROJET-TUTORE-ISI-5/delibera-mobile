/**
 * Codes de permission de la plateforme (cahier d'analyse §3.5). Ils servent seulement à adapter
 * l'interface : l'API vérifie chaque requête (algorithme A8). Repris de delibera-frontoffice.
 */
export type CodePermission =
  | "ECOLE_GERER"
  | "REFERENTIEL_GERER"
  | "REGLE_GERER"
  | "PARAM_GERER"
  | "UTILISATEUR_GERER"
  | "ROLE_GERER"
  | "JURY_CONSTITUER"
  | "DONNEES_IMPORTER"
  | "PREDELIB_LANCER"
  | "RATTRAPAGE_SAISIR"
  | "DOSSIER_CONSULTER"
  | "DOSSIER_STATUER"
  | "DELIB_VALIDER"
  | "PV_GENERER"
  | "RECLAMATION_TRAITER"
  | "REOUVERTURE_AUTORISER"
  | "STATS_CONSULTER"
  | "AUDIT_CONSULTER";

export type QualiteJury = "PRESIDENT" | "MEMBRE";

/** Droits d'un membre du jury, valables seulement pour SA délibération (A8, CU17). */
export const PERMISSIONS_JURY: Record<QualiteJury, readonly CodePermission[]> =
  {
    MEMBRE: ["DOSSIER_CONSULTER", "DOSSIER_STATUER"],
    PRESIDENT: [
      "DOSSIER_CONSULTER",
      "DOSSIER_STATUER",
      "DELIB_VALIDER",
      "PV_GENERER",
      "REOUVERTURE_AUTORISER",
    ],
  };

/** Désignation dans un jury (`jurys` de GET /moi), clôturés compris. */
export type DesignationJury = {
  deliberationId: number;
  qualite: QualiteJury;
  /** Code de l'année (« 2025-2026 »). */
  annee?: string;
  /** Code du niveau (« ING1 »). */
  niveau?: string;
  /** Statut de la délibération. */
  statut?: string;
};

export type Habilitations = {
  permissions: readonly string[];
  jurys: readonly DesignationJury[];
};

/** Vrai si l'une des permissions est accordée par un rôle (hors droits de jury). */
export function aUneDesPermissions(
  h: Habilitations,
  codes: readonly CodePermission[],
): boolean {
  return codes.some((c) => h.permissions.includes(c));
}

/** Vrai si la permission est accordée par un rôle, ou par le jury de cette délibération. */
export function peutSurDeliberation(
  h: Habilitations,
  code: CodePermission,
  deliberationId: number,
): boolean {
  if (h.permissions.includes(code)) return true;
  return h.jurys.some(
    (j) =>
      j.deliberationId === deliberationId &&
      PERMISSIONS_JURY[j.qualite].includes(code),
  );
}

/** Onglets de l'espace connecté, entre Accueil (premier) et Compte (dernier), par priorité. */
export const ONGLETS = [
  "deliberations",
  "imports",
  "comptes",
  "jurys",
  "ecoles",
  "journal",
] as const;
export type NomOnglet = (typeof ONGLETS)[number];

/** Nombre d'onglets entre Accueil et Compte : la barre en a 5 au plus. */
export const ONGLETS_CENTRAUX_MAX = 3;

/**
 * Espaces ouverts au compte, selon ses habilitations (docs/perimetre.md) : chaque rôle ouvre les
 * siens (maquette mobile v2, sections 1 à 8). Un compte qui cumule des rôles a leur union.
 */
export function espacesVisibles(h: Habilitations): Record<NomOnglet, boolean> {
  return {
    deliberations:
      h.jurys.length > 0 ||
      aUneDesPermissions(h, [
        "DOSSIER_CONSULTER",
        "PREDELIB_LANCER",
        "RATTRAPAGE_SAISIR",
        "RECLAMATION_TRAITER",
      ]),
    imports: aUneDesPermissions(h, ["DONNEES_IMPORTER"]),
    comptes: aUneDesPermissions(h, ["UTILISATEUR_GERER"]),
    jurys: aUneDesPermissions(h, ["JURY_CONSTITUER"]),
    ecoles: aUneDesPermissions(h, ["ECOLE_GERER"]),
    journal: aUneDesPermissions(h, ["AUDIT_CONSULTER"]),
  };
}

/**
 * Onglets de la barre entre Accueil et Compte (choix de l'équipe du 24/12/2026) : les trois
 * premiers espaces ouverts, dans l'ordre de ONGLETS. Les autres restent joignables depuis l'accueil.
 */
export function ongletsDeLaBarre(h: Habilitations): NomOnglet[] {
  const espaces = espacesVisibles(h);
  return ONGLETS.filter((o) => espaces[o]).slice(0, ONGLETS_CENTRAUX_MAX);
}
