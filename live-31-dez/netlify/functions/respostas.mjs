import { createHash, timingSafeEqual } from "node:crypto";
import { getStore } from "@netlify/blobs";

const LOTE = 200;
const hash = (s) => createHash("sha256").update(s).digest();
const json = (corpo, status = 200) => Response.json(corpo, { status, headers: { "Cache-Control": "no-store" } });

export default async (req) => {
  const senha = Netlify.env.get("PAINEL_SENHA");
  if (!senha || !timingSafeEqual(hash(req.headers.get("x-senha") || ""), hash(senha))) return json({ erro: "senha" }, 401);

  const store = getStore({ name: "respostas", consistency: "strong" });
  const url = new URL(req.url);

  if (req.method === "DELETE") {
    const id = url.searchParams.get("id") || "";
    if (!/^\d{13}-[0-9a-f-]{36}$/.test(id)) return json({ erro: "id" }, 400);
    await store.delete(id);
    return json({ ok: true });
  }

  const depois = url.searchParams.get("depois") || "";
  const { blobs } = await store.list();
  const novas = blobs.map((b) => b.key).filter((k) => k > depois).sort();
  const lote = novas.slice(0, LOTE);
  const respostas = await Promise.all(lote.map(async (id) => {
    const r = await store.get(id, { type: "json" });
    return r && { id, ...r };
  }));
  return json({ respostas: respostas.filter(Boolean), cursor: lote.at(-1) || depois, mais: novas.length > LOTE });
};

export const config = {
  path: "/api/respostas",
  method: ["GET", "DELETE"],
  rateLimit: { action: "rate_limit", aggregateBy: ["ip", "domain"], windowSize: 60, windowLimit: 90 },
};
