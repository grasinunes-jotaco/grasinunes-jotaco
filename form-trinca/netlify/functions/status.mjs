// Salva o status de atendimento de um contato.
import { getStore } from "@netlify/blobs";

const STATUS = ["Novo", "Em contato", "Agendado", "Em negociação", "Fechado", "Declínio", "Sem interesse"];

export default async (req) => {
  if (req.method !== "POST") return new Response("Método não permitido", { status: 405 });
  let body;
  try { body = await req.json(); } catch { return new Response("JSON inválido", { status: 400 }); }
  const { id, status, por } = body || {};
  const motivo = String(body?.motivo || "").trim().slice(0, 500);
  if (status === "Declínio" && !motivo) return new Response("Escreva o motivo do declínio", { status: 400 });
  if (typeof id !== "string" || !/^[a-z0-9]{6,40}$/i.test(id) || !STATUS.includes(status)) {
    return new Response("Dados inválidos", { status: 400 });
  }
  // Só aceita ids de contatos que existem
  const leads = getStore({ name: "trinca-leads", consistency: "strong" });
  const { blobs } = await leads.list();
  if (!blobs.some((b) => b.key.endsWith("_" + id))) return new Response("Contato não encontrado", { status: 404 });
  const registro = { status, por: String(por || "").slice(0, 40), atualizado_em: new Date().toISOString() };
  if (status === "Declínio") registro.motivo = motivo;
  await getStore({ name: "trinca-status", consistency: "strong" }).setJSON(id, registro);
  return new Response(JSON.stringify(registro), { headers: { "content-type": "application/json" } });
};

export const config = { path: "/api/status" };
