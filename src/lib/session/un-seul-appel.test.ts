import { unSeulAppel } from "./un-seul-appel";

describe("unSeulAppel", () => {
  it("partage la promesse entre les appels simultanés", async () => {
    let appels = 0;
    const renouveler = unSeulAppel(async () => {
      appels += 1;
      await new Promise((r) => setTimeout(r, 10));
      return `jeton-${appels}`;
    });

    const resultats = await Promise.all([renouveler(), renouveler(), renouveler()]);

    expect(appels).toBe(1);
    expect(resultats).toEqual(["jeton-1", "jeton-1", "jeton-1"]);
  });

  it("relance un nouvel appel une fois le précédent terminé, même en échec", async () => {
    let appels = 0;
    const fonction = unSeulAppel(async () => {
      appels += 1;
      if (appels === 1) throw new Error("refus");
      return "ok";
    });

    await expect(fonction()).rejects.toThrow("refus");
    await expect(fonction()).resolves.toBe("ok");
    expect(appels).toBe(2);
  });
});
