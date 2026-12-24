import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Switch, View } from "react-native";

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
      ? "De 2 à 20 lettres, chiffres, - ou _."
      : undefined,
    nom: !nom.trim() ? "Le nom est obligatoire." : undefined,
    sigle:
      sigle.trim().length < 2 || sigle.trim().length > 12
        ? "De 2 à 12 caractères."
        : undefined,
    fuseau: !fuseau.trim() ? "Le fuseau horaire est obligatoire." : undefined,
    email: !EMAIL.test(email.trim()) ? "Adresse e-mail attendue." : undefined,
    prenom: !prenom.trim() ? "Le prénom est obligatoire." : undefined,
    nomAdmin: !nomAdmin.trim() ? "Le nom est obligatoire." : undefined,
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
    <Ecran entete={{ titre: "Nouvelle école" }}>
      <Carte>
        <Typo style="intertitre" accessibilityRole="header">
          École
        </Typo>
        <Champ
          libelle="Code"
          obligatoire
          aide="Unique, non modifiable ensuite"
          value={code}
          onChangeText={setCode}
          autoCapitalize="characters"
          erreur={
            codePris ? "Ce code est déjà utilisé." : montrer(erreurs.code)
          }
          maxLength={20}
        />
        <Champ
          libelle="Nom"
          obligatoire
          value={nom}
          onChangeText={setNom}
          erreur={montrer(erreurs.nom)}
          maxLength={150}
        />
        <Champ
          libelle="Sigle"
          obligatoire
          value={sigle}
          onChangeText={setSigle}
          autoCapitalize="characters"
          erreur={montrer(erreurs.sigle)}
          maxLength={12}
        />
        <Champ
          libelle="Fuseau horaire"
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
              Double authentification exigée
            </Typo>
          </View>
          <Switch
            accessibilityLabel="Double authentification exigée"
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
          Premier administrateur
        </Typo>
        <Champ
          libelle="Adresse e-mail"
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
          libelle="Prénom"
          obligatoire
          value={prenom}
          onChangeText={setPrenom}
          erreur={montrer(erreurs.prenom)}
          maxLength={100}
        />
        <Champ
          libelle="Nom de l’administrateur"
          obligatoire
          value={nomAdmin}
          onChangeText={setNomAdmin}
          erreur={montrer(erreurs.nomAdmin)}
          maxLength={100}
        />
      </Carte>
      <Typo style="petit">
        Un lien d’activation valable 72 h part à cette adresse. Le logo se
        dépose après la création.
      </Typo>
      {creation.isError && !codePris ? (
        <MessageErreur message={messageErreur(creation.error)} />
      ) : null}
      {tente && !valide ? (
        <Alerte ton="avertissement">Corrigez les champs signalés.</Alerte>
      ) : null}
      <Bouton
        libelle="Créer l’école"
        chargement={creation.isPending}
        onPress={() => {
          setTente(true);
          if (valide) creation.mutate();
        }}
      />
    </Ecran>
  );
}
