import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { EcranParcours, retourConnexion } from "@/composants/parcours";
import { Alerte, Bouton, Champ, MessageErreur, Typo } from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import { config } from "@/lib/config";
import {
  demanderLien,
  VALIDITE_LIEN_MINUTES,
} from "@/modules/securite/reinitialisation";

/** Délai avant de pouvoir renvoyer le lien (maquette « Mot de passe oublié · lien envoyé »). */
export const DELAI_RENVOI_S = 45;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * CU18 – Mot de passe oublié (maquettes « Mot de passe oublié » et « · lien envoyé ») : adresse,
 * puis le même message que l'adresse corresponde à un compte ou non (POST
 * /auth/mot-de-passe-oublie répond toujours 202). Le lien peut être renvoyé après 45 s.
 */
export default function MotDePasseOublie() {
  const { email: prerempli } = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(prerempli ?? "");
  const [envoye, setEnvoye] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [attente, setAttente] = useState(0);

  useEffect(() => {
    if (attente <= 0) return;
    const minuterie = setTimeout(() => setAttente((s) => s - 1), 1000);
    return () => clearTimeout(minuterie);
  }, [attente]);

  async function envoyer(adresse: string) {
    if (envoi) return;
    if (!EMAIL.test(adresse)) {
      setErreur("Saisissez une adresse e-mail valide.");
      return;
    }
    setErreur(null);
    setEnvoi(true);
    try {
      await demanderLien(adresse);
      setEnvoye(adresse);
      setAttente(DELAI_RENVOI_S);
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setEnvoi(false);
    }
  }

  if (envoye) {
    return (
      <EcranParcours
        icone="mail"
        titre="Vérifiez vos e-mails"
        texte={`Si un compte correspond à ${envoye}, un lien vient de partir. Il est valable ${VALIDITE_LIEN_MINUTES} minutes.`}
        retour={() => setEnvoye(null)}
      >
        <View className="gap-2 rounded-card border border-border bg-bg-surface p-4">
          <Typo style="petit" couleur="secondaire">
            Ouvrez le lien sur ce téléphone : l’application s’ouvre directement
            sur le nouveau mot de passe.
          </Typo>
          <Typo style="petit" couleur="secondaire">
            Rien reçu ? Regardez dans les courriers indésirables.
          </Typo>
        </View>
        {erreur ? <MessageErreur message={erreur} /> : null}
        <Bouton
          libelle={
            attente > 0 ? `Renvoyer le lien (${attente} s)` : "Renvoyer le lien"
          }
          variante="secondaire"
          disabled={attente > 0}
          chargement={envoi}
          onPress={() => envoyer(envoye)}
        />
        <Bouton
          libelle="Retour à la connexion"
          variante="lien"
          onPress={retourConnexion}
        />
      </EcranParcours>
    );
  }

  return (
    <EcranParcours
      icone="lock"
      titre="Mot de passe oublié"
      texte="Saisissez l’adresse de votre compte. Si elle correspond à un compte, vous recevrez un lien pour choisir un nouveau mot de passe."
      retour={retourConnexion}
    >
      <Champ
        libelle="Adresse e-mail"
        value={email}
        onChangeText={setEmail}
        placeholder="prenom.nom@ecole.cm"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={() => envoyer(email.trim())}
      />
      {erreur ? <MessageErreur message={erreur} /> : null}
      <Bouton
        libelle="Envoyer le lien"
        chargement={envoi}
        onPress={() => envoyer(email.trim())}
      />
      <Bouton
        libelle="Retour à la connexion"
        variante="lien"
        onPress={retourConnexion}
      />
      {config.modeFictif ? (
        <Alerte ton="neutre">
          Mode fictif : aucun e-mail ne part. Lien de test :
          delibera://reinitialisation?jeton=essai
        </Alerte>
      ) : null}
    </EcranParcours>
  );
}
