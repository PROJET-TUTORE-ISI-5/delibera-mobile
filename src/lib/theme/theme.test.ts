import { CLE_THEME, abonnerTheme, chargerTheme, choisirTheme, themeCourant } from "./theme";

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));
jest.mock("nativewind", () => ({ colorScheme: { set: jest.fn() } }));

const stockage = jest.requireMock("expo-secure-store") as {
  getItemAsync: jest.Mock;
  setItemAsync: jest.Mock;
  deleteItemAsync: jest.Mock;
};
const nativewind = jest.requireMock("nativewind") as { colorScheme: { set: jest.Mock } };

// Le choix courant est gardé au niveau du module : chaque test repart de « système ».
beforeEach(async () => {
  await choisirTheme("systeme");
  jest.clearAllMocks();
});

describe("thème", () => {
  it("garde le thème du téléphone sans choix enregistré, ou avec une valeur inconnue", async () => {
    stockage.getItemAsync.mockResolvedValueOnce(null);
    await expect(chargerTheme()).resolves.toBe("systeme");

    stockage.getItemAsync.mockResolvedValueOnce("violet");
    await expect(chargerTheme()).resolves.toBe("systeme");
    expect(nativewind.colorScheme.set).not.toHaveBeenCalled();
  });

  it("applique au démarrage le choix enregistré", async () => {
    stockage.getItemAsync.mockResolvedValueOnce("sombre");
    await chargerTheme();
    expect(nativewind.colorScheme.set).toHaveBeenCalledWith("dark");
    expect(themeCourant()).toBe("sombre");
  });

  it("garde le thème du téléphone si le stockage est illisible", async () => {
    stockage.getItemAsync.mockRejectedValueOnce(new Error("Keychain verrouillé"));
    await expect(chargerTheme()).resolves.toBe("systeme");
  });

  it("applique, garde et annonce le choix ; « système » efface la clé", async () => {
    const abonne = jest.fn();
    abonnerTheme(abonne);

    await choisirTheme("clair");
    expect(nativewind.colorScheme.set).toHaveBeenLastCalledWith("light");
    expect(stockage.setItemAsync).toHaveBeenCalledWith(CLE_THEME, "clair");
    expect(themeCourant()).toBe("clair");

    await choisirTheme("systeme");
    expect(nativewind.colorScheme.set).toHaveBeenLastCalledWith("system");
    expect(stockage.deleteItemAsync).toHaveBeenCalledWith(CLE_THEME);
    expect(abonne).toHaveBeenCalledTimes(2);
  });

  it("applique le choix même si l'écriture échoue", async () => {
    stockage.setItemAsync.mockRejectedValueOnce(new Error("plein"));
    await expect(choisirTheme("sombre")).resolves.toBeUndefined();
    expect(themeCourant()).toBe("sombre");
  });
});
