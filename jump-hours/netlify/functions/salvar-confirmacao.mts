import { getStore } from "@netlify/blobs"
import type { FormSubmittedEvent } from "@netlify/functions"

// Guarda cada confirmação do formulário para o painel do organizador.
export default {
  async formSubmitted(event: FormSubmittedEvent) {
    const d = (event.data ?? {}) as Record<string, unknown>
    if (d["form-name"] && d["form-name"] !== "confirmacao-jump-hours") return
    const at = new Date().toISOString()
    const key = `${at}-${crypto.randomUUID().slice(0, 8)}`
    await getStore({ name: "confirmacoes", consistency: "strong" }).setJSON(key, {
      nome: String(d.nome ?? "").slice(0, 200),
      sobrenome: String(d.sobrenome ?? "").slice(0, 200),
      acompanhantes: String(d.acompanhantes ?? "").slice(0, 2000),
      at,
    })
  },
}
