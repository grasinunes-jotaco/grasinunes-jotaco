// Monta a lista da central a partir das confirmações do site de presença.
import { getStore } from "@netlify/blobs"

const PRESENCA = "https://presenca-conselho-dez.netlify.app/api/painel"
export const DIA = "16"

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
