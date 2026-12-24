import type { AppelAuthentifie } from "@/lib/api/client";
import { config } from "@/lib/config";

import { ecoleCouranteFictive } from "./fictif";
import type { EcoleCourante, LogoEcole } from "./types";

/** GET /ecoles/courante : école du jeton (aucun identifiant d'école envoyé, BNF12). */
export function lireEcoleCourante(
  appeler: AppelAuthentifie,
): Promise<EcoleCourante> {
  if (config.modeFictif) return ecoleCouranteFictive();
  return appeler<EcoleCourante>("/ecoles/courante");
}

/** Signature d'un fichier PNG (89 50 4E 47). */
function estPng(octets: Uint8Array): boolean {
  return (
    octets[0] === 0x89 &&
    octets[1] === 0x50 &&
    octets[2] === 0x4e &&
    octets[3] === 0x47
  );
}

/** Octets -> base64, sans Buffer (absent de React Native). */
function enBase64(octets: Uint8Array): string {
  let binaire = "";
  for (let i = 0; i < octets.length; i += 0x8000) {
    binaire += String.fromCharCode(...octets.subarray(i, i + 0x8000));
  }
  return btoa(binaire);
}

/**
 * Le logo, PNG ou SVG (seuls formats admis par l'API), reconnu à son contenu comme le fait l'API.
 * Le client binaire ne donne pas le type : la signature PNG suffit à trancher.
 */
export function decoderLogo(contenu: ArrayBuffer): LogoEcole {
  const octets = new Uint8Array(contenu);
  if (estPng(octets))
    return { type: "png", uri: `data:image/png;base64,${enBase64(octets)}` };
  return { type: "svg", xml: new TextDecoder().decode(octets) };
}

/** GET /ecoles/courante/logo, pour tout utilisateur de l'école. */
export async function lireLogo(appeler: AppelAuthentifie): Promise<LogoEcole> {
  return decoderLogo(
    await appeler<ArrayBuffer>("/ecoles/courante/logo", { reponse: "binaire" }),
  );
}
