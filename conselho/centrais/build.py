"""Gera as centrais do conselho (dia 16 e dia 17) a partir de base/.
Uso: python3 build.py  -> cria dia-16/ e dia-17/ prontos para publicar no Netlify."""
import os, re, shutil

AQUI = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.join(AQUI, "base")
DIAS = {"16": ("16", "quarta-feira", "2026,11,16"), "17": ("17", "quinta-feira", "2026,11,17")}

LIB = r'''// Monta a lista da central a partir das confirmações do site de presença.
import { getStore } from "@netlify/blobs"

const PRESENCA = "https://presenca-conselho-dez.netlify.app/api/painel"
export const DIA = "__DIA__"

const dig = (s: string) => String(s || "").replace(/\D/g, "")

export async function catalogo() {
  const r = await fetch(PRESENCA, { headers: { accept: "application/json" } })
  if (!r.ok) throw new Error("presenca " + r.status)
  const { confirmacoes = [] } = await r.json()
  const doDia = (confirmacoes as any[])
    .filter((c) => String(c.dia) === DIA)
    .sort((a, b) => String(a.criado_em).localeCompare(String(b.criado_em)))

  // Número fixo por pessoa: quem entrou primeiro mantém o número.
  const nums = getStore({ name: "numeros", consistency: "strong" })
  const mapa: Record<string, number> = (await nums.get("mapa", { type: "json" })) || {}
  let max = Math.max(0, ...Object.values(mapa))
  let mudou = false
  for (const c of doDia) if (!mapa[c.id]) { mapa[c.id] = ++max; mudou = true }
  if (mudou) await nums.setJSON("mapa", mapa)

  const cat = doDia.map((c) => ({
    n: mapa[c.id],
    nome: String(c.nome || "").trim(),
    empresa: String(c.empresa || "").trim(),
    cidade: String(c.cidade || "").trim(),
    dist: null,
    fat: c.faturamento_anual || null,
    fatFlag: false,
    cargo: c.fonte === "manual" ? "Incluído pela equipe" : "Confirmou pelo formulário",
    ramo: c.convidado_por ? "convidado por " + c.convidado_por : "",
    socio: "", video: "", insta: "", genero: "",
    fone: String(c.whatsapp || "").trim(),
    foneOk: dig(c.whatsapp).length >= 10,
    st0: "confirmado",
  })).sort((a, b) => a.n - b.n)

  const v = String(cat.map((l) => l.n + ":" + l.nome + ":" + l.fone).join("|").split("")
    .reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) | 0, 7) >>> 0)
  return { cat, v }
}
'''

DADOS = r'''import type { Config } from "@netlify/functions"
import { catalogo } from "../lib/catalogo.mts"

export default async () => {
  try {
    const { cat, v } = await catalogo()
    const js = "window.CAT=" + JSON.stringify(cat).replace(/</g, "\\u003c") + ";\nwindow.CATV=" + JSON.stringify(v) + ";\n"
    return new Response(js, { headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store" } })
  } catch (e) {
    return new Response("window.CAT=[];window.CATV='';console.error('lista indisponível');",
      { headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store" } })
  }
}
export const config: Config = { path: "/dados.js", method: ["GET"] }
'''

VERSAO = r'''import type { Config } from "@netlify/functions"
import { catalogo } from "../lib/catalogo.mts"

export default async () => {
  try {
    const { v } = await catalogo()
    return Response.json({ v }, { headers: { "cache-control": "no-store", "netlify-cdn-cache-control": "public, s-maxage=10" } })
  } catch { return Response.json({ v: "" }, { status: 503 }) }
}
export const config: Config = { path: "/versao.json", method: ["GET"] }
'''

ESTADO = r'''// Guarda o status de cada ligação (Confirmou, Não vai, Sem resposta...).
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
'''

TOML = '''[build]
  publish = "public"
  functions = "netlify/functions"

[[redirects]]
  from = "/painel"
  to = "/painel.html"
  status = 200
'''
PKG = '''{
  "name": "central-conselho-%s-dez",
  "private": true,
  "type": "module",
  "dependencies": { "@netlify/blobs": "^10.0.0", "@netlify/functions": "^4.0.0" }
}
'''

def troca(s, a, b):
    assert a in s, a[:60]
    return s.replace(a, b)

for dia, (d, sem, data) in DIAS.items():
    out = os.path.join(AQUI, "dia-" + dia)
    shutil.rmtree(out, ignore_errors=True)
    os.makedirs(os.path.join(out, "public"))
    os.makedirs(os.path.join(out, "netlify", "functions"))
    os.makedirs(os.path.join(out, "netlify", "lib"))
    for f in ["index.html", "painel.html", "app.js", "app.css", "painel.css"]:
        s = open(os.path.join(BASE, f), encoding="utf-8").read()
        s = s.replace("MSL House", "MLS House")
        s = s.replace("16/12", d + "/12").replace("16 de dezembro de 2026 (quarta-feira)", f"{d} de dezembro de 2026 ({sem})")
        s = s.replace("gravação de 16 de dezembro", f"gravação de {d} de dezembro")
        s = s.replace("gravação 16 de dezembro", f"gravação {d} de dezembro")
        if f == "app.js":
            s = troca(s, "const EVENTO = new Date(2026,11,16,13,30,0);", f"const EVENTO = new Date({data},13,30,0);")
            s = troca(s, "const brl = v => (v==null || v==='') ? 'faturamento não informado' : 'R$ ' + v.toLocaleString('pt-BR');",
                      "const brl = v => (v==null || v==='') ? 'faturamento não informado' : typeof v==='string' ? v : 'R$ ' + v.toLocaleString('pt-BR');")
            s = troca(s, "const st  = n => Object.assign({status:'fila',",
                      "const ST0 = Object.fromEntries((CAT||[]).map(l => [l.n, l.st0||'fila']));\nconst st  = n => Object.assign({status:ST0[n]||'fila',")
            s = troca(s, "'Manda para a Grasi a relação de quem grava no dia " + d + "/12 — nome, empresa, cidade e telefone. '\n      + 'Assim que entrar, as fichas aparecem aqui e o painel começa a contar.</div>'",
                      "'Quem confirmar pelo formulário do dia " + d + "/12 entra aqui automaticamente, já como Confirmou.</div>'")
            s = troca(s, "<b>A lista de contatos ainda não foi carregada</b>", "<b>Ainda não há confirmações para o dia " + d + "/12</b>")
        open(os.path.join(out, "public", f), "w", encoding="utf-8").write(s)
    open(os.path.join(out, "netlify", "lib", "catalogo.mts"), "w").write(LIB.replace("__DIA__", dia))
    open(os.path.join(out, "netlify", "functions", "dados.mts"), "w").write(DADOS)
    open(os.path.join(out, "netlify", "functions", "versao.mts"), "w").write(VERSAO)
    open(os.path.join(out, "netlify", "functions", "estado.mts"), "w").write(ESTADO)
    open(os.path.join(out, "netlify.toml"), "w").write(TOML)
    open(os.path.join(out, "package.json"), "w").write(PKG % dia)
    print("ok", out)
