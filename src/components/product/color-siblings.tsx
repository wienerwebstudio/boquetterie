import Image from "next/image";
import Link from "@/components/ui/link";
import type { Product } from "@/types";
import { primaryImage } from "@/lib/catalog";
import { routes } from "@/lib/urls";
import { getI18n } from "@/i18n/server";

/**
 * "In anderen Farben": the other products of the same line (colorSiblings in
 * src/lib/internal-links.ts, e.g. Trauerbukett Rot → Rosa, Pastell …) as small image tiles.
 * Renders nothing when the product has no line.
 */
export async function ColorSiblings({ products }: { products: Product[] }) {
  if (!products.length) return null;
  const { m } = await getI18n();
  return (
    <nav aria-labelledby="color-siblings" className="mt-10 border-t border-line pt-8 sm:mt-12" data-testid="color-siblings">
      <h2 id="color-siblings" className="eyebrow">{m.product.links.colors}</h2>
      <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6 sm:gap-4">
        {products.map((p) => {
          const img = primaryImage(p);
          return (
            <li key={p.slug}>
              <Link href={routes.product(p.slug)} className="group block">
                <span className="relative block aspect-square overflow-hidden rounded-md bg-ivory-200">
                  {img && <Image src={img.src} alt="" fill sizes="(min-width: 640px) 12vw, 30vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" />}
                </span>
                <span className="mt-2 block text-[13px] leading-snug text-ink transition-colors group-hover:text-forest">{p.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
