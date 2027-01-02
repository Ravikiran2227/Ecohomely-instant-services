/**
 * Quality review on the real server (05 `app/quality/router.py`, staff realm): queue `GET /quality/jobs`, packet
 * `GET /quality/jobs/{id}`, decision `POST /quality/jobs/{id}/review`, signed photo link
 * `POST /quality/jobs/{id}/evidence/{evidenceId}/access`. The server decides who may review; replies are checked with zod.
 */
import { z } from "zod";
import { TransportError } from "../errors";
import type { QualityApi } from "../w3";
import type { Http } from "./http";

const parse = <T>(schema: z.ZodType<T>, value: unknown): T => {
  const r = schema.safeParse(value);
  if (!r.success) throw new TransportError("unavailable", "The server sent a reply the console does not recognise.", "bad_response");
  return r.data;
};

const Job = z.object({ id: z.string(), package_name: z.string(), area: z.string() });
const Queue = z.object({ items: z.array(z.object({ job: Job })) });
const Packet = z.object({
  job: Job,
  checklist: z.array(z.object({ is_completed: z.boolean() })),
  evidence: z.array(z.object({ id: z.string() })),
  confirmation: z.object({ decided_at: z.string().nullable() }).nullable(),
});
const Decision = z.object({ job: z.object({ id: z.string() }) });
const Access = z.object({ url: z.string().url(), expires_at: z.string() });

export function createRealQuality(http: Http, openUrl: (url: string) => void = (url) => { window.open(url, "_blank", "noopener,noreferrer"); }): QualityApi {
  const path = (jobId: string) => `/quality/jobs/${encodeURIComponent(jobId)}`;
  const packet = async (jobId: string) => parse(Packet, await http.get(path(jobId)));
  return {
    async queue() {
      const { items } = parse(Queue, await http.get("/quality/jobs", { limit: 20 }));
      const packets = await Promise.all(items.map((i) => packet(i.job.id)));
      return packets.map((p) => ({
        jobId: p.job.id, serviceName: p.job.package_name, area: p.job.area, pincode: "",
        checklist: { done: p.checklist.filter((c) => c.is_completed).length, total: p.checklist.length },
        photoCount: p.evidence.length,
        customerConfirmedAt: p.confirmation?.decided_at ? Date.parse(p.confirmation.decided_at) : null,
      }));
    },
    async openPhoto(_user, jobId, n) {
      const item = (await packet(jobId)).evidence[n - 1];
      if (!item) throw new TransportError("unavailable", "That photo is no longer there.", "bad_response");
      const link = parse(Access, await http.post(`${path(jobId)}/evidence/${encodeURIComponent(item.id)}/access`, {}));
      openUrl(link.url);
      return { expiresAt: Date.parse(link.expires_at), text: "Photo opened in a new tab. If nothing opened, allow pop-ups for this site." };
    },
    async review(_user, jobId, result, reasonCode, note) {
      const passed = result === "pass";
      const reason = (note ?? "").trim() || reasonCode;
      parse(Decision, await http.post(`${path(jobId)}/review`, { result: passed ? "passed" : "failed", reason }));
      // The server credits the fee itself and does not return the ledger entry or the follow-up job here.
      return { jobId, followUpJobId: null, ledgerEntryId: null };
    },
  };
}
