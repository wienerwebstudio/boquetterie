import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/rate-limit";
import { paperImage } from "@/lib/bouquet-paper";

export const dynamic = "force-dynamic";

/**
 * GET /api/configurator/paper/c59a6b/back | front
 * The wrapping paper in a colour that has no pre-rendered file (a colour added in the admin).
 * The colours of the repository are static files – see `paperImageUrl`.
 */
export async function GET(req: Request, ctx: { params: Promise<{ hex: string; layer: string }> }) {
  const limited = enforceRateLimit(req, { scope: "configurator-paper", limit: 120, windowMs: 60 * 1000 });
  if (limited) return limited;
  const { hex, layer } = await ctx.params;
  if (!/^[0-9a-f]{6}$/.test(hex) || (layer !== "back" && layer !== "front")) return NextResponse.json({ ok: false }, { status: 404 });
  try {
    const webp = await paperImage(layer, `#${hex}`, { origin: new URL(req.url).origin });
    // The picture of a colour never changes: cache it for good.
    return new NextResponse(new Uint8Array(webp), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" } });
  } catch (err) {
    console.error("[configurator] paper failed", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
