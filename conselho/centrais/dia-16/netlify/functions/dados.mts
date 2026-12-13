import type { Config } from "@netlify/functions"
import { catalogo } from "../lib/catalogo.mts"

export default async () => {
  try {
    const { cat, v } = await catalogo()
    const js = "window.CAT=" + JSON.stringify(cat).replace(/</g, "\\u003c") + ";\nwindow.CATV=" + JSON.stringify(v) + ";\n"
    return new Response(js, { headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store" } })
  } catch (e) {
    return new Response("window.CAT=[];window.CATV='';console.error('lista indisponível');",
      { headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store" } })
  }
}
export const config: Config = { path: "/dados.js", method: ["GET"] }
