import { router } from "expo-router";
import { useState, type ComponentProps, type ReactNode } from "react";
import {
  ActivityIndicator,
  Modal,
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
import { useTranslations } from "use-intl";

import { useCouleurs } from "@/theme/use-couleurs";

import { Icone } from "./icone";

/**
 * Composants de base de l'application, d'après la maquette « Délibéra Mobile – Maquettes »
 * (page Composants) et les jetons de Délibéra UI (classes générées depuis tokens/tokens.json).
 * Les composants web de delibera-ui ne s'utilisent pas en React Native.
 */

export function classes(...valeurs: (string | false | null | undefined)[]): string {
  return valeurs.filter(Boolean).join(" ");
}

// ---------------------------------------------------------------------------------------------
// Typographie : les styles de texte de la maquette (Inter).
// ---------------------------------------------------------------------------------------------

/**
 * Styles de texte de la maquette, sans couleur : la couleur passe par la prop `couleur` de Typo.
 * (Deux classes du même type dans un className ne se départagent pas par leur ordre, mais par
 * l'ordre du CSS généré : une couleur ajoutée par className pourrait perdre.)
 */
const STYLES_TEXTE = {
  /** Text/display : nom de l'application sur la connexion. */
  affichage: { classe: "font-inter-semibold text-[32px] leading-[38px] tracking-[-0.64px]", couleur: "primaire" },
  /** Text/title-screen : titre d'un écran à onglet. */
  "titre-ecran": { classe: "font-inter-semibold text-[28px] leading-[34px] tracking-[-0.56px]", couleur: "primaire" },
  /** Text/title. */
  titre: { classe: "font-inter-semibold text-[20px] leading-[28px] tracking-[-0.2px]", couleur: "primaire" },
  /** Text/headline : titre d'une carte, de l'en-tête. */
  intertitre: { classe: "font-inter-semibold text-[17px] leading-[22px]", couleur: "primaire" },
  /** Text/numeric-large : chiffre d'un indicateur. */
  chiffre: { classe: "font-inter-semibold text-[24px] leading-[30px] tracking-[-0.24px]", couleur: "primaire" },
  /** Titre d'une ligne de liste (délibération). */
  "titre-ligne": { classe: "font-inter-semibold text-[16px] leading-[22px]", couleur: "primaire" },
  /** Nom dans une ligne dossier. */
  "nom-ligne": { classe: "font-inter-semibold text-[15px] leading-[22px]", couleur: "primaire" },
  /** Text/body-large. */
  "corps-grand": { classe: "font-inter text-[16px] leading-[22px]", couleur: "primaire" },
  /** Text/label-large. */
  "libelle-grand": { classe: "font-inter-medium text-[16px] leading-[22px]", couleur: "primaire" },
  /** Text/body. */
  corps: { classe: "font-inter text-[14px] leading-[20px]", couleur: "secondaire" },
  /** Text/label. */
  libelle: { classe: "font-inter-medium text-[14px] leading-[20px] tracking-[-0.14px]", couleur: "encre" },
  /** Text/small. */
  petit: { classe: "font-inter text-[12px] leading-[16px]", couleur: "tertiaire" },
  /** Text/small en semi-gras (valeur « après » du journal). */
  "petit-fort": { classe: "font-inter-semibold text-[12px] leading-[16px]", couleur: "primaire" },
  /** Text/caption : libellé d'onglet. */
  legende: { classe: "font-inter-medium text-[12px] leading-[16px] tracking-[-0.36px]", couleur: "secondaire" },
  /** Libellé de l'onglet actif. */
  "legende-forte": { classe: "font-inter-semibold text-[12px] leading-[16px] tracking-[-0.36px]", couleur: "lien" },
  /** Intitulé de section, en capitales. */
  section: {
    classe: "font-inter-semibold text-[12px] uppercase leading-[16px] tracking-[-0.36px]",
    couleur: "tertiaire",
  },
} as const;

/** Couleurs de texte permises (classes écrites en entier pour que Tailwind les génère). */
const COULEURS_TEXTE = {
  primaire: "text-fg-primary",
  encre: "text-fg-ink",
  secondaire: "text-fg-secondary",
  tertiaire: "text-fg-tertiary",
  inverse: "text-fg-inverse",
  /** Blanc atténué, sur le fond bleu de l'écran de démarrage. */
  "inverse-attenue": "text-fg-on-marketing-muted",
  lien: "text-brand-blue-deep",
  bleu: "text-badge-blue",
  vert: "text-badge-green",
  orange: "text-badge-orange",
  rouge: "text-badge-red",
  violet: "text-badge-violet",
  erreur: "text-destructive",
} as const;

export type StyleTexte = keyof typeof STYLES_TEXTE;
export type CouleurTexte = keyof typeof COULEURS_TEXTE;

/**
 * Texte dans un style de la maquette. `couleur` remplace la couleur du style ; className ne sert
 * qu'à la mise en page (flex-1, text-center…), jamais à la police ni à la couleur.
 */
export function Typo({
  style = "corps",
  couleur,
  className,
  children,
  ...props
}: { style?: StyleTexte; couleur?: CouleurTexte; className?: string; children: ReactNode } & Omit<
  ComponentProps<typeof Text>,
  "style"
>) {
  const s = STYLES_TEXTE[style];
  return (
    <Text className={classes(s.classe, COULEURS_TEXTE[couleur ?? s.couleur], className)} {...props}>
      {children}
    </Text>
  );
}

export function Titre({ children }: { children: ReactNode }) {
  return (
    <Typo style="titre-ecran" accessibilityRole="header">
      {children}
    </Typo>
  );
}

export function SousTitre({ children }: { children: ReactNode }) {
  return (
    <Typo style="intertitre" accessibilityRole="header">
      {children}
    </Typo>
  );
}

export function Texte({
  children,
  secondaire,
  className,
}: {
  children: ReactNode;
  secondaire?: boolean;
  className?: string;
}) {
  return (
    <Typo style={secondaire ? "petit" : "corps"} className={className}>
      {children}
    </Typo>
  );
}

/** Intitulé de section en capitales (« À DÉLIBÉRER · 3 DOSSIERS », « AUJOURD'HUI · 10 DÉCEMBRE »). */
export function IntituleSection({ children }: { children: ReactNode }) {
  return (
    <Typo style="section" accessibilityRole="header">
      {children}
    </Typo>
  );
}

// ---------------------------------------------------------------------------------------------
// Mise en page : écran, en-tête des écrans empilés, carte.
// ---------------------------------------------------------------------------------------------

/**
 * En-tête des écrans empilés (composant « Header ») : retour 44 px, titre, sous-titre.
 * Remplace l'en-tête natif de la pile pour suivre la maquette sur Android et iOS.
 */
export function EnTete({ titre, sousTitre }: { titre: string; sousTitre?: string }) {
  const tx = useTranslations("ui");
  return (
    <View className="flex-row items-center gap-1 border-b border-border bg-bg-surface pb-3 pl-1 pr-4 pt-3.5">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tx("retour")}
        hitSlop={4}
        onPress={() => router.back()}
        className="h-11 w-11 items-center justify-center rounded-round active:bg-bg-inset"
      >
        <Icone nom="back" taille={22} couleur="brand-blue-deep" />
      </Pressable>
      <View className="flex-1 gap-px">
        <Typo style="intertitre" numberOfLines={1} accessibilityRole="header">
          {titre}
        </Typo>
        {sousTitre ? (
          <Typo style="petit" numberOfLines={1}>
            {sousTitre}
          </Typo>
        ) : null}
      </View>
    </View>
  );
}

