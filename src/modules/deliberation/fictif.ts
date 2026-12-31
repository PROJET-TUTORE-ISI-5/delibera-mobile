import { ErreurApi } from "@/lib/api/probleme";

import type {
  DeliberationVue,
  DonneesDecision,
  DonneesRelevement,
  DossierVue,
  EtatDecision,
  MembreJuryVue,
  RegleFigee,
  RapportCloture,
  ReclamationVue,
  RelevementVue,
  SituationVue,
  SyntheseDeliberation,
  UEVue,
} from "./types";

/**
 * Données fictives de M7 (mode fictif : développement ou build de démonstration), au format des
 * réponses de l'API. Noms, matricules et notes inventés (loi n° 2024/017). Les valeurs calculées
 * (propositions, options de relèvement, UE prioritaires) sont écrites en dur : le client ne
 * calcule rien (BNF02).
 */

/** Compte fictif de la session (securite/fictif.ts) : président des jurys 1 et 3, membre du 2. */
const MOI = 12;

const REGLES: RegleFigee[] = [
  {
    id: 21,
    code: "R-ING",
    version: 3,
    filiere: null,
    specialite: null,
    conditions: [
      {
        variable: "CREDITS_ANNUELS",
        operateur: "SUP_EGAL",
        valeur: 45,
        seuilLimite: 42,
      },
    ],
  },
];

function jury(
  president: number,
  membre: number,
  designation: string,
): MembreJuryVue[] {
  return [
    {
      utilisateurId: president,
      nomComplet: president === MOI ? "Awa Ndongo" : "Boris Bella",
      qualite: "PRESIDENT",
      dateDesignation: designation,
      compteActif: true,
    },
    {
      utilisateurId: membre,
      nomComplet: membre === MOI ? "Awa Ndongo" : "Carine Chouapi",
      qualite: "MEMBRE",
      dateDesignation: designation,
      compteActif: true,
    },
  ];
}

const BASE = {
  anneeStatut: "OUVERTE",
  cycleId: 1,
  cycleLibelle: "Cycle ingénieur",
  parametres: { id: 5, version: 2 },
  verrou: 1,
} as const;

const DELIBERATIONS: DeliberationVue[] = [
  {
    ...BASE,
    id: 1,
    anneeId: 26,
    anneeCode: "2025-2026",
    niveauId: 1,
    niveauCode: "ING1",
    statut: "EN_SEANCE",
    regles: REGLES,
    jury: jury(MOI, 31, "2026-11-28"),
    datePreDeliberation: "2026-12-08T10:02:00",
    dateSeance: "2026-12-10T09:00:00",
    dateCloture: null,
    datePublication: null,
    delaiReclamationJours: 7,
    finDelaiReclamation: null,
  },
  {
    ...BASE,
    id: 2,
    anneeId: 26,
    anneeCode: "2025-2026",
    niveauId: 3,
    niveauCode: "ING3",
    statut: "PRE_DELIBEREE",
    regles: REGLES,
    jury: [
      ...jury(32, MOI, "2026-12-15"),
      {
        utilisateurId: 35,
        nomComplet: "Ernest Onana",
        qualite: "MEMBRE",
        dateDesignation: "2026-12-15",
        compteActif: false,
      },
    ],
    datePreDeliberation: "2026-12-08T11:20:00",
    dateSeance: null,
    dateCloture: null,
    datePublication: null,
    delaiReclamationJours: 7,
    finDelaiReclamation: null,
  },
  {
    ...BASE,
    anneeStatut: "CLOTUREE",
    id: 3,
    anneeId: 25,
    anneeCode: "2024-2025",
    niveauId: 2,
    niveauCode: "ING2",
    statut: "CLOTUREE",
    regles: REGLES,
    jury: jury(MOI, 31, "2026-11-20"),
    datePreDeliberation: "2026-12-12T10:00:00",
    dateSeance: "2026-12-15T09:00:00",
    dateCloture: "2026-12-18T13:30:00",
    datePublication: "2026-12-19T09:15:00",
    delaiReclamationJours: 7,
    finDelaiReclamation: "2026-12-26",
  },
  // Clôturée, PV signé, pas encore publiée (publication par le gestionnaire).
  {
    ...BASE,
    anneeStatut: "CLOTUREE",
    id: 4,
    anneeId: 25,
    anneeCode: "2024-2025",
    niveauId: 4,
    niveauCode: "ING4",
    statut: "CLOTUREE",
    regles: REGLES,
    jury: jury(33, 34, "2026-12-01"),
    datePreDeliberation: "2026-12-15T10:00:00",
    dateSeance: "2026-12-19T09:00:00",
    dateCloture: "2026-12-22T16:00:00",
    datePublication: null,
    delaiReclamationJours: 7,
    finDelaiReclamation: null,
  },
];

