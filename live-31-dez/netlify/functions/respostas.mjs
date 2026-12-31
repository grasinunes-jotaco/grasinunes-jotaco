import { createHash, timingSafeEqual } from "node:crypto";
import { getStore } from "@netlify/blobs";

const LOTE = 200;
// Senha curta: depois de 10 erros, o mesmo IP espera 15 minutos.
const MAX_ERROS = 10;
const JANELA = 15 * 60 * 1000;
const hash = (s) => createHash("sha256").update(s).digest();
const json = (corpo, status = 200) => Response.json(corpo, { status, headers: { "Cache-Control": "no-store" } });

export default async (req, context) => {
  const senha = Netlify.env.get("PAINEL_SENHA");
  const erros = getStore({ name: "painel-erros", consistency: "strong" });
  const ip = hash(context.ip || "").toString("hex").slice(0, 32) + "/";
  const { blobs: tentativas } = await erros.list({ prefix: ip });
  const limite = Date.now() - JANELA;
  if (tentativas.filter((b) => Number(b.key.slice(ip.length, ip.length + 13)) > limite).length >= MAX_ERROS) return json({ erro: "bloqueado" }, 429);

  if (!senha || !timingSafeEqual(hash(req.headers.get("x-senha") || ""), hash(senha))) {
    await erros.set(`${ip}${Date.now()}-${crypto.randomUUID()}`, "1");
    return json({ erro: "senha" }, 401);
  }

  const store = getStore({ name: "respostas", consistency: "strong" });
  const chamar = getStore({ name: "chamar", consistency: "strong" });
  const url = new URL(req.url);

  if (req.method === "DELETE") {
    const id = url.searchParams.get("id") || "";
    if (!/^\d{13}-[0-9a-f-]{36}$/.test(id)) return json({ erro: "id" }, 400);
    await Promise.all([store.delete(id), chamar.delete(id)]);
    return json({ ok: true });
  }

  const depois = url.searchParams.get("depois") || "";
  const [{ blobs }, pedidos] = await Promise.all([store.list(), chamar.list()]);
  const novas = blobs.map((b) => b.key).filter((k) => k > depois).sort();
  const lote = novas.slice(0, LOTE);
  const respostas = await Promise.all(lote.map(async (id) => {
    const r = await store.get(id, { type: "json" });
    return r && { id, ...r };
  }));
  return json({ respostas: respostas.filter(Boolean), cursor: lote.at(-1) || depois, mais: novas.length > LOTE, chamar: pedidos.blobs.map((b) => b.key) });
};

export const config = {
  path: "/api/respostas",
  method: ["GET", "DELETE"],
  rateLimit: { action: "rate_limit", aggregateBy: ["ip", "domain"], windowSize: 60, windowLimit: 90 },
};
