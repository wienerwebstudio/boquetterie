import { STAGE_ASPECT, type BouquetLayer } from "@/lib/bouquet-layout";
import { cn } from "@/lib/format";

/**
 * The bouquet as stacked cut-outs (paper behind, stems, paper in front) – the layers of
 * `layoutBouquet`. The caller sets the width (the height follows from the stage's aspect ratio).
 * One labelled image for assistive tech; the layers themselves are decorative. An empty `alt` hides
 * the whole picture from assistive tech (teaser: the text beside it says everything).
 */
export function BouquetPreview({ layers, alt, className }: { layers: BouquetLayer[]; alt: string; className?: string }) {
  return (
    <div {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })} data-testid="bouquet-preview" className={cn("relative", className)} style={{ aspectRatio: `1 / ${STAGE_ASPECT}` }}>
      {layers.map((l) => (
        // eslint-disable-next-line @next/next/no-img-element -- small transparent layers, positioned and rotated by hand
        <img
          key={l.key}
          src={l.image}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          data-layer={l.kind}
          className={cn("pointer-events-none absolute max-w-none select-none", l.kind === "stem" && "animate-fade-in")}
          style={{
            left: `${l.x * 100}%`, top: `${(l.y / STAGE_ASPECT) * 100}%`, width: `${l.w * 100}%`, height: `${(l.h / STAGE_ASPECT) * 100}%`,
            transformOrigin: "50% 100%", transform: l.angle ? `rotate(${l.angle}deg)` : undefined,
          }}
        />
      ))}
    </div>
  );
}
