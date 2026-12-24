import { evaluerMotDePasse, messageNonConforme } from "./mot-de-passe";

describe("mot de passe", () => {
  it("coche les critères et donne la robustesse", () => {
    expect(evaluerMotDePasse("").robustesse.libelle).toBe("faible");
    expect(evaluerMotDePasse("abcdefghij").robustesse).toEqual({
      remplis: 2,
      libelle: "moyenne",
      ton: "orange",
    });
    const bonne = evaluerMotDePasse("Abcdefghijk");
    expect(bonne.criteres).toEqual({
      LONGUEUR_MIN: true,
      MAJUSCULE: true,
      MINUSCULE: true,
      CHIFFRE: false,
    });
    expect(bonne.robustesse.libelle).toBe("bonne");
    expect(evaluerMotDePasse("Élève2026ab").robustesse.libelle).toBe(
      "très bonne",
    );
  });

  it("explique un refus de l'API", () => {
    expect(messageNonConforme(["CHIFFRE", "CONTIENT_IDENTITE"])).toBe(
      "Le mot de passe ne respecte pas ces règles : un chiffre, ne contient ni votre nom ni votre adresse.",
    );
    expect(messageNonConforme(undefined)).toBe(
      "Le mot de passe ne respecte pas toutes les règles.",
    );
  });
});
