import { ErreurApi } from "@/lib/api/probleme";
import { aujourdhuiIso } from "@/lib/format";
import {
  comptesDesignablesFictifs as designables,
  compteActifFictif,
  nomCompteFictif,
} from "@/modules/comptes/fictif";

import {
  ajouterReclamation,
  deliberationDe,
  nombreReclamations,
  situationsDe,
} from "./fictif";
import type {
  CompteDesignable,
  DeliberationVue,
  DonneesJury,
  DonneesReclamation,
  LigneRattrapage,
  RapportPreDeliberation,
  RattrapageVue,
  ReclamationVue,
  SaisieRattrapage,
} from "./types";

/**
 * Données fictives du gestionnaire académique (pré-délibération, séance, publication,
 * rattrapage, réclamation), au format des réponses de l'API. Les transitions imitent les
 * contrôles de l'API ; noms et notes inventés (loi n° 2024/017).
 */

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));
const copie = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const maintenant = () => new Date().toISOString().slice(0, 19);

/** EC des dossiers fictifs (fictif.ts) : resultatEcId = situationId × 10 + k. */
const ECS = [
  { k: 1, codeUE: "ISI1100", codeEC: "ISI1101", libelleEC: "Logique" },
  { k: 2, codeUE: "ISI1100", codeEC: "ISI1107", libelleEC: "Bases de données" },
  { k: 3, codeUE: "ISI1200", codeEC: "ISI1201", libelleEC: "Analyse" },
] as const;

type Etat = { notesApresCalcul: number; lignes: LigneRattrapage[] };
const RATTRAPAGES = new Map<number, Etat>();
let prochaineNote = 900;

/** Rattrapage de la délibération 2 (pré-délibérée) : à saisir, saisies, absence, signalées. */
function rattrapageInitial(id: number): Etat {
  if (id !== 2) return { notesApresCalcul: 0, lignes: [] };
  const s = situationsDe(id);
  const ligne = (
    i: number,
    ec: (typeof ECS)[number],
    normale: number,
    saisie?: { note: number | null; etat: LigneRattrapage["etat"] },
  ): LigneRattrapage => ({
    inscriptionPedagogiqueId: s[i]!.inscriptionAnnuelleId * 10 + ec.k,
    inscriptionAnnuelleId: s[i]!.inscriptionAnnuelleId,
    matricule: s[i]!.matricule,
    nom: s[i]!.nom,
    prenom: s[i]!.prenom,
    codeUE: ec.codeUE,
    codeEC: ec.codeEC,
    libelleEC: ec.libelleEC,
    noteSessionNormale: normale,
    acquisSessionNormale: normale >= 10,
    noteId: saisie ? prochaineNote++ : null,
    noteRattrapage: saisie?.note ?? null,
    statut: saisie ? (saisie.note === null ? "ABSENT" : "PRESENT") : null,
    dateSaisie: saisie ? "2026-12-21T10:30:00" : null,
    etat: saisie?.etat ?? "A_SAISIR",
  });
  return {
    notesApresCalcul: 2,
    lignes: [
      ligne(0, ECS[2], 7.75),
      ligne(1, ECS[0], 8.5),
      ligne(2, ECS[1], 6),
      ligne(3, ECS[0], 8.5, { note: 11, etat: "SAISIE" }),
      ligne(4, ECS[2], 7.75, { note: 12.5, etat: "SAISIE" }),
      ligne(5, ECS[1], 9.25, { note: null, etat: "ABSENTE" }),
      ligne(1, ECS[2], 12, { note: 9, etat: "SIGNALEE" }),
      ligne(3, ECS[2], 10.5, { note: 14, etat: "CONFIRMEE" }),
    ],
  };
}

function etat(id: number): Etat {
  let e = RATTRAPAGES.get(id);
  if (!e) {
    e = rattrapageInitial(id);
    RATTRAPAGES.set(id, e);
  }
  return e;
}

function vue(d: DeliberationVue): RattrapageVue {
  const e = etat(d.id);
  return copie({
    deliberationId: d.id,
    statut: d.statut,
    modifiable: d.statut === "EN_PREPARATION" || d.statut === "PRE_DELIBEREE",
    calculDisponible: d.datePreDeliberation !== null,
    datePreDeliberation: d.datePreDeliberation,
    notesApresCalcul: e.notesApresCalcul,
    lignes: e.lignes,
  });
}

export async function rattrapageFictif(id: number): Promise<RattrapageVue> {
  await attendre(200);
  return vue(deliberationDe(id));
}

