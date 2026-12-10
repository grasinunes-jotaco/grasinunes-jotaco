import { getStore } from "@netlify/blobs"

// Backup path: also saves each verified Netlify Forms submission for the panel.
export default {
  async formSubmitted(event: any) {
    const sub = event?.data?.data ? event.data : event?.payload ?? event?.data ?? event
    const d = sub?.data ?? sub ?? {}
    console.log("formSubmitted keys:", Object.keys(event || {}), Object.keys(d || {}))
    if (!d.nome && !d.email) return
    const quando = new Date().toISOString()
    const id = typeof sub?.id === "string" && /^[0-9a-z-]{6,60}$/.test(sub.id)
      ? sub.id
      : `${quando.replace(/[^0-9]/g, "")}-${Math.random().toString(36).slice(2, 8)}`
    await getStore("inscricoes").setJSON(`inscritos/${id}`, {
      id,
      criado_em: sub?.created_at || quando,
      nome: String(d.nome || "").trim(),
      voce_e: String(d.voce_e || "").trim(),
      quem_convidou: String(d.quem_convidou || "").trim(),
      email: String(d.email || "").trim(),
      telefone: String(d.telefone || "").trim(),
    })
  },
}
