import { useState, type ReactNode } from "react";
import { Text, View } from "react-native";

import { classes, Typo, type CouleurTexte, type Ton } from "./ui";
import { traduire } from "@/i18n/traducteur";

/**
 * Composants de la séance du jury (maquette « 2 · Séance du jury ») : jauge des crédits, grands
 * chiffres du dossier, carte titrée. Ils affichent les valeurs de l'API sans rien calculer
 * (BNF02) : seules les positions à l'écran sont déduites des valeurs.
 */

/** Classes écrites en entier pour que Tailwind les génère. */
const REMPLISSAGE: Record<Ton, string> = {
  vert: "bg-status-success",
  orange: "bg-status-warning",
  rouge: "bg-status-danger",
  bleu: "bg-brand-blue",
  neutre: "bg-fg-tertiary",
  violet: "bg-badge-violet",
};

const TEXTE_CLASSES: Record<Ton, string> = {
  vert: "text-badge-green",
  orange: "text-badge-orange",
  rouge: "text-badge-red",
  bleu: "text-badge-blue",
  neutre: "text-fg-secondary",
  violet: "text-badge-violet",
};

const TEXTE: Record<Ton, CouleurTexte> = {
  vert: "vert",
  orange: "orange",
  rouge: "rouge",
  bleu: "bleu",
  neutre: "secondaire",
  violet: "violet",
};

/** Couleur d'une valeur selon le ton de la proposition (crédits, écart au seuil). */
export function couleurDuTon(ton: Ton): CouleurTexte {
  return TEXTE[ton];
}

/**
 * Jauge des crédits (maquette « jauge seuils ») : piste, crédits obtenus (couleur de la
 * proposition), repères du seuil limite et du seuil, valeur au-dessus, bornes en dessous.
 */
export function JaugeCredits({
  credits,
  seuil,
  seuilLimite,
  max,
  ton,
}: {
  credits: number;
  seuil: number;
  seuilLimite: number | null;
  max: number;
  ton: Ton;
}) {
  const [largeur, setLargeur] = useState(0);
  const x = (valeur: number) => (Math.min(Math.max(valeur, 0), max) / max) * largeur;
  const description = traduire("seance.jauge", { credits, max, seuil, limite: seuilLimite ?? "aucun" });

  return (
    <View
      className="h-[58px]"
      onLayout={(e) => setLargeur(e.nativeEvent.layout.width)}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={description}
      accessibilityValue={{ min: 0, max, now: credits }}
    >
      {largeur > 0 ? (
        <>
          <View className="absolute left-0 right-0 top-[22px] h-2.5 rounded-round bg-bg-inset" />
          <View
            className={classes("absolute left-0 top-[22px] h-2.5 rounded-round", REMPLISSAGE[ton])}
            style={{ width: x(credits) }}
          />
          {seuilLimite !== null ? (
            <View className="absolute top-[18px] h-[18px] w-0.5 bg-fg-secondary" style={{ left: x(seuilLimite) - 1 }} />
          ) : null}
          <View className="absolute top-[18px] h-[18px] w-0.5 bg-fg-primary" style={{ left: x(seuil) - 1 }} />

          {/* Valeur obtenue, centrée sur le bout de la barre. */}
          <View className="absolute top-0 w-10 items-center" style={{ left: x(credits) - 20 }}>
            <Text className={classes("font-inter-bold text-[12px] leading-[16px] tracking-[-0.36px]", TEXTE_CLASSES[ton])}>
              {credits}
            </Text>
          </View>

          <View className="absolute left-0 top-10">
            <Typo style="petit">0</Typo>
          </View>
          {seuilLimite !== null ? (
            // Libellé du seuil limite : il finit juste avant son repère.
            <View className="absolute top-10 w-20 items-end" style={{ left: x(seuilLimite) - 84 }}>
              <Typo style="petit">limite {seuilLimite}</Typo>
            </View>
          ) : null}
          {/* Libellé du seuil : il commence juste après son repère. */}
          <View className="absolute top-10" style={{ left: x(seuil) + 4 }}>
            <Text className="font-inter-semibold text-[12px] leading-[16px] text-fg-primary">seuil {seuil}</Text>
          </View>
          <View className="absolute right-0 top-10">
            <Typo style="petit">{max}</Typo>
          </View>
        </>
      ) : null}
    </View>
  );
}

/** Grand chiffre du dossier (28 px) et sa légende. */
export function ChiffreDossier({
  valeur,
  legende,
  couleur = "primaire",
}: {
  valeur: string;
  legende: string;
  couleur?: CouleurTexte;
}) {
  return (
    <View accessible accessibilityLabel={`${legende} : ${valeur}`}>
      <Typo style="titre-ecran" couleur={couleur}>
        {valeur}
      </Typo>
      <Typo style="petit">{legende}</Typo>
    </View>
  );
}

/** Titre de carte (17 px), avec l'astérisque rouge d'un champ obligatoire. */
export function TitreCarte({ children, obligatoire }: { children: ReactNode; obligatoire?: boolean }) {
  return (
    <Typo style="intertitre" accessibilityRole="header">
      {children}
      {obligatoire ? <Text className="text-destructive"> *</Text> : null}
    </Typo>
  );
}

/** Ligne séparée par un trait (EC non validés) : libellé et détail à gauche, valeur à droite. */
export function LigneSeparee({ libelle, detail, droite }: { libelle: string; detail: string; droite: ReactNode }) {
  return (
    <View className="flex-row items-center justify-between gap-2 border-t border-border py-2">
      <View className="flex-1 gap-0.5">
        <Typo style="libelle" couleur="primaire">
          {libelle}
        </Typo>
        <Typo style="petit">{detail}</Typo>
      </View>
      {droite}
    </View>
  );
}
