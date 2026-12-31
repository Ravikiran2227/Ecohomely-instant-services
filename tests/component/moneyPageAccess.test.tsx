import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AUDITOR, FINANCE, FIN_APPROVER, PARTNER_MGR, SUPPORT, renderAt } from "../helpers";

const DENIED = "You don't have access to this";

// The page guards follow the server roles: withdrawals FO/FA/SA/AU, booking chat CS/SA.
describe("withdrawals and booking chat access", () => {
  it.each([["finance officer", FINANCE], ["finance approver", FIN_APPROVER], ["auditor", AUDITOR]])(
    "opens withdrawals for the %s", async (_, who) => {
      renderAt("/instant/withdrawals", { user: who() });
      expect(await screen.findByRole("heading", { name: "Partner withdrawals" })).toBeTruthy();
    });

  it("opens booking chat for Support", async () => {
    renderAt("/instant/job-messages", { user: SUPPORT() });
    expect(await screen.findByRole("heading", { name: "Booking chat" })).toBeTruthy();
  });

  it.each(["/instant/withdrawals", "/instant/job-messages"])("refuses the partner manager at %s", async (path) => {
    renderAt(path, { user: PARTNER_MGR() });
    expect(await screen.findByRole("heading", { name: DENIED })).toBeTruthy();
  });
});