export async function saisirRattrapageFictif(
  id: number,
  notes: SaisieRattrapage[],
): Promise<RattrapageVue> {
  await attendre(400);
  const d = deliberationDe(id);
  if (d.statut !== "EN_PREPARATION" && d.statut !== "PRE_DELIBEREE") {
    throw new ErreurApi({
      status: 422,
      code: "RATTRAPAGE_CLOS",
      detail: "La séance est ouverte : le rattrapage ne se saisit plus.",
    });
  }
  const e = etat(id);
  // Toutes les notes ou aucune : on contrôle avant d'écrire.
  for (const n of notes) {
    const valide =
      n.statut === "PRESENT"
        ? n.valeur !== null && n.valeur >= 0 && n.valeur <= 20
        : n.valeur === null;
    if (
      !valide ||
      !e.lignes.some(
        (l) => l.inscriptionPedagogiqueId === n.inscriptionPedagogiqueId,
      )
    ) {
      throw new ErreurApi({
        status: 422,
        code: "NOTE_INVALIDE",
        detail: "Une note doit être comprise entre 0 et 20.",
      });
    }
  }
  for (const n of notes) {
    const l = e.lignes.find(
      (x) => x.inscriptionPedagogiqueId === n.inscriptionPedagogiqueId,
    )!;
    l.noteId = prochaineNote++;
    l.noteRattrapage = n.valeur;
    l.statut = n.statut;
    l.dateSaisie = maintenant();
    l.etat = l.acquisSessionNormale
      ? "SIGNALEE"
      : n.statut === "PRESENT"
        ? "SAISIE"
        : "ABSENTE";
    if (d.datePreDeliberation) e.notesApresCalcul += 1;
  }
  return vue(d);
}

function signalee(
  id: number,
  noteId: number,
  etats: LigneRattrapage["etat"][],
): LigneRattrapage {
  const l = etat(id).lignes.find((x) => x.noteId === noteId);
  if (!l) throw new ErreurApi({ status: 404, code: "RESSOURCE_INTROUVABLE" });
  if (!etats.includes(l.etat)) {
    throw new ErreurApi({
      status: 422,
      code: "NOTE_NON_SIGNALEE",
      detail: "Cette note n’est pas signalée.",
    });
  }
  return l;
}

export async function confirmerNoteFictive(
  id: number,
  noteId: number,
): Promise<RattrapageVue> {
  await attendre(300);
  signalee(id, noteId, ["SIGNALEE"]).etat = "CONFIRMEE";
  return vue(deliberationDe(id));
}

export async function exclureNoteFictive(
  id: number,
  noteId: number,
): Promise<RattrapageVue> {
  await attendre(300);
  const l = signalee(id, noteId, ["SIGNALEE", "CONFIRMEE"]);
  const lignes = etat(id).lignes;
  // EC acquis : sans note, la ligne n'est plus attendue.
  lignes.splice(lignes.indexOf(l), 1);
  return vue(deliberationDe(id));
}

export async function lancerPreDeliberationFictive(
  id: number,
): Promise<RapportPreDeliberation> {
  await attendre(600);
  const d = deliberationDe(id);
  if (d.statut !== "EN_PREPARATION" && d.statut !== "PRE_DELIBEREE") {
    throw new ErreurApi({
      status: 422,
      code: "TRANSITION_INTERDITE",
      detail: "La séance est déjà ouverte.",
    });
  }
  const figee = d.datePreDeliberation === null;
  d.statut = "PRE_DELIBEREE";
  d.datePreDeliberation = maintenant();
  d.verrou += 1;
  etat(id).notesApresCalcul = 0;
  const situations = situationsDe(id);
  return {
    situations: situations.length,
    incompletes: situations.filter((s) => s.incomplete).length,
    sansRegle: [],
    figee,
  };
}

export async function ouvrirSeanceFictive(
  id: number,
): Promise<DeliberationVue> {
  await attendre(400);
  const d = deliberationDe(id);
  if (d.statut !== "PRE_DELIBEREE") {
    throw new ErreurApi({
      status: 422,
      code: "TRANSITION_INTERDITE",
      detail: "La délibération n’est pas pré-délibérée.",
    });
  }
  const president = d.jury.some((m) => m.qualite === "PRESIDENT");
  if (!president || d.jury.length < 2) {
    throw new ErreurApi({
      status: 422,
      code: "JURY_INVALIDE",
      detail: "Le jury n’est pas constitué.",
    });
  }
  d.statut = "EN_SEANCE";
  d.dateSeance = maintenant();
  d.verrou += 1;
  return copie(d);
}

