import { getStore } from "@netlify/blobs";

const CAMPOS = {
  nome: 120, whatsapp: 25, cidade: 80, empresario: 3, empresa: 120, segmento: 120,
  "faturamento-2026": 60, "previsao-2027": 60, "objetivo-2027": 1000, "palavra-do-ano": 40,
  interesse: 200, "interesse-outros": 500,
};
const OBRIGATORIOS = ["nome", "whatsapp", "cidade", "empresario", "objetivo-2027", "palavra-do-ano"];

export default async (req) => {
  const texto = await req.text();
  if (texto.length > 20000) return Response.json({ erro: "grande demais" }, { status: 413 });
  const d = new URLSearchParams(texto);
  if (d.get("site-url")) return Response.json({ ok: true }); // robô: caiu no campo invisível

  const r = {};
  for (const [campo, max] of Object.entries(CAMPOS)) r[campo] = (d.get(campo) || "").trim().slice(0, max);
  if (OBRIGATORIOS.some((c) => !r[c])) return Response.json({ erro: "campos faltando" }, { status: 400 });

  const agora = Date.now();
  // Uma chave por resposta, começando pela hora: a lista já sai em ordem e nada é sobrescrito.
  const id = `${agora}-${crypto.randomUUID()}`;
  await getStore("respostas").setJSON(id, { ...r, enviado: new Date(agora).toISOString() });
  return Response.json({ ok: true, id });
};

export const config = { path: "/api/responder", method: "POST" };
