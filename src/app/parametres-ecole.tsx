import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import { useState } from "react";
import { Image, Switch, View } from "react-native";
import { SvgXml } from "react-native-svg";

import {
  Alerte,
  Bouton,
  Carte,
  Champ,
  Chargement,
  Ecran,
  MessageErreur,
  Typo,
} from "@/composants/ui";
import { messageErreur } from "@/lib/api/probleme";
import {
  deposerLogo,
  lireEcoleCourante,
  lireLogo,
  parametrerEcole,
  retirerLogo,
  TAILLE_MAX_LOGO,
} from "@/modules/ecole/api";
import type { EcoleCourante, ParametresEcole } from "@/modules/ecole/types";
import { useSession } from "@/modules/securite/session";
import { useCouleurs } from "@/theme/use-couleurs";

const TYPES_LOGO = ["image/png", "image/svg+xml"];

/** Aperçu 72 px du logo, ou le sigle (maquette « Paramètres de l'école »). */
function ApercuLogo({ ecole }: { ecole: EcoleCourante }) {
  const { appeler } = useSession();
  const logo = useQuery({
    queryKey: ["ecole", "courante", "logo"],
    queryFn: () => lireLogo(appeler),
    enabled: ecole.logo,
  });
  return (
    <View
      className="h-[72px] w-[72px] items-center justify-center overflow-hidden rounded-card bg-bg-inset"
      accessibilityLabel={
        ecole.logo
          ? "Logo de l’école"
          : `Pas de logo : le sigle ${ecole.sigle} s’affiche`
      }
      accessible
    >
      {ecole.logo && logo.data?.type === "png" ? (
        <Image
          testID="apercu-logo"
          source={{ uri: logo.data.uri }}
          style={{ width: 64, height: 64 }}
          resizeMode="contain"
        />
      ) : ecole.logo && logo.data?.type === "svg" ? (
        <SvgXml
          testID="apercu-logo"
          xml={logo.data.xml}
          width={64}
          height={64}
        />
      ) : (
        <Typo style="titre" couleur="lien">
          {ecole.sigle}
        </Typo>
      )}
    </View>
  );
}

/**
 * Paramètres de l'école (maquette « Paramètres de l'école », PARAM_GERER) : logo (PNG ou SVG,
 * 1 Mo au plus), nom, sigle, application d'authentification exigée (décision 0038 : sinon, un
 * compte sans application reçoit un code par e-mail). Le code de l'école et le fuseau
 * horaire sont fixés par l'administrateur de la plateforme. Chaque modification est journalisée.
 */
