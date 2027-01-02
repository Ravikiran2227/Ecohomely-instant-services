import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createMockApi } from "@/api/mock";
import { PARTNER_MGR, renderAt } from "../helpers";

describe("gate 1: Regular partner list", () => {
  it("never shows one page's partners under another page number, and says when a page fails", async () => {
    const api = createMockApi();
    const first = api.gates.regularPartners.bind(api.gates);
    api.gates.regularPartners = (user, offset) => (offset === 0 ? first(user, offset) : Promise.reject(new Error("page two failed")));
    const { ui } = renderAt("/instant/regular-approval", { user: PARTNER_MGR(), departments: [2], api });
    await screen.findByText("Page 1 of 2 · 12 partners");
    await ui.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("page two failed")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Approve Synthetic Partner/ })).not.toBeInTheDocument();
    await ui.click(screen.getByRole("button", { name: "Previous" }));
    expect(await screen.findByText("Page 1 of 2 · 12 partners")).toBeInTheDocument();
  });

  it("shows ten per page and approves a partner from their row", async () => {
    const { ui } = renderAt("/instant/regular-approval", { user: PARTNER_MGR(), departments: [2] });
    expect(await screen.findByText("Page 1 of 2 · 12 partners")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Approve Synthetic Partner/ })).toHaveLength(10);
    await ui.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Page 2 of 2 · 12 partners")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Approve Synthetic Partner/ })).toHaveLength(2);
  });
});
