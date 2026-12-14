import { aujourdhuiIso } from "@/lib/format";

import { pageFictive } from "./fictif";

describe("pageFictive", () => {
  it("a des entrées du jour, toutes datées d'aujourd'hui", async () => {
    const jour = aujourdhuiIso();
    const page = await pageFictive(0, { du: jour, au: jour });
    expect(page.totalElements).toBeGreaterThan(0);
    expect(page.content.every((e) => aujourdhuiIso(new Date(e.dateAction)) === jour)).toBe(true);
  });

  it("renvoie une page vide pour une période sans entrée", async () => {
    const page = await pageFictive(0, { du: "2000-01-01", au: "2000-01-02" });
    expect(page.totalElements).toBe(0);
  });
});
