import { describe, expect, it } from "vitest";
import { toData } from "@/api/instantSettings";
import { createInstantSettingsMock } from "@/api/mock/instantSettings";

describe("Instant settings", () => {
  it("saves a new price, keeps the other sections and refuses a stale save", async () => {
    const api = createInstantSettingsMock();
    const view = await api.get();
    const data = toData(view);
    const saved = await api.save(view.version, { ...data, prices: { ...data.prices, "bathroom-basic": { base_minor: 60_000, additional_unit_minor: 60_000 } } });
    expect(saved.packages[0]?.base_minor).toBe(60_000);
    expect(saved.rules).toEqual(view.rules);
    await expect(api.save(view.version, data)).rejects.toThrow("reload");
  });
});
