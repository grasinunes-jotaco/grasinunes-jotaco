import type { Config } from "@netlify/functions"
import { catalogo } from "../lib/catalogo.mts"

export default async () => {
  try {
    const { v } = await catalogo()
    return Response.json({ v }, { headers: { "cache-control": "no-store", "netlify-cdn-cache-control": "public, s-maxage=10" } })
  } catch { return Response.json({ v: "" }, { status: 503 }) }
}
export const config: Config = { path: "/versao.json", method: ["GET"] }
