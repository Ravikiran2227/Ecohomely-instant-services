import { ApiError } from "../errors";
import type { InstantSettingsApi, InstantSettingsView } from "../instantSettings";

export function createInstantSettingsMock(): InstantSettingsApi {
  let view: InstantSettingsView = {
    version: 0, saved: false, can_edit: true, updated_at: null, updated_by: null, offers: [],
    rules: { booking_discounts_bps: [3000, 2000, 1000], cancellation_deduction_bps: null },
    packages: [
      { package_id: "bathroom-basic", base_minor: 49_900, additional_unit_minor: 49_900 },
      { package_id: "bathroom-full-deep", base_minor: 69_900, additional_unit_minor: 69_900 },
      { package_id: "bathroom-heavy-duty", base_minor: 149_900, additional_unit_minor: null },
    ],
  };
  return {
    get: async () => structuredClone(view),
    save: async (expected, data) => {
      if (expected !== view.version) throw new ApiError("conflict", "Someone else changed these settings; reload.", "state_changed");
      view = {
        ...view, version: expected + 1, saved: true, updated_at: new Date().toISOString(), rules: data.rules, offers: data.offers,
        packages: view.packages.map((p) => ({ package_id: p.package_id, ...(data.prices[p.package_id] ?? p) })),
      };
      return structuredClone(view);
    },
  };
}
