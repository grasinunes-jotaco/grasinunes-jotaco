// Entrega as respostas ao painel.
import { getStore } from "@netlify/blobs";

export default async (req) => {
  const store = getStore({ name: "trinca-leads", consistency: "strong" });
  const { blobs } = await store.list();
  // Cadastros repetidos (fica só o mais recente / correto): Gustavo, Ueslei, Pedro Pasetto
  const DUPLICADOS = new Set(["6b21af3a8ed610cdad233a8b", "6b21af23447777d5f83e6679", "6b21afab7ddbafea6cd49d36"]);
  // Prováveis testes (escondidos, não apagados): Henrique Nascimento, Rafael Sassanovicz, Ana Fialho, "Teste"
  const OCULTOS = new Set(["6b21afcda08ea286743f71e3", "6b21af2f92f1a0d1b9de93ed", "6b21af1c9ba78ad4b38a337f", "6b21af0f0fe1af4c4637ce66"]);
  const TESTES = new Set(["6b2163bf123f617b48e56f21", "6b216db381b4050180f37037", "6b216fa63e2a46c3b27ab00d", "6b21743be554580ecde08e97", "6b217b81980f5a0b8355c049"]);
  const leads = (await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })))).filter((l) => l && !TESTES.has(l.id) && !DUPLICADOS.has(l.id) && !OCULTOS.has(l.id));
  // Junta o status de atendimento de cada contato
  const st = getStore({ name: "trinca-status", consistency: "strong" });
  const { blobs: sb } = await st.list();
  const status = Object.fromEntries(await Promise.all(sb.map(async (b) => [b.key, await st.get(b.key, { type: "json" })])));
  leads.forEach((l) => { const x = status[l.id]; l.status = x?.status || "Novo"; l.status_em = x?.atualizado_em || ""; l.status_por = x?.por || ""; });
  // Ana Fialho e Larissa: contatos diferentes para cada uma.
  // 1) 60 contatos de "Quero conhecer todas" até R$ 10 mi tirados da Kathleen (30 para cada)
  const MOVIDOS = {"6b21af1405a7e97e45d49d3a": "Ana Fialho", "6b21af248266d0f87683a6ce": "Larissa", "6b21af293865447fe1d49d34": "Ana Fialho", "6b21af3c651a65e333bde7b4": "Larissa", "6b21af3ec23ababcab3ea4d2": "Ana Fialho", "6b21af3fb4a24915661a4fac": "Larissa", "6b21af46e7077c2c1e612e9c": "Ana Fialho", "6b21af4ccecc08f7f38229d9": "Larissa", "6b21af4d6c08aaa23dbde7b2": "Ana Fialho", "6b21af500ac7a33f9ad7d575": "Larissa", "6b21af53f9ccc3d2ce0b6caf": "Ana Fialho", "6b21af5fa60db7a9dfbde7b4": "Larissa", "6b21af5f85015acac67ce239": "Ana Fialho", "6b21af60eb46639053d7d575": "Larissa", "6b21af658a9fbbe9068f9bdd": "Ana Fialho", "6b21af67a08ea286743f71df": "Larissa", "6b21af68b9ed38f74c612e9e": "Ana Fialho", "6b21af6f8f2f4a42b0bde7b4": "Larissa", "6b21af711aeb566df9de93ed": "Ana Fialho", "6b21af725c583f2555477387": "Larissa", "6b21af775c00fb06ae1a4fa8": "Ana Fialho", "6b21af796e68bafa71967549": "Larissa", "6b21af7b2554c2f656233a93": "Ana Fialho", "6b21af81207833c49dae11c7": "Larissa", "6b21af837609da205592aa4e": "Ana Fialho", "6b21af882ecea46ececa2c25": "Larissa", "6b21af9379408359e37ce239": "Ana Fialho", "6b21af9977b18bb9dd73eba2": "Larissa", "6b21af9af358cb14e7bde7b4": "Ana Fialho", "6b21afad72e144b398233a8d": "Larissa", "6b21afaffe10eda3bef884f0": "Ana Fialho", "6b21afb22a33c8f6bb3ef580": "Larissa", "6b21afb65176623aebd7d583": "Ana Fialho", "6b21afd886dfac5ab4f884f2": "Larissa", "6b21afdbaf3e855c5c233a8b": "Ana Fialho", "6b21afdbb83e1e20290b6cad": "Larissa", "6b21afe45a51ed778283a6ce": "Ana Fialho", "6b21afff2ecea46ececa2c29": "Larissa", "6b21b0141024af7b7da05c79": "Ana Fialho", "6b21b01ac1dae722d4c7f7f7": "Larissa", "6b21b099937ec94d13ae1d34": "Ana Fialho", "6b21b1785c1593ce6137ce64": "Larissa", "6b21af371e36eb193c019645": "Ana Fialho", "6b21af3e722a9ad9f7c04756": "Larissa", "6b21af468f5b428cba1ba825": "Ana Fialho", "6b21af48a34bb096076b2695": "Larissa", "6b21af4b38c02e78c93a3e3d": "Ana Fialho", "6b21af5212f0eadb4e687eaf": "Larissa", "6b21af53a29ab528ab3e667d": "Ana Fialho", "6b21af5b2aec730c8b5c0969": "Larissa", "6b21af5dd8b0b72ba01ba81f": "Ana Fialho", "6b21af5ed6ba014aeebcddce": "Larissa", "6b21af606493dbebf1238c99": "Ana Fialho", "6b21af6491b441c0ff477387": "Larissa", "6b21af66bcfa7bcf795c0967": "Ana Fialho", "6b21af76d0009383a41ba81f": "Larissa", "6b21af773c150459c9a63bbb": "Ana Fialho", "6b21af799af48d218d83a6d0": "Larissa", "6b21af7c79408359e37ce237": "Ana Fialho", "6b21af7db60b524009b562a8": "Larissa"};
  // 2) CLAX Club até R$ 20 mi: alternados entre Ana e Larissa pela ordem de chegada
  const ACIMA20 = new Set(["R$ 20 a 50 mi", "Acima de R$ 50 mi"]);
  let n = 0;
  [...leads].sort((a, b) => (a.criado_em < b.criado_em ? -1 : 1)).forEach((l) => {
    if (MOVIDOS[l.id]) { l.ana_lari = MOVIDOS[l.id]; l.movido = true; }
    else if (l.experiencia === "CLAX Club" && !ACIMA20.has(l.faturamento)) { l.ana_lari = n++ % 2 === 0 ? "Ana Fialho" : "Larissa"; }
    else l.ana_lari = "";
  });
  leads.sort((a, b) => (a.criado_em < b.criado_em ? 1 : -1));
  return new Response(JSON.stringify({ leads, atualizado_em: new Date().toISOString() }), {
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
};

export const config = { path: "/api/leads" };
