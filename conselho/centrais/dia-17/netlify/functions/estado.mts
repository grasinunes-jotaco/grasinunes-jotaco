// Guarda o status de cada ligação (Confirmou, Não vai, Sem resposta...).
import { getStore } from "@netlify/blobs"
import type { Config } from "@netlify/functions"

export default async (req: Request) => {
  const store = getStore({ name: "estado", consistency: "strong" })
  if (req.method === "POST") {
    const { n, dados } = await req.json()
    if (!Number.isInteger(n) || n < 1 || n > 100000 || !dados || typeof dados !== "object")
      return Response.json({ erro: "dados inválidos" }, { status: 400 })
    const txt = JSON.stringify(dados)
    if (txt.length > 5000) return Response.json({ erro: "grande demais" }, { status: 413 })
    await store.set("lead/" + n, txt)
    return Response.json({ ok: true })
  }
  const { blobs } = await store.list({ prefix: "lead/" })
  const leads: Record<string, unknown> = {}
  await Promise.all(blobs.map(async (b) => {
    const v = await store.get(b.key, { type: "json" })
    if (v) leads[b.key.slice(5)] = v
  }))
  return Response.json({ leads, cfg: null, ts: Date.now() }, { headers: { "cache-control": "no-store" } })
}
export const config: Config = { path: "/api/estado", method: ["GET", "POST"] }
