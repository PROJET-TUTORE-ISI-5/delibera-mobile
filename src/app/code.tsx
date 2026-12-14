import { useState } from "react";
import { View } from "react-native";

import { EcranAcces, SaisieCode } from "@/composants/acces";
import { Icone } from "@/composants/icone";
import { Alerte, Bouton, MessageErreur, Typo } from "@/composants/ui";
import { config } from "@/lib/config";
import { CODE_FICTIF } from "@/modules/securite/fictif";
import { useSession } from "@/modules/securite/session";

/**
 * CU00 – Étape CODE_TOTP (maquette « Code de vérification ») : code de l'application
 * d'authentification en six cases (POST /auth/mobile/code). Envoyé dès le sixième chiffre.
 */
export default function Code() {
  const { etat, validerCode, deconnecter } = useSession();
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  // Écran gardé par la mise en page racine (Stack.Protected) : il n'existe qu'à l'étape CODE_TOTP.
  // Session ouverte ou abandonnée : le routeur bascule seul vers l'espace ou la connexion.
  if (etat.statut !== "etape") return null;

  const { identite } = etat.etape;
  const nom = identite?.prenom ? `${identite.prenom} ${identite.nom ?? ""}`.trim() : null;

  async function envoyer(valeur = code) {
    if (envoi) return;
    if (!/^\d{6}$/.test(valeur)) {
      setErreur("Le code comporte 6 chiffres.");
      return;
    }
    setEnvoi(true);
    setErreur(null);
    const resultat = await validerCode(valeur);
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
    <EcranAcces>
      <View className="gap-3 pt-14">
        <View className="h-12 w-12 items-center justify-center rounded-round bg-brand-blue-soft">
          <Icone nom="shield" taille={24} couleur="brand-blue-deep" />
        </View>
        <Typo style="titre-ecran" accessibilityRole="header">
          Code de vérification
        </Typo>
        <Typo style="corps">
          {nom ? `${nom}, saisissez` : "Saisissez"} le code à 6 chiffres de votre application d’authentification.
        </Typo>
      </View>

      <View className="gap-2">
        <SaisieCode
          valeur={code}
          onChange={(v) => {
            setCode(v);
            if (erreur) setErreur(null);
          }}
          onComplet={envoyer}
          erreur={Boolean(erreur)}
        />
        <Typo style="petit">Le code change toutes les 30 secondes.</Typo>
      </View>

      {erreur ? <MessageErreur message={erreur} /> : null}
      <Bouton libelle="Valider" onPress={() => envoyer()} chargement={envoi} />
      <Bouton libelle="Changer de compte" variante="lien" onPress={deconnecter} />

      {config.modeFictif ? <Alerte ton="neutre">Mode fictif : code {CODE_FICTIF}.</Alerte> : null}
    </EcranAcces>
  );
}
