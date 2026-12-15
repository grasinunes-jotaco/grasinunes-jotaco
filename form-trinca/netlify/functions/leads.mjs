// Entrega as respostas ao painel.
import { getStore } from "@netlify/blobs";

export default async (req) => {
  const store = getStore({ name: "trinca-leads", consistency: "strong" });
  const { blobs } = await store.list();
  // Cadastros repetidos (fica só o mais recente / correto): Gustavo, Ueslei, Pedro Pasetto
  const DUPLICADOS = new Set(["6b21af3a8ed610cdad233a8b", "6b21af23447777d5f83e6679", "6b21afab7ddbafea6cd49d36"]);
  const TESTES = new Set(["6b2163bf123f617b48e56f21", "6b216db381b4050180f37037", "6b216fa63e2a46c3b27ab00d", "6b21743be554580ecde08e97"]);
  const leads = (await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })))).filter((l) => l && !TESTES.has(l.id) && !DUPLICADOS.has(l.id));
  // Junta o status de atendimento de cada contato
  const st = getStore({ name: "trinca-status", consistency: "strong" });
  const { blobs: sb } = await st.list();
  const status = Object.fromEntries(await Promise.all(sb.map(async (b) => [b.key, await st.get(b.key, { type: "json" })])));
  leads.forEach((l) => { const x = status[l.id]; l.status = x?.status || "Novo"; l.status_em = x?.atualizado_em || ""; l.status_por = x?.por || ""; });
  leads.sort((a, b) => (a.criado_em < b.criado_em ? 1 : -1));
  return new Response(JSON.stringify({ leads, atualizado_em: new Date().toISOString() }), {
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
};

export const config = { path: "/api/leads" };
