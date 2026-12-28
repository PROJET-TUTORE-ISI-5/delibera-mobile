import { choisirLangue } from "@/i18n/langue";
import {
  aujourdhuiIso,
  credits,
  dateCourte,
  dateNumerique,
  ecart,
  heure,
  intituleSemaine,
  jourEtMois,
  jourHeure,
  jourPointHeure,
  jourMois,
  note,
} from "./format";

describe("formats de date de la maquette", () => {
  it("abrège le mois et écrit « 1er » pour le premier du mois", () => {
    expect(dateCourte("2026-12-10")).toBe("10 déc. 2026");
    expect(dateCourte("2025-09-01")).toBe("1er sept. 2025");
  });

  it("donne le jour de la semaine et le mois en toutes lettres", () => {
    expect(jourEtMois("2026-12-12T12:00:00")).toBe("samedi 12 décembre");
  });

  it("écrit les dates numériques sans passer par un fuseau", () => {
    expect(jourMois("2026-12-10T09:00:00")).toBe("10/12");
    expect(dateNumerique("2026-12-15")).toBe("15/12/2026");
  });

  it("donne le jour local au format ISO", () => {
    expect(aujourdhuiIso(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });
});

describe("écart et crédits", () => {
  it("écrit l'écart avec son signe, moins typographique compris", () => {
    expect(ecart(-2)).toBe("−2");
    expect(ecart(7)).toBe("+7");
    expect(ecart(0)).toBe("0");
  });

  it("accorde « crédit »", () => {
    expect(credits(1)).toBe("1 crédit");
    expect(credits(3)).toBe("3 crédits");
  });
});

describe("heures et jours du journal", () => {
  const maintenant = new Date(2026, 11, 10, 18, 0);

  it("intitule la semaine (du lundi au dimanche)", () => {
    // Le 10/12/2026 est un jeudi : la semaine commence le lundi 7.
    expect(
      intituleSemaine(new Date(2026, 11, 7, 0, 30).toISOString(), maintenant),
    ).toBe("Cette semaine");
    expect(
      intituleSemaine(new Date(2026, 11, 6, 23, 0).toISOString(), maintenant),
    ).toBe("Semaine dernière");
    expect(
      intituleSemaine(new Date(2026, 10, 30, 9, 0).toISOString(), maintenant),
    ).toBe("Semaine dernière");
    expect(
      intituleSemaine(new Date(2026, 10, 29, 9, 0).toISOString(), maintenant),
    ).toBe("Semaine du 23 novembre");
  });

  it("donne l'heure seule, et le jour et l'heure", () => {
    const instant = new Date(2026, 11, 10, 17, 0).toISOString();
    expect(heure(instant)).toBe("17:00");
    expect(jourHeure(instant)).toBe("10/12 17:00");
    expect(jourPointHeure(instant)).toBe("10/12 · 17:00");
  });
});

describe("formats en anglais", () => {
  afterEach(() => choisirLangue("fr"));

  it("suit la langue choisie : dates, notes, crédits et semaines", async () => {
    await choisirLangue("en");
    const maintenant = new Date(2026, 11, 10, 18, 0);
    expect(dateCourte("2026-09-01T10:00:00")).toBe("1 Sept 2026");
    expect(note(8.5)).toBe("8.50");
    expect(credits(1)).toBe("1 credit");
    expect(credits(3)).toBe("3 credits");
    expect(intituleSemaine(new Date(2026, 11, 7, 0, 30).toISOString(), maintenant)).toBe("This week");
    expect(intituleSemaine(new Date(2026, 10, 29, 9, 0).toISOString(), maintenant)).toBe("Week of 23 November");
  });
});
