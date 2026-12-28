import { CLE_LANGUE, chargerLangue, choisirLangue, langueCourante, langueDuTelephone } from "./langue";

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));
jest.mock("expo-localization", () => ({ getLocales: jest.fn(() => [{ languageCode: "fr" }]) }));

const stockage = jest.requireMock("expo-secure-store") as { getItemAsync: jest.Mock; setItemAsync: jest.Mock };
const localisation = jest.requireMock("expo-localization") as { getLocales: jest.Mock };

beforeEach(async () => {
  await choisirLangue("fr");
  jest.clearAllMocks();
});

describe("langue de l'interface", () => {
  it("prend la première langue du téléphone proposée, sinon le français", () => {
    localisation.getLocales.mockReturnValueOnce([{ languageCode: "de" }, { languageCode: "en" }]);
    expect(langueDuTelephone()).toBe("en");
    localisation.getLocales.mockReturnValueOnce([{ languageCode: "es" }]);
    expect(langueDuTelephone()).toBe("fr");
  });

  it("applique au démarrage le choix gardé, et ignore une valeur inconnue", async () => {
    stockage.getItemAsync.mockResolvedValueOnce("en");
    await expect(chargerLangue()).resolves.toBe("en");
    expect(langueCourante()).toBe("en");

    stockage.getItemAsync.mockResolvedValueOnce("klingon");
    await expect(chargerLangue()).resolves.toBe("fr");
  });

  it("garde la langue du téléphone si le stockage est illisible", async () => {
    localisation.getLocales.mockReturnValue([{ languageCode: "en" }]);
    stockage.getItemAsync.mockRejectedValueOnce(new Error("illisible"));
    await expect(chargerLangue()).resolves.toBe("en");
    localisation.getLocales.mockReturnValue([{ languageCode: "fr" }]);
  });

  it("applique le choix aussitôt, puis le garde sur le téléphone", async () => {
    await choisirLangue("en");
    expect(langueCourante()).toBe("en");
    expect(stockage.setItemAsync).toHaveBeenCalledWith(CLE_LANGUE, "en");
  });
});
