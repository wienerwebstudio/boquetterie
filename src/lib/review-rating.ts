import type { Review } from "@/types";

/**
 * Average of the real, verified reviews of a product – the score the product page shows above its
 * reviews and the only source of `aggregateRating` in the Product JSON-LD. Demo and unverified
 * reviews never count. `null` when there is none (then neither a score nor markup is shown).
 */
export function productRatingSummary(reviews: Review[]): { value: number; count: number } | null {
  const real = reviews.filter((r) => !r.demo && r.verified);
  if (!real.length) return null;
  const mean = real.reduce((sum, r) => sum + r.rating, 0) / real.length;
  return { value: Math.round(mean * 10) / 10, count: real.length };
}