const PRENOMS = [
  "Aline",
  "Boris",
  "Carine",
  "Daniel",
  "Estelle",
  "Franck",
  "Grâce",
  "Hervé",
  "Inès",
  "Joël",
  "Kevin",
  "Laure",
];
const NOMS = [
  "Abena",
  "Bella",
  "Chouapi",
  "Djomo",
  "Ekane",
  "Fotso",
  "Guiadem",
  "Hamadou",
  "Itoua",
  "Jiofack",
  "Kamga",
  "Lowe",
];
const FILIERES = ["Génie logiciel", "Réseaux", "Systèmes embarqués"];
const PROPOSITIONS: EtatDecision[] = [
  "ADMIS",
  "ADMIS",
  "SOUS_CONDITION",
  "A_DELIBERER",
  "ADMIS",
  "AJOURNE",
  "ADMIS",
  "BLOQUE_POUR_DETTE",
  "ADMIS",
  "A_DELIBERER",
  "ADMIS",
  "AJOURNE",
];
const EFFECTIFS: Record<number, number> = { 1: 12, 2: 6, 3: 12, 4: 9 };

function creditsDe(etat: EtatDecision, i: number): number {
  if (etat === "A_DELIBERER") return 42 + (i % 2);
  if (etat === "AJOURNE") return 33 + (i % 4);
  if (etat === "SOUS_CONDITION") return 44;
  return 47 + (i % 8);
}

function explication(etat: EtatDecision): string {
  switch (etat) {
    case "A_DELIBERER":
      return "Passage dans la marge : entre le seuil limite et le seuil, le jury statue.";
    case "AJOURNE":
      return "Sous le seuil limite : l'étudiant reprend l'année.";
    case "SOUS_CONDITION":
      return "Passage sous condition de valider l'UE fondamentale ISI1100.";
    case "BLOQUE_POUR_DETTE":
      return "Dette d'une année antérieure non soldée.";
    default:
      return "Passage de droit : seuil de crédits atteint.";
  }
}

function situations(d: DeliberationVue): SituationVue[] {
  const niveau = Number(d.niveauCode.slice(-1));
  return Array.from({ length: EFFECTIFS[d.id] ?? 0 }, (_, i) => {
    const etat = PROPOSITIONS[i % PROPOSITIONS.length]!;
    const creditsAnnuels = creditsDe(etat, i);
    const decide =
      d.statut === "CLOTUREE"
        ? etat === "A_DELIBERER"
          ? "ADMIS"
          : etat
        : null;
    return {
      id: d.id * 100 + i + 1,
      propositionId: d.id * 1000 + i + 1,
      inscriptionAnnuelleId: d.id * 10_000 + i + 1,
      matricule: `FX${d.anneeCode.slice(2, 4)}-${String(d.id * 100 + i + 1).padStart(4, "0")}`,
      nom: NOMS[i % NOMS.length]!,
      prenom: PRENOMS[i % PRENOMS.length]!,
      filiere: FILIERES[i % FILIERES.length]!,
      version: 1,
      creditsAnnuels,
      creditsCumules: creditsAnnuels + 60 * (niveau - 1),
      creditsReputes: 0,
      detteTotale: etat === "BLOQUE_POUR_DETTE" ? 4 : 0,
      moyenne: Math.round((8 + creditsAnnuels / 7) * 100) / 100,
      incomplete: d.id === 1 && i === 9,
      etatPropose: etat,
      explication: explication(etat),
      regle: "R-ING",
      regleVersion: 3,
      etatDecide: decide,
      etatRetenu: decide ?? etat,
      verrou: 1,
    };
  });
}

