"use client";
import { useRef } from "react";
import { FLOOR, leavesBouquet, paperImageUrl, SCENE, SHADE_STOPS, SHADOW_STOPS, STAGE_ASPECT, type BouquetItem, type BouquetPicture, type GradientStop } from "@/lib/bouquet-layout";
import { cn } from "@/lib/format";

const gradient = (stops: GradientStop[]) =>
  `radial-gradient(closest-side, ${stops.map(([at, color, alpha]) => `${color}${Math.round(alpha * 255).toString(16).padStart(2, "0")} ${at * 100}%`).join(", ")})`;
const SHADOW = gradient(SHADOW_STOPS), SHADE = gradient(SHADE_STOPS);

/** A finger has to travel this far (px) before a tap becomes a drag. */
const DRAG_START = 7;
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/**
 * The bouquet as layers: the room, the wrapping, dark foliage, the cut-out blooms and the front of
 * the wrapping over them – the picture of `layoutBouquet`. The caller sets the width; the height
 * follows the stage's aspect ratio. With `alt` it is one labelled image; an empty `alt` hides it
 * from assistive tech.
 *
 * `scene`: `"fit"` shows the room in the box of the picture. `"fill"` lets the room cover the whole
 * PARENT (which must be `overflow-hidden` and a size container, `[container-type:inline-size]`)
 * while the bouquet keeps its place on the sideboard – for a picture narrower than its frame.
 *
 * `onItem` makes the blooms tappable (the configurator: pick up, swap, remove); `selected` marks
 * the one that is picked up. `onMove` lets them be dragged: it gets the flower and the point of
 * the stage (in stage units) where it was dropped; arrow keys move greenery and decoration.
 */
