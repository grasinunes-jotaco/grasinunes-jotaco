// Roda depois de cada publicação: remove do painel as respostas de teste.
import { getStore, connectLambda } from "@netlify/blobs";

const TESTES = [
  "6b2163bf123f617b48e56f21",
  "6b216db381b4050180f37037",
  "6b216fa63e2a46c3b27ab00d",
  "6b21743be554580ecde08e97",
  "6b217b81980f5a0b8355c049", // Leandro Nunes (teste)
  "6b21b0e3249c251039477385", // Xpto (teste)
  "6b228cafa66a5780a9c43d6b", // J (teste)
];

export const handler = async (event) => {
  connectLambda(event);
  const store = getStore("trinca-leads");
  const { blobs } = await store.list();
  const apagar = blobs.filter((b) => TESTES.some((id) => b.key.endsWith("_" + id)));
  await Promise.all(apagar.map((b) => store.delete(b.key)));
  console.log("Testes apagados:", apagar.map((b) => b.key));
  return { statusCode: 200 };
};
