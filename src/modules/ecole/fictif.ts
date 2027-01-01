import { ErreurApi } from "@/lib/api/probleme";

import { proportionSvg } from "./proportion-logo";
import type { EcoleCourante, LogoEcole, ParametresEcole } from "./types";

/** École fictive (mode fictif seulement), sans logo au départ : l'en-tête montre le sigle. */

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

const ECOLE: EcoleCourante = {
  code: "EDE",
  nom: "École d'exemple",
  sigle: "EDE",
  fuseauHoraire: "Africa/Douala",
  doubleAuthentification: true,
  logo: false,
  nombreComptesActifs: 8,
};
let logo: LogoEcole | null = null;

export async function ecoleCouranteFictive(): Promise<EcoleCourante> {
  await attendre(100);
  return { ...ECOLE };
}

export async function parametrerEcoleFictive(
  p: ParametresEcole,
): Promise<EcoleCourante> {
  await attendre(300);
  if (p.nom !== undefined && !p.nom.trim())
    throw new ErreurApi({
      status: 400,
      code: "DONNEES_INVALIDES",
      detail: "Le nom est obligatoire.",
    });
  if (p.sigle !== undefined && !p.sigle.trim())
    throw new ErreurApi({
      status: 400,
      code: "DONNEES_INVALIDES",
      detail: "Le sigle est obligatoire.",
    });
  Object.assign(
    ECOLE,
    Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined)),
  );
  return { ...ECOLE };
}

export async function deposerLogoFictif(fichier: {
  uri: string;
  type: string;
}): Promise<EcoleCourante> {
  await attendre(300);
  logo =
    fichier.type === "image/svg+xml"
      ? await (async () => {
          const xml = await (await fetch(fichier.uri)).text();
          return { type: "svg" as const, xml, proportion: proportionSvg(xml) };
        })()
      : { type: "png", uri: fichier.uri };
  ECOLE.logo = true;
  return { ...ECOLE };
}

export async function retirerLogoFictif(): Promise<EcoleCourante> {
  await attendre(200);
  logo = null;
  ECOLE.logo = false;
  return { ...ECOLE };
}

export async function logoFictif(): Promise<LogoEcole> {
  await attendre(100);
  if (!logo)
    throw new ErreurApi({ status: 404, code: "RESSOURCE_INTROUVABLE" });
  return logo;
}
