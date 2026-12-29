import { procesVerbauxFictifs } from "@/modules/documents/fictif";

import { deliberationDe, situationsDe, syntheseFictive } from "./fictif";
import { rattrapageFictif } from "./fictif-pilotage";
import type { CodeControle, Controle, ControlesDeliberation } from "./types";

/**
 * « Prêt à clôturer ? » en mode fictif, au format de GET /deliberations/{id}/controles (décision
 * 0046 de l'API). Les comptes fictifs du jury sont actifs et les relèvements ne sont pas comptés
 * par étudiant : JURY_INACTIF et RELEVEMENTS_NOMBREUX valent 0. Seule l'API refuse les étapes.
 */

const controle = (
  code: CodeControle,
  nombre: number,
  gravite: Controle["gravite"] = "BLOQUANT",
): Controle => ({
  code,
  gravite,
  satisfait: nombre === 0,
  nombre,
  message: "",
});

export async function controlesFictifs(
  id: number,
): Promise<ControlesDeliberation> {
  const d = deliberationDe(id);
  const controles: Controle[] = [];
  let etape: ControlesDeliberation["etape"] = null;
  if (d.statut === "EN_PREPARATION" || d.statut === "PRE_DELIBEREE") {
    etape = "OUVERTURE_SEANCE";
    const signalees =
      d.statut === "PRE_DELIBEREE"
        ? (await rattrapageFictif(id)).lignes.filter(
            (l) => l.etat === "SIGNALEE",
          ).length
        : 0;
    controles.push(
      controle(
        "PRE_DELIBERATION_ABSENTE",
        d.statut === "PRE_DELIBEREE" ? 0 : 1,
      ),
      controle(
        "JURY_NON_CONSTITUE",
        d.jury.some((m) => m.qualite === "PRESIDENT") ? 0 : 1,
      ),
      controle("NOTES_SIGNALEES", signalees),
    );
  } else if (d.statut === "EN_SEANCE" || d.statut === "ROUVERTE") {
    etape = "CLOTURE";
    const synthese = await syntheseFictive(id);
    const ecarts = situationsDe(id).filter(
      (s) =>
        s.etatDecide &&
        s.etatPropose !== "A_DELIBERER" &&
        s.etatDecide !== s.etatPropose,
    ).length;
    controles.push(
      controle("DOSSIERS_EN_ATTENTE", synthese.enAttente.length),
      controle("INSCRITS_SANS_SITUATION", synthese.sansSituation.length),
      controle("JURY_INACTIF", 0),
      controle("DECISIONS_ECARTEES", ecarts, "AVERTISSEMENT"),
      controle("RELEVEMENTS_NOMBREUX", 0, "AVERTISSEMENT"),
    );
  } else if (!d.datePublication) {
    etape = "PUBLICATION";
    const derniere = (await procesVerbauxFictifs(id))[0];
    controles.push(controle("PV_NON_SIGNE", derniere?.dateSignature ? 0 : 1));
  }
  return {
    deliberationId: id,
    statut: d.statut,
    etape,
    pret: controles.every((c) => c.satisfait || c.gravite === "AVERTISSEMENT"),
    controles,
  };
}
