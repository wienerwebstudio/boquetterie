import { NextResponse } from "next/server";
import { getConfigurator } from "@/lib/cms";
import { enforceRateLimit } from "@/lib/rate-limit";
import { parseBouquetCode } from "@/lib/configurator";
import { layoutBouquet } from "@/lib/bouquet-layout";
import { renderBouquet } from "@/lib/bouquet-render";

export const dynamic = "force-dynamic";

const MAX_CACHED = 40;
const rendered = new Map<string, Promise<Buffer>>();

/**
 * GET /api/configurator/preview/kraft_eukalyptus.2_rose-dunkelrot.3[~0101…]
 * The picture of a self-bound bouquet as JPEG – the image of its cart line, order line and mails.
 * Deterministic: the same code always gives the same picture. Inactive flowers still render
 * (an order keeps its picture when a flower is switched off later); unknown ids are a 404.
 */
export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const limited = enforceRateLimit(req, { scope: "configurator-preview", limit: 120, windowMs: 60 * 1000 });
  if (limited) return limited;
  const { code } = await ctx.params;
  const sel = parseBouquetCode(code.replace(/\.jpg$/, ""));
  if (!sel) return NextResponse.json({ ok: false }, { status: 404 });
  const config = await getConfigurator();
  if (!config.papers.some((p) => p.id === sel.paperId) || Object.keys(sel.stems).some((id) => !config.flowers.some((f) => f.id === id))) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  try {
    const picture = layoutBouquet(config, sel);
    // The same picture is asked for by drawer, cart, checkout and mails: render it once per server instance.
    const key = JSON.stringify(picture);
    let rendering = rendered.get(key);
    if (!rendering) {
      rendering = renderBouquet(picture, { origin: new URL(req.url).origin });
      rendered.set(key, rendering);
      rendering.catch(() => rendered.delete(key));
      if (rendered.size > MAX_CACHED) rendered.delete(rendered.keys().next().value as string);
    }
    const jpeg = await rendering;
    return new NextResponse(new Uint8Array(jpeg), {
      headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400, s-maxage=604800" },
    });
  } catch (err) {
    console.error("[configurator] preview failed", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
