import { useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";

import { Bouton, Champ, Ecran, Information, MessageErreur, Texte, Titre } from "@/composants/ui";
import { config } from "@/lib/config";
import { CODE_FICTIF } from "@/modules/securite/fictif";
import { useSession } from "@/modules/securite/session";

/** CU00 – Connexion : adresse et mot de passe (POST /auth/mobile/connexion). */
export default function Connexion() {
  const { etat, connecter } = useSession();
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  // Pas de navigation ici : la mise en page racine (Stack.Protected) passe seule à l'écran du code
  // ou à l'espace dès que l'état de la session change.
  async function envoyer() {
    if (!email.trim() || !motDePasse) {
      setErreur("Saisissez votre adresse e-mail et votre mot de passe.");
      return;
    }
    setEnvoi(true);
    setErreur(null);
    const resultat = await connecter(email, motDePasse);
    setEnvoi(false);
    setMotDePasse("");
    if (!resultat.ok) setErreur(resultat.message);
  }

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Ecran bordsHaut>
        <View className="gap-2 pt-10">
          <Titre>Délibéra</Titre>
          <Texte>Connectez-vous avec le compte que votre école vous a ouvert.</Texte>
        </View>
        {etat.statut === "deconnecte" && etat.motif === "expiree" ? (
          <Information>Votre session a expiré. Reconnectez-vous.</Information>
        ) : null}
        {config.modeFictif ? (
          <Information>
            Mode fictif : jury@…, gestion@… ou audit@… pour un profil, toute autre adresse pour les trois ;
            mot de passe quelconque ; code de vérification {CODE_FICTIF}.
          </Information>
        ) : null}
        <Champ
          libelle="Adresse e-mail"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="username"
          inputMode="email"
        />
        <Champ
          libelle="Mot de passe"
          value={motDePasse}
          onChangeText={setMotDePasse}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          onSubmitEditing={envoyer}
        />
        {erreur ? <MessageErreur message={erreur} /> : null}
        <Bouton libelle="Se connecter" onPress={envoyer} chargement={envoi} />
        <Texte secondaire>
          Mot de passe oublié, ou première connexion : passez par le site web de Délibéra.
        </Texte>
      </Ecran>
    </KeyboardAvoidingView>
  );
}
