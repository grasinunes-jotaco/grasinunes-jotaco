// Entrega as respostas ao painel, somente com a senha correta.
import { getStore } from "@netlify/blobs";

export default async (req) => {
  const senha = Netlify.env.get("PAINEL_SENHA");
  if (!senha || req.headers.get("x-painel-senha") !== senha) {
    return new Response(JSON.stringify({ erro: "senha" }), { status: 401, headers: { "content-type": "application/json" } });
  }
  const store = getStore({ name: "trinca-leads", consistency: "strong" });
  const { blobs } = await store.list();
  const leads = (await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })))).filter(Boolean);
  leads.sort((a, b) => (a.criado_em < b.criado_em ? 1 : -1));
  return new Response(JSON.stringify({ leads, atualizado_em: new Date().toISOString() }), {
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
};

export const config = { path: "/api/leads" };
