import type { Product } from "@/types";

/**
 * Bouquets "auf Bestellung" (partner bouquets, e.g. L'Art): exactly the pictured bouquet, one
 * price, no cart – the customer sends a request (/anfrage?produkt=…), the team checks availability
 * with the partner and sends an offer with a payment link (admin → Anfragen → „Angebot erstellen“).
 * They live in their own category and in "Alle Blumen" (after the bouquets that can be ordered
 * right away, badge "Auf Anfrage"), never in rule categories, bestsellers or the gift finder.
 */
export const REQUEST_ONLY_CATEGORY = "auf-bestellung";

export const isRequestOnly = (p: Pick<Product, "requestOnly">) => p.requestOnly === true;