const SITUATIONS = new Map<number, SituationVue[]>(
  DELIBERATIONS.map((d) => [d.id, situations(d)]),
);
const DECISIONS = new Map<
  number,
  { motif: string; uesExigees: string[]; date: string }
>();
/** Versions antérieures, gardées en lecture seule après un relèvement (clé : id de version). */
const ANCIENNES = new Map<number, { s: SituationVue; d: DeliberationVue }>();
const RELEVEMENTS = new Map<number, RelevementVue[]>();
/** Versions de chaque dossier (clé : inscription), de la plus ancienne à la plus récente. */
const VERSIONS = new Map<
  number,
  { situationId: number; numero: number; dateCalcul: string }[]
>();

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));
const copie = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

function trouver(situationId: number): { s: SituationVue; d: DeliberationVue } {
  const ancienne = ANCIENNES.get(situationId);
  if (ancienne) return ancienne;
  for (const d of DELIBERATIONS) {
    const s = SITUATIONS.get(d.id)?.find((x) => x.id === situationId);
    if (s) return { s, d };
  }
  throw new ErreurApi({ status: 404, code: "RESSOURCE_INTROUVABLE" });
}

export async function deliberationsFictives(): Promise<DeliberationVue[]> {
  await attendre(300);
  // La liste de l'API ne contient pas les règles figées.
  return DELIBERATIONS.map((d) => ({ ...copie(d), regles: [] }));
}

export async function deliberationFictive(
  id: number,
): Promise<DeliberationVue> {
  await attendre(150);
  const d = DELIBERATIONS.find((x) => x.id === id);
  if (!d) throw new ErreurApi({ status: 404, code: "RESSOURCE_INTROUVABLE" });
  return copie(d);
}

export async function situationsFictives(id: number): Promise<SituationVue[]> {
  await attendre(300);
  return copie(SITUATIONS.get(id) ?? []);
}

function ues(s: SituationVue): UEVue[] {
  const enEchec = s.etatPropose !== "ADMIS";
  const ec = (
    k: number,
    code: string,
    libelle: string,
    credits: number,
    note: number,
  ) => ({
    resultatEcId: s.id * 10 + k,
    code,
    libelle,
    credits,
    noteEC: note,
    noteRelevee: null,
    noteRetenue: note,
    valide: note >= 10,
    eliminatoire: false,
    incomplet: false,
    creditsAcquis: note >= 10 ? credits : 0,
  });
  const fondamentale = [
    ec(1, "ISI1101", "Logique", 3, enEchec ? 8.5 : 12),
    ec(2, "ISI1107", "Bases de données", 2, enEchec ? 9.25 : 13.5),
  ];
  const maths = [ec(3, "ISI1201", "Analyse", 4, enEchec ? 7.75 : 11)];
  const acquis = enEchec ? 0 : 9;
  // Le reste de la maquette (60 crédits), regroupé : ses crédits acquis complètent les crédits annuels.
  const autres = {
    maquetteUeId: 1900,
    code: "ISI1900",
    libelle: "Autres enseignements",
    credits: 51,
    moyenne: 12,
    complete: true,
    valide: true,
    creditsAcquis: Math.min(51, s.creditsAnnuels - acquis),
    ecs: [],
  };
  return [
    autres,
    {
      maquetteUeId: 1100,
      code: "ISI1100",
      libelle: "Informatique fondamentale",
      credits: 5,
      moyenne: enEchec ? 8.8 : 12.6,
      complete: true,
      valide: !enEchec,
      creditsAcquis: enEchec ? 0 : 5,
      ecs: fondamentale,
    },
    {
      maquetteUeId: 1200,
      code: "ISI1200",
      libelle: "Mathématiques pour l’ingénieur",
      credits: 4,
      moyenne: enEchec ? 7.75 : 11,
      complete: true,
      valide: !enEchec,
      creditsAcquis: enEchec ? 0 : 4,
      ecs: maths,
    },
  ];
}

