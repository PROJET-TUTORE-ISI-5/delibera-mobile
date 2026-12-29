import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import { EcranAcces } from "@/composants/acces";
import { Critere, Jauge } from "@/composants/mot-de-passe";
import { Alerte, Bouton, Champ, MessageErreur, Typo } from "@/composants/ui";
import { useTexte } from "@/i18n/texte";
import { config } from "@/lib/config";
import { CODE_ETUDIANT_FICTIF } from "@/modules/portail/fictif";
import { useSessionEtudiant } from "@/modules/portail/session";
import { CRITERES_MOT_DE_PASSE, evaluerMotDePasse } from "@/modules/securite/mot-de-passe";

/**
 * Activation (décision 0048 de l'API) : le code remis par l'école, puis le mot de passe choisi.
 * Sert aussi après un mot de passe oublié : l'école remet un nouveau code.
 */
export default function ActivationEtudiant() {
  const t = useTranslations("etudiant.acces");
  const ta = useTranslations("auth");
  const texte = useTexte();
  const { activer } = useSessionEtudiant();
  const [ecole, setEcole] = useState("");
  const [matricule, setMatricule] = useState("");
  const [code, setCode] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const { criteres, robustesse } = evaluerMotDePasse(motDePasse);
  const pret =
    Object.values(criteres).every(Boolean) && confirmation === motDePasse && motDePasse !== "";

  async function envoyer() {
    if (!ecole.trim() || !matricule.trim() || !code.trim()) {
      setErreur(t("champsRequis"));
      return;
    }
    if (!pret) return;
    setEnvoi(true);
    setErreur(null);
    const r = await activer(ecole, matricule, code, motDePasse);
    setEnvoi(false);
    if (!r.ok) setErreur(r.message);
  }

  return (
    <EcranAcces>
      <View className="gap-[14px] pt-6">
        <Typo style="affichage" accessibilityRole="header">
          {t("activationTitre")}
        </Typo>
        <Typo style="corps">{t("activationIntroduction")}</Typo>
      </View>
      <View className="gap-4">
        <Champ
          libelle={t("ecole")}
          value={ecole}
          onChangeText={setEcole}
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <Champ
          libelle={t("matricule")}
          value={matricule}
          onChangeText={setMatricule}
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <Champ
          libelle={t("code")}
          placeholder="XXXX-XXXX"
          value={code}
          onChangeText={setCode}
          autoCapitalize="characters"
          autoCorrect={false}
          textContentType="oneTimeCode"
        />
        <Champ
          libelle={ta("nouveauMotPasse")}
          value={motDePasse}
          onChangeText={setMotDePasse}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
        />
        {motDePasse ? (
          <Jauge remplis={robustesse.remplis} ton={robustesse.ton} libelle={robustesse.libelle} />
        ) : null}
        <View className="gap-1.5" accessibilityLabel={ta("criteresMotPasse")}>
          {CRITERES_MOT_DE_PASSE.map((c) => (
            <Critere key={c.cle} libelle={texte(c.libelle)} rempli={criteres[c.cle]} />
          ))}
        </View>
        <Champ
          libelle={ta("confirmation")}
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
              ? ta("confirmationDifferente")
              : undefined
          }
        />
        {erreur ? <MessageErreur message={erreur} /> : null}
        <Bouton
          libelle={t("activer")}
          onPress={envoyer}
          chargement={envoi}
          disabled={!pret || envoi}
        />
      </View>
      <Bouton libelle={t("dejaActive")} variante="lien" onPress={() => router.back()} />
      {config.modeFictif ? (
        <Alerte ton="neutre">{t("modeFictif", { code: CODE_ETUDIANT_FICTIF })}</Alerte>
      ) : null}
    </EcranAcces>
  );
}
