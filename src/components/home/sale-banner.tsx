import Image from "next/image";
import Link from "@/components/ui/link";
import { ArrowRight } from "lucide-react";
import type { SaleSummary } from "@/lib/sale";
import { primaryImage } from "@/lib/catalog";
import { routes } from "@/lib/urls";
import { formatDayMonthIn } from "@/i18n/format";
import { getI18n } from "@/i18n/server";

/**
 * Homepage band right under the header while products are on sale. Prices, the last
 * day and the link all come from the sale products, so it disappears on its own.
 */
export async function SaleBanner({ sale }: { sale: SaleSummary | null }) {
  if (!sale) return null;
  const { m, fmt, price, locale } = await getI18n();
  const t = m.home.sale;
  const thumbs = sale.products.slice(0, 3);
  return (
    <section aria-labelledby="sale-banner-title" className="border-b border-line bg-rose-100/70">
      <div className="container-x">
        <Link
          href={routes.category(sale.category)}
          className="group flex items-center gap-4 py-3.5 sm:gap-6 sm:py-4"
        >
          <span className="flex shrink-0 -space-x-3" aria-hidden>
            {thumbs.map((p) => {
              const img = primaryImage(p);
              return (
                <span key={p.id} className="relative size-12 overflow-hidden rounded-full border-2 border-ivory bg-ivory-200 sm:size-14">
                  <Image src={img.src} alt="" fill sizes="56px" className="object-cover" />
                </span>
              );
            })}
          </span>
          <span className="min-w-0 flex-1">
            <span className="eyebrow block text-burgundy">{t.eyebrow}</span>
            <span id="sale-banner-title" className="mt-0.5 block font-serif text-[17px] leading-snug text-ink sm:text-[22px]">
              {fmt(t.text, { price: price(sale.price), was: price(sale.was) })}
            </span>
            {sale.endsOn && <span className="mt-0.5 block text-[12.5px] text-ink-muted">{fmt(t.until, { date: formatDayMonthIn(locale, sale.endsOn) })}</span>}
          </span>
          <span className="hidden shrink-0 items-center gap-1.5 text-[13px] font-semibold text-forest sm:inline-flex">
            {t.link}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
          <ArrowRight className="size-5 shrink-0 text-forest sm:hidden" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
