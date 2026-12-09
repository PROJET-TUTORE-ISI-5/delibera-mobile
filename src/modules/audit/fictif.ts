import { ErreurApi } from "@/lib/api/probleme";

import type { CategorieAction, DetailEntreeAudit, EntreeAudit, PageEntrees } from "./types";

/** Journal fictif (mode fictif seulement). Noms et adresses inventés (loi n° 2024/017). */

const TAILLE_PAGE = 50;

const MODELES: { action: string; libelle: string; categorie: CategorieAction; entite: string | null; resume: string }[] = [
  { action: "CONNEXION_REUSSIE", libelle: "Connexion réussie", categorie: "SECURITE", entite: null, resume: "Canal : MOBILE" },
  { action: "CONNEXION_ECHOUEE", libelle: "Connexion échouée", categorie: "SECURITE", entite: null, resume: "Mot de passe incorrect" },
  { action: "NOTE_REMPLACEE", libelle: "Note remplacée", categorie: "NOTE", entite: "Note", resume: "ISI1104 · EC Algorithmique" },
  { action: "DECISION_SAISIE", libelle: "Décision du jury", categorie: "DELIBERATION", entite: "DecisionJury", resume: "Ing 1 · 2025-2026" },
  { action: "PARAMETRE_MODIFIE", libelle: "Paramètre modifié", categorie: "AUTRE", entite: "ParametreDeliberation", resume: "Délai de réclamation" },
];

const AUTEURS = ["Awa Ndongo", "Paul Essomba", "Mireille Tchoua", null];

const ENTREES: EntreeAudit[] = Array.from({ length: 120 }, (_, i) => {
  const m = MODELES[i % MODELES.length];
  const auteur = AUTEURS[i % AUTEURS.length];
  return {
    id: 1000 - i,
    dateAction: new Date(Date.UTC(2026, 11, 9, 16, 0) - i * 37 * 60_000).toISOString(),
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
    motif: m.action === "DECISION_SAISIE" ? "Dans la marge, passage accordé par le jury." : null,
  };
});

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** `page` commence à 0, comme l'API. */
export async function pageFictive(page: number): Promise<PageEntrees> {
  await attendre(250);
  const debut = page * TAILLE_PAGE;
  return {
    content: ENTREES.slice(debut, debut + TAILLE_PAGE),
    totalElements: ENTREES.length,
    totalPages: Math.ceil(ENTREES.length / TAILLE_PAGE),
    number: page,
    size: TAILLE_PAGE,
  };
}

export async function detailFictif(id: number): Promise<DetailEntreeAudit> {
  await attendre(200);
  const entree = ENTREES.find((e) => e.id === id);
  if (!entree) throw new ErreurApi({ status: 404 });
  const avecValeurs = entree.categorieAction === "NOTE";
  return {
    entree,
    ancienneValeur: avecValeurs ? { valeur: 8.5, session: "NORMALE" } : null,
    nouvelleValeur: avecValeurs ? { valeur: 10, session: "NORMALE" } : null,
    historique: entree.entiteId ? [entree] : [],
  };
}
