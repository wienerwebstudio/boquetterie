"use client";
import { ArrowRight, CheckCircle2, Send } from "lucide-react";
import type { Product } from "@/types";
import Link from "@/components/ui/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { routes } from "@/lib/urls";
import { SMALL_BUSINESS } from "@/lib/vat";
import { useI18n } from "@/i18n/client";

/**
 * Replaces the configurator for bouquets "auf Bestellung" (`product.requestOnly`): exactly the
 * pictured bouquet at one price, no cart. "Anfrage senden" opens the request form with the bouquet
 * preselected; the team answers with an offer and a payment link. The order API refuses the product.
 */
export function RequestOnlyPanel({ product }: { product: Product }) {
  const { m, price } = useI18n();
  const t = m.product.requestOnly;
  const steps = [t.step1, t.step2, t.step3, t.step4];
  return (
    <div className="flex flex-col gap-7" data-testid="request-only-panel">
      <header>
        <div className="mb-3 flex items-center gap-3">
          <Badge tone="sand">{t.badge}</Badge>
          <p className="eyebrow">{product.tagline}</p>
        </div>
        <h1 className="display-2 text-ink">{product.name}</h1>
        <p className="mt-3 text-[15px] tabular-nums text-ink">
          <span className="font-semibold">{price(product.sizes[0]?.price ?? product.basePrice)}</span>
          <span className="ml-1.5 text-[12px] text-ink-muted">{m.cart.vat[SMALL_BUSINESS ? "smallBusiness" : "standard"].short}</span>
        </p>
        <p className="mt-4 text-[15px] leading-relaxed text-ink-muted">{product.shortDescription}</p>
        <p className="mt-3 flex items-start gap-2 text-[14.5px] leading-relaxed text-ink">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-forest" aria-hidden />{t.exact}
        </p>
      </header>

      <div className="rounded-md border border-line bg-ivory-100 p-5 sm:p-6">
        <p className="text-[15px] font-semibold text-ink">{t.howTitle}</p>
        <ol className="mt-3 space-y-2.5 text-[14px] leading-relaxed text-ink-muted">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-3"><span className="font-serif text-lg leading-none text-forest">{i + 1}.</span><span>{s}</span></li>
          ))}
        </ol>
        <Button href={`${routes.customRequest}?produkt=${encodeURIComponent(product.slug)}`} size="lg" className="mt-5 w-full" icon={<Send className="size-4" aria-hidden />} data-testid="request-only-cta">
          {t.cta}
        </Button>
        <p className="mt-2 text-center text-[12.5px] text-ink-muted">{t.ctaNote}</p>
      </div>

      <div className="border-t border-line pt-5">
        <p className="text-[14px] font-semibold text-ink">{t.instantTitle}</p>
        <p className="mt-1 text-[14px] leading-relaxed text-ink-muted">{t.instantText}</p>
        <Link href={routes.shop} className="mt-2 inline-flex items-center gap-1.5 text-[14px] font-semibold text-forest underline-offset-4 hover:underline">
          {t.instantCta} <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
