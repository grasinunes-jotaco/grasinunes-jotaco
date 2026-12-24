import { getStore } from "@netlify/blobs"
import type { Config } from "@netlify/functions"

// Called by the registration page right after the Netlify form accepts a submission,
// so the panel gets the entry directly.
export default async (req: Request) => {
  // Registration closed after the event (16/12).
  if (Date.now() > 0) return new Response("Inscrições encerradas", { status: 410 })
  const d: any = await req.json().catch(() => null)
  const campo = (k: string, max = 160) => String(d?.[k] ?? "").trim().slice(0, max)
  const nome = campo("nome")
  if (!d || !nome || d["bot-field"]) return new Response("ignorado", { status: 400 })
  const quando = new Date().toISOString()
  const id = `${quando.replace(/[^0-9]/g, "")}-${Math.random().toString(36).slice(2, 8)}`
  const voce_e = ["Coautor", "Membro", "Convidado"].includes(d.voce_e) ? d.voce_e : ""
  await getStore("inscricoes").setJSON(`inscritos/${id}`, {
    id,
    criado_em: quando,
    nome,
    voce_e,
    quem_convidou: campo("quem_convidou"),
    email: campo("email"),
    telefone: campo("telefone", 40),
  })
  return Response.json({ ok: true })
}

export const config: Config = { path: "/api/inscricao", method: "POST" }
