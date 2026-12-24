import Constants from "expo-constants";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { EcranAcces } from "@/composants/acces";
import { Logo } from "@/composants/logo";
import { Alerte, Bouton, Champ, MessageErreur, Typo } from "@/composants/ui";
import { config } from "@/lib/config";
import { CODE_FICTIF } from "@/modules/securite/fictif";
import { useSession } from "@/modules/securite/session";

/**
 * CU00 – Connexion (maquette « Connexion ») : adresse et mot de passe
 * (POST /auth/mobile/connexion). Mot de passe oublié et première connexion : sur le site web.
 */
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
    <EcranAcces
      pied={
        <Typo style="petit" className="text-center">
          Plateforme de délibération · v{Constants.expoConfig?.version ?? "1.0"}
        </Typo>
      }
    >
      <View className="gap-[14px] pt-14">
        <Logo taille={56} />
        <Typo style="affichage" accessibilityRole="header">
          Délibéra
        </Typo>
        <Typo style="corps">
          Connectez-vous avec le compte que votre école vous a ouvert.
        </Typo>
      </View>

      {etat.statut === "deconnecte" && etat.motif === "expiree" ? (
        <Alerte ton="avertissement">
          Votre session a expiré. Reconnectez-vous.
        </Alerte>
      ) : null}

      <View className="gap-4 pt-3">
        <Champ
          libelle="Adresse e-mail"
          placeholder="prenom.nom@ecole.cm"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="username"
          inputMode="email"
          returnKeyType="next"
        />
        <Champ
          libelle="Mot de passe"
          value={motDePasse}
          onChangeText={setMotDePasse}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={envoyer}
        />
        {erreur ? <MessageErreur message={erreur} /> : null}
        <Bouton libelle="Se connecter" onPress={envoyer} chargement={envoi} />
      </View>

      <Bouton
        libelle="Mot de passe oublié ?"
        variante="lien"
        onPress={() =>
          router.push({
            pathname: "/mot-de-passe-oublie",
            params: email.trim() ? { email: email.trim() } : {},
          })
        }
      />

      <Alerte ton="info">
        Première connexion : activez votre compte avec le lien reçu par e-mail,
        sur le site web de Délibéra.
      </Alerte>

      {config.modeFictif ? (
        <Alerte ton="neutre">
          Mode fictif : jury@…, gestion@…, admin@…, audit@… ou plateforme@… pour
          un profil, toute autre adresse pour jury, gestion et audit ; mot de
          passe quelconque ; code de vérification {CODE_FICTIF}.
        </Alerte>
      ) : null}
    </EcranAcces>
  );
}