export function BouquetPreview({ picture, alt, className, scene = "fit", onItem, onMove, itemLabel, selected }: {
  picture: BouquetPicture;
  alt: string;
  className?: string;
  scene?: "fit" | "fill" | "none";
  onItem?: (item: BouquetItem) => void;
  onMove?: (item: BouquetItem, to: { x: number; y: number }) => void;
  itemLabel?: (item: BouquetItem) => string;
  selected?: string | null;
}) {
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{ key: string; pointer: number; x: number; y: number; moved: boolean; el: HTMLElement } | null>(null);
  /** A drag ends with a click on the same button – that one must not count as a tap. */
  const swallowClick = useRef(false);

  const pct = (v: number, vertical = false) => `${(vertical ? v / STAGE_ASPECT : v) * 100}%`;
  const { paper, foliage, shadow, shade } = picture;
  const paperBox: React.CSSProperties = { left: pct(paper.x), top: pct(paper.y, true), width: pct(paper.w), height: pct(paper.h, true) };
  const glide = "transition-[left,top,width,height] duration-500 ease-[cubic-bezier(.34,1.4,.64,1)] motion-reduce:transition-none";
  const paperLayer = (layer: "back" | "front") => (
    // eslint-disable-next-line @next/next/no-img-element -- transparent cut-out, sized by hand
    <img src={paperImageUrl(paper.color, layer)} alt="" aria-hidden="true" draggable={false} decoding="async" data-layer={`paper-${layer}`}
      className={cn("pointer-events-none absolute max-w-none", glide)} style={paperBox} />
  );
  const circle = (c: { x: number; y: number; r: number }): React.CSSProperties => ({ left: pct(c.x - c.r), top: pct(c.y - c.r, true), width: pct(c.r * 2), height: pct(c.r * 2, true) });
  /** Foliage and shade end at the outline of the wrapping (its photo as mask) – above it they would darken the wall behind the bouquet. */
  const inPaper = (c: { x: number; y: number; r: number }): React.CSSProperties => {
    const size = c.r * 2;
    const at = (paperStart: number, paperSize: number, start: number) => (Math.abs(size - paperSize) < 1e-6 ? 0 : ((paperStart - start) / (size - paperSize)) * 100);
    const mask = {
      image: `url("${paperImageUrl(paper.color, "back")}")`, size: `${(paper.w / size) * 100}% ${(paper.h / size) * 100}%`,
      position: `${at(paper.x, paper.w, c.x - c.r)}% ${at(paper.y, paper.h, c.y - c.r)}%`,
    };
    return {
      maskImage: mask.image, maskSize: mask.size, maskPosition: mask.position, maskRepeat: "no-repeat",
      WebkitMaskImage: mask.image, WebkitMaskSize: mask.size, WebkitMaskPosition: mask.position, WebkitMaskRepeat: "no-repeat",
    };
  };
  const box = (it: BouquetItem): React.CSSProperties => ({
    left: `${(it.x - it.size / 2) * 100}%`, top: `${((it.y - it.size / 2) / STAGE_ASPECT) * 100}%`,
    width: `${it.size * 100}%`, height: `${(it.size / STAGE_ASPECT) * 100}%`,
    transform: it.rot ? `rotate(${it.rot}deg)` : undefined,
  });

  // The room: enlarged, its sideboard under the foot of the bouquet. "fill" measures it by the frame (cqw) instead of the picture.
  const sceneW = scene === "fill" ? "cqw" : "%", footY = SCENE.foot * SCENE.zoom * STAGE_ASPECT;
  const sceneBox: React.CSSProperties = {
    width: `${SCENE.zoom * 100}${sceneW}`, left: "50%", transform: "translateX(-50%)",
    ...(scene === "fill"
      ? { height: `${SCENE.zoom * STAGE_ASPECT * 100}cqw`, top: `calc(${pct(FLOOR, true)} - ${footY * 100}cqw)` }
      : { height: `${SCENE.zoom * 100}%`, top: pct(FLOOR - footY, true) }),
  };

  /* ---------- dragging ---------- */
  /** Where the dragged flower is now, in stage units (its own place plus the way the finger went). */
  const pointOf = (it: BouquetItem, e: { clientX: number; clientY: number }) => {
    const w = root.current?.getBoundingClientRect().width || 1, d = drag.current!;
    return { x: it.x + (e.clientX - d.x) / w, y: it.y + (e.clientY - d.y) / w };
  };
  const release = (el: HTMLElement) => { el.style.translate = ""; el.style.scale = ""; el.style.opacity = ""; el.style.zIndex = ""; };
  const down = (e: React.PointerEvent<HTMLButtonElement>, it: BouquetItem) => {
    if (!onMove || e.button !== 0 || drag.current) return;
    const el = e.currentTarget.parentElement;
    if (!el) return;
    swallowClick.current = false;
    // Keep the pointer: a fast mouse must not slip off the small button before the drag starts.
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    drag.current = { key: it.key, pointer: e.pointerId, x: e.clientX, y: e.clientY, moved: false, el };
  };
  const move = (e: React.PointerEvent<HTMLButtonElement>, it: BouquetItem) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId || d.key !== it.key) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved) {
      if (Math.hypot(dx, dy) < DRAG_START) return;
      d.moved = true;
      d.el.style.transition = "none";
      d.el.style.zIndex = "20";
      d.el.style.scale = "1.14";
    }
    d.el.style.translate = `${dx}px ${dy}px`;
    // Far from the bouquet the flower fades: letting go here takes it out.
    d.el.style.opacity = leavesBouquet(picture, pointOf(it, e)) ? "0.45" : "";
  };
  const up = (e: React.PointerEvent<HTMLButtonElement>, it: BouquetItem, cancelled = false) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    const point = pointOf(it, e);
    drag.current = null;
    if (!d.moved) return;
    swallowClick.current = true;
    window.setTimeout(() => { swallowClick.current = false; }, 400);
    const el = d.el;
    const from = el.getBoundingClientRect();
    release(el);
    if (!cancelled) onMove?.(it, point);
    // The page has moved the flower to its new place: let it glide there from where the finger let go.
    requestAnimationFrame(() => {
      if (!el.isConnected) return;
      const to = el.getBoundingClientRect();
      const dx = from.left + from.width / 2 - (to.left + to.width / 2), dy = from.top + from.height / 2 - (to.top + to.height / 2);
      const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (!still && Math.hypot(dx, dy) > 1) el.animate([{ translate: `${dx}px ${dy}px`, scale: "1.14" }, { translate: "0px 0px", scale: "1" }], { duration: 240, easing: "cubic-bezier(.3,.7,.35,1)" });
      el.style.transition = "";
    });
  };
  const key = (e: React.KeyboardEvent<HTMLButtonElement>, it: BouquetItem) => {
    const dir = ARROWS[e.key];
    if (!dir || !onMove || it.slot !== undefined) return;
    e.preventDefault();
    const step = picture.hand.unit * 0.09;
    onMove(it, { x: it.x + dir[0] * step, y: it.y + dir[1] * step });
  };

  const interactive = Boolean(onItem);
  return (
    <div
      ref={root}
      {...(interactive ? {} : alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}
      data-testid="bouquet-preview"
      className={cn("relative select-none", scene !== "fill" && "overflow-hidden", className)}
      style={{ aspectRatio: `1 / ${STAGE_ASPECT}` }}
    >
      {interactive && <p className="sr-only">{alt}</p>}
      {scene !== "none" && (
        // eslint-disable-next-line @next/next/no-img-element -- background photo, placed by hand under the bouquet
        <img src={SCENE.src} alt="" aria-hidden="true" draggable={false} decoding="async" data-layer="scene" className="pointer-events-none absolute max-w-none" style={sceneBox} />
      )}
      <span aria-hidden="true" data-layer="shadow" className={cn("pointer-events-none absolute", glide)}
        style={{ left: pct(shadow.x - shadow.rx), top: pct(shadow.y - shadow.ry, true), width: pct(shadow.rx * 2), height: pct(shadow.ry * 2, true), backgroundImage: SHADOW }} />
      {paperLayer("back")}
      {foliage && (
        <span aria-hidden="true" data-layer="foliage" className="pointer-events-none absolute rounded-full bg-[radial-gradient(circle_closest-side,#22382a_60%,rgba(27,46,34,0.92)_86%,rgba(23,39,29,0)_100%)] transition-[left,top,width,height] duration-500 motion-reduce:transition-none"
          style={{ ...circle(foliage), ...inPaper(foliage) }} />
      )}
      {picture.items.map((it) => {
        const on = selected === it.key;
        return (
          // Blooms glide to their new place when the bouquet grows, shrinks or is rearranged.
          <span key={it.key} data-layer={it.role} data-flower={it.flowerId} data-key={it.key} {...(onItem ? {} : { "aria-hidden": true })}
            className={cn("pointer-events-none absolute", glide, on && "z-10 animate-bloom-wiggle")} style={box(it)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- small transparent cut-outs, placed and turned by hand */}
            <img src={it.image} alt="" draggable={false} decoding="async" className="pointer-events-none size-full drop-shadow-[0_2px_3px_rgba(20,30,20,0.3)]" />
            {on && <span className="absolute inset-[10%] rounded-full shadow-[0_0_0_3px_#fff,0_0_0_6px_rgba(31,58,45,0.6)]" aria-hidden />}
            {/* The tap target is the middle of the cut-out only: the square images overlap, their corners must not steal taps. */}
            {onItem && (
              <button type="button" {...(it.slot !== undefined ? { "data-slot": it.slot } : {})} aria-label={itemLabel?.(it)} aria-pressed={on}
                onClick={() => { if (swallowClick.current) { swallowClick.current = false; return; } onItem(it); }}
                onPointerDown={(e) => down(e, it)} onPointerMove={(e) => move(e, it)} onPointerUp={(e) => up(e, it)} onPointerCancel={(e) => up(e, it, true)}
                onKeyDown={(e) => key(e, it)}
                className={cn("pointer-events-auto absolute rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-forest",
                  onMove && "cursor-grab touch-none active:cursor-grabbing", it.role === "focal" ? "inset-[14%]" : "inset-[28%]")} />
            )}
          </span>
        );
      })}
      {shade && <span aria-hidden="true" data-layer="shade" className="pointer-events-none absolute rounded-full transition-[left,top,width,height] duration-500 motion-reduce:transition-none" style={{ ...circle(shade), ...inPaper(shade), backgroundImage: SHADE }} />}
      {paperLayer("front")}
    </div>
  );
}
