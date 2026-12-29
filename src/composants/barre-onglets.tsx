import type { BottomTabBarProps } from "expo-router/js-tabs";
import { Pressable, View } from "react-native";

import { Icone, type NomIcone } from "./icone";
import { classes, Typo } from "./ui";

/** Icône de chaque onglet (nom du fichier de route dans src/app/(espace)). */
const ICONES: Record<string, NomIcone> = {
  accueil: "home",
  deliberations: "gavel",
  imports: "upload",
  comptes: "users",
  jurys: "gavel",
  ecoles: "building",
  journal: "history",
  compte: "user",
  // Espace étudiant (src/app/etudiant, décision 0048 de l'API).
  index: "chart",
  dettes: "history",
  reclamations: "mail",
  profil: "user",
};

/**
 * Barre d'onglets de la maquette (composant « Tab bar ») : 80 px, icône dans un indicateur en
 * pilule (56 × 32) et libellé. Même rendu sur Android et iOS. Les onglets masqués (`href: null`,
 * selon les permissions de /moi) n'apparaissent pas.
 */
export function BarreOnglets({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View
      accessibilityRole="tablist"
      className="flex-row justify-between border-t border-border bg-bg-surface px-3 pt-2.5"
      // 80 px dans la maquette : 10 px en haut, 52 px d'onglet, 18 px en bas (ou la zone sûre).
      style={{ paddingBottom: Math.max(insets.bottom, 18) }}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        if (options.hidden) return null;
        const actif = index === state.index;
        const libelle = options.title ?? route.name;

        function appuyer() {
          const evenement = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!actif && !evenement.defaultPrevented) navigateToTab(route.key);
        }

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: actif }}
            accessibilityLabel={libelle}
            onPress={appuyer}
            onLongPress={() => emitter.emit({ type: "tabLongPress", target: route.key })}
            className="min-h-12 flex-1 items-center gap-1"
          >
            <View
              className={classes("h-8 w-14 items-center justify-center rounded-round", actif && "bg-brand-blue-soft")}
            >
              <Icone
                nom={ICONES[route.name] ?? "home"}
                taille={22}
                couleur={actif ? "brand-blue-deep" : "fg-secondary"}
              />
            </View>
            <Typo style={actif ? "legende-forte" : "legende"} numberOfLines={1}>
              {libelle}
            </Typo>
          </Pressable>
        );
      })}
    </View>
  );
}
