import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getConfigurator } from "@/lib/content";
import { activeFlowers, activePapers, configuratorLive } from "@/lib/configurator";
import { layoutBouquet } from "@/lib/bouquet-layout";
import { routes } from "@/lib/urls";
import { getI18n } from "@/i18n/server";
import { BouquetPreview } from "./bouquet-preview";

/** An example bouquet for the picture – only flowers that are currently selectable are drawn. */
const EXAMPLE: Record<string, number> = {
  "rose-pink": 6, "rose-cremeweiss": 4, "nelke-rosa-creme": 3, "eukalyptus": 4, "schleierkraut-weiss": 3,
};

/**
 * Entry to "Strauß selbst binden" (home page, shop overview). Renders nothing until the
 * configurator is live (switch on + all prices set), so it can never link to a 404.
 */
export async function ConfiguratorTeaser({ compact = false }: { compact?: boolean }) {
  const config = await getConfigurator();
  if (!configuratorLive(config)) return null;
  const { m } = await getI18n();
  const t = m.configurator.teaser;
  // A soft pink wrapping when it is offered, else the first paper.
  const paper = activePapers(config).find((p) => p.id === "rosa") ?? activePapers(config)[0];
  const selectable = new Set(activeFlowers(config).map((f) => f.id));
  const stems = Object.fromEntries(Object.entries(EXAMPLE).filter(([id]) => selectable.has(id)));
  const picture = paper ? layoutBouquet(config, { paperId: paper.id, stems }) : null;

  return (
    <section aria-labelledby="configurator-teaser-title" className={compact ? "container-x pb-10 sm:pb-14" : "bg-sage"} data-testid="configurator-teaser">
      <div className={compact ? "rounded-lg bg-sage px-5 py-6 sm:px-8" : "container-x py-10 sm:py-12"}>
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-10">
          {picture && <BouquetPreview picture={picture} alt="" className={compact ? "w-[140px] shrink-0 rounded-xl" : "w-[190px] shrink-0 rounded-2xl shadow-soft sm:w-[230px]"} />}
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <p className="eyebrow mb-3">{t.eyebrow}</p>
            <h2 id="configurator-teaser-title" className="display-3 text-balance text-ink">{t.title}</h2>
            <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-ink-muted sm:mx-0">{t.text}</p>
            <Button href={routes.configurator} size="lg" className="mt-5" iconRight={<ArrowRight className="size-4" aria-hidden />}>{t.cta}</Button>
          </div>
        </div>
      </div>
    </section>
  );
}
