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
  rows.sort((a, b) => a.at.localeCompare(b.at))
  return Response.json({ rows, geradoEm: new Date().toISOString() }, { headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } })
}

export const config: Config = { path: "/api/painel-ubpnp63cikvw", method: "GET" }
