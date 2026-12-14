import { modeFictifPermis } from "./config";

describe("modeFictifPermis", () => {
  it("permet le mode fictif en développement ou dans le build de démonstration, sur demande", () => {
    expect(modeFictifPermis(true, undefined, "true")).toBe(true);
    expect(modeFictifPermis(false, "demo", "true")).toBe(true);
  });

  it("le refuse dans tout autre build, et sans demande", () => {
    expect(modeFictifPermis(false, undefined, "true")).toBe(false);
    expect(modeFictifPermis(false, "production", "true")).toBe(false);
    expect(modeFictifPermis(true, "demo", undefined)).toBe(false);
  });
});
