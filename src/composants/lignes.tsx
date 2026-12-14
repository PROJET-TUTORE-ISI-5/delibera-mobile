import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { LigneListe, Typo } from "./ui";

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
 * Dossier étudiant du tableau de bord : pastille = décision du jury, sinon proposition de la
 * plateforme ; crédits et écart calculés par l'API.
 */
export function LigneDossier({
  nom,
  etat,
  identite,
  credits,
  onPress,
}: {
  nom: string;
  /** Pastille de l'état (<BadgeDecision />). */
  etat: ReactNode;
  /** « ISI24-0104 · Génie logiciel ». */
  identite: string;
  /** « 43 crédits · écart −2 ». */
  credits: string;
  onPress: () => void;
}) {
  return (
    <LigneListe libelle={nom} onPress={onPress} serree>
      <View className="flex-row items-center justify-between gap-2">
        <Typo style="nom-ligne" className="flex-1" numberOfLines={1}>
          {nom}
        </Typo>
        {etat}
      </View>
      <Typo style="petit">{identite}</Typo>
      <Typo style="corps">{credits}</Typo>
    </LigneListe>
  );
}

/** Entrée du journal d'audit (lecture seule) : catégorie, heure, résumé, auteur. */
export function EntreeJournal({
  categorie,
  heure,
  resume,
  auteur,
  onPress,
}: {
  /** Pastille de la catégorie d'action. */
  categorie: ReactNode;
  heure: string;
  resume: string;
  auteur: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${resume}, ${auteur}, ${heure}`}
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
      <Typo style="petit">{auteur}</Typo>
    </Pressable>
  );
}
