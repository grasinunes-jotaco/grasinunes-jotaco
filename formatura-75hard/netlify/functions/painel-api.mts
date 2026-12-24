import { getStore } from "@netlify/blobs"
import type { Config } from "@netlify/functions"
import anteriores from "../data/inscricoes-anteriores.json" with { type: "json" }
import excluidosFixos from "../data/excluidos.json" with { type: "json" }
import tiposFixos from "../data/tipos-fixos.json" with { type: "json" }

const TIPOS = ["Coautor", "Membro", "Convidado", "Acompanhante"]

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  })

const norm = (s: unknown) =>
  String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim()

async function lerPrefixo(store: ReturnType<typeof getStore>, prefixo: string) {
  const { blobs } = await store.list({ prefix: prefixo })
  return Promise.all(
    blobs.map(async (b) => [b.key.slice(prefixo.length), await store.get(b.key, { type: "json" })] as const),
  )
}

export default async (req: Request) => {
  const store = getStore({ name: "inscricoes", consistency: "strong" })

  if (req.method === "POST") {
    const { id, presente, voce_e, excluir, kit, livro } = await req.json().catch(() => ({}))
    if (typeof id !== "string" || !/^[0-9a-z-]{6,60}$/.test(id)) return json({ erro: "id" }, 400)
    for (const [campo, valor] of [["kit", kit], ["livro", livro]] as const) {
      if (valor === undefined) continue
      if (valor) await store.setJSON(`${campo}/${id}`, { em: new Date().toISOString() })
      else await store.delete(`${campo}/${id}`)
      return json({ ok: true })
    }
    if (excluir !== undefined) {
      if (excluir) await store.setJSON(`excluido/${id}`, { em: new Date().toISOString() })
      else await store.delete(`excluido/${id}`)
      return json({ ok: true })
    }
    if (voce_e !== undefined) {
      if (!TIPOS.includes(voce_e)) return json({ erro: "tipo" }, 400)
      await store.setJSON(`tipo/${id}`, { voce_e, em: new Date().toISOString() })
      return json({ ok: true })
    }
    if (presente) await store.setJSON(`checkin/${id}`, { em: new Date().toISOString() })
    else await store.delete(`checkin/${id}`)
    return json({ ok: true })
  }

  const [novos, tipos, checkins, excluidos, kits, livros] = await Promise.all([
    lerPrefixo(store, "inscritos/"),
    lerPrefixo(store, "tipo/"),
    lerPrefixo(store, "checkin/"),
    lerPrefixo(store, "excluido/"),
    lerPrefixo(store, "kit/"),
    lerPrefixo(store, "livro/"),
  ])
  const kitMap = Object.fromEntries(kits.map(([id, v]) => [id, (v as any)?.em || true]))
  const livroMap = Object.fromEntries(livros.map(([id, v]) => [id, (v as any)?.em || true]))
  const excl = new Set(excluidos.map(([id]) => id))
  const tipoMap = Object.fromEntries(tipos.map(([id, v]) => [id, (v as any)?.voce_e]))
  const chkMap = Object.fromEntries(checkins.map(([id, v]) => [id, (v as any)?.em || true]))

  // Earlier submissions (imported) + everything saved since; one entry per person.
  const vistos = new Set<string>()
  // Types set by the organizers, matched by name+email (a change made in the panel still wins).
  const tipoFixo: Record<string, string> = Object.fromEntries(
    (tiposFixos as any[]).map((x) => [norm(x.nome) + "|" + norm(x.email), x.voce_e]),
  )
  // Duplicate entries removed by the organizers (matched by id and by name+email).
  for (const x of excluidosFixos as any[]) {
    vistos.add(x.id)
    vistos.add(norm(x.nome) + "|" + norm(x.email))
  }
  const lista: any[] = []
  for (const r of [...(anteriores as any[]), ...novos.map(([, v]) => v as any).sort((a, b) => String(a?.id).localeCompare(String(b?.id)))]) {
    if (!r || !r.id) continue
    const chave = norm(r.nome) + "|" + norm(r.email)
    if (vistos.has(r.id) || vistos.has(chave)) continue
    vistos.add(r.id)
    vistos.add(chave)
    if (excl.has(r.id)) continue
    lista.push({ ...r, voce_e: tipoMap[r.id] || tipoFixo[chave] || r.voce_e, checkin_em: chkMap[r.id] || null, kit_em: kitMap[r.id] || null, livro_em: livroMap[r.id] || null })
  }
  lista.sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em)))
  return json({ inscritos: lista, atualizado_em: new Date().toISOString() })
}

export const config: Config = { path: "/api/painel", method: ["GET", "POST"] }
