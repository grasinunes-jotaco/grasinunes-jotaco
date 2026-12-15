// Roda automaticamente a cada envio verificado do Netlify Forms
// e guarda uma cópia da resposta para o painel.
import { getStore, connectLambda } from "@netlify/blobs";

export const handler = async (event) => {
  connectLambda(event);
  const { payload } = JSON.parse(event.body || "{}");
  if (!payload || payload.form_name !== "trinca-captacao") return { statusCode: 200 };
  const d = payload.data || {};
  const lead = {
    id: payload.id,
    criado_em: payload.created_at || new Date().toISOString(),
    nome: d.nome || "", objetivo: d.objetivo || "", trava: d.trava || "", trava_outro: d.trava_outro || "",
    experiencia: d.experiencia || "", empresa: d.empresa || "", segmento: d.segmento || "",
    faturamento: d.faturamento || "", funcionarios: d.funcionarios || "",
    instagram: d.instagram || "", whatsapp: d.whatsapp || "", email: d.email || "",
    contato: d.contato || "", periodo: d.periodo || "",
    utm_source: d.utm_source || "", utm_medium: d.utm_medium || "", utm_campaign: d.utm_campaign || "",
    utm_content: d.utm_content || "", utm_term: d.utm_term || "",
  };
  await getStore("trinca-leads").setJSON(`${lead.criado_em}_${lead.id}`, lead);
  return { statusCode: 200 };
};
