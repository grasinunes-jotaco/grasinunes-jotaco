// Entrega as respostas ao painel.
import { getStore } from "@netlify/blobs";

export default async (req) => {
  const store = getStore({ name: "trinca-leads", consistency: "strong" });
  const { blobs } = await store.list();
  // Cadastros repetidos (fica só o mais recente / correto): Gustavo, Ueslei, Pedro Pasetto
  const DUPLICADOS = new Set(["6b21af3a8ed610cdad233a8b", "6b21af23447777d5f83e6679", "6b21afab7ddbafea6cd49d36"]);
  // Prováveis testes (escondidos, não apagados): Henrique Nascimento, Rafael Sassanovicz, Ana Fialho, "Teste"
  const OCULTOS = new Set(["6b21afcda08ea286743f71e3", "6b21af2f92f1a0d1b9de93ed", "6b21af1c9ba78ad4b38a337f", "6b21af0f0fe1af4c4637ce66"]);
  const TESTES = new Set(["6b2163bf123f617b48e56f21", "6b216db381b4050180f37037", "6b216fa63e2a46c3b27ab00d", "6b21743be554580ecde08e97", "6b217b81980f5a0b8355c049", "6b21b0e3249c251039477385", "6b228cafa66a5780a9c43d6b"]);
  const leads = (await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })))).filter((l) => l && !TESTES.has(l.id) && !DUPLICADOS.has(l.id) && !OCULTOS.has(l.id));
  // Junta o status de atendimento de cada contato
  const st = getStore({ name: "trinca-status", consistency: "strong" });
  const { blobs: sb } = await st.list();
  const status = Object.fromEntries(await Promise.all(sb.map(async (b) => [b.key, await st.get(b.key, { type: "json" })])));
  leads.forEach((l) => { const x = status[l.id]; l.status = x?.status || "Novo"; l.status_em = x?.atualizado_em || ""; l.status_por = x?.por || ""; l.status_motivo = x?.motivo || ""; });
  // Ana Fialho e Larissa: contatos diferentes para cada uma.
  // 1) 60 contatos de "Quero conhecer todas" até R$ 10 mi tirados da Kathleen (30 para cada)
  const MOVIDOS = {"6b21af1405a7e97e45d49d3a": "Ana Fialho", "6b21af248266d0f87683a6ce": "Larissa", "6b21af293865447fe1d49d34": "Ana Fialho", "6b21af3c651a65e333bde7b4": "Larissa", "6b21af3ec23ababcab3ea4d2": "Ana Fialho", "6b21af3fb4a24915661a4fac": "Larissa", "6b21af46e7077c2c1e612e9c": "Ana Fialho", "6b21af4ccecc08f7f38229d9": "Larissa", "6b21af4d6c08aaa23dbde7b2": "Ana Fialho", "6b21af500ac7a33f9ad7d575": "Larissa", "6b21af53f9ccc3d2ce0b6caf": "Ana Fialho", "6b21af5fa60db7a9dfbde7b4": "Larissa", "6b21af5f85015acac67ce239": "Ana Fialho", "6b21af60eb46639053d7d575": "Larissa", "6b21af658a9fbbe9068f9bdd": "Ana Fialho", "6b21af67a08ea286743f71df": "Larissa", "6b21af68b9ed38f74c612e9e": "Ana Fialho", "6b21af6f8f2f4a42b0bde7b4": "Larissa", "6b21af711aeb566df9de93ed": "Ana Fialho", "6b21af725c583f2555477387": "Larissa", "6b21af775c00fb06ae1a4fa8": "Ana Fialho", "6b21af796e68bafa71967549": "Larissa", "6b21af7b2554c2f656233a93": "Ana Fialho", "6b21af81207833c49dae11c7": "Larissa", "6b21af837609da205592aa4e": "Ana Fialho", "6b21af882ecea46ececa2c25": "Larissa", "6b21af9379408359e37ce239": "Ana Fialho", "6b21af9977b18bb9dd73eba2": "Larissa", "6b21af9af358cb14e7bde7b4": "Ana Fialho", "6b21afad72e144b398233a8d": "Larissa", "6b21afaffe10eda3bef884f0": "Ana Fialho", "6b21afb22a33c8f6bb3ef580": "Larissa", "6b21afb65176623aebd7d583": "Ana Fialho", "6b21afd886dfac5ab4f884f2": "Larissa", "6b21afdbaf3e855c5c233a8b": "Ana Fialho", "6b21afdbb83e1e20290b6cad": "Larissa", "6b21afe45a51ed778283a6ce": "Ana Fialho", "6b21afff2ecea46ececa2c29": "Larissa", "6b21b0141024af7b7da05c79": "Ana Fialho", "6b21b01ac1dae722d4c7f7f7": "Larissa", "6b21b099937ec94d13ae1d34": "Ana Fialho", "6b21b1785c1593ce6137ce64": "Larissa", "6b21af371e36eb193c019645": "Ana Fialho", "6b21af3e722a9ad9f7c04756": "Larissa", "6b21af468f5b428cba1ba825": "Ana Fialho", "6b21af48a34bb096076b2695": "Larissa", "6b21af4b38c02e78c93a3e3d": "Ana Fialho", "6b21af5212f0eadb4e687eaf": "Larissa", "6b21af53a29ab528ab3e667d": "Ana Fialho", "6b21af5b2aec730c8b5c0969": "Larissa", "6b21af5dd8b0b72ba01ba81f": "Ana Fialho", "6b21af5ed6ba014aeebcddce": "Larissa", "6b21af606493dbebf1238c99": "Ana Fialho", "6b21af6491b441c0ff477387": "Larissa", "6b21af66bcfa7bcf795c0967": "Ana Fialho", "6b21af76d0009383a41ba81f": "Larissa", "6b21af773c150459c9a63bbb": "Ana Fialho", "6b21af799af48d218d83a6d0": "Larissa", "6b21af7c79408359e37ce237": "Ana Fialho", "6b21af7db60b524009b562a8": "Larissa"};
  // 2) CLAX Club até R$ 20 mi: divisão fixa entre Ana e Larissa; os novos alternam pela ordem de chegada.
  //    CLAX até R$ 10 mi sai da Kathleen (fica só com Ana ou Larissa).
  const CLAX_FIXO = {"6b21d0e6eb5610c7cef884f2": "Ana Fialho", "6b21be83cc227dd360a63bbb": "Larissa", "6b21b06a99586c501c019647": "Ana Fialho", "6b21affdf27c6222cf6d03d3": "Larissa", "6b21afd69cca3211d673eb9e": "Ana Fialho", "6b21afccb1c1b1718427259d": "Larissa", "6b21afb812c25dfdd683a6ce": "Ana Fialho", "6b21afb0ffcd7ec00bae1d36": "Larissa", "6b21afa36ab376016a6b2699": "Ana Fialho", "6b21afa2020f51e361a63bb7": "Larissa", "6b21af9a6246074009bcddce": "Ana Fialho", "6b21af94ae06942d26ca2c2b": "Larissa", "6b21af903e3189f8e08befc8": "Ana Fialho", "6b21af89dcda28963289430a": "Larissa", "6b21af838d8ac1cc6d1a4fa8": "Ana Fialho", "6b21af839affcb9c503ea4d2": "Larissa", "6b21af822c87f89f875c0967": "Ana Fialho", "6b21af74452475edcf6803be": "Larissa", "6b21af70a393fa1445ae11c9": "Ana Fialho", "6b21af6e4629191db96d03d7": "Larissa", "6b21af69b19027efdf6b2693": "Ana Fialho", "6b21af67eebaea51792725a1": "Larissa", "6b21af596bec0cf4b89202a7": "Ana Fialho", "6b21af58a6a02ee489a05c79": "Larissa", "6b21af586d124700d79202a5": "Ana Fialho", "6b21af53b360b676f7a63bbb": "Larissa", "6b21af4e893e6c3a9aca2c2b": "Ana Fialho", "6b21af4d07b703e8f0f884f2": "Larissa", "6b21af4ade05833846c7f7f5": "Ana Fialho", "6b21af41a29ab528ab3e667b": "Larissa", "6b21af3a989c81c2823ef584": "Ana Fialho"};
  const ATE10 = new Set(["Até R$ 1 mi", "R$ 1 a 5 mi", "R$ 5 a 10 mi"]);
  const ACIMA20 = new Set(["R$ 20 a 50 mi", "Acima de R$ 50 mi"]);
  let n = 1;
  [...leads].sort((a, b) => (a.criado_em < b.criado_em ? -1 : 1)).forEach((l) => {
    if (MOVIDOS[l.id]) { l.ana_lari = MOVIDOS[l.id]; l.movido = true; }
    else if (l.experiencia === "CLAX Club" && !ACIMA20.has(l.faturamento)) {
      l.ana_lari = CLAX_FIXO[l.id] || (n++ % 2 === 0 ? "Ana Fialho" : "Larissa");
      if (ATE10.has(l.faturamento)) l.movido = true;
    }
    else l.ana_lari = "";
  });
  // Acima de R$ 10 mi: Grasi e Emily com contatos separados.
  // Emily ficou com todos que já tinham sido atendidos; o restante foi dividido (quem pediu "chamar agora" primeiro).
  const GRASI_EMILY = {"6b21af65333573f282400ac8": "Emily", "6b21af82f0c7e0cf862fcda0": "Emily", "6b21af896251972b7137ce6c": "Emily", "6b21af8c0a7474b0ba612ea0": "Emily", "6b21af8f5329e4c9313ea4d4": "Emily", "6b21afa0f1f4de8bc18a3379": "Emily", "6b21afbef0301e450a0b6cb1": "Emily", "6b21afcd49f0860d47a63bb7": "Emily", "6b21b0154388c04a8f2fcd9e": "Emily", "6b21b2add54808d0d91ba81f": "Emily", "6b21b57fbe9a70f655233a8f": "Emily", "6b21af3800b0f738d1d7d575": "Grasi", "6b21af3ad2e8439927ece04d": "Emily", "6b21af3a91b441c0ff477385": "Grasi", "6b21af556ab376016a6b2695": "Emily", "6b21af555153c1514937ce62": "Grasi", "6b21af62476b7ddaacc04756": "Emily", "6b21af63476b7ddaacc04758": "Grasi", "6b21af639b1e6abd0fe08e95": "Emily", "6b21af6d4629191db96d03d5": "Grasi", "6b21af6f5cc5979618ca2c27": "Emily", "6b21af70a393fa1445ae11c9": "Grasi", "6b21af72176b6178db6803c0": "Emily", "6b21af8071e6207beca8da3b": "Grasi", "6b21af409c8b12bb4e27259d": "Emily", "6b21af565c1970fda35c0967": "Grasi", "6b21af596bec0cf4b89202a7": "Emily", "6b21af64cc6b698718687eaf": "Grasi", "6b21af64bd383daed192aa50": "Emily", "6b21af66d9331d141a3ea4d4": "Grasi", "6b21af68f0301e450a0b6cad": "Emily", "6b21af6870a0e3875a9202a5": "Grasi", "6b21af6d0ac7a33f9ad7d579": "Emily", "6b21af7311eb628a73612ea0": "Grasi", "6b21af79f6ae0acaf7238c99": "Emily", "6b21af7c7e051789e555a1d6": "Grasi", "6b21af7f65c529659dd7d575": "Emily", "6b21af83eab20306928229d9": "Grasi", "6b21af88326856d1dd6b2693": "Emily", "6b21af88a8b25277e6019643": "Grasi", "6b21af8bef54575d1dc04752": "Emily", "6b21af903e3189f8e08befc8": "Grasi", "6b21af90aa1dd4fbb227259f": "Emily", "6b21af93b48a146a843a3e3f": "Grasi", "6b21af9bdc7f6d749fde93ed": "Emily", "6b21afa2020f51e361a63bb7": "Grasi", "6b21afa3b24f7b0f07a63bb9": "Emily", "6b21afa352194eb0698229e1": "Grasi", "6b21afb111df3e9f0da9e3d6": "Emily", "6b21afbf973d9a874dff3f05": "Grasi", "6b21afc6a87d91fe2b477385": "Emily", "6b21afd5f20eb30b1f6803bc": "Grasi", "6b21afecffcd7ec00bae1d3a": "Emily", "6b21afee41c041fe29477387": "Grasi", "6b21aff5de59913bdaa63bb9": "Emily", "6b21aff6604929cb6cd7d575": "Grasi", "6b21b01be44446e6e8ff3f05": "Emily", "6b21b05285d74d3a1dd49d34": "Grasi", "6b21b0a5084c049977612ea2": "Emily", "6b21b0e3249c251039477385": "Grasi"};
  const ACIMA10 = new Set(["R$ 10 a 20 mi", "R$ 20 a 50 mi", "Acima de R$ 50 mi"]);
  let g = 0;
  [...leads].sort((a, b) => (a.criado_em < b.criado_em ? -1 : 1)).forEach((l) => {
    if (!ACIMA10.has(l.faturamento)) return;
    l.grasi_emily = GRASI_EMILY[l.id] || (g++ % 2 === 0 ? "Grasi" : "Emily");
  });
  // Trocas pedidas uma a uma (vale por cima das regras acima)
  const TROCAS = { "6b21af8071e6207beca8da3b": "Ana Fialho", "6b21af565c1970fda35c0967": "Ana Fialho",
    "6b21afa2020f51e361a63bb7": "Larissa", "6b21af903e3189f8e08befc8": "Larissa", "6b21af70a393fa1445ae11c9": "Larissa" }; // CLAX da Grasi (Wagner, Adrieni, Valeria) -> Larissa; // Henrique (Arboreal) e Luiza Miotto (Engenharia mental) -> Ana
  leads.forEach((l) => { const t = TROCAS[l.id]; if (!t) return; delete l.grasi_emily; l.ana_lari = t; l.movido = true; });
  // Trocas entre Grasi e Emily: CLAX acima de R$ 20 mi da Grasi -> Emily (Maria Emília, Luís Carvalho, Paullo Rycardo, Rodolfo Figueiredo)
  const TROCAS_GE = { "6b21afee41c041fe29477387": "Emily", "6b21af93b48a146a843a3e3f": "Emily", "6b21af7311eb628a73612ea0": "Emily", "6b21af64cc6b698718687eaf": "Emily",
    "6b21af66d9331d141a3ea4d4": "Emily", "6b21af3800b0f738d1d7d575": "Emily" }; // + não atendidos pela Grasi: Edislaine, Juliana Xavier Chagas
  leads.forEach((l) => { if (TROCAS_GE[l.id] && l.grasi_emily) l.grasi_emily = TROCAS_GE[l.id]; });
  // Nenhum contato em duas páginas de vendedor:
  // CLAX até R$ 20 mi fica só com Ana ou Larissa, exceto quem já estava sendo atendido pela Emily/Grasi (lista abaixo).
  const FICA_GRASI_EMILY = new Set(["6b21af596bec0cf4b89202a7"]); // Thiago Duarte -> Emily
  leads.forEach((l) => {
    if (!(l.grasi_emily && l.ana_lari)) return;
    if (FICA_GRASI_EMILY.has(l.id)) { l.ana_lari = ""; l.movido = false; }
    else { delete l.grasi_emily; l.movido = true; }
  });
  // Mudanças de vendedora pedidas uma a uma (valem por cima de tudo)
  const PARA = {
    "6b21afcf7d8d5cc17cbde7b6": "Emily", // Kimberlím (Fort Liberty Club): Kathleen -> Emily
    "6b21afaa1c9c54176b612e9c": "Emily", // Tatiana Quevedo (WOW! Têxtil): Kathleen -> Emily
    "6b21af97be416ef416ca2c25": "Emily", // Ueslei Rocha de Brito (Sevilha): Kathleen -> Emily
    "6b21af76cf6a3bf8a8a9e3d8": "Emily", // Lussandra Pratti (Dsm): Kathleen -> Emily
    // Mesma empresa com uma vendedora só
    "6b21afa328bc50b0e3f35711": "Larissa", // Laysa Damasceno (Évola)
    "6b21af5a352d7f1a6627259f": "Larissa", // Sabrina (Pizza Gui Up)
    "6b21af8cf9ccc3d2ce0b6cb1": "Ana Fialho", // Arthur Costa Ramos (Arbon)
    "6b21af428ea4acc672a63bb9": "Ana Fialho", // Enzo Guimarães Felipe (Arbon)
  };
  leads.forEach((l) => {
    const v = PARA[l.id]; if (!v) return;
    l.movido = true;
    if (v === "Grasi" || v === "Emily") { l.grasi_emily = v; l.ana_lari = ""; }
    else if (v === "Ana Fialho" || v === "Larissa") { delete l.grasi_emily; l.ana_lari = v; }
    else if (v === "Kathleen") { delete l.grasi_emily; l.ana_lari = ""; l.movido = false; }
  });
  leads.sort((a, b) => (a.criado_em < b.criado_em ? 1 : -1));
  return new Response(JSON.stringify({ leads, atualizado_em: new Date().toISOString() }), {
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
};

export const config = { path: "/api/leads" };