/**
 * Écran : fond de l'application, marges sûres, défilement. Avec `entete`, écran empilé (en-tête
 * de la maquette en haut) ; sans, écran d'onglet ou d'accès, qui gère lui-même son haut.
 */
export function Ecran({
  children,
  defilement = true,
  bordsHaut = false,
  entete,
  pied,
}: {
  children: ReactNode;
  defilement?: boolean;
  /** Panneau fixé en bas, hors défilement (décision en lot). */
  pied?: ReactNode;
  /** Vrai sur un écran sans en-tête (onglet, connexion) : laisse la place de la barre d'état. */
  bordsHaut?: boolean;
  entete?: { titre: string; sousTitre?: string };
}) {
  const marges = entete ? "gap-[14px] px-4 pb-10 pt-[14px]" : "gap-[14px] px-4 pb-10 pt-5";
  const contenu = defilement ? (
    <ScrollView contentContainerClassName={marges} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  ) : (
    <View className={classes("flex-1", marges)}>{children}</View>
  );
  const haut = Boolean(entete) || bordsHaut;
  return (
    <SafeAreaView
      // Sur le web (aperçu), la barre d'état n'existe pas : on garde une marge équivalente.
      className={classes("flex-1 bg-bg-app", haut && !entete && Platform.OS === "web" && "pt-6")}
      edges={haut ? ["top", "left", "right"] : ["left", "right"]}
    >
      {entete ? <EnTete titre={entete.titre} sousTitre={entete.sousTitre} /> : null}
      {contenu}
      {pied ? (
        <View className="gap-2.5 rounded-t-card border-t border-border bg-bg-surface px-4 pb-4 pt-4">{pied}</View>
      ) : null}
    </SafeAreaView>
  );
}

