import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { useTranslations } from "use-intl";

import { Icone } from "@/composants/icone";
import {
  Chargement,
  Ecran,
  EtatVide,
  MessageErreur,
  Pastille,
  Recherche,
  Segmente,
  Typo,
} from "@/composants/ui";
import { TuileSigle } from "@/ecrans/plateforme/sigle";
import { messageErreur } from "@/lib/api/probleme";
import { lireEcoles } from "@/modules/plateforme/api";
import { resumeEcole, STATUTS_ECOLE } from "@/modules/plateforme/libelles";
import type { EcoleCliente, StatutEcole } from "@/modules/plateforme/types";
import { useSession } from "@/modules/securite/session";

type Vue = "toutes" | StatutEcole;

function LigneEcole({ ecole }: { ecole: EcoleCliente }) {
  const statut = STATUTS_ECOLE[ecole.statut];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${ecole.nom}, ${statut.libelle}, ${resumeEcole(ecole)}`}
      onPress={() => router.push(`/ecoles/${ecole.id}`)}
      className="flex-row items-center gap-3 rounded-card border border-border bg-bg-surface px-3.5 py-3 active:bg-bg-inset"
    >
      <TuileSigle sigle={ecole.sigle} />
      <View className="flex-1 gap-0.5">
        <View className="flex-row items-start justify-between gap-2">
          <View className="flex-1">
            <Typo style="libelle" couleur="primaire">
              {ecole.nom}
            </Typo>
          </View>
          <Pastille libelle={statut.libelle} ton={statut.ton} />
        </View>
        <Typo style="petit">{resumeEcole(ecole)}</Typo>
      </View>
      <Icone nom="chevron" taille={20} couleur="fg-quaternary" />
    </Pressable>
  );
}

/**
 * Écoles clientes (maquette « Écoles clientes », ECOLE_GERER) : recherche par code ou nom, vues
 * Toutes / Actives / Suspendues, bouton « Nouvelle école ». Filtrage sur l'appareil : GET /ecoles
 * n'a pas de filtre et la plateforme compte peu d'écoles.
 */
export default function Ecoles() {
  const tx = useTranslations("espaces");
  const { appeler } = useSession();
  const [texte, setTexte] = useState("");
  const [vue, setVue] = useState<Vue>("toutes");
  const ecoles = useQuery({
    queryKey: ["plateforme", "ecoles"],
    queryFn: () => lireEcoles(appeler),
  });
  const toutes = ecoles.data?.content ?? [];
  const t = texte.trim().toLowerCase();
  const lignes = toutes
    .filter((e) => vue === "toutes" || e.statut === vue)
    .filter(
      (e) => !t || `${e.code} ${e.nom} ${e.sigle}`.toLowerCase().includes(t),
    );
  const nombre = (s: StatutEcole) =>
    toutes.filter((e) => e.statut === s).length;

  return (
    <Ecran bordsHaut>
      <View className="flex-row items-center justify-between">
        <Typo style="titre-ecran" accessibilityRole="header">
          {tx("ecoles")}
        </Typo>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tx("nouvelleEcole")}
          onPress={() => router.push("/ecoles/nouvelle")}
          className="h-11 w-11 items-center justify-center rounded-round bg-brand-blue active:bg-brand-blue-press"
        >
          <Icone nom="plus" taille={22} couleur="fg-inverse" />
        </Pressable>
      </View>
      <Recherche
        indication={tx("codeOuNom")}
        value={texte}
        onChangeText={setTexte}
      />
      {ecoles.data ? (
        <Segmente
          segments={[
            { valeur: "toutes", libelle: tx("filtresEcoles.toutes"), nombre: toutes.length },
            { valeur: "ACTIVE", libelle: tx("filtresEcoles.actives"), nombre: nombre("ACTIVE") },
            {
              valeur: "SUSPENDUE",
              libelle: tx("filtresEcoles.suspendues"),
              nombre: nombre("SUSPENDUE"),
            },
          ]}
          valeur={vue}
          onChange={setVue}
        />
      ) : null}
      {ecoles.isPending ? <Chargement /> : null}
      {ecoles.isError ? (
        <MessageErreur
          message={messageErreur(ecoles.error)}
          reessayer={() => ecoles.refetch()}
        />
      ) : null}
      {ecoles.data && lignes.length === 0 ? (
        <EtatVide titre={tx("aucuneEcole")} />
      ) : null}
      {lignes.map((e) => (
        <LigneEcole key={e.id} ecole={e} />
      ))}
    </Ecran>
  );
}
