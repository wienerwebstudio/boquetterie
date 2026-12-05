import type { Product, SizeId } from "@/types";

/**
 * Size variants have their own URL: `/produkt/<slug>?groesse=<size id>` preselects that size
 * (image, price, availability) – Google needs this for variant markup and Merchant feed links.
 * Same parameter name as the size filter of the shop listings (src/lib/shop-filters.ts).
 * The canonical URL stays without the parameter.
 */
export const PRODUCT_SIZE_PARAM = "groesse";

/** The size a URL query (`?groesse=xl`) asks for, when this product has it; otherwise `null`. */
export function sizeFromSearch(product: Pick<Product, "sizes">, search: string): SizeId | null {
  const wanted = new URLSearchParams(search).get(PRODUCT_SIZE_PARAM)?.trim().toLowerCase();
  if (!wanted) return null;
  return product.sizes.find((s) => s.id === wanted)?.id ?? null;
}
