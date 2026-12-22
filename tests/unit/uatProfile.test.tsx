/** UAT profile: Railway dev backend, Firebase dev project only, synthetic data. All values here are synthetic. */
import { describe, expect, it } from "vitest";
import { ApiConfigError, isUatApiHost, resolveApiConfig } from "@/config/apiConfig";
import { connectSources, metaCsp, strictCsp } from "@/config/csp";
import { FIREBASE_AUTH_ORIGINS, StaffAuthConfigError, UAT_FIREBASE_PROJECT_ID, resolveStaffAuthConfig } from "@/config/staffAuthConfig";
import { buildApi } from "@/api";
import { createHttp } from "@/api/real/http";
import { render, screen } from "@testing-library/react";
import { LocalNotice } from "@/app/LocalNotice";

const KEY = "TEST-ONLY-not-a-real-key-0000000000";
const URL_OK = "https://eh-uat-test.up.railway.app/api/v1";
const UAT = { VITE_API_MODE: "hybrid", VITE_API_BASE_URL: URL_OK, VITE_API_UAT_PROFILE: "true", VITE_STAFF_AUTH: "firebase", VITE_FIREBASE_API_KEY: KEY, VITE_FIREBASE_PROJECT_ID: UAT_FIREBASE_PROJECT_ID };
const both = (env: Record<string, string>) => resolveStaffAuthConfig(env, resolveApiConfig(env));
const message = (fn: () => unknown) => { try { fn(); } catch (e) { return String(e); } return ""; };

describe("UAT profile: API address", () => {
  it("accepts hybrid and real on a railway https /api/v1 address (trailing slash allowed)", () => {
    for (const mode of ["hybrid", "real"]) {
      const c = resolveApiConfig({ ...UAT, VITE_API_MODE: mode });
      expect(c).toMatchObject({ mode, baseUrl: URL_OK, origin: "https://eh-uat-test.up.railway.app", productionProfile: false, uatProfile: true });
    }
    expect(resolveApiConfig({ ...UAT, VITE_API_BASE_URL: `${URL_OK}/` }).baseUrl).toBe(URL_OK);
  });
  it("leaves the existing config shape untouched without the profile", () => {
    expect(resolveApiConfig({ VITE_API_MODE: "hybrid", VITE_API_BASE_URL: "http://127.0.0.1:8000/api/v1" })).not.toHaveProperty("uatProfile");
  });
  it.each([
    ["http", "http://eh-uat-test.up.railway.app/api/v1"],
    ["non-railway host", "https://api.example.invalid/api/v1"],
    ["lookalike host", "https://up.railway.app.evil.invalid/api/v1"],
    ["bare suffix", "https://.up.railway.app/api/v1"],
    ["loopback", "http://127.0.0.1:8000/api/v1"],
    ["wrong path", "https://eh-uat-test.up.railway.app/api/v2"],
    ["no path", "https://eh-uat-test.up.railway.app"],
    ["extra path", "https://eh-uat-test.up.railway.app/api/v1/x"],
    ["credentials", "https://user:pw@eh-uat-test.up.railway.app/api/v1"],
    ["query", "https://eh-uat-test.up.railway.app/api/v1?x=1"],
    ["fragment", "https://eh-uat-test.up.railway.app/api/v1#x"],
    ["port", "https://eh-uat-test.up.railway.app:8443/api/v1"],
    ["same-origin path", "/api/v1"],
  ])("refuses %s", (_n, u) => {
    const msg = message(() => resolveApiConfig({ ...UAT, VITE_API_BASE_URL: u }));
    expect(msg).toMatch(/API configuration refused/);
    expect(msg).not.toContain("eh-uat-test");
    expect(msg).not.toContain("pw@");
    expect(msg).not.toContain("evil");
  });
  it("refuses mock mode and a mix with the production profile", () => {
    expect(() => resolveApiConfig({ ...UAT, VITE_API_MODE: "mock" })).toThrow(/hybrid or real/);
    expect(() => resolveApiConfig({ ...UAT, VITE_API_PRODUCTION_PROFILE: "true" })).toThrow(/cannot be combined/);
    expect(() => resolveApiConfig({ ...UAT, VITE_API_PRODUCTION_PROFILE: "true" })).toThrow(ApiConfigError);
  });
  it("isUatApiHost is strict", () => {
    expect(isUatApiHost(URL_OK)).toBe(true);
    expect(isUatApiHost("https://a.b.up.railway.app/x")).toBe(true);
    expect(isUatApiHost("http://a.up.railway.app")).toBe(false);
    expect(isUatApiHost("https://a.up.railway.app:444")).toBe(false);
    expect(isUatApiHost("nonsense")).toBe(false);
  });
});