/** Carte de la maquette : surface blanche, bordure, rayon 16, marge 16. `accent` = carte mise en avant. */
export function Carte({
  children,
  className,
  accent,
}: {
  children: ReactNode;
  className?: string;
  accent?: boolean;
}) {
  return (
    <View
      className={classes(
        "gap-2.5 rounded-card border p-4",
        accent ? "border-brand-blue bg-brand-blue-soft" : "border-border bg-bg-surface",
        className,
      )}
    >
      {children}
    </View>
  );
}

// ---------------------------------------------------------------------------------------------
// Actions et saisie.
// ---------------------------------------------------------------------------------------------

type VarianteBouton = "primaire" | "secondaire" | "lien" | "danger";

const BOUTONS: Record<VarianteBouton, { fond: string; texte: CouleurTexte; indicateur: "fg-inverse" | "fg-secondary" }> = {
  primaire: { fond: "bg-brand-blue active:bg-brand-blue-press", texte: "inverse", indicateur: "fg-inverse" },
  secondaire: {
    fond: "border border-border bg-bg-surface active:bg-bg-inset",
    texte: "primaire",
    indicateur: "fg-secondary",
  },
  lien: { fond: "active:bg-brand-blue-soft", texte: "lien", indicateur: "fg-secondary" },
  danger: {
    fond: "border border-status-danger-soft bg-bg-surface active:bg-status-danger-soft",
    texte: "rouge",
    indicateur: "fg-secondary",
  },
};

/** Bouton 48 px (cible tactile ≥ 44 px). Primaire = action principale, Danger = déconnexion. */
export function Bouton({
  libelle,
  variante = "primaire",
  chargement,
  disabled,
  ...props
}: PressableProps & { libelle: string; variante?: VarianteBouton; chargement?: boolean }) {
  const couleurs = useCouleurs();
  const inactif = disabled || chargement;
  const v = BOUTONS[variante];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={libelle}
      accessibilityState={{ disabled: !!inactif, busy: !!chargement }}
      disabled={inactif}
      className={classes(
        "h-12 flex-row items-center justify-center gap-2 rounded-button px-4",
        v.fond,
        inactif && "opacity-50",
      )}
      {...props}
    >
      {chargement ? <ActivityIndicator color={couleurs[v.indicateur]} /> : null}
      <Typo style="libelle-grand" couleur={v.texte}>
        {libelle}
      </Typo>
    </Pressable>
  );
}

