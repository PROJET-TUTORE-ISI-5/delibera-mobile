import { ErreurApi } from "@/lib/api/probleme";
import { relevementsDe, situationsDe } from "@/modules/deliberation/fictif";
import type { EtatDecision } from "@/modules/deliberation/types";

import type { ProcesVerbalVue, StatistiquesDeliberation } from "./types";

/**
 * Données fictives de M8 (mode fictif) au format de l'API : PV, fichiers PDF, statistiques.
 * Aucune donnée réelle (loi n° 2024/017) ; les chiffres sont dénombrés sur les dossiers fictifs.
 */

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));
const copie = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

const PVS: ProcesVerbalVue[] = [
  { id: 42, deliberationId: 1, numero: "EDE-PV-2026-0004", version: 2, projet: false, dateGeneration: "2026-12-10T16:05:00", generePar: "Awa Ndongo", taille: 48_213, empreinteSha256: "9b1d4e0c55aa", empreinteContenu: "3f9a1c07e2b84d6f90a1c21e", dateSignature: null, signePar: null },
  { id: 41, deliberationId: 1, numero: "EDE-PV-2026-0004", version: 1, projet: true, dateGeneration: "2026-12-09T11:20:00", generePar: "Awa Ndongo", taille: 47_900, empreinteSha256: "77c0aa1290fe", empreinteContenu: "a81b02c4d5e6f708192a3b4c", dateSignature: null, signePar: null },
  { id: 51, deliberationId: 4, numero: "EDE-PV-2026-0005", version: 1, projet: false, dateGeneration: "2026-12-22T15:40:00", generePar: "Boris Bella", taille: 49_120, empreinteSha256: "e2a4c6f80b17", empreinteContenu: "0a1b2c3d4e5f60718293a4b5", dateSignature: "2026-12-22T15:55:00", signePar: "Boris Bella" },
  { id: 31, deliberationId: 3, numero: "EDE-PV-2026-0002", version: 1, projet: false, dateGeneration: "2026-12-18T13:00:00", generePar: "Awa Ndongo", taille: 51_004, empreinteSha256: "c4e1f20a9b33", empreinteContenu: "5d6e7f8091a2b3c4d5e6f701", dateSignature: "2026-12-18T13:25:00", signePar: "Awa Ndongo" },
];

export async function procesVerbauxFictifs(deliberationId: number): Promise<ProcesVerbalVue[]> {
  await attendre(250);
  return copie(PVS.filter((p) => p.deliberationId === deliberationId).sort((a, b) => b.version - a.version));
}

export async function signerFictif(pvId: number): Promise<ProcesVerbalVue> {
  await attendre(400);
  const pv = PVS.find((p) => p.id === pvId);
  if (!pv) throw new ErreurApi({ status: 404, code: "RESSOURCE_INTROUVABLE" });
  if (pv.dateSignature) throw new ErreurApi({ status: 409, code: "PV_DEJA_SIGNE", detail: "Ce PV est déjà signé." });
  if (pv.projet) throw new ErreurApi({ status: 422, code: "PV_NON_SIGNABLE", detail: "Un projet de PV ne se signe pas." });
  pv.dateSignature = new Date().toISOString();
  pv.signePar = "Awa Ndongo";
  return copie(pv);
}

/** PDF minimal (une page vide) : le vrai document vient de l'API. */
export async function pdfFictif(): Promise<ArrayBuffer> {
  await attendre(300);
  const texte =
    "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
    "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n";
  return new TextEncoder().encode(texte).buffer as ArrayBuffer;
}

export async function statistiquesFictives(deliberationId: number, provisoire: boolean): Promise<StatistiquesDeliberation> {
  await attendre(300);
  const liste = situationsDe(deliberationId);
  const repartition: Partial<Record<EtatDecision, number>> = {};
  for (const s of liste) repartition[s.etatRetenu] = (repartition[s.etatRetenu] ?? 0) + 1;
  const deliberes = liste.filter((s) => s.etatRetenu !== "A_DELIBERER").length;
  const admis = (repartition.ADMIS ?? 0) + (repartition.ADMIS_APRES_RATTRAPAGE ?? 0);
  const decisions = liste.filter((s) => s.etatDecide).length;
  return {
    ensemble: {
      provisoire,
      synthese: {
        provisoire,
        effectif: liste.length,
        deliberes,
        admis,
        // Valeur fictive écrite comme l'API la renverrait (pourcentage à une décimale).
        tauxAdmission: deliberes === 0 ? null : Math.round((admis / deliberes) * 1000) / 10,
        repartition,
        decisionsJury: decisions,
      },
    },
    rattrapage: { provisoire, etudiantsAuRattrapage: 5, admisGraceAuRattrapage: 1, creditsGagnesMoyenne: 4.2 },
    jury: {
      provisoire,
      propositionsModifiees: liste.filter((s) => s.etatDecide && s.etatDecide !== s.etatPropose && s.etatPropose !== "A_DELIBERER").length,
      modifieesAvecRelevement: 0,
      relevements: relevementsDe(deliberationId),
    },
  };
}
