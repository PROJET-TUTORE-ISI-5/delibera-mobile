import { fireEvent, render, screen } from "@testing-library/react-native";
import type { BottomTabBarProps } from "expo-router/js-tabs";

import { SaisieCode } from "./acces";
import { BarreOnglets } from "./barre-onglets";
import { BadgeDecision } from "./badge-decision";
import { LigneDossier } from "./lignes";
import { Logo } from "./logo";
import { JaugeCredits } from "./seance";
import { Champ, OptionCase, OptionRadio } from "./ui";

async function barre(index: number, masques: string[] = []) {
  const routes = ["accueil", "deliberations", "journal", "compte"].map((name) => ({ key: `${name}-k`, name }));
  const titres: Record<string, string> = {
    accueil: "Accueil",
    deliberations: "Délibérations",
    journal: "Journal",
    compte: "Compte",
  };
  const navigateToTab = jest.fn();
  const emit = jest.fn(() => ({ defaultPrevented: false }));
  const props = {
    state: { index, routes },
    descriptors: Object.fromEntries(
      routes.map((r) => [r.key, { options: { title: titres[r.name], hidden: masques.includes(r.name) } }]),
    ),
    emitter: { emit },
    navigateToTab,
    insets: { top: 0, bottom: 0, left: 0, right: 0 },
  } as unknown as BottomTabBarProps;
  await render(<BarreOnglets {...props} />);
  return { navigateToTab, emit };
}

describe("BarreOnglets", () => {
  it("affiche les onglets permis et marque l'onglet actif", async () => {
    await barre(0, ["journal"]);
    expect(screen.getByRole("tab", { name: "Accueil" })).toBeSelected();
    expect(screen.getByRole("tab", { name: "Délibérations" })).not.toBeSelected();
    expect(screen.queryByRole("tab", { name: "Journal" })).toBeNull();
  });

  it("change d'onglet au toucher, sauf sur l'onglet actif", async () => {
    const { navigateToTab, emit } = await barre(0);
    await fireEvent.press(screen.getByRole("tab", { name: "Compte" }));
    expect(emit).toHaveBeenCalledWith(expect.objectContaining({ type: "tabPress", target: "compte-k" }));
    expect(navigateToTab).toHaveBeenCalledWith("compte-k");

    navigateToTab.mockClear();
    await fireEvent.press(screen.getByRole("tab", { name: "Accueil" }));
    expect(navigateToTab).not.toHaveBeenCalled();
  });
});

describe("BadgeDecision", () => {
  it("écrit l'état en toutes lettres (la couleur ne porte pas seule le sens)", async () => {
    await render(<BadgeDecision etat="BLOQUE_POUR_DETTE" />);
    expect(screen.getByText("Bloqué pour dette")).toBeOnTheScreen();
  });
});

describe("Options", () => {
  it("expose l'état coché d'une option radio et d'une case", async () => {
    const choisir = jest.fn();
    await render(
      <>
        <OptionRadio libelle="Admis" description="Le passage est accordé" choisie={false} onPress={choisir} />
        <OptionCase libelle="ISI1100 Informatique fondamentale" choisie onPress={() => {}} />
      </>,
    );
    expect(screen.getByRole("radio", { name: "Admis, Le passage est accordé" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "ISI1100 Informatique fondamentale" })).toBeChecked();
    await fireEvent.press(screen.getByRole("radio"));
    expect(choisir).toHaveBeenCalled();
  });
});

describe("Champ", () => {
  it("affiche l'astérisque et le message d'erreur", async () => {
    await render(<Champ libelle="Motif" obligatoire erreur="Le motif est obligatoire." value="" />);
    expect(screen.getByText("*", { exact: false })).toBeOnTheScreen();
    expect(screen.getByText("Le motif est obligatoire.")).toBeOnTheScreen();
  });
});

describe("LigneDossier", () => {
  it("annonce l'étudiant et s'ouvre au toucher", async () => {
    const ouvrir = jest.fn();
    await render(
      <LigneDossier
        nom="Étudiant Fictif"
        etat={<BadgeDecision etat="A_DELIBERER" />}
        identite="ISI24-0000 · Génie logiciel"
        credits="43 crédits · écart −2"
        onPress={ouvrir}
      />,
    );
    await fireEvent.press(screen.getByRole("button", { name: "Étudiant Fictif" }));
    expect(ouvrir).toHaveBeenCalled();
    expect(screen.getByText("43 crédits · écart −2")).toBeOnTheScreen();
  });
});

describe("SaisieCode", () => {
  it("ne garde que des chiffres et signale le sixième", async () => {
    const changer = jest.fn();
    const complet = jest.fn();
    await render(<SaisieCode valeur="12345" onChange={changer} onComplet={complet} />);
    await fireEvent.changeText(screen.getByLabelText("Code, 6 chiffres"), "12a3456");
    expect(changer).toHaveBeenCalledWith("123456");
    expect(complet).toHaveBeenCalledWith("123456");
  });

  it("affiche un chiffre par case", async () => {
    await render(<SaisieCode valeur="482" onChange={() => {}} />);
    expect(screen.getByText("4")).toBeOnTheScreen();
    expect(screen.getByText("8")).toBeOnTheScreen();
    expect(screen.getByText("2")).toBeOnTheScreen();
  });
});

describe("Logo", () => {
  it("est annoncé comme une image nommée Délibéra", async () => {
    await render(<Logo taille={56} />);
    expect(screen.getByRole("image", { name: "Délibéra" })).toBeOnTheScreen();
  });
});

describe("JaugeCredits", () => {
  it("annonce les crédits obtenus et les seuils", async () => {
    await render(<JaugeCredits credits={43} seuil={45} seuilLimite={42} max={60} ton="orange" />);
    expect(screen.getByRole("progressbar", { name: "43 crédits sur 60 ; seuil 45, seuil limite 42" })).toBeOnTheScreen();
  });
});