export default function ParametresEcoleEcran() {
  const { appeler } = useSession();
  const client = useQueryClient();
  const couleurs = useCouleurs();
  const ecole = useQuery({
    queryKey: ["ecole", "courante"],
    queryFn: () => lireEcoleCourante(appeler),
  });
  // Saisie en cours ; une valeur absente reprend celle de l'API.
  const [saisie, setSaisie] = useState<{
    nom?: string;
    sigle?: string;
    deuxFacteurs?: boolean;
  }>({});
  const [erreurLogo, setErreurLogo] = useState<string | null>(null);
  const e = ecole.data;

  const nom = saisie.nom ?? e?.nom ?? "";
  const sigle = saisie.sigle ?? e?.sigle ?? "";
  const deuxFacteurs = saisie.deuxFacteurs ?? e?.doubleAuthentification ?? true;
  const setNom = (v: string) => setSaisie((x) => ({ ...x, nom: v }));
  const setSigle = (v: string) => setSaisie((x) => ({ ...x, sigle: v }));
  const setDeuxFacteurs = (v: boolean) =>
    setSaisie((x) => ({ ...x, deuxFacteurs: v }));

  const appliquer = (nouvelle: EcoleCourante) => {
    client.setQueryData(["ecole", "courante"], nouvelle);
    client.invalidateQueries({ queryKey: ["ecole", "courante", "logo"] });
  };
  const enregistrement = useMutation({
    mutationFn: (p: ParametresEcole) => parametrerEcole(appeler, p),
    onSuccess: (nouvelle) => {
      appliquer(nouvelle);
      setSaisie({});
    },
  });
  const depot = useMutation({
    mutationFn: (f: { uri: string; name: string; type: string }) =>
      deposerLogo(appeler, f),
    onSuccess: appliquer,
  });
  const retrait = useMutation({
    mutationFn: () => retirerLogo(appeler),
    onSuccess: appliquer,
  });

  async function choisirLogo() {
    setErreurLogo(null);
    const choix = await DocumentPicker.getDocumentAsync({
      type: TYPES_LOGO,
      copyToCacheDirectory: true,
    });
    if (choix.canceled) return;
    const f = choix.assets[0];
    if (!f) return;
    const type =
      f.mimeType ??
      (f.name.toLowerCase().endsWith(".svg") ? "image/svg+xml" : "image/png");
    if (!TYPES_LOGO.includes(type))
      return setErreurLogo("Le logo doit être un fichier PNG ou SVG.");
    if (f.size !== undefined && f.size > TAILLE_MAX_LOGO)
      return setErreurLogo("Le logo dépasse 1 Mo.");
    depot.mutate({ uri: f.uri, name: f.name, type });
  }

  const modifications: ParametresEcole = e
    ? {
        ...(nom.trim() !== e.nom ? { nom: nom.trim() } : {}),
        ...(sigle.trim() !== e.sigle ? { sigle: sigle.trim() } : {}),
        ...(deuxFacteurs !== e.doubleAuthentification
          ? { doubleAuthentification: deuxFacteurs }
          : {}),
      }
    : {};
  const aEnregistrer = Object.keys(modifications).length > 0;
  const erreurNom = !nom.trim() ? "Le nom est obligatoire." : undefined;
  const erreurSigle = !sigle.trim() ? "Le sigle est obligatoire." : undefined;

  return (
    <Ecran entete={{ titre: "Paramètres de l’école", sousTitre: e?.nom }}>
      {ecole.isPending ? <Chargement /> : null}
      {ecole.isError ? (
        <MessageErreur
          message={messageErreur(ecole.error)}
          reessayer={() => ecole.refetch()}
        />
      ) : null}
      {e ? (
        <>
          <Alerte ton="neutre">
            Les réglages s’appliquent à toute l’école. Chaque modification est
            journalisée.
          </Alerte>
          <Carte>
            <Typo style="intertitre" accessibilityRole="header">
              Logo
            </Typo>
            <View className="flex-row items-center gap-4">
              <ApercuLogo ecole={e} />
              <View className="flex-1 gap-2">
                <Bouton
                  libelle={e.logo ? "Remplacer le logo" : "Choisir un fichier"}
                  variante="secondaire"
                  chargement={depot.isPending}
                  onPress={choisirLogo}
                />
                {e.logo ? (
                  <Bouton
                    libelle="Retirer le logo"
                    variante="lien"
                    chargement={retrait.isPending}
                    onPress={() => retrait.mutate()}
                  />
                ) : null}
              </View>
            </View>
            <Typo style="petit">
              PNG ou SVG, carré, 1 Mo au plus. Sans logo, le sigle s’affiche.
            </Typo>
            {erreurLogo ? (
              <Typo style="petit" couleur="erreur">
                {erreurLogo}
              </Typo>
            ) : null}
            {depot.isError ? (
              <MessageErreur message={messageErreur(depot.error)} />
            ) : null}
            {retrait.isError ? (
              <MessageErreur message={messageErreur(retrait.error)} />
            ) : null}
          </Carte>

          <Champ
            libelle="Nom"
            obligatoire
            value={nom}
            onChangeText={setNom}
            erreur={erreurNom}
            maxLength={150}
          />
          <Champ
            libelle="Sigle"
            obligatoire
            value={sigle}
            onChangeText={setSigle}
            erreur={erreurSigle}
            autoCapitalize="characters"
            maxLength={20}
          />
          <Carte>
            <View className="flex-row items-center gap-3">
              <View className="flex-1 gap-0.5">
                <Typo style="libelle" couleur="primaire">
                  Exiger une application d’authentification
                </Typo>
                <Typo style="petit">
                  Un code est toujours demandé : celui de l’application, sinon
                  un code reçu par e-mail. Activé, chaque compte doit utiliser
                  une application.
                </Typo>
              </View>
              <Switch
                accessibilityLabel="Exiger une application d’authentification"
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
          <Typo style="petit">
            Code de l’école : {e.code}, fixé par l’administrateur de la
            plateforme.
          </Typo>
          {enregistrement.isSuccess && !aEnregistrer ? (
            <Alerte ton="info">Paramètres enregistrés.</Alerte>
          ) : null}
          {enregistrement.isError ? (
            <MessageErreur message={messageErreur(enregistrement.error)} />
          ) : null}
          <Bouton
            libelle="Enregistrer"
            disabled={!aEnregistrer || Boolean(erreurNom || erreurSigle)}
            chargement={enregistrement.isPending}
            onPress={() => enregistrement.mutate(modifications)}
          />
        </>
      ) : null}
    </Ecran>
  );
}
