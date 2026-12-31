import { getStore } from "@netlify/blobs";

// Quem não achou horário na agenda pede contato. O id só é conhecido por quem acabou de responder.
export default async (req) => {
  const id = (await req.text()).slice(0, 60);
  if (!/^\d{13}-[0-9a-f-]{36}$/.test(id)) return Response.json({ erro: "id" }, { status: 400 });
  const existe = await getStore({ name: "respostas", consistency: "strong" }).getMetadata(id);
  if (!existe) return Response.json({ erro: "não encontrado" }, { status: 404 });
  await getStore("chamar").set(id, new Date().toISOString());
  return Response.json({ ok: true });
};

export const config = { path: "/api/chamar", method: "POST" };
