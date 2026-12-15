import { getStore } from "@netlify/blobs";

const KINDS = ["entregas", "briefings"];
const ok = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export default async (req) => {
  const store = getStore({ name: "entregas-75hard", consistency: "strong" });
  if (req.method === "GET") {
    const out = { entregas: {}, briefings: {} };
    const { blobs } = await store.list();
    await Promise.all(blobs.map(async ({ key }) => {
      const [kind, id] = key.split("/");
      if (!KINDS.includes(kind) || !id) return;
      const v = await store.get(key, { type: "json" });
      if (v) out[kind][id] = v;
    }));
    return ok(out);
  }
  if (req.method === "POST") {
    let b;
    try { b = await req.json(); } catch { return ok({ error: "json" }, 400); }
    const { kind, id, value } = b || {};
    if (!KINDS.includes(kind) || typeof id !== "string" || !/^[a-z0-9-]{1,40}$/.test(id) || typeof value !== "object" || !value) return ok({ error: "invalid" }, 400);
    const clean = {};
    if (typeof value.s === "string") clean.s = value.s.slice(0, 10);
    if (typeof value.l === "string") clean.l = value.l.slice(0, 500);
    if (typeof value.t === "string") clean.t = value.t.slice(0, 4000);
    if (typeof value.at === "number" || value.at === null) clean.at = value.at;
    await store.setJSON(`${kind}/${id}`, clean);
    return ok({ ok: true });
  }
  return ok({ error: "method" }, 405);
};

export const config = { path: "/api/state" };
