import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useTranslations } from "use-intl";

import { Icone } from "./icone";
import { classes, LigneListe, Typo } from "./ui";

/**
 * Lignes de liste de la maquette mobile (composants « Ligne délibération », « Ligne dossier »,
 * « Entrée journal »). Elles affichent des valeurs fournies par l'API, sans rien calculer (BNF02).
 */

/** Ligne de la liste des délibérations : niveau et année, statut, méta, qualité dans le jury. */
export function LigneDeliberation({
  titre,
  statut,
  meta,
  role,
  onPress,
}: {
  titre: string;
  /** Pastille du statut (<Pastille />). */
  statut: ReactNode;
  meta: string;
  role?: string;
  onPress: () => void;
}) {
  return (
    <LigneListe libelle={titre} onPress={onPress}>
      <View className="flex-row items-center justify-between gap-2">
        <Typo style="titre-ligne" className="flex-1" numberOfLines={1}>
          {titre}
        </Typo>
        {statut}
      </View>
      <Typo style="petit">{meta}</Typo>
      {role ? (
        <Typo style="corps" couleur="encre">
          {role}
        </Typo>
      ) : null}
    </LigneListe>
  );
}

/**
 * Dossier étudiant du tableau de bord : pastille = état retenu (décision du jury, sinon
 * proposition) ; crédits fournis par l'API. En mode sélection (décision en lot), une case à cocher
 * précède le nom ; une ligne non sélectionnable est grisée.
 */
export function LigneDossier({
  nom,
  etat,
  identite,
  credits,
  alerte,
  selection,
  onPress,
}: {
  nom: string;
  /** Pastille de l'état (<BadgeDecision />). */
  etat: ReactNode;
  /** « ISI24-0104 · Génie logiciel ». */
  identite: string;
  /** « 43 crédits ». */
  credits: string;
  /** « Cas critique · non statué », « Notes manquantes ». */
  alerte?: string;
  selection?: { choisie: boolean; possible: boolean };
  onPress: () => void;
}) {
  const contenu = (
    <>
      <View className="flex-row items-center justify-between gap-2">
        <Typo style="nom-ligne" className="flex-1" numberOfLines={1}>
          {nom}
        </Typo>
        {etat}
      </View>
      <Typo style="petit">{identite}</Typo>
      <Typo style="corps">{credits}</Typo>
      {alerte ? (
        <View className="flex-row items-center gap-1">
          <Icone nom="info" taille={12} couleur="badge-red" />
          <Typo style="petit" couleur="rouge">
            {alerte}
          </Typo>
        </View>
      ) : null}
    </>
  );

  if (!selection) {
    return (
      <LigneListe
        libelle={alerte ? `${nom}, ${alerte}` : nom}
        onPress={onPress}
        serree
      >
        {contenu}
      </LigneListe>
    );
  }
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={nom}
      accessibilityState={{
        checked: selection.choisie,
        disabled: !selection.possible,
      }}
      disabled={!selection.possible}
      onPress={onPress}
      className={classes(
        "flex-row items-center gap-3 rounded-row border bg-bg-surface px-4 py-3.5",
        selection.choisie ? "border-brand-blue" : "border-border",
        !selection.possible && "opacity-50",
      )}
    >
      {selection.choisie ? (
        <View className="h-5 w-5 items-center justify-center rounded-control bg-brand-blue">
          <Icone nom="check" taille={14} couleur="fg-inverse" />
        </View>
      ) : (
        <View className="h-5 w-5 rounded-control border-2 border-ring" />
      )}
      <View className="flex-1 gap-1">{contenu}</View>
    </Pressable>
  );
}

/**
 * Entrée du journal (maquette « Journal d'audit ») : catégorie, heure, résumé, auteur. Avec
 * `surAuteur`, toucher le nom filtre le journal sur cet auteur (aussi en action d'accessibilité).
 */
export function EntreeJournal({
  categorie,
  heure,
  resume,
  auteur,
  onPress,
  surAuteur,
}: {
  /** Pastille de la catégorie d'action. */
  categorie: ReactNode;
  heure: string;
  resume: string;
  auteur: string;
  onPress: () => void;
  surAuteur?: () => void;
}) {
  const t = useTranslations("ui");
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${resume}, ${auteur}, ${heure}`}
      accessibilityActions={
        surAuteur
          ? [{ name: "auteur", label: t("actions", { auteur }) }]
          : undefined
      }
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === "auteur") surAuteur?.();
      }}
      onPress={onPress}
      className="gap-1.5 rounded-row border border-border bg-bg-surface px-3.5 py-3 active:bg-bg-inset"
    >
      <View className="flex-row items-center justify-between gap-2">
        {categorie}
        <Typo style="petit">{heure}</Typo>
      </View>
      <Typo style="libelle" couleur="primaire">
        {resume}
      </Typo>
      {surAuteur ? (
        <Pressable
          testID={`auteur-${auteur}`}
          onPress={surAuteur}
          hitSlop={8}
          className="self-start"
        >
          <Typo style="petit" couleur="lien">
            {auteur}
          </Typo>
        </Pressable>
      ) : (
        <Typo style="petit">{auteur}</Typo>
      )}
    </Pressable>
  );
}
