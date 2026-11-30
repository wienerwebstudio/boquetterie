import type { Product } from "@/types";

/**
 * Bouquets "auf Bestellung" (partner bouquets, e.g. L'Art): exactly the pictured bouquet, one
 * price, no cart – the customer sends a request (/anfrage?produkt=…), the team checks availability
 * with the partner and sends an offer with a payment link (admin → Anfragen → „Angebot erstellen“).
 * They live in their own category and never show up in the normal shop lists.
 */
export const REQUEST_ONLY_CATEGORY = "auf-bestellung";

export const isRequestOnly = (p: Pick<Product, "requestOnly">) => p.requestOnly === true;
