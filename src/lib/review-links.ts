import type { SiteSettings } from "@/types";
import { classifyOutboundLink, type ReviewPlatform } from "@/components/analytics/event-props";

/**
 * Links to Blumora's profiles on review platforms (settings `reviewLinks`, set in the admin
 * under Einstellungen → Bewertungsplattformen). Shown after a customer sent their own review
 * and in the review request mail – to every customer, whatever their rating (no review
 * gating, no incentives). Empty or not a link to that platform = hidden.
 * Pure and client-safe.
 */
export interface ReviewLink { platform: ReviewPlatform; label: string; href: string }

const LABELS: Record<ReviewPlatform, string> = { google: "Google", trustpilot: "Trustpilot" };

export function reviewLinks(settings: Pick<SiteSettings, "reviewLinks">): ReviewLink[] {
  const out: ReviewLink[] = [];
  for (const platform of ["google", "trustpilot"] as const) {
    const href = settings.reviewLinks?.[platform]?.trim() ?? "";
    if (!/^https:\/\/[^\s<>"']+$/i.test(href)) continue;
    // Only a link that really points at that platform (also keeps the review_clicked tracking right).
    const kind = classifyOutboundLink(href);
    if (kind?.kind !== "review" || kind.platform !== platform) continue;
    out.push({ platform, label: LABELS[platform], href });
  }
  return out;
}
