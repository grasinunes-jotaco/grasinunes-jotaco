import { getStore } from "@netlify/blobs"
import type { Config } from "@netlify/functions"

type Row = { id: string; nome: string; sobrenome: string; acompanhantes: string; at: string }

// Lista as confirmações para o painel. O endereço é difícil de adivinhar de propósito.
export default async () => {
  const store = getStore({ name: "confirmacoes", consistency: "strong" })
  const { blobs } = await store.list()
  const rows: Row[] = []
  for (const b of blobs) {
    const v = (await store.get(b.key, { type: "json" })) as Omit<Row, "id"> | null
    if (v) rows.push({ id: b.key, ...v })
  }
  // Confirmações recebidas antes do painel existir (definidas no Netlify, fora do código).
  try {
    const seed = JSON.parse(Netlify.env.get("CONFIRMACOES_ANTERIORES") ?? "[]") as Row[]
    for (const s of seed) if (!rows.some(r => r.id === s.id)) rows.push(s)
  } catch {}
  // Junta envios repetidos da mesma pessoa (primeiro + último nome): fica o que tem
  // mais acompanhantes e, empatando, o mais recente.
  const key = (r: Row) => {
    const t = `${r.nome} ${r.sobrenome}`.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().split(/\s+/).filter(Boolean)
    return t.length ? `${t[0]} ${t[t.length - 1]}` : r.id
  }
  const comps = (r: Row) => r.acompanhantes.split(";").filter(s => s.trim()).length
  const best = new Map<string, Row>()
  for (const r of rows) {
    const k = key(r), cur = best.get(k)
    if (!cur || comps(r) > comps(cur) || (comps(r) === comps(cur) && r.at > cur.at)) best.set(k, r)
  }
  const unicos = [...best.values()].sort((a, b) => a.at.localeCompare(b.at))
  return Response.json({ rows: unicos, geradoEm: new Date().toISOString() }, { headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } })
}

export const config: Config = { path: "/api/painel-ubpnp63cikvw", method: "GET" }
