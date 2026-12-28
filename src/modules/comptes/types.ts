import type { QualiteJury } from "@/lib/permissions";

/**
 * M1 – Comptes de l'école (CU12) : contrat de GET /utilisateurs et GET /utilisateurs/{id}
 * (UtilisateurResumeReponse, FicheUtilisateurReponse de delibera-core-api). La création d'un
 * compte et l'attribution des rôles restent sur le site web.
 */

export type StatutCompte =
  | "ACTIF"
  | "VERROUILLE"
  | "EN_ATTENTE_ACTIVATION"
  | "DESACTIVE"
  /** Compte d'une autre école invité ici, sans réponse encore (décision 0044 de l'API). */
  | "INVITATION_ENVOYEE";

/** Élément de GET /utilisateurs. */
export type CompteResume = {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  statut: StatutCompte;
  derniereConnexion: string | null;
  /** Libellés des rôles valables aujourd'hui. */
  roles: string[];
};

/** Page de Spring Data (sérialisée telle quelle par l'API). */
export type PageComptes = {
  content: CompteResume[];
  totalElements: number;
  number: number;
  last: boolean;
};

export type AffectationVue = {
  id: number;
  roleId: number;
  roleCode: string;
  roleLibelle: string;
  typePerimetre: "ECOLE" | "CYCLE" | "NIVEAU";
  perimetreId: number | null;
  perimetreLibelle: string | null;
  dateDebut: string;
  dateFin: string | null;
  /** L'affectation vaut aujourd'hui. */
  valide: boolean;
};

export type DesignationVue = {
  deliberationId: number;
  qualite: QualiteJury;
  annee: string;
  niveau: string;
  statut: string;
};

/** GET /utilisateurs/{id}, et réponse des actions sur un compte. */
export type FicheCompte = {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  statut: StatutCompte;
  /** null pour une invitation en attente : l'école ne voit que le nom et l'adresse. */
  creeLe: string | null;
  derniereConnexion: string | null;
  nbEchecs: number;
  verrouilleJusqua: string | null;
  sessionsOuvertes: number;
  doubleAuthentificationExigee: boolean;
  totpEnregistreLe: string | null;
  affectations: AffectationVue[];
  jurys: DesignationVue[];
};

/** Nombre de comptes par état (un appel par état, total de la page : décision 0036 de l'API). */
export type NombresComptes = Record<
  Exclude<StatutCompte, "INVITATION_ENVOYEE">,
  number
>;
