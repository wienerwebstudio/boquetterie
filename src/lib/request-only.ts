import type { Product } from "@/types";

/**
 * Bouquets "auf Bestellung" (partner bouquets, e.g. L'Art): exactly the pictured bouquet, one
 * price, no cart – the customer sends a request (/anfrage?produkt=…), the team checks availability
 * with the partner and sends an offer with a payment link (admin → Anfragen → „Angebot erstellen“).
 * They have their own category and also show up in "Alle Blumen" and every matching collection
 * (Rosen, Pastell, Bunt …), always after the bouquets that can be ordered right away (`listGroup`
 * in catalog.ts), badge "Auf Anfrage". Never among bestsellers, recommendations or in the gift finder.
 */
export const REQUEST_ONLY_CATEGORY = "auf-bestellung";

export const isRequestOnly = (p: Pick<Product, "requestOnly">) => p.requestOnly === true;
