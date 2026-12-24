import type { EtatDecision } from "@/modules/deliberation/types";

/**
 * M8 – Documents et statistiques : contrat des routes de delibera-core-api, le même que
 * delibera-frontoffice (src/modules/documents/types.ts). Seuls les champs utiles sont typés.
 */

/** GET /deliberations/{id}/proces-verbaux : du plus récent au plus ancien. */
export type ProcesVerbalVue = {
  id: number;
  deliberationId: number;
  numero: string;
  /** 1 au premier PV, puis + 1 à chaque génération. */
  version: number;
  /** Généré hors séance et avant la clôture : ne se signe pas. */
  projet: boolean;
  dateGeneration: string;
  generePar: string | null;
  taille: number;
  empreinteSha256: string;
  /** Empreinte SHA-256 des données du PV, imprimée en pied de page. */
  empreinteContenu: string;
  dateSignature: string | null;
  signePar: string | null;
};

/** Une ligne de GET /statistiques (aucune donnée nominative). */
export type LigneStatistiques = {
  provisoire: boolean;
  effectif: number;
  deliberes: number;
  admis: number;
  /** Admis / délibérés en pourcentage, à une décimale ; nul sans délibéré. */
  tauxAdmission: number | null;
  repartition: Partial<Record<EtatDecision, number>>;
  decisionsJury: number;
};

/** GET /statistiques?anneeId&niveauId. */
export type Statistiques = { provisoire: boolean; synthese: LigneStatistiques };

/** GET /statistiques/rattrapage?anneeId&niveauId. */
export type StatistiquesRattrapage = {
  provisoire: boolean;
  etudiantsAuRattrapage: number;
  admisGraceAuRattrapage: number;
  /** Crédits annuels gagnés en moyenne par étudiant au rattrapage ; nul sans étudiant. */
  creditsGagnesMoyenne: number | null;
};

/** GET /statistiques/jury?anneeId&niveauId. */
export type StatistiquesJury = {
  provisoire: boolean;
  propositionsModifiees: number;
  modifieesAvecRelevement: number;
  relevements: number;
};

/** Les trois réponses de l'onglet « Statistiques » d'une délibération. */
export type StatistiquesDeliberation = {
  ensemble: Statistiques;
  rattrapage: StatistiquesRattrapage;
  jury: StatistiquesJury;
};
