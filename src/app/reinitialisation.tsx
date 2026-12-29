import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { useTranslations } from "use-intl";
import { useTexte } from "@/i18n/texte";

import { Critere, Jauge } from "@/composants/mot-de-passe";
import { EcranParcours, retourConnexion } from "@/composants/parcours";
import { Bouton, Champ, MessageErreur, Typo } from "@/composants/ui";
import { ErreurApi, messageErreur } from "@/lib/api/probleme";
import {
  CRITERES_MOT_DE_PASSE,
  evaluerMotDePasse,
  messageNonConforme,
} from "@/modules/securite/mot-de-passe";
import {
  lireContexte,
  reinitialiser,
} from "@/modules/securite/reinitialisation";
import { useSession } from "@/modules/securite/session";

const estLienInvalide = (e: unknown) =>
  e instanceof ErreurApi && e.code === "LIEN_INVALIDE";

/**
 * CU18 – Nouveau mot de passe, ouvert par le lien de l'e-mail (delibera://reinitialisation?jeton=…,
 * via la page web relais). Maquettes « Nouveau mot de passe », « Mot de passe modifié » et
 * « Lien expiré » : le lien est vérifié dès l'ouverture (POST /auth/reinitialisation/contexte,
 * décision 0037 de l'API), puis à l'envoi.
 */
export default function Reinitialisation() {
  const t = useTranslations("auth");
  const { jeton } = useLocalSearchParams<{ jeton?: string }>();
  const { etat, deconnecter } = useSession();
  const [expire, setExpire] = useState(false);
  const [modifie, setModifie] = useState(false);

  const contexte = useQuery({
    queryKey: ["reinitialisation", jeton],
    queryFn: () => lireContexte(jeton ?? ""),
    enabled: Boolean(jeton),
    retry: (n, e) => !(e instanceof ErreurApi && e.status < 500) && n < 2,
    staleTime: Infinity,
    gcTime: 0,
  });

  // Ouvert alors qu'une session est en cours (autre compte, autre appareil) : la connexion n'est
  // accessible qu'après déconnexion ; sinon retour à l'espace.
  const connecte = etat.statut === "connecte";
  const retour = () => (connecte ? router.replace("/") : retourConnexion());

  if (modifie) {
    return (
      <EcranParcours
        icone="check"
        ton="vert"
        titre={t("motPasseModifie")}
        texte={t("connectezVousAvecVotre")}
      >
        <Bouton
          libelle={t("seConnecter")}
          onPress={async () => {
            // L'API a fermé toutes les sessions du compte : la session locale ne vaut plus rien.
            if (etat.statut !== "deconnecte") await deconnecter();
            router.replace("/connexion");
          }}
        />
      </EcranParcours>
    );
  }

  if (!jeton || expire || estLienInvalide(contexte.error)) {
    return (
      <EcranParcours
        icone="alert"
        ton="orange"
        titre={t("lienExpire")}
        texte={t("ilDejaServiOu")}
        retour={retour}
      >
        {connecte ? null : (
          <Bouton
            libelle={t("demanderNouveauLien")}
            onPress={() => router.replace("/mot-de-passe-oublie")}
          />
        )}
        <Bouton
          libelle={connecte ? t("retourAccueil") : t("retourConnexion")}
          variante="lien"
          onPress={retour}
        />
      </EcranParcours>
    );
  }

  if (contexte.isError) {
    return (
      <EcranParcours icone="lock" titre={t("nouveauMotPasse")} retour={retour}>
        <MessageErreur message={messageErreur(contexte.error)} />
        <Bouton
          libelle={t("reessayer")}
          variante="secondaire"
          onPress={() => contexte.refetch()}
        />
      </EcranParcours>
    );
  }

  if (!contexte.data) {
    return (
      <EcranParcours icone="lock" titre={t("nouveauMotPasse")} retour={retour}>
        <ActivityIndicator accessibilityLabel={t("verificationLien")} />
      </EcranParcours>
    );
  }

  return (
    <FormulaireNouveauMotDePasse
      jeton={jeton}
      email={contexte.data}
      retour={retour}
      surModifie={() => setModifie(true)}
      surExpire={() => setExpire(true)}
    />
  );
}

function FormulaireNouveauMotDePasse({
  jeton,
  email,
  retour,
  surModifie,
  surExpire,
}: {
  jeton: string;
  email: string;
  retour: () => void;
  surModifie: () => void;
  surExpire: () => void;
}) {
  const texte = useTexte();
  const t = useTranslations("auth");
  const [motDePasse, setMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const { criteres, robustesse } = evaluerMotDePasse(motDePasse);
  const conforme = Object.values(criteres).every(Boolean);
  const identique = confirmation.length > 0 && confirmation === motDePasse;
  const pret = conforme && identique;

  async function envoyer() {
    if (!pret || envoi) return;
    setErreur(null);
    setEnvoi(true);
    try {
      await reinitialiser(jeton, motDePasse);
      surModifie();
    } catch (e) {
      if (estLienInvalide(e)) surExpire();
      else if (e instanceof ErreurApi && e.code === "MOT_DE_PASSE_NON_CONFORME")
        setErreur(messageNonConforme(e.probleme.reglesNonRespectees));
      else setErreur(messageErreur(e));
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <EcranParcours
      titre={t("nouveauMotPasse")}
      texte={`Pour ${email}`}
      retour={retour}
    >
      <Champ
        libelle={t("nouveauMotPasse")}
        value={motDePasse}
        onChangeText={setMotDePasse}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
      />
      {motDePasse ? (
        <Jauge
          remplis={robustesse.remplis}
          ton={robustesse.ton}
          libelle={robustesse.libelle}
        />
      ) : null}
      <View className="gap-1.5" accessibilityLabel={t("criteresMotPasse")}>
        {CRITERES_MOT_DE_PASSE.map((c) => (
          <Critere key={c.cle} libelle={texte(c.libelle)} rempli={criteres[c.cle]} />
        ))}
      </View>
      <Champ
        libelle={t("confirmation")}
        value={confirmation}
        onChangeText={setConfirmation}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={envoyer}
        erreur={
          confirmation && !motDePasse.startsWith(confirmation)
            ? t("confirmationDifferente")
            : undefined
        }
      />
      {erreur ? <MessageErreur message={erreur} /> : null}
      <Bouton
        libelle={t("enregistrerMotPasse")}
        disabled={!pret}
        chargement={envoi}
        onPress={envoyer}
      />
      <Typo style="petit" couleur="tertiaire">
        {t("boutonActiveQuandTous")}
      </Typo>
    </EcranParcours>
  );
}
