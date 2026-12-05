import { triggerCron, type CronContext } from "../lib/cron-trigger.js";

/**
 * Netlify scheduled function: once a day, fetches Search Console data for the admin SEO module
 * (/admin/seo) by calling /api/cron/seo-sync on the published site. Read-only towards Google.
 * Does nothing useful until GSC_SERVICE_ACCOUNT_JSON + GSC_SITE_URL are set (the endpoint
 * answers "skipped"). Needs CRON_SECRET (Functions scope). See docs/SEO-DASHBOARD.md.
 */
export default async function handler(_req: Request, context: CronContext) {
  await triggerCron("/api/cron/seo-sync", context);
}

export const config = {
  // Daily at 06:41 UTC – Search Console's final data of the previous days is available by then.
  schedule: "41 6 * * *",
};
