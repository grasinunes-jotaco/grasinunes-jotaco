// Disparada pelo Netlify a cada confirmação verificada: guarda uma cópia
// no armazenamento do site para o painel de acompanhamento.
import { getStore } from "@netlify/blobs"

const CAMPOS = ["nome", "cpf", "data_nascimento", "empresa", "email", "whatsapp",
  "cidade", "faturamento_anual", "convidado_por", "consentimento_lgpd", "dia"]

export default async (req: Request) => {
  const { payload } = await req.json()
  const d = payload?.data ?? {}
  const formName: string = payload?.form_name ?? ""
  const dia = String(d.dia || (formName.match(/\d+/) || [""])[0])
  if (!/^\d+$/.test(dia)) return new Response("ignorado")

  const reg: Record<string, string> = {}
  for (const c of CAMPOS) reg[c] = String(d[c] ?? "").slice(0, 300)
  reg.dia = dia
  reg.id = String(payload.id || crypto.randomUUID())
  reg.criado_em = String(payload.created_at || new Date().toISOString())

  await getStore({ name: "confirmacoes", consistency: "strong" })
    .setJSON(`dia-${dia}/${reg.id}`, reg)
  return new Response("ok")
}
