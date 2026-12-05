"use client";
import { useSyncExternalStore } from "react";
import type { Product, SizeId } from "@/types";
import { sizeFromSearch } from "@/lib/product-variant";

const noop = () => () => {};

/**
 * The size a variant URL (`/produkt/x?groesse=xl`) preselects – `null` on the server and while
 * hydrating, so the static page renders the default size first. Read from `window.location`
 * instead of useSearchParams: the product page is static and would otherwise need a Suspense boundary.
 */
export function useSizeFromUrl(product: Pick<Product, "sizes">): SizeId | null {
  return useSyncExternalStore(noop, () => sizeFromSearch(product, window.location.search), () => null);
}
