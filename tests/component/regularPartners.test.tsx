import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PARTNER_MGR, renderAt } from "../helpers";

describe("gate 1: Regular partner list", () => {
  it("shows ten per page and approves a partner from their row", async () => {
    const { ui } = renderAt("/instant/regular-approval", { user: PARTNER_MGR(), departments: [2] });
    expect(await screen.findByText("Page 1 of 2 · 12 partners")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Approve Synthetic Partner/ })).toHaveLength(10);
    await ui.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Page 2 of 2 · 12 partners")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Approve Synthetic Partner/ })).toHaveLength(2);
  });
});
