import type { Role } from "@/auth/matrix";

/** What each role can work on, in plain words, for the staff list. The server decides; this only describes. */
const ACCESS: Record<Role, string[]> = {
  CS: ["Support tickets", "Booking chat"],
  CM: ["Customer accounts", "Data requests"],
  PM: ["Regular partner approval"],
  BO: ["PIN codes", "Prices (view)"],
  IO: ["Instant jobs", "SOS", "Partner activation", "PIN codes"],
  QR: ["Quality reviews", "Refund requests"],
  VO: ["Document verification"],
  TR: ["Training and assessment"],
  FO: ["Payouts", "Withdrawals", "Refund requests"],
  FA: ["Refund approval", "Payout and withdrawal approval"],
  DH: ["Approvals in own department"],
  PA: ["Platform settings"],
  SA: ["Staff and roles", "PIN code approval", "Prices", "Payout and withdrawal approval"],
  AU: ["Audit log (read only)"],
  OC: ["SOS on call"],
  MK: ["Coupons and campaigns"],
  SM: ["Social media calendar"],
  CO: ["Conversations"],
};

/** The department that comes with a role (same table as the server). SA, AU, OC, DH have none of their own. */
const HOME_DEPARTMENT: Partial<Record<Role, number>> = { CS: 9, CM: 1, PM: 2, BO: 3, IO: 4, QR: 10, VO: 11, TR: 11, FO: 7, FA: 7, PA: 12, MK: 8, SM: 13, CO: 14 };

export const accessOf = (roles: readonly Role[]): string[] => [...new Set(roles.flatMap((r) => ACCESS[r] ?? []))];

/** Assigned departments plus the ones the roles bring with them. */
export const departmentsOf = (roles: readonly Role[], assigned: readonly number[]): number[] =>
  [...new Set([...assigned, ...roles.flatMap((r) => HOME_DEPARTMENT[r] ?? [])])].sort((a, b) => a - b);

/** The access of one role, for the side panel's role-by-role list. */
export const accessOfRole = (role: Role): string[] => ACCESS[role] ?? [];
