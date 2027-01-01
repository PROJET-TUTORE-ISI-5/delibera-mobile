import type { AppelAuthentifie } from "@/lib/api/client";
import { config } from "@/lib/config";

import {
  deposerLogoFictif,
  ecoleCouranteFictive,
  logoFictif,
  parametrerEcoleFictive,
  retirerLogoFictif,
} from "./fictif";
import { proportion, proportionSvg } from "./proportion-logo";
import type {
  EcoleCourante,
  FichierLogo,
  LogoEcole,
  ParametresEcole,
} from "./types";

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
 * Le logo, PNG ou SVG (seuls formats stockés par l'API, qui convertit le JPEG en PNG), reconnu à
 * son contenu comme le fait l'API. Le client binaire ne donne pas le type : la signature PNG
 * suffit à trancher. La proportion vient de l'en-tête IHDR d'un PNG, de la `viewBox` d'un SVG.
 */
export function decoderLogo(contenu: ArrayBuffer): LogoEcole {
  const octets = new Uint8Array(contenu);
  if (estPng(octets)) {
    const vue = new DataView(
      octets.buffer,
      octets.byteOffset,
      octets.byteLength,
    );
    return {
      type: "png",
      uri: `data:image/png;base64,${enBase64(octets)}`,
      proportion:
        octets.length >= 24
          ? proportion(vue.getUint32(16), vue.getUint32(20))
          : undefined,
    };
  }
  const xml = new TextDecoder().decode(octets);
  return { type: "svg", xml, proportion: proportionSvg(xml) };
}

/** GET /ecoles/courante/logo, pour tout utilisateur de l'école. */
export async function lireLogo(appeler: AppelAuthentifie): Promise<LogoEcole> {
  if (config.modeFictif) return logoFictif();
  return decoderLogo(
    await appeler<ArrayBuffer>("/ecoles/courante/logo", { reponse: "binaire" }),
  );
}

/** Taille maximale d'un logo (1 Mo, contrôlée aussi par l'API). */
export const TAILLE_MAX_LOGO = 1024 * 1024;

/** PATCH /ecoles/courante : nom, sigle, double authentification (journalisé). */
export function parametrerEcole(
  appeler: AppelAuthentifie,
  p: ParametresEcole,
): Promise<EcoleCourante> {
  if (config.modeFictif) return parametrerEcoleFictive(p);
  return appeler<EcoleCourante>("/ecoles/courante", {
    methode: "PATCH",
    corps: p,
  });
}

/**
 * PUT /ecoles/courante/logo (multipart, partie « fichier ») : PNG, JPEG ou SVG, de toutes
 * proportions, 1 Mo au plus ; l'API réduit l'image à 512 px et la convertit en PNG (décision 0052).
 */
export function deposerLogo(
  appeler: AppelAuthentifie,
  fichier: FichierLogo,
): Promise<EcoleCourante> {
  if (config.modeFictif) return deposerLogoFictif(fichier);
  const formulaire = new FormData();
  // React Native envoie le fichier désigné par son adresse locale.
  formulaire.append("fichier", {
    uri: fichier.uri,
    name: fichier.name,
    type: fichier.type,
  } as unknown as Blob);
  return appeler<EcoleCourante>("/ecoles/courante/logo", {
    methode: "PUT",
    corps: formulaire,
  });
}

/** DELETE /ecoles/courante/logo : l'en-tête revient au sigle. */
export function retirerLogo(appeler: AppelAuthentifie): Promise<EcoleCourante> {
  if (config.modeFictif) return retirerLogoFictif();
  return appeler<EcoleCourante>("/ecoles/courante/logo", { methode: "DELETE" });
}
