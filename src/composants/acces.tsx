import { useRef, useState, type ComponentRef, type ReactNode } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslations } from "use-intl";

import { useCouleurs } from "@/theme/use-couleurs";

import { Logo } from "./logo";
import { classes, Typo } from "./ui";

/**
 * Composants des écrans d'accès (maquette « 1 · Accès et espaces » : Connexion, Code de
 * vérification) et du démarrage : mise en page commune, saisie du code en six cases, reprise lente.
 */

/**
 * Écran d'accès : marges de 24 px, contenu en haut, pied de page collé en bas, clavier évité.
 */
export function EcranAcces({ children, pied }: { children: ReactNode; pied?: ReactNode }) {
  return (
    <SafeAreaView
      className={classes("flex-1 bg-bg-app", Platform.OS === "web" && "pt-6")}
      edges={["top", "left", "right", "bottom"]}
    >
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerClassName="flex-grow gap-[14px] px-6 pb-4 pt-6" keyboardShouldPersistTaps="handled">
          {children}
          {pied ? <View className="flex-1 justify-end pt-6">{pied}</View> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const NOMBRE_CHIFFRES = 6;

/**
 * Code à six chiffres (maquette « Code de vérification ») : six cases de 46 × 56 px, la case à
 * remplir entourée de bleu. Un seul champ invisible reçoit la saisie : le collage et le
 * remplissage automatique du code (one-time-code) fonctionnent.
 */
export function SaisieCode({
  valeur,
  onChange,
  onComplet,
  erreur,
  libelle = "Code",
}: {
  valeur: string;
  onChange: (code: string) => void;
  /** Appelé quand le sixième chiffre est saisi. */
  onComplet?: (code: string) => void;
  erreur?: boolean;
  libelle?: string;
}) {
  const champ = useRef<ComponentRef<typeof TextInput>>(null);
  const [focus, setFocus] = useState(false);

  function changer(texte: string) {
    const code = texte.replace(/\D/g, "").slice(0, NOMBRE_CHIFFRES);
    onChange(code);
    if (code.length === NOMBRE_CHIFFRES && valeur.length < NOMBRE_CHIFFRES) onComplet?.(code);
  }

  return (
    <View className="gap-2">
      <Typo style="libelle">{libelle}</Typo>
      <Pressable accessible={false} onPress={() => champ.current?.focus()} className="flex-row justify-between">
        {Array.from({ length: NOMBRE_CHIFFRES }, (_, i) => {
          const active = focus && i === Math.min(valeur.length, NOMBRE_CHIFFRES - 1);
          return (
            <View
              key={i}
              className={classes(
                "h-14 w-[46px] items-center justify-center rounded-button bg-bg-surface",
                active ? "border-2 border-brand-blue" : erreur ? "border border-destructive" : "border border-border",
              )}
            >
              <Typo style="chiffre">{valeur[i] ?? ""}</Typo>
            </View>
          );
        })}
        <TextInput
          ref={champ}
          accessibilityLabel={`${libelle}, ${NOMBRE_CHIFFRES} chiffres`}
          value={valeur}
          onChangeText={changer}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          keyboardType="number-pad"
          inputMode="numeric"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          maxLength={NOMBRE_CHIFFRES}
          autoFocus
          caretHidden
          // Champ invisible posé sur les cases : il reçoit la saisie, les cases l'affichent.
          className="absolute inset-0 opacity-0"
        />
      </Pressable>
    </View>
  );
}

/**
 * Reprise de session lente (maquette « 0 · Écran de démarrage », variante C) : affichée par
 * l'application, pas par le système, quand le renouvellement du jeton dépasse ~1,5 s. Même fond
 * et même logo que l'écran de démarrage, pour une transition sans saut.
 */
export function EcranReprise() {
  const t = useTranslations("auth");
  const couleurs = useCouleurs();
  return (
    <View
      className="flex-1 items-center bg-brand-blue px-6 pb-14"
      accessibilityLiveRegion="polite"
      accessibilityLabel={t("repriseVotreSession")}
    >
      <View className="flex-1 items-center justify-center gap-5">
        <Logo taille={76} fond="blanc" />
        <Typo style="titre-ecran" couleur="inverse">
          {t("delibera")}
        </Typo>
        <Typo style="corps" couleur="inverse-attenue">
          {t("plateformeDeliberation")}
        </Typo>
      </View>
      <View className="items-center gap-3">
        <ActivityIndicator color={couleurs["fg-inverse"]} />
        <Typo style="petit" couleur="inverse-attenue">
          {t("repriseVotreSession2")}
        </Typo>
      </View>
    </View>
  );
}
