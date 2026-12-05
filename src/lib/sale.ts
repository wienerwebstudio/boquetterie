import type { Product, ProductSize } from "@/types";

/**
 * Sale prices ("statt 49,99 €"). A size is on sale while its compare-at price is above
 * its price and its last sale day (`saleEndsOn`) has not passed – after that the shop
 * shows the plain price again, without anyone having to remember it.
 */
export function onSale(size: Pick<ProductSize, "price" | "compareAtPrice" | "saleEndsOn">, today: string): boolean {
  if (!size.compareAtPrice || size.compareAtPrice <= size.price) return false;
  return !size.saleEndsOn || today <= size.saleEndsOn;
}

/** The size the card's price stands for (the cheapest) – when it is on sale. */
export function cardSale(p: Product, today: string): ProductSize | null {
  if (!p.sizes.length) return null;
  const cheapest = p.sizes.reduce((a, b) => (b.price < a.price ? b : a));
  return onSale(cheapest, today) ? cheapest : null;
}

export interface SaleSummary {
  products: Product[];
  /** Lowest sale price and the compare-at price of that size. */
  price: number;
  was: number;
  /** Earliest last sale day among them, if any has one. */
  endsOn: string | null;
  /** Category of the first sale product – where the homepage banner links to. */
  category: string;
}

/** Active, orderable products currently on sale – drives the homepage banner. */
export function saleSummary(products: Product[], today: string): SaleSummary | null {
  const list = products
    .filter((p) => p.active && !p.requestOnly && !p.pricePending && cardSale(p, today))
    .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
  if (!list.length) return null;
  const sizes = list.map((p) => cardSale(p, today)!);
  const best = sizes.reduce((a, b) => (b.price < a.price ? b : a));
  const ends = sizes.map((s) => s.saleEndsOn).filter((d): d is string => Boolean(d)).sort();
  return { products: list, price: best.price, was: best.compareAtPrice!, endsOn: ends[0] ?? null, category: list[0].category };
}
