import { ErreurApi } from "@/lib/api/probleme";

import { FILTRES_DELIBERATIONS } from "./libelles";
import type {
  DecisionSaisie,
  Deliberation,
  Dossier,
  EtatDecision,
  LigneSituation,
  RechercheDeliberations,
  RechercheSituations,
  RelevementSaisi,
} from "./types";

/**
 * Données fictives de M7, en attendant l'API (config.deliberationDisponible). Noms, matricules et
 * notes inventés (loi n° 2024/017). Les valeurs calculées (écarts, propositions, options de
 * relèvement) sont écrites en dur : le client ne calcule rien (BNF02). Les nombres de crédits
 * n'apparaissent qu'ici, dans des données fictives.
 */

const DELIBERATIONS: Deliberation[] = [
  { id: 1, libelle: "Ing 1 · 2025-2026", niveau: "Ing 1", cycle: "Cycle ingénieur", annee: "2025-2026", statut: "EN_SEANCE", date: "2026-12-10", effectif: 12, seuil: 45, seuilLimite: 42, versionRegles: 3, qualiteJury: "PRESIDENT" },
  { id: 2, libelle: "Ing 3 · 2025-2026", niveau: "Ing 3", cycle: "Cycle ingénieur", annee: "2025-2026", statut: "PRE_DELIBEREE", date: "2026-12-12", effectif: 6, seuil: 45, seuilLimite: 42, versionRegles: 3, qualiteJury: "MEMBRE" },
  { id: 3, libelle: "Ing 2 · 2024-2025", niveau: "Ing 2", cycle: "Cycle ingénieur", annee: "2024-2025", statut: "CLOTUREE", date: "2025-07-04", effectif: 4, seuil: 45, seuilLimite: 42, versionRegles: 2, qualiteJury: null },
];

const PRENOMS = ["Aline", "Boris", "Carine", "Daniel", "Estelle", "Franck", "Grâce", "Hervé", "Inès", "Joël", "Kevin", "Laure"];
const NOMS = ["Abena", "Bella", "Chouapi", "Djomo", "Ekane", "Fotso", "Guiadem", "Hamadou", "Itoua", "Jiofack", "Kamga", "Lowe"];
const FILIERES = ["Génie logiciel", "Réseaux", "Systèmes embarqués"];
const PROPOSITIONS: EtatDecision[] = [
  "ADMIS", "ADMIS", "A_DELIBERER", "ADMIS", "AJOURNE", "A_DELIBERER",
  "ADMIS_APRES_RATTRAPAGE", "BLOQUE_POUR_DETTE", "ADMIS", "A_DELIBERER", "ADMIS", "AJOURNE",
];

function lignes(deliberation: Deliberation): LigneSituation[] {
  return Array.from({ length: deliberation.effectif }, (_, i) => {
    const proposition = PROPOSITIONS[i % PROPOSITIONS.length];
    const creditsAnnuels = proposition === "A_DELIBERER" ? 42 + (i % 3) : proposition === "AJOURNE" ? 30 + i : 52 + (i % 8);
    return {
      situationId: deliberation.id * 100 + i + 1,
      propositionId: deliberation.id * 1000 + i + 1,
      matricule: `FX${deliberation.annee.slice(2, 4)}${String(deliberation.id * 100 + i + 1).padStart(4, "0")}`,
      nom: NOMS[i % NOMS.length],
      prenom: PRENOMS[i % PRENOMS.length],
      filiere: FILIERES[i % FILIERES.length],
      creditsAnnuels,
      creditsCumules: creditsAnnuels + 60 * (Number(deliberation.niveau.slice(-1)) - 1),
      seuil: 45,
      seuilLimite: 42,
      ecart: creditsAnnuels - 45,
      proposition,
      decisionJury: deliberation.statut === "CLOTUREE" ? (proposition === "A_DELIBERER" ? "ADMIS" : proposition) : null,
    };
  });
}

const SITUATIONS = new Map<number, LigneSituation[]>(DELIBERATIONS.map((d) => [d.id, lignes(d)]));
const VERROUS = new Map<number, number>();
const MOTIFS = new Map<number, string>();

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

function trouverLigne(situationId: number): { ligne: LigneSituation; deliberation: Deliberation } {
  for (const deliberation of DELIBERATIONS) {
    const ligne = SITUATIONS.get(deliberation.id)?.find((l) => l.situationId === situationId);
    if (ligne) return { ligne, deliberation };
  }
  throw new ErreurApi({ status: 404 });
}

export async function deliberationsFictives(
  jurys: readonly { deliberationId: number }[],
  voitTout: boolean,
  recherche: RechercheDeliberations = {},
): Promise<Deliberation[]> {
  await attendre(300);
  const statuts = FILTRES_DELIBERATIONS.find((f) => f.valeur === (recherche.etat ?? "TOUTES"))?.statuts ?? null;
  const texte = recherche.texte?.trim().toLowerCase() ?? "";
  // Un membre de jury ne voit que les délibérations de ses jurys (filtrage par l'API).
  return DELIBERATIONS.filter((d) => voitTout || jurys.some((j) => j.deliberationId === d.id))
    .filter((d) => !statuts || (statuts as readonly string[]).includes(d.statut))
    .filter((d) => !texte || `${d.libelle} ${d.niveau} ${d.cycle}`.toLowerCase().includes(texte));
}

