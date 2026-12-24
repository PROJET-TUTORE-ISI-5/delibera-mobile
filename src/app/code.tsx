import { useEffect, useState } from "react";
import { View } from "react-native";

import { EcranAcces, SaisieCode } from "@/composants/acces";
import { Icone } from "@/composants/icone";
import { Alerte, Bouton, MessageErreur, Typo } from "@/composants/ui";
import { config } from "@/lib/config";
import { CODE_FICTIF } from "@/modules/securite/fictif";
import { useSession } from "@/modules/securite/session";

/** Délai avant de pouvoir demander un nouveau code par e-mail (décision 0038 de l'API). */
export const DELAI_RENVOI_CODE_S = 45;

/**
 * CU00 – Étapes CODE_TOTP et CODE_EMAIL (maquette « Code de vérification ») : code de
 * l'application d'authentification, ou code reçu par e-mail pour un compte sans application
 * (décision 0038), en six cases (POST /auth/mobile/code). Envoyé dès le sixième chiffre. Par
 * e-mail : « Renvoyer le code » après 45 s (POST /auth/mobile/code/renvoi).
 */
export default function Code() {
  const { etat, validerCode, renvoyerCode, deconnecter } = useSession();
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [attente, setAttente] = useState(DELAI_RENVOI_CODE_S);
  const [renvoi, setRenvoi] = useState(false);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (attente <= 0) return;
    const minuterie = setTimeout(() => setAttente((s) => s - 1), 1000);
    return () => clearTimeout(minuterie);
  }, [attente]);

  // Écran gardé par la mise en page racine (Stack.Protected) : il n'existe qu'à l'étape CODE_TOTP.
  // Session ouverte ou abandonnée : le routeur bascule seul vers l'espace ou la connexion.
  if (etat.statut !== "etape") return null;

  const { identite, type } = etat.etape;
  const parEmail = type === "CODE_EMAIL";

  async function renvoyer() {
    if (renvoi || attente > 0) return;
    setRenvoi(true);
    setErreur(null);
    setInfo(null);
    const resultat = await renvoyerCode();
    setRenvoi(false);
    if (resultat.ok) {
      setCode("");
      setAttente(DELAI_RENVOI_CODE_S);
      setInfo("Un nouveau code vient de partir.");
    } else {
      setErreur(resultat.message);
    }
  }
  const nom = identite?.prenom
    ? `${identite.prenom} ${identite.nom ?? ""}`.trim()
    : null;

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
          {parEmail
            ? `${nom ? `${nom}, saisissez` : "Saisissez"} le code à 6 chiffres envoyé à ${identite?.email ?? "votre adresse"}. Il est valable 5 minutes.`
            : `${nom ? `${nom}, saisissez` : "Saisissez"} le code à 6 chiffres de votre application d’authentification.`}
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
        <Typo style="petit">
          {parEmail
            ? "Rien reçu ? Regardez dans les courriers indésirables."
            : "Le code change toutes les 30 secondes."}
        </Typo>
      </View>

      {erreur ? <MessageErreur message={erreur} /> : null}
      {info ? <Alerte ton="info">{info}</Alerte> : null}
      <Bouton libelle="Valider" onPress={() => envoyer()} chargement={envoi} />
      {parEmail ? (
        <Bouton
          libelle={
            attente > 0 ? `Renvoyer le code (${attente} s)` : "Renvoyer le code"
          }
          variante="secondaire"
          disabled={attente > 0}
          chargement={renvoi}
          onPress={renvoyer}
        />
      ) : null}
      <Bouton
        libelle="Changer de compte"
        variante="lien"
        onPress={deconnecter}
      />

      {config.modeFictif ? (
        <Alerte ton="neutre">
          Mode fictif : code {CODE_FICTIF}. Une adresse qui contient « email »
          simule le code reçu par e-mail.
        </Alerte>
      ) : null}
    </EcranAcces>
  );
}
