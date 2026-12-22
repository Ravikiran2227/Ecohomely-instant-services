import { InstantSettingsViewSchema, type InstantSettingsApi } from "../instantSettings";
import type { Http } from "./http";

export function createRealInstantSettings(http: Http): InstantSettingsApi {
  return {
    get: async () => InstantSettingsViewSchema.parse(await http.get("/operations/instant-settings")),
    save: async (expected_version, settings) =>
      InstantSettingsViewSchema.parse(await http.put("/operations/instant-settings", { expected_version, settings })),
  };
}