export async function dossierFictif(situationId: number): Promise<DossierVue> {
  await attendre(250);
  const { s, d } = trouver(situationId);
  const enEchec = s.etatPropose !== "ADMIS";
  const decision = DECISIONS.get(s.id);
  const enVigueur = !ANCIENNES.has(s.id);
  const calcul = d.datePreDeliberation ?? "2026-12-08T10:02:00";
  const versions = VERSIONS.get(s.inscriptionAnnuelleId) ?? [
    { situationId: s.id, numero: 1, dateCalcul: calcul },
  ];
  const derniere = versions[versions.length - 1]!.situationId;
  return copie({
    deliberationId: d.id,
    situation: s,
    enVigueur,
    dateCalcul:
      versions.find((v) => v.situationId === s.id)?.dateCalcul ?? calcul,
    ues: ues(s),
    dettes:
      s.detteTotale > 0
        ? [
            {
              ec: "ISI1003 Algèbre",
              credits: 4,
              niveauOrigine: "ING1",
              anneeOrigine: "2024-2025",
            },
          ]
        : [],
    options:
      enVigueur && s.etatPropose === "A_DELIBERER" && s.version === 1
        ? [
            {
              resultatEcId: s.id * 10 + 2,
              ec: "ISI1107 Bases de données",
              noteActuelle: 9.25,
              noteCible: 10,
              pointsAjoutes: 0.75,
              creditsObtenus: 2,
              rang: 1,
            },
            {
              resultatEcId: s.id * 10 + 1,
              ec: "ISI1101 Logique",
              noteActuelle: 8.5,
              noteCible: 10,
              pointsAjoutes: 1.5,
              creditsObtenus: 3,
              rang: 2,
            },
          ]
        : [],
    uesPrioritaires: enEchec
      ? [
          {
            maquetteUeId: 1100,
            ue: "ISI1100 Informatique fondamentale",
            creditsApportes: 5,
            ecart: 2,
            rang: 1,
          },
        ]
      : [],
    decision: s.etatDecide
      ? {
          id: s.id,
          etat: s.etatDecide,
          motif: decision?.motif ?? "Conforme aux règles de passage.",
          auteur: "Awa Ndongo",
          dateDecision: decision?.date ?? "2026-12-10T17:00:00",
          uesExigees: decision?.uesExigees ?? [],
        }
      : null,
    relevements: RELEVEMENTS.get(s.id) ?? [],
    versions: versions.map((v) => {
      const x = v.situationId === s.id ? s : trouver(v.situationId).s;
      return {
        ...v,
        enVigueur: v.situationId === derniere,
        etatPropose: x.etatPropose,
        creditsAnnuels: x.creditsAnnuels,
      };
    }),
  });
}

function verifierModifiable(
  s: SituationVue,
  d: DeliberationVue,
  verrou: number,
) {
  if (d.statut !== "EN_SEANCE" && d.statut !== "ROUVERTE") {
    throw new ErreurApi({
      status: 422,
      code: "DELIBERATION_NON_MODIFIABLE",
      detail: "La séance n'est pas ouverte.",
    });
  }
  if (ANCIENNES.has(s.id) || s.verrou !== verrou)
    throw new ErreurApi({ status: 409, code: "MODIFICATION_CONCURRENTE" });
}

function exigerMotif(motif: string) {
  if (!motif.trim()) {
    throw new ErreurApi({
      status: 422,
      code: "MOTIF_OBLIGATOIRE",
      violations: [{ champ: "motif", message: "Le motif est obligatoire." }],
    });
  }
}

