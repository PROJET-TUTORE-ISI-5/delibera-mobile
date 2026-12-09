import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type PressableProps,
  type TextInputProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useCouleurs } from "@/theme/use-couleurs";

/**
 * Composants de base de l'application, aux couleurs de Délibéra UI (classes générées depuis
 * tokens/tokens.json). Les composants web de delibera-ui ne s'utilisent pas en React Native.
 */

function classes(...valeurs: (string | false | null | undefined)[]): string {
  return valeurs.filter(Boolean).join(" ");
}

/** Écran : fond de l'application, marges sûres, défilement. */
export function Ecran({
  children,
  defilement = true,
  bordsHaut = false,
}: {
  children: ReactNode;
  defilement?: boolean;
  /** Vrai sur un écran sans en-tête de navigation (connexion). */
  bordsHaut?: boolean;
}) {
  const contenu = defilement ? (
    <ScrollView contentContainerClassName="gap-4 p-4 pb-10" keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  ) : (
    <View className="flex-1 gap-4 p-4">{children}</View>
  );
  return (
    <SafeAreaView
      // Sur le web, la barre d'onglets est en haut de l'écran : on laisse sa place.
      className={classes("flex-1 bg-bg-app", bordsHaut && Platform.OS === "web" && "pt-12")}
      edges={bordsHaut ? ["top", "left", "right"] : ["left", "right"]}
    >
      {contenu}
    </SafeAreaView>
  );
}

export function Titre({ children }: { children: ReactNode }) {
  return <Text className="text-2xl font-semibold tracking-tight text-fg-primary">{children}</Text>;
}

export function SousTitre({ children }: { children: ReactNode }) {
  return <Text className="text-lg font-semibold text-fg-primary">{children}</Text>;
}

export function Texte({ children, secondaire, className }: { children: ReactNode; secondaire?: boolean; className?: string }) {
  return (
    <Text className={classes("text-sm leading-5", secondaire ? "text-fg-tertiary" : "text-fg-secondary", className)}>
      {children}
    </Text>
  );
}

export function Carte({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <View className={classes("gap-2 rounded-card border border-border bg-bg-surface p-4", className)}>{children}</View>
  );
}

type VarianteBouton = "primaire" | "secondaire" | "lien";

export function Bouton({
  libelle,
  variante = "primaire",
  chargement,
  disabled,
  ...props
}: PressableProps & { libelle: string; variante?: VarianteBouton; chargement?: boolean }) {
  const inactif = disabled || chargement;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactif, busy: !!chargement }}
      disabled={inactif}
      className={classes(
        "min-h-12 flex-row items-center justify-center gap-2 rounded-button px-4 active:opacity-80",
        variante === "primaire" && "bg-brand-blue",
        variante === "secondaire" && "border border-border bg-bg-surface",
        inactif && "opacity-50",
      )}
      {...props}
    >
      {chargement ? <ActivityIndicator color={variante === "primaire" ? "#ffffff" : undefined} /> : null}
      <Text
        className={classes(
          "text-base font-medium",
          variante === "primaire" ? "text-fg-inverse" : variante === "lien" ? "text-brand-blue-deep" : "text-fg-primary",
        )}
      >
        {libelle}
      </Text>
    </Pressable>
  );
}

export function Champ({
  libelle,
  erreur,
  obligatoire,
  aide,
  ...props
}: TextInputProps & { libelle: string; erreur?: string; obligatoire?: boolean; aide?: string }) {
  const couleurs = useCouleurs();
  return (
    <View className="gap-1.5">
      <Text className="text-sm font-medium text-fg-ink">
        {libelle}
        {obligatoire ? <Text className="text-destructive"> *</Text> : null}
      </Text>
      <TextInput
        accessibilityLabel={libelle}
        placeholderTextColor={couleurs["fg-quaternary"]}
        className={classes(
          "min-h-12 rounded-input border bg-bg-surface px-3 text-base text-fg-primary",
          erreur ? "border-destructive" : "border-input",
        )}
        {...props}
      />
      {erreur ? <Text className="text-xs text-destructive">{erreur}</Text> : aide ? <Texte secondaire>{aide}</Texte> : null}
    </View>
  );
}

const TONS = {
  vert: { fond: "bg-status-success-soft", texte: "text-badge-green", point: "bg-badge-green" },
  orange: { fond: "bg-status-warning-soft", texte: "text-badge-orange", point: "bg-badge-orange" },
  rouge: { fond: "bg-status-danger-soft", texte: "text-badge-red", point: "bg-badge-red" },
  bleu: { fond: "bg-brand-blue-soft", texte: "text-badge-blue", point: "bg-badge-blue" },
  neutre: { fond: "bg-bg-inset", texte: "text-badge-neutral", point: "bg-badge-neutral" },
} as const;

export type Ton = keyof typeof TONS;

/** Pastille : point de couleur et libellé (le libellé porte toujours le sens). */
export function Pastille({ libelle, ton }: { libelle: string; ton: Ton }) {
  const t = TONS[ton];
  return (
    <View className={classes("flex-row items-center gap-1.5 self-start rounded-round px-2.5 py-1", t.fond)}>
      <View className={classes("h-1.5 w-1.5 rounded-round", t.point)} />
      <Text className={classes("text-xs font-medium uppercase", t.texte)}>{libelle}</Text>
    </View>
  );
}

export function Chargement({ message = "Chargement…" }: { message?: string }) {
  const couleurs = useCouleurs();
  return (
    <View className="items-center gap-3 py-10" accessibilityLiveRegion="polite">
      <ActivityIndicator color={couleurs["brand-blue"]} />
      <Texte secondaire>{message}</Texte>
    </View>
  );
}

export function EtatVide({ titre, description }: { titre: string; description?: string }) {
  return (
    <View className="items-center gap-2 py-10">
      <SousTitre>{titre}</SousTitre>
      {description ? <Texte className="text-center">{description}</Texte> : null}
    </View>
  );
}

export function MessageErreur({ message, reessayer }: { message: string; reessayer?: () => void }) {
  return (
    <View className="gap-3 rounded-card bg-status-danger-soft p-4" accessibilityRole="alert">
      <Text className="text-sm text-badge-red">{message}</Text>
      {reessayer ? <Bouton libelle="Réessayer" variante="secondaire" onPress={reessayer} /> : null}
    </View>
  );
}

export function Information({ children }: { children: ReactNode }) {
  return (
    <View className="rounded-card bg-status-info-soft p-3">
      <Text className="text-sm text-badge-blue">{children}</Text>
    </View>
  );
}

/** Ligne cliquable d'une liste. */
export function LigneListe({ children, onPress, libelle }: { children: ReactNode; onPress: () => void; libelle: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={libelle}
      onPress={onPress}
      className="gap-1.5 rounded-row border border-border bg-bg-surface p-4 active:bg-bg-inset"
    >
      {children}
    </Pressable>
  );
}
