// Recebe a cópia da inscrição para o painel do Joel.
// Guarda só nome, clube, participação e podcast: CPF e e-mail nunca são gravados aqui.
import type { Config } from "@netlify/functions"
import { getStore } from "@netlify/blobs"
import { createHmac } from "node:crypto"

const txt = (v: unknown) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, 120) : "")
const simNao = (v: string) => v === "Sim" || v === "Não"

function cpfOk(v: string) {
  if (v.length !== 11 || /^(\d)\1+$/.test(v)) return false
  for (let t = 9; t < 11; t++) {
    let s = 0
    for (let i = 0; i < t; i++) s += Number(v[i]) * (t + 1 - i)
    if (((s * 10) % 11) % 10 !== Number(v[t])) return false
  }
  return true
}

export default async (req: Request) => {
  let d: Record<string, unknown>
  try { d = await req.json() } catch { return new Response("Formato inválido", { status: 400 }) }
  if (!d || typeof d !== "object") return new Response("Formato inválido", { status: 400 })
  if (txt(d["bot-field"])) return new Response(null, { status: 204 })

  const cpf = txt(d.cpf).replace(/\D/g, "")
  const r = { nome: txt(d.nome), clube: txt(d.clube), participa: txt(d.confirma_participacao), podcast: txt(d.tem_podcast), em: new Date().toISOString() }
  if (!r.nome || !r.clube || !simNao(r.participa) || !simNao(r.podcast) || !cpfOk(cpf)) return new Response("Dados inválidos", { status: 400 })

  // O CPF só gera um código irreversível, para a segunda resposta da mesma pessoa substituir a primeira.
  const segredo = Netlify.env.get("PAINEL_SEGREDO")
  if (!segredo) return new Response("Configuração ausente", { status: 500 })
  const id = createHmac("sha256", segredo).update(cpf).digest("hex").slice(0, 32)
  await getStore("confirmados").setJSON(id, r)
  return new Response(null, { status: 204 })
}

export const config: Config = {
  path: "/api/inscricao",
  method: "POST",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
}