export async function statuerFictif(
  propositionId: number,
  donnees: DonneesDecision,
): Promise<DossierVue> {
  await attendre(400);
  const d = DELIBERATIONS.find((x) =>
    SITUATIONS.get(x.id)?.some((s) => s.propositionId === propositionId),
  );
  const s = d
    ? SITUATIONS.get(d.id)?.find((x) => x.propositionId === propositionId)
    : undefined;
  if (!s || !d)
    throw new ErreurApi({ status: 404, code: "RESSOURCE_INTROUVABLE" });
  verifierModifiable(s, d, donnees.verrou);
  exigerMotif(donnees.motif);
  s.etatDecide = donnees.etat;
  s.etatRetenu = donnees.etat;
  s.verrou += 1;
  const codes = ues(s)
    .filter((u) => donnees.maquetteUeIds.includes(u.maquetteUeId))
    .map((u) => u.code);
  DECISIONS.set(s.id, {
    motif: donnees.motif.trim(),
    uesExigees: codes,
    date: new Date().toISOString(),
  });
  return dossierFictif(s.id);
}

export async function confirmerEnLotFictif(
  deliberationId: number,
  propositionIds: number[],
  motif: string,
): Promise<number> {
  await attendre(400);
  exigerMotif(motif);
  const d = DELIBERATIONS.find((x) => x.id === deliberationId);
  if (!d) throw new ErreurApi({ status: 404, code: "RESSOURCE_INTROUVABLE" });
  let nombre = 0;
  for (const s of SITUATIONS.get(d.id) ?? []) {
    // Les dossiers à délibérer, ou déjà décidés, se tranchent un par un (maquette).
    if (
      !propositionIds.includes(s.propositionId) ||
      s.etatDecide ||
      s.etatPropose === "A_DELIBERER"
    )
      continue;
    verifierModifiable(s, d, s.verrou);
    s.etatDecide = s.etatPropose;
    s.etatRetenu = s.etatPropose;
    s.verrou += 1;
    DECISIONS.set(s.id, {
      motif: motif.trim(),
      uesExigees: [],
      date: new Date().toISOString(),
    });
    nombre += 1;
  }
  return nombre;
}

export async function releverFictif(
  resultatEcId: number,
  donnees: DonneesRelevement,
): Promise<DossierVue> {
  await attendre(400);
  const { s, d } = trouver(Math.floor(resultatEcId / 10));
  verifierModifiable(s, d, donnees.verrou);
  exigerMotif(donnees.motif);
  if (!(donnees.nouvelleNote <= 20)) {
    throw new ErreurApi({
      status: 422,
      code: "RELEVEMENT_INVALIDE",
      detail: "La note relevée doit être au plus 20.",
    });
  }
  // Le recalcul est fait par l'API : ici, la nouvelle version reprend la proposition « Admis »
  // (le relèvement fictif comble l'écart). L'ancienne version reste consultable.
  const liste = SITUATIONS.get(d.id)!;
  const ec = ues(s)
    .flatMap((u) => u.ecs)
    .find((e) => e.resultatEcId === resultatEcId);
  const ancienne = copie(s);
  ANCIENNES.set(ancienne.id, { s: ancienne, d });
  const nouvelle: SituationVue = {
    ...s,
    id: s.id + 50,
    version: s.version + 1,
    creditsAnnuels: s.creditsAnnuels + (ec?.credits ?? 0),
    etatPropose: "ADMIS",
    explication: explication("ADMIS"),
    etatDecide: null,
    etatRetenu: "ADMIS",
    verrou: 1,
  };
  liste.splice(liste.indexOf(s), 1, nouvelle);
  const maintenant = new Date().toISOString();
  const versions = VERSIONS.get(s.inscriptionAnnuelleId) ?? [
    {
      situationId: s.id,
      numero: s.version,
      dateCalcul: d.datePreDeliberation ?? maintenant,
    },
  ];
  VERSIONS.set(s.inscriptionAnnuelleId, [
    ...versions,
    {
      situationId: nouvelle.id,
      numero: nouvelle.version,
      dateCalcul: maintenant,
    },
  ]);
  RELEVEMENTS.set(nouvelle.id, [
    {
      ec: ec ? `${ec.code} ${ec.libelle}` : "EC",
      ancienneValeur: ec?.noteRetenue ?? 0,
      nouvelleValeur: donnees.nouvelleNote,
      motif: donnees.motif.trim(),
      auteur: "Awa Ndongo",
      dateRelevement: maintenant,
    },
  ]);
  return dossierFictif(nouvelle.id);
}

