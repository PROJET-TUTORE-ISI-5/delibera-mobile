import { router } from "expo-router";
import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslations } from "use-intl";

import { Icone, type NomIcone } from "./icone";
import { classes, Typo } from "./ui";

const TONS = {
  bleu: { fond: "bg-brand-blue-soft", icone: "brand-blue-deep" },
  vert: { fond: "bg-status-success-soft", icone: "badge-green" },
  orange: { fond: "bg-status-warning-soft", icone: "badge-orange" },
} as const;

/**
 * Écran d'un parcours hors session (maquettes « Mot de passe oublié ») : flèche de retour en haut
 * à gauche, pictogramme rond de 56 px, titre et texte, puis le contenu.
 */
export function EcranParcours({
  icone,
  ton = "bleu",
  titre,
  texte,
  retour,
  children,
}: {
  icone?: NomIcone;
  ton?: keyof typeof TONS;
  titre: string;
  texte?: ReactNode;
  /** Action de la flèche ; absente : pas de flèche. */
  retour?: () => void;
  children?: ReactNode;
}) {
  const t = useTranslations("ui");
  return (
    <SafeAreaView
      className={classes("flex-1 bg-bg-app", Platform.OS === "web" && "pt-6")}
      edges={["top", "left", "right", "bottom"]}
    >
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View className="h-14 justify-end pl-2">
          {retour ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("retour")}
              onPress={retour}
              className="h-11 w-11 items-center justify-center rounded-round active:bg-bg-inset"
            >
              <Icone nom="back" taille={22} couleur="brand-blue-deep" />
            </Pressable>
          ) : null}
        </View>
        <ScrollView
          contentContainerClassName="gap-4 px-6 pb-8 pt-6"
          keyboardShouldPersistTaps="handled"
        >
          {icone ? (
            <View
              className={classes(
                "h-14 w-14 items-center justify-center rounded-round",
                TONS[ton].fond,
              )}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              <Icone nom={icone} taille={26} couleur={TONS[ton].icone} />
            </View>
          ) : null}
          <Typo style="titre-ecran" accessibilityRole="header">
            {titre}
          </Typo>
          {typeof texte === "string" ? (
            <Typo style="corps">{texte}</Typo>
          ) : (
            texte
          )}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Retour à l'écran de connexion (lien des maquettes). */
export function retourConnexion() {
  if (router.canGoBack()) router.dismissTo("/connexion");
  else router.replace("/connexion");
}
