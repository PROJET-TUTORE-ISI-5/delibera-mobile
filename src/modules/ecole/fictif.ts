import type { EcoleCourante } from "./types";

/** École fictive (mode fictif seulement), sans logo : l'en-tête montre le sigle. */
export async function ecoleCouranteFictive(): Promise<EcoleCourante> {
  await new Promise((r) => setTimeout(r, 100));
  return {
    code: "EDE",
    nom: "École d'exemple",
    sigle: "EDE",
    fuseauHoraire: "Africa/Douala",
    doubleAuthentification: true,
    logo: false,
    nombreComptesActifs: null,
  };
}
