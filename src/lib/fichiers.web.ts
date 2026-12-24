/**
 * Aperçu web (développement) : le navigateur ouvre ou télécharge le PDF. Même interface que
 * fichiers.ts.
 */

export function nomFichier(nom: string): string {
  return `${nom.replace(/[^\w-]+/g, "-").replace(/-+/g, "-")}.pdf`;
}

function adresse(octets: ArrayBuffer): string {
  return URL.createObjectURL(new Blob([octets], { type: "application/pdf" }));
}

export async function ouvrirPdf(
  _nom: string,
  octets: ArrayBuffer,
): Promise<void> {
  window.open(adresse(octets), "_blank", "noopener");
}

export async function enregistrerPdf(
  nom: string,
  octets: ArrayBuffer,
): Promise<boolean> {
  const lien = document.createElement("a");
  lien.href = adresse(octets);
  lien.download = nomFichier(nom);
  lien.click();
  return true;
}

/** Aperçu web : le navigateur télécharge le fichier. */
export async function partagerFichier(
  nom: string,
  octets: ArrayBuffer,
  _type: "xlsx",
): Promise<void> {
  const lien = document.createElement("a");
  lien.href = URL.createObjectURL(new Blob([octets]));
  lien.download = nom;
  lien.click();
}