export async function deliberationFictive(id: number): Promise<Deliberation> {
  await attendre(150);
  const deliberation = DELIBERATIONS.find((d) => d.id === id);
  if (!deliberation) throw new ErreurApi({ status: 404 });
  return deliberation;
}

export async function situationsFictives(id: number, recherche: RechercheSituations = {}): Promise<LigneSituation[]> {
  await attendre(300);
  const texte = recherche.texte?.trim().toLowerCase() ?? "";
  return (SITUATIONS.get(id) ?? []).filter(
    (l) => !texte || `${l.matricule} ${l.prenom} ${l.nom}`.toLowerCase().includes(texte),
  );
}

export async function dossierFictif(situationId: number): Promise<Dossier> {
  await attendre(250);
  const { ligne, deliberation } = trouverLigne(situationId);
  const enEchec = ligne.creditsAnnuels < ligne.seuil;
  return {
    ...ligne,
    deliberationId: deliberation.id,
    deliberationCloturee: deliberation.statut === "CLOTUREE",
    creditsMax: 60,
    verrou: VERROUS.get(situationId) ?? 1,
    version: VERROUS.get(situationId) ?? 1,
    regleAppliquee:
      ligne.proposition === "A_DELIBERER"
        ? "R2 · Passage dans la marge : entre le seuil limite et le seuil, le jury statue."
        : ligne.proposition === "BLOQUE_POUR_DETTE"
          ? "R4 · Dette d'une année antérieure : le passage attend la validation de la dette."
          : enEchec
            ? "R3 · Sous le seuil limite : l'étudiant est ajourné."
            : "R1 · Passage de droit : seuil de crédits atteint.",
    conditionEnEchec: enEchec ? "UE fondamentale ISI1100 non validée" : null,
    dettes: ligne.proposition === "BLOQUE_POUR_DETTE" ? 1 : 0,
    ecNonValides: enEchec
      ? [
          { resultatEcId: situationId * 10 + 1, code: "ISI1101", libelle: "Logique", ue: "ISI1100", note: 8.5, credits: 3 },
          { resultatEcId: situationId * 10 + 2, code: "ISI1107", libelle: "Bases de données", ue: "ISI1100", note: 9.25, credits: 2 },
          { resultatEcId: situationId * 10 + 3, code: "ISI1201", libelle: "Analyse", ue: "ISI1200", note: 7.75, credits: 4 },
        ]
      : [],
    optionsRelevement:
      ligne.proposition === "A_DELIBERER"
        ? [
            { resultatEcId: situationId * 10 + 2, codeEc: "ISI1107", ec: "ISI1107 Bases de données", noteActuelle: 9.25, noteCible: 10, pointsAjoutes: 0.75, creditsObtenus: 2 },
            { resultatEcId: situationId * 10 + 1, codeEc: "ISI1101", ec: "ISI1101 Logique", noteActuelle: 8.5, noteCible: 10, pointsAjoutes: 1.5, creditsObtenus: 3 },
          ]
        : [],
    uePrioritaires: enEchec ? [{ code: "ISI1100", libelle: "Informatique fondamentale" }] : [],
    uesNonValidees: enEchec
      ? [
          { code: "ISI1100", libelle: "Informatique fondamentale", credits: 5 },
          { code: "ISI1200", libelle: "Mathématiques pour l’ingénieur", credits: 4 },
        ]
      : [],
    motifDecision: MOTIFS.get(situationId) ?? null,
  };
}

function verifierModifiable(situationId: number, verrou: number) {
  const { deliberation } = trouverLigne(situationId);
  if (deliberation.statut === "CLOTUREE") {
    throw new ErreurApi({ status: 422, code: "DELIBERATION_NON_MODIFIABLE", detail: "Cette délibération est clôturée." });
  }
  if ((VERROUS.get(situationId) ?? 1) !== verrou) {
    throw new ErreurApi({ status: 409, code: "MODIFICATION_CONCURRENTE" });
  }
}

export async function deciderFictif(situationId: number, saisie: DecisionSaisie): Promise<void> {
  await attendre(400);
  verifierModifiable(situationId, saisie.verrou);
  if (!saisie.motif.trim()) {
    throw new ErreurApi({ status: 422, code: "MOTIF_OBLIGATOIRE", violations: [{ champ: "motif", message: "Le motif est obligatoire." }] });
  }
  const { ligne } = trouverLigne(situationId);
  ligne.decisionJury = saisie.etat;
  MOTIFS.set(situationId, saisie.motif.trim());
  VERROUS.set(situationId, saisie.verrou + 1);
}

export async function releverFictif(situationId: number, saisie: RelevementSaisi): Promise<void> {
  await attendre(400);
  verifierModifiable(situationId, saisie.verrou);
  // Le recalcul (nouvelle version de la situation) est fait par l'API ; ici, seule la version change.
  VERROUS.set(situationId, saisie.verrou + 1);
}
