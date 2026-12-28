import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Switch, View } from "react-native";
import { useTranslations } from "use-intl";

import {
  Alerte,
  Bouton,
  Carte,
  Champ,
  Ecran,
  MessageErreur,
  Typo,
} from "@/composants/ui";
import { ErreurApi, messageErreur } from "@/lib/api/probleme";
import { creerEcole } from "@/modules/plateforme/api";
import { useSession } from "@/modules/securite/session";
import { useCouleurs } from "@/theme/use-couleurs";

const CODE = /^[A-Za-z0-9_-]{2,20}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Nouvelle école (maquette « Nouvelle école », ECOLE_GERER) : école et premier administrateur,
 * qui reçoit un lien d'activation valable 72 h. Mêmes contrôles que l'API (CreerEcoleRequete).
 */
export default function NouvelleEcoleEcran() {
  const t = useTranslations("espaces");
  const { appeler } = useSession();
  const client = useQueryClient();
  const couleurs = useCouleurs();
  const [code, setCode] = useState("");
  const [nom, setNom] = useState("");
  const [sigle, setSigle] = useState("");
  const [fuseau, setFuseau] = useState("Africa/Douala");
  const [deuxFacteurs, setDeuxFacteurs] = useState(true);
  const [email, setEmail] = useState("");
  const [prenom, setPrenom] = useState("");
  const [nomAdmin, setNomAdmin] = useState("");
  const [tente, setTente] = useState(false);

  const erreurs = {
    code: !CODE.test(code.trim())
      ? t("t220LettresChiffres")
      : undefined,
    nom: !nom.trim() ? t("nomObligatoire") : undefined,
    sigle:
      sigle.trim().length < 2 || sigle.trim().length > 12
        ? t("t212Caracteres")
        : undefined,
    fuseau: !fuseau.trim() ? t("fuseauHoraireObligatoire") : undefined,
    email: !EMAIL.test(email.trim()) ? t("adresseEMailAttendue") : undefined,
    prenom: !prenom.trim() ? t("prenomObligatoire") : undefined,
    nomAdmin: !nomAdmin.trim() ? t("nomObligatoire") : undefined,
  };
  const valide = Object.values(erreurs).every((e) => !e);
  const montrer = (e?: string) => (tente ? e : undefined);

  const creation = useMutation({
    mutationFn: () =>
      creerEcole(appeler, {
        code: code.trim().toUpperCase(),
        nom: nom.trim(),
        sigle: sigle.trim(),
        fuseauHoraire: fuseau.trim(),
        doubleAuthentification: deuxFacteurs,
        administrateur: {
          email: email.trim(),
          prenom: prenom.trim(),
          nom: nomAdmin.trim(),
        },
      }),
    onSuccess: (ecole) => {
      client.invalidateQueries({ queryKey: ["plateforme"] });
      router.replace(`/ecoles/${ecole.id}`);
    },
  });
  const codePris =
    creation.error instanceof ErreurApi &&
    creation.error.code === "CODE_ECOLE_DEJA_UTILISE";

  return (
    <Ecran entete={{ titre: t("nouvelleEcole") }}>
      <Carte>
        <Typo style="intertitre" accessibilityRole="header">
          {t("ecole")}
        </Typo>
        <Champ
          libelle={t("code")}
          obligatoire
          aide={t("uniqueNonModifiableEnsuite")}
          value={code}
          onChangeText={setCode}
          autoCapitalize="characters"
          erreur={
            codePris ? t("codeDejaUtilise") : montrer(erreurs.code)
          }
          maxLength={20}
        />
        <Champ
          libelle={t("nom")}
          obligatoire
          value={nom}
          onChangeText={setNom}
          erreur={montrer(erreurs.nom)}
          maxLength={150}
        />
        <Champ
          libelle={t("sigle")}
          obligatoire
          value={sigle}
          onChangeText={setSigle}
          autoCapitalize="characters"
          erreur={montrer(erreurs.sigle)}
          maxLength={12}
        />
        <Champ
          libelle={t("fuseauHoraire")}
          obligatoire
          value={fuseau}
          onChangeText={setFuseau}
          autoCapitalize="none"
          erreur={montrer(erreurs.fuseau)}
          maxLength={64}
        />
        <View className="flex-row items-center gap-3">
          <View className="flex-1">
            <Typo style="libelle" couleur="primaire">
              {t("doubleAuthentificationExigee")}
            </Typo>
          </View>
          <Switch
            accessibilityLabel={t("doubleAuthentificationExigee")}
            value={deuxFacteurs}
            onValueChange={setDeuxFacteurs}
            trackColor={{
              true: couleurs["brand-blue"],
              false: couleurs.border,
            }}
            thumbColor={couleurs["bg-surface"]}
          />
        </View>
      </Carte>
      <Carte>
        <Typo style="intertitre" accessibilityRole="header">
          {t("premierAdministrateur")}
        </Typo>
        <Champ
          libelle={t("adresseEMail")}
          obligatoire
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="off"
          erreur={montrer(erreurs.email)}
          maxLength={254}
        />
        <Champ
          libelle={t("prenom")}
          obligatoire
          value={prenom}
          onChangeText={setPrenom}
          erreur={montrer(erreurs.prenom)}
          maxLength={100}
        />
        <Champ
          libelle={t("nomAdministrateur")}
          obligatoire
          value={nomAdmin}
          onChangeText={setNomAdmin}
          erreur={montrer(erreurs.nomAdmin)}
          maxLength={100}
        />
      </Carte>
      <Typo style="petit">
        {t("lienActivationValable72")}
      </Typo>
      {creation.isError && !codePris ? (
        <MessageErreur message={messageErreur(creation.error)} />
      ) : null}
      {tente && !valide ? (
        <Alerte ton="avertissement">{t("corrigezChampsSignales")}</Alerte>
      ) : null}
      <Bouton
        libelle={t("creerEcole")}
        chargement={creation.isPending}
        onPress={() => {
          setTente(true);
          if (valide) creation.mutate();
        }}
      />
    </Ecran>
  );
}