/** Champ de saisie 48 px (composant « Field ») : défaut, focus (contour bleu de 2 px), erreur. */
export function Champ({
  libelle,
  erreur,
  obligatoire,
  aide,
  multiline,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & { libelle: string; erreur?: string; obligatoire?: boolean; aide?: string }) {
  const couleurs = useCouleurs();
  const [focus, setFocus] = useState(false);
  return (
    <View className="gap-1.5">
      <Typo style="libelle">
        {libelle}
        {obligatoire ? <Text className="text-destructive"> *</Text> : null}
      </Typo>
      <TextInput
        accessibilityLabel={libelle}
        accessibilityHint={erreur ?? aide}
        placeholderTextColor={couleurs["fg-tertiary"]}
        multiline={multiline}
        onFocus={(e) => {
          setFocus(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocus(false);
          onBlur?.(e);
        }}
        className={classes(
          "rounded-input bg-bg-surface font-inter text-[16px] leading-[22px] text-fg-primary",
          multiline ? "min-h-24 py-3" : "h-12",
          // Le contour de 2 px au focus mange 1 px de marge : le texte ne bouge pas.
          focus
            ? "border-2 border-brand-blue px-[11px]"
            : classes("border px-3", erreur ? "border-destructive" : "border-input"),
        )}
        {...props}
      />
      {erreur ? (
        <Typo style="petit" couleur="erreur">
          {erreur}
        </Typo>
      ) : aide ? (
        <Typo style="petit">{aide}</Typo>
      ) : null}
    </View>
  );
}

/**
 * Zone de texte sans libellé visible (motif d'une décision) : le titre de la carte sert de
 * libellé, repris pour les lecteurs d'écran. Contour bleu de 2 px au focus, rouge en erreur.
 */
export function ZoneTexte({
  libelle,
  erreur,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & { libelle: string; erreur?: string }) {
  const couleurs = useCouleurs();
  const [focus, setFocus] = useState(false);
  return (
    <View className="gap-1.5">
      <TextInput
        accessibilityLabel={libelle}
        accessibilityHint={erreur}
        placeholderTextColor={couleurs["fg-tertiary"]}
        multiline
        textAlignVertical="top"
        onFocus={(e) => {
          setFocus(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocus(false);
          onBlur?.(e);
        }}
        className={classes(
          "min-h-24 rounded-input bg-bg-surface py-2.5 font-inter text-[16px] leading-[22px] text-fg-primary",
          focus
            ? "border-2 border-brand-blue px-[11px]"
            : classes("border px-3", erreur ? "border-destructive" : "border-input"),
        )}
        {...props}
      />
      {erreur ? (
        <Typo style="petit" couleur="erreur">
          {erreur}
        </Typo>
      ) : null}
    </View>
  );
}

/** Recherche dans une liste (composant « Search »), 44 px. */
export function Recherche({
  indication,
  ...props
}: Omit<TextInputProps, "placeholder"> & { indication?: string }) {
  const tx = useTranslations("ui");
  indication ??= tx("rechercher");
  const couleurs = useCouleurs();
  return (
    <View className="h-11 flex-row items-center gap-2 rounded-row border border-border bg-bg-surface px-3">
      <Icone nom="search" taille={18} couleur="fg-tertiary" />
      <TextInput
        accessibilityLabel={indication}
        placeholder={indication}
        placeholderTextColor={couleurs["fg-tertiary"]}
        returnKeyType="search"
        autoCorrect={false}
        className="h-11 flex-1 font-inter text-[16px] leading-[22px] text-fg-primary"
        {...props}
      />
    </View>
  );
}

/** Filtre de liste à choix unique (composant « Chip »), 36 px. */
export function Puce({
  libelle,
  selectionnee,
  onPress,
}: {
  libelle: string;
  selectionnee: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: selectionnee }}
      onPress={onPress}
      hitSlop={{ top: 4, bottom: 4 }}
      className={classes(
        "h-9 justify-center rounded-round border px-3.5",
        selectionnee ? "border-brand-blue bg-brand-blue-soft" : "border-border bg-bg-surface active:bg-bg-inset",
      )}
    >
      <Typo style="libelle" couleur={selectionnee ? "bleu" : "secondaire"}>
        {libelle}
      </Typo>
    </Pressable>
  );
}

/**
 * Contrôle segmenté (maquette « Tableau de bord » : Tous · Cas critiques · Non statués), avec le
 * nombre de chaque segment. Le segment actif est blanc sur fond creusé.
 */
export function Segmente<T extends string>({
  segments,
  valeur,
  onChange,
}: {
  segments: readonly { valeur: T; libelle: string; nombre?: number }[];
  valeur: T;
  onChange: (valeur: T) => void;
}) {
  return (
    <View accessibilityRole="tablist" className="flex-row gap-1 rounded-row bg-bg-inset p-1">
      {segments.map((s) => {
        const actif = s.valeur === valeur;
        return (
          <Pressable
            key={s.valeur}
            accessibilityRole="tab"
            accessibilityState={{ selected: actif }}
            accessibilityLabel={s.nombre === undefined ? s.libelle : `${s.libelle} : ${s.nombre}`}
            onPress={() => onChange(s.valeur)}
            className={classes(
              "min-h-9 flex-1 flex-row items-center justify-center gap-1.5 rounded-control px-2",
              actif && "bg-bg-surface",
            )}
          >
            <Typo style="libelle" couleur={actif ? "primaire" : "secondaire"} numberOfLines={1}>
              {s.libelle}
            </Typo>
            {s.nombre !== undefined ? (
              <Typo style="petit" couleur={actif ? "bleu" : "tertiaire"}>
                {s.nombre}
              </Typo>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Ligne de choix (composants « Option radio » et « Option case ») : libellé et description. */
function Option({
  role,
  libelle,
  description,
  choisie,
  onPress,
  controle,
}: {
  role: "radio" | "checkbox";
  libelle: string;
  description?: string;
  choisie: boolean;
  onPress: () => void;
  controle: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={{ checked: choisie }}
      accessibilityLabel={description ? `${libelle}, ${description}` : libelle}
      onPress={onPress}
      className={classes(
        "min-h-12 flex-row items-center gap-3 rounded-row border px-3 py-2.5",
        choisie ? "border-brand-blue bg-brand-blue-soft" : "border-border bg-bg-surface active:bg-bg-inset",
      )}
    >
      {controle}
      <View className="flex-1 gap-0.5">
        <Typo style="corps-grand">{libelle}</Typo>
        {description ? <Typo style="petit">{description}</Typo> : null}
      </View>
    </Pressable>
  );
}

type PropsOption = { libelle: string; description?: string; choisie: boolean; onPress: () => void };

/** Choix unique (état de décision, option de relèvement). Jamais de présélection pour une décision. */
export function OptionRadio(props: PropsOption) {
  return (
    <Option
      role="radio"
      {...props}
      controle={
        <View
          className={classes(
            "h-5 w-5 items-center justify-center rounded-round border-2",
            props.choisie ? "border-brand-blue" : "border-ring",
          )}
        >
          {props.choisie ? <View className="h-2.5 w-2.5 rounded-round bg-brand-blue" /> : null}
        </View>
      }
    />
  );
}

/** Choix multiple (UE exigées pour « Sous condition »). */
export function OptionCase(props: PropsOption) {
  return (
    <Option
      role="checkbox"
      {...props}
      controle={
        props.choisie ? (
          <View className="h-5 w-5 items-center justify-center rounded-control bg-brand-blue">
            <Icone nom="check" taille={14} couleur="fg-inverse" />
          </View>
        ) : (
          <View className="h-5 w-5 rounded-control border-2 border-ring" />
        )
      }
    />
  );
}

// ---------------------------------------------------------------------------------------------
// États et messages.
// ---------------------------------------------------------------------------------------------

const TONS = {
  vert: { fond: "bg-status-success-soft", texte: "text-badge-green", point: "bg-badge-green" },
  orange: { fond: "bg-status-warning-soft", texte: "text-badge-orange", point: "bg-badge-orange" },
  rouge: { fond: "bg-status-danger-soft", texte: "text-badge-red", point: "bg-badge-red" },
  bleu: { fond: "bg-brand-blue-soft", texte: "text-badge-blue", point: "bg-badge-blue" },
  neutre: { fond: "bg-bg-inset", texte: "text-badge-neutral", point: "bg-badge-neutral" },
  // Absent du kit mobile, repris de Délibéra UI (Badge « violet ») pour Bloqué pour dette.
  violet: { fond: "bg-[rgba(161,133,253,0.1)]", texte: "text-badge-violet", point: "bg-badge-violet" },
} as const;

export type Ton = keyof typeof TONS;

/** Pastille (composant « Badge ») : point de couleur et libellé en capitales ; le libellé porte le sens. */
export function Pastille({ libelle, ton }: { libelle: string; ton: Ton }) {
  const t = TONS[ton];
  return (
    <View className={classes("flex-row items-center gap-1.5 self-start rounded-round px-2.5 py-1", t.fond)}>
      <View className={classes("h-1.5 w-1.5 rounded-round", t.point)} />
      <Text className={classes("font-inter-semibold text-[11px] uppercase leading-[14px] tracking-[0.22px]", t.texte)}>
        {libelle}
      </Text>
    </View>
  );
}

/**
 * Indicateur du tableau de bord : nombre de dossiers par état (fourni par l'API).
 * Sélectionné = filtre actif.
 */
export function Indicateur({
  libelle,
  nombre,
  ton,
  selectionne,
  onPress,
}: {
  libelle: string;
  nombre: number;
  ton: Ton;
  selectionne: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${libelle} : ${nombre}`}
      accessibilityState={{ selected: selectionne }}
      onPress={onPress}
      className={classes(
        "flex-1 gap-1 rounded-card",
        // Le contour de 2 px du filtre actif mange 1 px de marge : le contenu ne bouge pas.
        selectionne ? "border-2 border-brand-blue bg-brand-blue-soft p-[11px]" : "border border-border bg-bg-surface p-3",
      )}
    >
      <View className="flex-row items-center gap-1.5">
        <View className={classes("h-2 w-2 rounded-round", TONS[ton].point)} />
        <Typo style="corps">{libelle}</Typo>
      </View>
      <Typo style="chiffre">{nombre}</Typo>
    </Pressable>
  );
}

const ALERTES = {
  info: { fond: "rounded-card bg-status-info-soft", texte: "bleu", icone: "info", couleur: "badge-blue" },
  avertissement: {
    fond: "rounded-row bg-status-warning-soft",
    texte: "orange",
    icone: "info",
    couleur: "badge-orange",
  },
  neutre: { fond: "rounded-card bg-bg-inset", texte: "secondaire", icone: "lock", couleur: "fg-secondary" },
} as const;

/**
 * Message (composant « Alert ») : information (bleu), vigilance (ambre : conflit 409, condition en
 * échec) ou neutre (renvoi vers le site web).
 */
export function Alerte({ ton = "info", children }: { ton?: keyof typeof ALERTES; children: ReactNode }) {
  const a = ALERTES[ton];
  return (
    <View
      className={classes("flex-row items-start gap-2.5 p-3", a.fond)}
      accessibilityRole={ton === "avertissement" ? "alert" : undefined}
    >
      <View className="pt-px">
        <Icone nom={a.icone} taille={18} couleur={a.couleur} />
      </View>
      <Typo style="corps" couleur={a.texte} className="flex-1">
        {children}
      </Typo>
    </View>
  );
}

/** Information (bleu). */
export function Information({ children }: { children: ReactNode }) {
  return <Alerte ton="info">{children}</Alerte>;
}

export function MessageErreur({ message, reessayer }: { message: string; reessayer?: () => void }) {
  const tx = useTranslations("ui");
  return (
    <View className="gap-3 rounded-card bg-status-danger-soft p-3" accessibilityRole="alert">
      <Typo style="corps" couleur="rouge">
        {message}
      </Typo>
      {reessayer ? <Bouton libelle={tx("reessayer")} variante="secondaire" onPress={reessayer} /> : null}
    </View>
  );
}

export function Chargement({ message }: { message?: string }) {
  const tx = useTranslations("ui");
  message ??= tx("chargement");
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

/** Ligne cliquable d'une liste, avec chevron (base des lignes de src/composants/lignes.tsx). */
export function LigneListe({
  children,
  onPress,
  libelle,
  chevron = true,
  serree,
}: {
  children: ReactNode;
  onPress: () => void;
  libelle: string;
  chevron?: boolean;
  /** Lignes du contenu espacées de 4 px au lieu de 6 (ligne dossier). */
  serree?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={libelle}
      onPress={onPress}
      className="flex-row items-center gap-3 rounded-row border border-border bg-bg-surface px-4 py-3.5 active:bg-bg-inset"
    >
      <View className={classes("flex-1", serree ? "gap-1" : "gap-1.5")}>{children}</View>
      {chevron ? <Icone nom="chevron" taille={20} couleur="fg-quaternary" /> : null}
    </Pressable>
  );
}

/**
 * Feuille du bas (maquette « PV · signature ») : voile, panneau arrondi, titre. Sert aux
 * confirmations d'actions irréversibles (signature du PV, clôture).
 */
export function Feuille({
  visible,
  titre,
  onFermer,
  children,
}: {
  visible: boolean;
  titre: string;
  onFermer: () => void;
  children: ReactNode;
}) {
  const tx = useTranslations("ui");
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onFermer}>
      <View className="flex-1 justify-end bg-black/40">
        <Pressable className="flex-1" accessibilityLabel={tx("fermer")} onPress={onFermer} />
        <SafeAreaView edges={["bottom"]} className="gap-3 rounded-t-card bg-bg-surface px-4 pb-4 pt-3">
          <View className="h-1 w-9 self-center rounded-round bg-border" />
          <Typo style="titre" accessibilityRole="header">
            {titre}
          </Typo>
          {children}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

