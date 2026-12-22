// GET: lista para o painel do Joel (chave de leitura). DELETE ?id=: remove um registro (chave de administração).
import type { Config } from "@netlify/functions"
import { getStore } from "@netlify/blobs"
import { createHash, timingSafeEqual } from "node:crypto"

const h = (s: string) => createHash("sha256").update(s).digest()
function chave(req: Request, nome: string) {
  const certa = Netlify.env.get(nome)
  return !!certa && timingSafeEqual(h(req.headers.get("x-chave") ?? ""), h(certa))
}

export default async (req: Request) => {
  const headers = { "Cache-Control": "no-store" }
  const store = getStore({ name: "confirmados", consistency: "strong" })
  const admin = chave(req, "PAINEL_SEGREDO")
  if (req.method === "DELETE") {
    const id = new URL(req.url).searchParams.get("id") ?? ""
    if (!admin) return new Response("Não autorizado", { status: 401, headers })
    if (!/^[0-9a-f]{32}$/.test(id)) return new Response("Id inválido", { status: 400, headers })
    await store.delete(id)
    return new Response(null, { status: 204, headers })
  }
  if (!admin && !chave(req, "PAINEL_CHAVE")) return new Response("Não autorizado", { status: 401, headers })
  const { blobs } = await store.list()
  const itens = await Promise.all(blobs.map(async (b) => {
    const r = await store.get(b.key, { type: "json" })
    return r && (admin ? { id: b.key, ...r } : r)
  }))
  return Response.json(itens.filter(Boolean), { headers })
}

export const config: Config = {
  path: "/api/painel",
  method: ["GET", "DELETE"],
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] },
}
