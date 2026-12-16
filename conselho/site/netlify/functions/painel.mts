// API do painel: lista confirmações, registra check-in e inclusões manuais.
// Também alimenta as centrais do conselho (16 e 17).
import { getStore } from "@netlify/blobs"
import type { Config } from "@netlify/functions"

export default async (req: Request) => {
  const store = getStore({ name: "confirmacoes", consistency: "strong" })
  const checkins = getStore({ name: "checkins", consistency: "strong" })
  // Marcações da equipe visíveis a todos: confirmado (ligação) e onboarding
  const marcas = getStore({ name: "marcas", consistency: "strong" })
  const TIPOS = ["confirmado", "onboarding", "welcome", "livro", "coautor"]

  if (req.method === "POST") {
    const body = await req.json()
    const txt = (v: unknown, n = 200) => String(v ?? "").trim().slice(0, n)

    // Inclusão manual feita pela equipe (sem formulário)
    if (body.acao === "adicionar") {
      const dia = txt(body.dia, 2)
      const nome = txt(body.nome, 120)
      if (!["16", "17"].includes(dia) || nome.length < 2)
        return Response.json({ erro: "Informe nome e dia (16 ou 17)" }, { status: 400 })
      const id = "manual-" + crypto.randomUUID()
      const reg = {
        id, dia, nome, fonte: "manual",
        cpf: txt(body.cpf, 20), empresa: txt(body.empresa), email: txt(body.email, 120),
        whatsapp: txt(body.whatsapp, 30), cidade: txt(body.cidade, 80),
        faturamento_anual: txt(body.faturamento_anual, 60), data_nascimento: txt(body.data_nascimento, 10),
        convidado_por: txt(body.convidado_por, 40), consentimento_lgpd: "",
        criado_em: new Date().toISOString(),
      }
      await store.setJSON(`dia-${dia}/${id}`, reg)
      return Response.json({ ok: true, id })
    }

    // Troca de dia (ex.: convidado pediu para ir no outro dia)
    if (body.acao === "mover") {
      const id = txt(body.id, 80), dia = txt(body.dia, 2)
      if (!/^[\w-]{1,80}$/.test(id) || !["16", "17"].includes(dia))
        return Response.json({ erro: "Dados inválidos" }, { status: 400 })
      const de = dia === "16" ? "17" : "16"
      const reg: any = await store.get(`dia-${de}/${id}`, { type: "json" })
      if (!reg) return Response.json({ erro: "Confirmação não encontrada" }, { status: 404 })
      reg.dia = dia
      reg.movido_de = de
      reg.movido_em = new Date().toISOString()
      await store.setJSON(`dia-${dia}/${id}`, reg)
      await store.delete(`dia-${de}/${id}`)
      return Response.json({ ok: true })
    }

    if (body.acao === "marcar") {
      const id = txt(body.id, 80), tipo = txt(body.tipo, 20), quem = txt(body.quem, 40)
      if (!/^[\w-]{1,80}$/.test(id) || !TIPOS.includes(tipo))
        return Response.json({ erro: "Dados inválidos" }, { status: 400 })
      if (body.valor) await marcas.setJSON(`${tipo}/${id}`, { em: new Date().toISOString(), por: quem })
      else await marcas.delete(`${tipo}/${id}`)
      return Response.json({ ok: true })
    }

    // Exclusão de qualquer convidado (guarda cópia em "excluidos" para poder restaurar)
    if (body.acao === "remover" || body.acao === "excluir") {
      const id = txt(body.id, 80)
      if (!/^[\w-]{1,80}$/.test(id)) return Response.json({ erro: "id inválido" }, { status: 400 })
      const excluidos = getStore({ name: "excluidos", consistency: "strong" })
      let achou = false
      for (const d of ["16", "17"]) {
        const reg: any = await store.get(`dia-${d}/${id}`, { type: "json" })
        if (!reg) continue
        achou = true
        await excluidos.setJSON(id, { ...reg, excluido_em: new Date().toISOString(), excluido_por: txt(body.quem, 40) })
        await store.delete(`dia-${d}/${id}`)
      }
      if (!achou) return Response.json({ erro: "Convidado não encontrado" }, { status: 404 })
      await checkins.delete(id)
      await Promise.all(TIPOS.map((t) => marcas.delete(`${t}/${id}`)))
      return Response.json({ ok: true })
    }

    const { id, presente } = body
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
  const mk = await marcas.list()
  const marc: Record<string, any> = {}
  await Promise.all(mk.blobs.map(async (b) => { marc[b.key] = await marcas.get(b.key, { type: "json" }) }))
  for (const r of regs as any[]) {
    r.checkin = mapa[r.id] || ""
    for (const t of TIPOS) { const m = marc[`${t}/${r.id}`]; r[t] = m ? m.em : ""; r[t + "_por"] = m ? m.por || "" : "" }
  }
  return Response.json({ confirmacoes: regs, atualizado: new Date().toISOString() },
    { headers: { "cache-control": "no-store" } })
}

export const config: Config = {
  path: "/api/painel",
  method: ["GET", "POST"],
  rateLimit: { action: "rate_limit", aggregateBy: ["ip", "domain"], windowSize: 60, windowLimit: 400 },
}