// ---------------------------------------------------------------------------------------------
// Président du jury : synthèse et clôture, réclamations et réouverture.
// ---------------------------------------------------------------------------------------------

/** Délibération fictive modifiable (lecture et transitions de fictif-pilotage.ts). */
export function deliberationDe(id: number): DeliberationVue {
  const d = DELIBERATIONS.find((x) => x.id === id);
  if (!d) throw new ErreurApi({ status: 404, code: "RESSOURCE_INTROUVABLE" });
  return d;
}

/** Dossiers en vigueur d'une délibération (lecture pour documents/fictif.ts). */
export function situationsDe(id: number): readonly SituationVue[] {
  return SITUATIONS.get(id) ?? [];
}

/** Relèvements faits dans une délibération (fictif). */
export function relevementsDe(id: number): number {
  return (SITUATIONS.get(id) ?? []).filter((s) => RELEVEMENTS.has(s.id)).length;
}

export async function syntheseFictive(
  id: number,
): Promise<SyntheseDeliberation> {
  await attendre(250);
  const d = deliberationDe(id);
  const liste = SITUATIONS.get(id) ?? [];
  const parResultat: SyntheseDeliberation["parResultat"] = {};
  for (const s of liste)
    parResultat[s.etatRetenu] = (parResultat[s.etatRetenu] ?? 0) + 1;
  const enAttente = liste
    .filter((s) => s.etatPropose === "A_DELIBERER" && !s.etatDecide)
    .map((s) => ({
      inscriptionAnnuelleId: s.inscriptionAnnuelleId,
      situationId: s.id,
      matricule: s.matricule,
      nom: s.nom,
      prenom: s.prenom,
    }));
  return {
    deliberationId: id,
    statut: d.statut,
    inscrits: liste.length,
    situations: liste.length,
    parResultat,
    decisionsJury: liste.filter((s) => s.etatDecide).length,
    relevements: relevementsDe(id),
    enAttente,
    sansSituation: [],
    validable:
      (d.statut === "EN_SEANCE" || d.statut === "ROUVERTE") &&
      enAttente.length === 0,
    // N-1 fictive (décision 0047) : même effectif, un admis de plus et un ajourné de moins.
    anneePrecedente:
      liste.length > 0
        ? {
            deliberationId: 1000 + id,
            anneeCode: "2025-2026",
            situations: liste.length,
            parResultat: {
              ...parResultat,
              ADMIS: (parResultat.ADMIS ?? 0) + 1,
              AJOURNE: Math.max(0, (parResultat.AJOURNE ?? 0) - 1),
            },
          }
        : null,
  };
}

export async function validerFictif(id: number): Promise<RapportCloture> {
  const synthese = await syntheseFictive(id);
  if (!synthese.validable) {
    throw new ErreurApi({
      status: 422,
      code: "DELIBERATION_NON_VALIDABLE",
      detail: "Des dossiers attendent encore une décision du jury.",
    });
  }
  const d = deliberationDe(id);
  d.statut = "CLOTUREE";
  d.dateCloture = new Date().toISOString();
  d.verrou += 1;
  return {
    deliberationId: id,
    dateCloture: d.dateCloture,
    synthese: { ...synthese, statut: "CLOTUREE", validable: false },
  };
}