export async function publierFictif(id: number): Promise<void> {
  await attendre(400);
  const d = deliberationDe(id);
  if (d.statut !== "CLOTUREE" || d.datePublication) {
    throw new ErreurApi({
      status: 422,
      code: "TRANSITION_INTERDITE",
      detail: "La délibération n’est pas clôturée, ou déjà publiée.",
    });
  }
  const jour = new Date();
  d.datePublication = maintenant();
  jour.setDate(jour.getDate() + (d.delaiReclamationJours ?? 7));
  d.finDelaiReclamation = aujourdhuiIso(jour);
  d.verrou += 1;
}

export async function enregistrerReclamationFictive(
  id: number,
  donnees: DonneesReclamation,
): Promise<ReclamationVue> {
  await attendre(400);
  const d = deliberationDe(id);
  const s = situationsDe(id).find(
    (x) => x.inscriptionAnnuelleId === donnees.inscriptionAnnuelleId,
  );
  if (!s) throw new ErreurApi({ status: 404, code: "RESSOURCE_INTROUVABLE" });
  if (!d.datePublication) {
    throw new ErreurApi({
      status: 422,
      code: "RECLAMATION_IMPOSSIBLE",
      detail: "Les résultats ne sont pas publiés.",
    });
  }
  const ec = donnees.resultatEcId
    ? ECS.find((e) => s.id * 10 + e.k === donnees.resultatEcId)
    : undefined;
  const aujourdhui = aujourdhuiIso();
  const horsDelai =
    d.finDelaiReclamation !== null &&
    d.finDelaiReclamation !== undefined &&
    aujourdhui > d.finDelaiReclamation;
  const r: ReclamationVue = {
    id: 100 + nombreReclamations(),
    numero: `REC-2026-2027-${String(nombreReclamations() + 1).padStart(4, "0")}`,
    deliberationId: id,
    inscriptionAnnuelleId: s.inscriptionAnnuelleId,
    matricule: s.matricule,
    nom: s.nom,
    prenom: s.prenom,
    ec: ec ? `${ec.codeEC} ${ec.libelleEC}` : null,
    objet: donnees.objet,
    motif: donnees.motif,
    dateDepot: aujourdhui,
    statut: horsDelai ? "HORS_DELAI" : "RECUE",
    issue: horsDelai ? "Rejetée hors délai" : null,
    dateCloture: horsDelai ? aujourdhui : null,
    enregistreePar: "Carine Chouapi",
    motifDemande: null,
    dateDemande: null,
    demandeePar: null,
    motifReouverture: null,
    dateReouverture: null,
    autoriseePar: null,
    verrou: 1,
  };
  ajouterReclamation(r);
  return copie(r);
}

export async function comptesDesignablesFictifs(): Promise<CompteDesignable[]> {
  await attendre(200);
  return designables();
}

export async function modifierJuryFictif(
  id: number,
  donnees: DonneesJury,
): Promise<DeliberationVue> {
  await attendre(400);
  const d = deliberationDe(id);
  if (d.statut === "CLOTUREE") {
    throw new ErreurApi({
      status: 422,
      code: "DELIBERATION_NON_MODIFIABLE",
      detail: "La délibération est clôturée : son jury est figé.",
    });
  }
  const ids = [donnees.presidentId, ...donnees.membreIds];
  if (donnees.membreIds.length === 0 || new Set(ids).size !== ids.length) {
    throw new ErreurApi({
      status: 422,
      code: "JURY_INVALIDE",
      detail: "Un président et au moins un membre, chacun une seule fois.",
    });
  }
  if (!ids.every(compteActifFictif)) {
    throw new ErreurApi({
      status: 422,
      code: "JURY_INVALIDE",
      detail: "Seuls des comptes actifs de l’école peuvent être désignés.",
    });
  }
  const jour = maintenant().slice(0, 10);
  d.jury = ids.map((utilisateurId, i) => {
    const qualite = i === 0 ? ("PRESIDENT" as const) : ("MEMBRE" as const);
    const avant = d.jury.find(
      (m) => m.utilisateurId === utilisateurId && m.qualite === qualite,
    );
    return {
      utilisateurId,
      nomComplet: nomCompteFictif(utilisateurId),
      qualite,
      dateDesignation: avant?.dateDesignation ?? jour,
      compteActif: true,
    };
  });
  d.verrou += 1;
  return copie(d);
}