describe("UAT profile: staff sign-in", () => {
  it("accepts firebase on the dev project in hybrid or real mode", () => {
    for (const mode of ["hybrid", "real"]) {
      expect(both({ ...UAT, VITE_API_MODE: mode })).toEqual({ provider: "firebase", apiKey: KEY, projectId: UAT_FIREBASE_PROJECT_ID, identityOrigin: FIREBASE_AUTH_ORIGINS[0], tokenOrigin: FIREBASE_AUTH_ORIGINS[1] });
    }
  });
  it("refuses the local login, the default (local) login, the production and any other project, bad key", () => {
    expect(() => both({ ...UAT, VITE_STAFF_AUTH: "local" })).toThrow(StaffAuthConfigError);
    expect(() => both({ ...UAT, VITE_STAFF_AUTH: "" })).toThrow(/needs VITE_STAFF_AUTH=firebase/);
    for (const id of ["ecohomely-app", "ecohomely-other-1", "demo-ecohomely"]) {
      const msg = message(() => both({ ...UAT, VITE_FIREBASE_PROJECT_ID: id }));
      expect(msg).toMatch(/Staff sign-in configuration refused/);
      expect(msg).not.toContain(id);
    }
    const msg = message(() => both({ ...UAT, VITE_FIREBASE_API_KEY: "short" }));
    expect(msg).toMatch(/refused/);
    expect(msg).not.toContain("short");
    expect(message(() => both({ ...UAT, VITE_FIREBASE_API_KEY: KEY, VITE_FIREBASE_PROJECT_ID: "" }))).toMatch(/refused/);
  });
  it("firebase without any profile is still refused", () => {
    expect(() => both({ VITE_API_MODE: "hybrid", VITE_API_BASE_URL: "http://127.0.0.1:8000/api/v1", VITE_STAFF_AUTH: "firebase", VITE_FIREBASE_API_KEY: KEY, VITE_FIREBASE_PROJECT_ID: UAT_FIREBASE_PROJECT_ID })).toThrow(/production profile \(or the UAT profile\)/);
  });
});

describe("UAT profile: CSP, transport, notice", () => {
  it("connect-src is exactly the Railway origin plus the two Google identity hosts, no wildcard", () => {
    const env = UAT;
    const src = connectSources(resolveApiConfig(env), both(env));
    expect(src).toEqual(["https://eh-uat-test.up.railway.app", ...FIREBASE_AUTH_ORIGINS]);
    for (const policy of [strictCsp(src), metaCsp(src)]) {
      expect(policy).toContain("connect-src 'self' https://eh-uat-test.up.railway.app https://identitytoolkit.googleapis.com https://securetoken.googleapis.com;");
      expect(policy).not.toContain("*");
    }
  });
  it("the transport refuses a non-railway host in a UAT build, even when non-loopback is allowed", async () => {
    const f = async () => new Response("{}", { status: 200 });
    const bad = createHttp({ baseUrl: "https://api.example.invalid/api/v1", allowNonLoopback: true, uatOnly: true, fetchImpl: f as typeof fetch });
    await expect(bad.get("/x")).rejects.toMatchObject({ code: "unavailable", message: expect.stringContaining("not allowed in this build") });
    const ok = createHttp({ baseUrl: URL_OK, allowNonLoopback: true, uatOnly: true, fetchImpl: f as typeof fetch });
    await expect(ok.get("/x")).resolves.toBeDefined();
  });
  it("buildApi accepts a UAT config (hybrid and real)", () => {
    for (const mode of ["hybrid", "real"]) {
      const env = { ...UAT, VITE_API_MODE: mode };
      expect(buildApi(resolveApiConfig(env), both(env)).auth).toBeDefined();
    }
  });
  it("the notice says UAT and synthetic data", () => {
    render(<LocalNotice uat details="UAT details" />);
    expect(screen.getByRole("status").textContent).toMatch(/UAT: synthetic data only/);
  });
});
