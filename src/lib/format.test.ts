import { aujourdhuiIso, credits, dateCourte, ecart, jourEtMois } from "./format";

describe("formats de date de la maquette", () => {
  it("abrège le mois et écrit « 1er » pour le premier du mois", () => {
    expect(dateCourte("2026-12-10")).toBe("10 déc. 2026");
    expect(dateCourte("2025-09-01")).toBe("1er sept. 2025");
  });

  it("donne le jour de la semaine et le mois en toutes lettres", () => {
    expect(jourEtMois("2026-12-12T12:00:00")).toBe("samedi 12 décembre");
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
