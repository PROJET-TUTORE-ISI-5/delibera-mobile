import { useState } from "react";
import { View } from "react-native";

import { Bouton, Champ, Ecran, MessageErreur, Texte, Titre } from "@/composants/ui";
import { useSession } from "@/modules/securite/session";

/** CU00 – Étape CODE_TOTP : code de l'application d'authentification (POST /auth/mobile/code). */
export default function Code() {
  const { etat, validerCode, deconnecter } = useSession();
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  // Écran gardé par la mise en page racine (Stack.Protected) : il n'existe qu'à l'étape CODE_TOTP.
  // Session ouverte ou abandonnée : le routeur bascule seul vers l'espace ou la connexion.
  if (etat.statut !== "etape") return null;

  const { identite } = etat.etape;

  async function envoyer() {
    if (!/^\d{6}$/.test(code)) {
      setErreur("Le code comporte 6 chiffres.");
      return;
    }
    setEnvoi(true);
    setErreur(null);
    const resultat = await validerCode(code);
    setEnvoi(false);
    if (!resultat.ok) {
      setCode("");
      setErreur(
        resultat.tentativesRestantes !== undefined
          ? `${resultat.message} Essais restants : ${resultat.tentativesRestantes}.`
          : resultat.message,
      );
    }
  }

  return (
    <Ecran bordsHaut>
      <View className="gap-2 pt-10">
        <Titre>Code de vérification</Titre>
        <Texte>
          {identite?.prenom ? `${identite.prenom} ${identite.nom ?? ""}, saisissez` : "Saisissez"} le code à
          6 chiffres de votre application d’authentification.
        </Texte>
      </View>
      <Champ
        libelle="Code"
        value={code}
        onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
        autoFocus
        onSubmitEditing={envoyer}
      />
      {erreur ? <MessageErreur message={erreur} /> : null}
      <Bouton libelle="Valider" onPress={envoyer} chargement={envoi} />
      <Bouton libelle="Changer de compte" variante="lien" onPress={deconnecter} />
    </Ecran>
  );
}
