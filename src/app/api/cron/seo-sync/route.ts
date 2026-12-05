import { NextResponse } from "next/server";
import { authorizeCron } from "@/lib/mail/cron";
import { runSeoSync } from "@/lib/seo/sync";

export const dynamic = "force-dynamic";

/**
 * GET|POST /api/cron/seo-sync  (Authorization: Bearer $CRON_SECRET)
 * Fetches Search Console data (read-only) into the SEO module: daily totals, the last days of
 * query×page and country×page, one backfill month, sitemap status (docs/SEO-DASHBOARD.md).
 * Without GSC_SERVICE_ACCOUNT_JSON + GSC_SITE_URL: `{ ok: true, skipped: "no-gsc" }`.
 */
async function run(req: Request) {
  const denied = authorizeCron(req);
  if (denied) return denied;
  const result = await runSeoSync();
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}

export const GET = run;
export const POST = run;
