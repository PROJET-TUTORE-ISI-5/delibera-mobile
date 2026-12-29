import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import { EcranAcces } from "@/composants/acces";
import { Logo } from "@/composants/logo";
import { Alerte, Bouton, Champ, MessageErreur, Typo } from "@/composants/ui";
import { useSessionEtudiant } from "@/modules/portail/session";

/**
 * Connexion de l'étudiant (décision 0048 de l'API) : code de l'école, matricule et mot de passe.
 * La mise en page racine ouvre l'espace étudiant dès que la session est ouverte.
 */
export default function ConnexionEtudiant() {
  const t = useTranslations("etudiant.acces");
  const { etat, connecter } = useSessionEtudiant();
  const [ecole, setEcole] = useState("");
  const [matricule, setMatricule] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  async function envoyer() {
    if (!ecole.trim() || !matricule.trim() || !motDePasse) {
      setErreur(t("champsRequis"));
      return;
    }
    setEnvoi(true);
    setErreur(null);
    const r = await connecter(ecole, matricule, motDePasse);
    setEnvoi(false);
    setMotDePasse("");
    if (!r.ok) setErreur(r.message);
  }

  return (
    <EcranAcces>
      <View className="gap-[14px] pt-14">
        <Logo taille={56} />
        <Typo style="affichage" accessibilityRole="header">
          {t("connexionTitre")}
        </Typo>
        <Typo style="corps">{t("connexionIntroduction")}</Typo>
      </View>
      {etat.statut === "deconnecte" && etat.motif === "expiree" ? (
        <Alerte ton="avertissement">{t("sessionExpiree")}</Alerte>
      ) : null}
      <View className="gap-4 pt-3">
        <Champ
          libelle={t("ecole")}
          aide={t("ecoleAide")}
          value={ecole}
          onChangeText={setEcole}
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="next"
        />
        <Champ
          libelle={t("matricule")}
          value={matricule}
          onChangeText={setMatricule}
          autoCapitalize="characters"
          autoCorrect={false}
          textContentType="username"
          returnKeyType="next"
        />
        <Champ
          libelle={t("motDePasse")}
          value={motDePasse}
          onChangeText={setMotDePasse}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={envoyer}
        />
        {erreur ? <MessageErreur message={erreur} /> : null}
        <Bouton libelle={t("seConnecter")} onPress={envoyer} chargement={envoi} />
      </View>
      <Bouton
        libelle={t("jAiUnCode")}
        variante="secondaire"
        onPress={() => router.push("/etudiant-activation")}
      />
      <Alerte ton="info">{t("oubli")}</Alerte>
      <Bouton libelle={t("espacePersonnel")} variante="lien" onPress={() => router.replace("/connexion")} />
    </EcranAcces>
  );
}
