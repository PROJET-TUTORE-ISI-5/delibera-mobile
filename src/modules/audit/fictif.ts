import { ErreurApi } from "@/lib/api/probleme";

import { aujourdhuiIso } from "@/lib/format";

import type {
  ActionVue,
  CategorieAction,
  DetailEntreeAudit,
  EntreeAudit,
  FiltreJournal,
  PageEntrees,
  ValeurJson,
} from "./types";

/** Journal fictif (mode fictif seulement). Noms et adresses inventés (loi n° 2024/017). */

const TAILLE_PAGE = 50;

const MODELES: {
  action: string;
  libelle: string;
  categorie: CategorieAction;
  entite: string | null;
  resume: string;
}[] = [
  {
    action: "DECISION_JURY",
    libelle: "Décision du jury",
    categorie: "DELIBERATION",
    entite: "SituationAcademique",
    resume: "FX250102 · Bella Boris : Sous condition → Admis",
  },
  {
    action: "RELEVEMENT",
    libelle: "Relèvement",
    categorie: "NOTE",
    entite: "Note",
    resume: "ISI1107 Bases de données : 9,25 → 10,00",
  },
  {
    action: "IMPORT_NOTES",
    libelle: "Import de notes",
    categorie: "NOTE",
    entite: "Import",
    resume: "Génie logiciel : 42 notes importées",
  },
  {
    action: "CONNEXION_ECHOUEE",
    libelle: "Connexion échouée",
    categorie: "SECURITE",
    entite: null,
    resume: "Code de vérification invalide (3 essais)",
  },
  {
    action: "CONNEXION_REUSSIE",
    libelle: "Connexion",
    categorie: "AUTRE",
    entite: null,
    resume: "Canal : MOBILE",
  },
  {
    action: "REFUS_ACCES",
    libelle: "Refus d'accès",
    categorie: "SECURITE",
    entite: "SituationAcademique",
    resume: "Lecture d'un dossier sans droit",
  },
  {
    action: "PARAMETRE_MODIFIE",
    libelle: "Paramètre modifié",
    categorie: "AUTRE",
    entite: "ParametreDeliberation",
    resume: "Délai de réclamation",
  },
];

const AUTEURS = ["Awa Ndongo", "Paul Essomba", "Mireille Tchoua"];

/** Dernière entrée : une minute avant le lancement (le jour même, sauf dans la minute après minuit). */
const DEPART = Date.now() - 60_000;

const ENTREES: EntreeAudit[] = Array.from({ length: 120 }, (_, i) => {
  const m = MODELES[i % MODELES.length];
  // Une connexion refusée n'a pas d'auteur identifié (compte inconnu).
  const auteur = m.action === "CONNEXION_ECHOUEE" ? null : AUTEURS[i % 3];
  return {
    id: 1000 - i,
    // Relatives au lancement de l'application : le journal fictif a toujours des entrées du jour.
    // Une entrée toutes les 4 h 07 : 120 entrées couvrent trois semaines (groupes par semaine).
    dateAction: new Date(DEPART - i * 247 * 60_000).toISOString(),
    utilisateurId: auteur ? 10 + (i % 3) : null,
    auteur,
    adresseIp: "192.0.2.15",
    action: m.action,
    libelleAction: m.libelle,
    categorieAction: m.categorie,
    entite: m.entite,
    entiteId: m.entite ? 500 + i : null,
    deliberationId: m.categorie === "DELIBERATION" ? 1 : null,
    resume: m.resume,
    motif:
      m.action === "DECISION_JURY"
        ? "Assiduité et progression en Génie logiciel"
        : m.action === "RELEVEMENT"
          ? "Note proche du seuil, travail régulier"
          : null,
  };
});

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** `page` commence à 0, comme l'API. Les jours sont ceux du téléphone (l'API : ceux de l'école). */
export async function pageFictive(
  page: number,
  filtre: FiltreJournal = {},
): Promise<PageEntrees> {
  await attendre(250);
  const texte = filtre.texte?.trim().toLowerCase() ?? "";
  const retenues = ENTREES.filter((e) => {
    const jour = aujourdhuiIso(new Date(e.dateAction));
    if (filtre.du && jour < filtre.du) return false;
    if (filtre.au && jour > filtre.au) return false;
    if (filtre.categorie && e.categorieAction !== filtre.categorie)
      return false;
    if (filtre.utilisateurId && e.utilisateurId !== filtre.utilisateurId)
      return false;
    if (filtre.action && e.action !== filtre.action) return false;
    if (filtre.deliberationId && e.deliberationId !== filtre.deliberationId)
      return false;
    return (
      !texte ||
      `${e.resume ?? ""} ${e.motif ?? ""} ${e.auteur ?? ""}`
        .toLowerCase()
        .includes(texte)
    );
  });
  const debut = page * TAILLE_PAGE;
  return {
    content: retenues.slice(debut, debut + TAILLE_PAGE),
    totalElements: retenues.length,
    totalPages: Math.ceil(retenues.length / TAILLE_PAGE),
    number: page,
    size: TAILLE_PAGE,
  };
}

export async function detailFictif(id: number): Promise<DetailEntreeAudit> {
  await attendre(200);
  const entree = ENTREES.find((e) => e.id === id);
  if (!entree) throw new ErreurApi({ status: 404 });
  const valeurs: Record<string, [ValeurJson, ValeurJson]> = {
    DECISION_JURY: [
      { decision: "SOUS_CONDITION", version: 2 },
      { decision: "ADMIS", version: 3 },
    ],
    RELEVEMENT: [
      { note: 9.25, session: "NORMALE" },
      { note: 10, session: "NORMALE" },
    ],
    PARAMETRE_MODIFIE: [{ delaiReclamation: 7 }, { delaiReclamation: 10 }],
  };
  const [ancienneValeur, nouvelleValeur] = valeurs[entree.action] ?? [
    null,
    null,
  ];
  // Historique de l'objet : l'entrée, puis les étapes précédentes (de la plus récente à la plus ancienne).
  const avant = (minutes: number) =>
    new Date(
      new Date(entree.dateAction).getTime() - minutes * 60_000,
    ).toISOString();
  const historique: EntreeAudit[] =
    entree.action === "DECISION_JURY"
      ? [
          { ...entree, libelleAction: "Décision du jury : Admis" },
          {
            ...entree,
            id: entree.id + 5000,
            dateAction: avant(40),
            auteur: "Awa Ndongo",
            libelleAction: "Décision du jury : Sous condition",
          },
          {
            ...entree,
            id: entree.id + 6000,
            dateAction: avant(48 * 60),
            auteur: null,
            libelleAction: "Proposition : À délibérer",
          },
        ]
      : entree.entiteId
        ? [entree]
        : [];
  return { entree, ancienneValeur, nouvelleValeur, historique };
}

/** Catalogue fictif : les actions des entrées fictives, triées par libellé. */
export async function actionsFictives(): Promise<ActionVue[]> {
  await attendre(150);
  return MODELES.map((m) => ({
    code: m.action,
    libelle: m.libelle,
    categorie: m.categorie,
  })).sort((a, b) => a.libelle.localeCompare(b.libelle, "fr"));
}

/** Classeur fictif : quelques octets (le mode fictif n'écrit pas de vrai XLSX). */
export async function exportFictif(
  filtre: FiltreJournal,
): Promise<ArrayBuffer> {
  const page = await pageFictive(0, filtre);
  return new TextEncoder().encode(
    `journal fictif : ${page.totalElements} entrées`,
  ).buffer as ArrayBuffer;
}
