import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

/**
 * PDF reçus de l'API (PV, relevé de situation). Exception à la règle « rien n'est gardé sur
 * l'appareil hormis le jeton de renouvellement » (docs/perimetre.md) :
 * - « Ouvrir » écrit le fichier dans le cache de l'application, puis l'affiche ;
 * - « Enregistrer » le copie dans le dossier que l'utilisateur choisit.
 */

const PDF = "application/pdf";

/** Nom de fichier sûr : lettres, chiffres, tirets. */
export function nomFichier(nom: string): string {
  return `${nom.replace(/[^\w-]+/g, "-").replace(/-+/g, "-")}.pdf`;
}

/** Écrit le PDF dans le cache, l'ouvre dans la visionneuse du téléphone (ou le menu de partage). */
export async function ouvrirPdf(
  nom: string,
  octets: ArrayBuffer,
): Promise<void> {
  const fichier = new File(Paths.cache, nomFichier(nom));
  if (fichier.exists) fichier.delete();
  fichier.create();
  await fichier.write(new Uint8Array(octets));
  if (await File.canPreview(fichier)) {
    await File.preview(fichier, { mimeType: PDF });
    return;
  }
  await Sharing.shareAsync(fichier.uri, {
    mimeType: PDF,
    UTI: "com.adobe.pdf",
    dialogTitle: nom,
  });
}

/**
 * Enregistre le PDF dans un dossier choisi par l'utilisateur. Renvoie faux s'il annule.
 */
export async function enregistrerPdf(
  nom: string,
  octets: ArrayBuffer,
): Promise<boolean> {
  let dossier: Directory;
  try {
    dossier = await Directory.pickDirectoryAsync();
  } catch {
    return false;
  }
  const fichier = dossier.createFile(nomFichier(nom), PDF);
  await fichier.write(new Uint8Array(octets));
  return true;
}

/** Types de fichier partagés hors PDF. */
const TYPES = {
  xlsx: {
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    UTI: "org.openxmlformats.spreadsheetml.sheet",
  },
} as const;

/**
 * Écrit un fichier reçu de l'API (export XLSX du journal) dans le cache de l'application, puis
 * ouvre le menu de partage : « Enregistrer dans Fichiers », envoi, ouverture dans un tableur.
 * `nom` porte déjà son extension.
 */
export async function partagerFichier(
  nom: string,
  octets: ArrayBuffer,
  type: keyof typeof TYPES,
): Promise<void> {
  const fichier = new File(Paths.cache, nom.replace(/[^\w.-]+/g, "-"));
  if (fichier.exists) fichier.delete();
  fichier.create();
  await fichier.write(new Uint8Array(octets));
  await Sharing.shareAsync(fichier.uri, { ...TYPES[type], dialogTitle: nom });
}
