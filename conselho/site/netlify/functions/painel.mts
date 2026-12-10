// API do painel: lista confirmações e registra check-in. Protegida por senha
// (variável de ambiente PAINEL_SENHA).
import { getStore } from "@netlify/blobs"
import type { Config } from "@netlify/functions"

const igual = (a: string, b: string) => {
  if (!a || !b || a.length !== b.length) return false
  let r = 0
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return r === 0
}

export default async (req: Request) => {
  const senha = Netlify.env.get("PAINEL_SENHA") || ""
  if (!igual(req.headers.get("x-painel-senha") || "", senha))
    return Response.json({ erro: "Senha incorreta" }, { status: 401 })

  const store = getStore({ name: "confirmacoes", consistency: "strong" })
  const checkins = getStore({ name: "checkins", consistency: "strong" })

  if (req.method === "POST") {
    const { id, presente } = await req.json()
    if (typeof id !== "string" || !/^[\w-]{1,80}$/.test(id))
      return Response.json({ erro: "id inválido" }, { status: 400 })
    if (presente) await checkins.set(id, new Date().toISOString())
    else await checkins.delete(id)
    return Response.json({ ok: true })
  }

  const { blobs } = await store.list()
  const regs = (await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })))).filter(Boolean)
  const ck = await checkins.list()
  const mapa: Record<string, string> = {}
  await Promise.all(ck.blobs.map(async (b) => { mapa[b.key] = (await checkins.get(b.key)) || "" }))
  for (const r of regs as any[]) r.checkin = mapa[r.id] || ""
  return Response.json({ confirmacoes: regs, atualizado: new Date().toISOString() },
    { headers: { "cache-control": "no-store" } })
}

export const config: Config = {
  path: "/api/painel",
  method: ["GET", "POST"],
  rateLimit: { action: "rate_limit", aggregateBy: ["ip", "domain"], windowSize: 60, windowLimit: 60 },
}