const RECLAMATIONS: ReclamationVue[] = [
  {
    id: 3,
    numero: "REC-2026-2027-0003",
    deliberationId: 3,
    inscriptionAnnuelleId: 30006,
    matricule: "FX24-0306",
    nom: "Fotso",
    prenom: "Franck",
    ec: "ISI2201 Réseaux",
    objet: "ISI2201 Réseaux : note de 9,00 contestée",
    motif: "Note de TP non reportée.",
    dateDepot: "2026-12-20",
    statut: "EN_INSTRUCTION",
    issue: null,
    dateCloture: null,
    enregistreePar: "Carine Chouapi",
    motifDemande:
      "Note de TP mal reportée à l'import ; la note corrigée est disponible.",
    dateDemande: "2026-12-21T10:00:00",
    demandeePar: "Carine Chouapi",
    motifReouverture: null,
    dateReouverture: null,
    autoriseePar: null,
    verrou: 1,
  },
  {
    id: 4,
    numero: "REC-2026-2027-0004",
    deliberationId: 3,
    inscriptionAnnuelleId: 30009,
    matricule: "FX24-0309",
    nom: "Itoua",
    prenom: "Inès",
    ec: null,
    objet: "Décision du jury",
    motif: "Demande de réexamen.",
    dateDepot: "2026-12-22",
    statut: "RECUE",
    issue: null,
    dateCloture: null,
    enregistreePar: "Carine Chouapi",
    motifDemande: null,
    dateDemande: null,
    demandeePar: null,
    motifReouverture: null,
    dateReouverture: null,
    autoriseePar: null,
    verrou: 1,
  },
  {
    id: 2,
    numero: "REC-2026-2027-0002",
    deliberationId: 3,
    inscriptionAnnuelleId: 30011,
    matricule: "FX24-0311",
    nom: "Kamga",
    prenom: "Kevin",
    ec: "ISI2104 Algorithmique",
    objet: "ISI2104 Algorithmique",
    motif: "Contestation de la note d'examen.",
    dateDepot: "2026-12-27",
    statut: "HORS_DELAI",
    issue: "Rejetée hors délai",
    dateCloture: "2026-12-27",
    enregistreePar: "Carine Chouapi",
    motifDemande: null,
    dateDemande: null,
    demandeePar: null,
    motifReouverture: null,
    dateReouverture: null,
    autoriseePar: null,
    verrou: 2,
  },
];

/** Ajoute une réclamation enregistrée (fictif-pilotage.ts). */
export function ajouterReclamation(r: ReclamationVue): void {
  RECLAMATIONS.unshift(r);
}

/** Nombre de réclamations fictives (numérotation). */
export function nombreReclamations(): number {
  return RECLAMATIONS.length;
}

export async function reclamationsFictives(
  id: number,
): Promise<ReclamationVue[]> {
  await attendre(250);
  return copie(RECLAMATIONS.filter((r) => r.deliberationId === id));
}

export async function autoriserReouvertureFictive(
  id: number,
  reclamationId: number,
  motif: string,
): Promise<ReclamationVue> {
  await attendre(400);
  exigerMotif(motif);
  const d = deliberationDe(id);
  const r = RECLAMATIONS.find(
    (x) => x.id === reclamationId && x.deliberationId === id,
  );
  if (!r) throw new ErreurApi({ status: 404, code: "RESSOURCE_INTROUVABLE" });
  if (d.statut !== "CLOTUREE" || !r.motifDemande || r.dateReouverture) {
    throw new ErreurApi({
      status: 422,
      code: "REOUVERTURE_IMPOSSIBLE",
      detail: "Aucune demande de réouverture en attente.",
    });
  }
  r.motifReouverture = motif.trim();
  r.dateReouverture = new Date().toISOString();
  r.autoriseePar = "Awa Ndongo";
  r.verrou += 1;
  d.statut = "ROUVERTE";
  d.datePublication = null;
  d.finDelaiReclamation = null;
  d.verrou += 1;
  return copie(r);
}
