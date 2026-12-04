import { paperImageUrl, STAGE_ASPECT, type BouquetItem, type BouquetPicture } from "@/lib/bouquet-layout";
import { cn } from "@/lib/format";

/**
 * The bouquet as layers: the wrapping, dark foliage, the cut-out blooms and the front of the
 * wrapping over them – the picture of `layoutBouquet`. The caller sets the width; the height follows the stage's
 * aspect ratio. With `alt` it is one labelled image; an empty `alt` hides it from assistive tech.
 *
 * `onItem` makes the blooms tappable (the configurator: pick up, swap, remove); `selected`
 * marks the one that is picked up.
 */
export function BouquetPreview({ picture, alt, className, onItem, itemLabel, selected }: {
  picture: BouquetPicture;
  alt: string;
  className?: string;
  onItem?: (item: BouquetItem) => void;
  itemLabel?: (item: BouquetItem) => string;
  selected?: string | null;
}) {
  const pct = (v: number, vertical = false) => `${(vertical ? v / STAGE_ASPECT : v) * 100}%`;
  const { paper, foliage } = picture;
  const paperBox: React.CSSProperties = { left: pct(paper.x), top: pct(paper.y, true), width: pct(paper.w), height: pct(paper.h, true) };
  const paperLayer = (layer: "back" | "front") => (
    // eslint-disable-next-line @next/next/no-img-element -- transparent cut-out, sized by hand
    <img src={paperImageUrl(paper.color, layer)} alt="" aria-hidden="true" draggable={false} decoding="async" data-layer={`paper-${layer}`}
      className="pointer-events-none absolute max-w-none transition-[left,top,width,height] duration-500 ease-[cubic-bezier(.34,1.4,.64,1)] motion-reduce:transition-none" style={paperBox} />
  );
  const box = (it: BouquetItem): React.CSSProperties => ({
    left: `${(it.x - it.size / 2) * 100}%`, top: `${((it.y - it.size / 2) / STAGE_ASPECT) * 100}%`,
    width: `${it.size * 100}%`, height: `${(it.size / STAGE_ASPECT) * 100}%`,
    transform: it.rot ? `rotate(${it.rot}deg)` : undefined,
  });
  const interactive = Boolean(onItem);
  return (
    <div
      {...(interactive ? {} : alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}
      data-testid="bouquet-preview"
      className={cn("relative select-none overflow-hidden", className)}
      style={{ aspectRatio: `1 / ${STAGE_ASPECT}` }}
    >
      {interactive && <p className="sr-only">{alt}</p>}
      {paperLayer("back")}
      {foliage && (
        <span aria-hidden="true" data-layer="foliage" className="pointer-events-none absolute rounded-full bg-[radial-gradient(circle_closest-side,#22382a_60%,rgba(27,46,34,0.92)_86%,rgba(23,39,29,0)_100%)] transition-[left,top,width,height] duration-500 motion-reduce:transition-none"
          style={{ left: pct(foliage.x - foliage.r), top: pct(foliage.y - foliage.r, true), width: pct(foliage.r * 2), height: pct(foliage.r * 2, true) }} />
      )}
      {picture.items.map((it) => {
        const img = (
          // eslint-disable-next-line @next/next/no-img-element -- small transparent cut-outs, placed and turned by hand
          <img src={it.image} alt="" draggable={false} decoding="async" className="pointer-events-none size-full drop-shadow-[0_2px_3px_rgba(20,30,20,0.28)]" />
        );
        // Blooms glide to their new place when the bouquet grows, shrinks or is rearranged.
        const cls = "absolute transition-[left,top,width,height] duration-500 ease-[cubic-bezier(.34,1.4,.64,1)] motion-reduce:transition-none";
        const on = selected === it.key;
        return (
          <span key={it.key} data-layer={it.role} data-flower={it.flowerId} data-key={it.key} {...(onItem ? {} : { "aria-hidden": true })}
            className={cn(cls, "pointer-events-none", on && "z-10 animate-bloom-wiggle")} style={box(it)}>
            {img}
            {on && <span className="absolute inset-[14%] rounded-full shadow-[0_0_0_3px_#fff,0_0_0_6px_rgba(31,58,45,0.6)]" aria-hidden />}
            {/* The tap target is the middle of the cut-out only: the square images overlap, their corners must not steal taps. */}
            {onItem && (
              <button type="button" {...(it.slot !== undefined ? { "data-slot": it.slot } : {})} aria-label={itemLabel?.(it)} aria-pressed={on} onClick={() => onItem(it)}
                className={cn("pointer-events-auto absolute rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-forest", it.role === "focal" ? "inset-[17%]" : "inset-[30%]")} />
            )}
          </span>
        );
      })}
      {paperLayer("front")}
    </div>
  );
}
