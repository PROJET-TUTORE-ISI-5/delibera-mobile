import { useState } from "react";
import { View } from "react-native";

import { messageErreur } from "@/lib/api/probleme";
import { enregistrerPdf, ouvrirPdf } from "@/lib/fichiers";

import { Bouton, MessageErreur, Typo } from "./ui";

/**
 * Boutons d'un PDF de l'API : l'ouvrir (visionneuse du téléphone) et l'enregistrer sur l'appareil
 * (dossier choisi par l'utilisateur). Le fichier est téléchargé à chaque action.
 */
export function ActionsPdf({
  nom,
  charger,
  libelleOuvrir = "Ouvrir",
  enregistrer = true,
}: {
  /** Nom du fichier, sans extension. */
  nom: string;
  charger: () => Promise<ArrayBuffer>;
  libelleOuvrir?: string;
  enregistrer?: boolean;
}) {
  const [action, setAction] = useState<"ouvrir" | "enregistrer" | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enregistre, setEnregistre] = useState(false);

  async function lancer(type: "ouvrir" | "enregistrer") {
    setAction(type);
    setErreur(null);
    setEnregistre(false);
    try {
      const octets = await charger();
      if (type === "ouvrir") await ouvrirPdf(nom, octets);
      else setEnregistre(await enregistrerPdf(nom, octets));
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setAction(null);
    }
  }

  return (
    <View className="gap-2">
      <Bouton
        libelle={libelleOuvrir}
        variante="secondaire"
        chargement={action === "ouvrir"}
        disabled={action !== null}
        onPress={() => lancer("ouvrir")}
      />
      {enregistrer ? (
        <Bouton
          libelle="Enregistrer sur l’appareil"
          variante="lien"
          chargement={action === "enregistrer"}
          disabled={action !== null}
          onPress={() => lancer("enregistrer")}
        />
      ) : null}
      {enregistre ? (
        <Typo style="petit" accessibilityLiveRegion="polite">
          PDF enregistré sur l’appareil.
        </Typo>
      ) : null}
      {erreur ? <MessageErreur message={erreur} /> : null}
    </View>
  );
}
