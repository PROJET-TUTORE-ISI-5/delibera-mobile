import eas from "../../eas.json";
import { permettreHttp } from "../../app.config";

describe("adresse de l'API des builds (décision 0053 de l'API)", () => {
  it("vise https://api.delibera.space en test interne et en production", () => {
    expect(eas.build.preview.env.EXPO_PUBLIC_API_URL).toBe("https://api.delibera.space");
    expect(eas.build.production.env.EXPO_PUBLIC_API_URL).toBe("https://api.delibera.space");
  });

  it("n'autorise le http en clair que pour un APK de test qui vise une API en http", () => {
    expect(permettreHttp("preview", "http://15.188.107.127")).toBe(true);
    expect(permettreHttp("preview", "https://api.delibera.space")).toBe(false);
    expect(permettreHttp("production", "http://15.188.107.127")).toBe(false);
    expect(permettreHttp(undefined, undefined)).toBe(false);
  });
});
