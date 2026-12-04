"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowLeft, CalendarDays, Check, Clock, MapPin, Minus, Move, Shuffle, ShoppingBag, Trash2, Undo2, X } from "lucide-react";
import type { BouquetSelection, ConfiguratorConfig, ConfiguratorFlower, ISODate } from "@/types";
import { Button } from "@/components/ui/button";
import Link from "@/components/ui/link";
import { DeliveryCalendar } from "@/components/product/calendar";
import { deliveryErrorText } from "@/components/shop/postal-code-check";
import { BouquetPreview } from "./bouquet-preview";
import { useDeliveryCheck, type DeliveryCheckResult } from "@/hooks/use-delivery-check";
import { useDeliveryContext } from "@/store/delivery";
import { useBouquet } from "@/store/bouquet";
import { useCart } from "@/store/cart";
import { useUi } from "@/store/ui";
import { useI18n } from "@/i18n/client";
import { plural } from "@/i18n/format";
import { addDays, isValidAustrianPostalCode, normalizePostalCode, sameDayCutoffOn } from "@/lib/delivery";
import { layoutBouquet, leavesBouquet, nearestBloom, spotAt, type BouquetItem } from "@/lib/bouquet-layout";
import {
  activeFlowers, activePapers, bouquetPreviewUrl, bouquetSpots, canAdd, checkBouquet, CONFIGURATOR_PATH, CONFIGURATOR_PRODUCT_ID,
  runningPrice, stemTotals, tierPrice,
} from "@/lib/configurator";
import { FLORIST_NOTE_MAX } from "@/lib/cart-helpers";
import { ordersPaused } from "@/lib/orders-paused";
import { routes } from "@/lib/urls";
import { cn } from "@/lib/format";
import { SMALL_BUSINESS } from "@/lib/vat";
import { events, track } from "@/components/analytics/track";

type View = "build" | "done";
/** Shelf group of the wrapping papers (next to the flower groups of the config). */
const PAPER_GROUP = "__paper";

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * "Strauß selbst binden" as a small game: the bouquet is the stage, the flowers lie on a shelf
 * below. Tap a flower – it flies into the bouquet. In the bouquet every flower can be dragged:
 * a bloom changes places with the one it is dropped on, greenery and decoration stay where they
 * are dropped, and a flower dragged out of the bouquet is removed. A tap picks a bloom up (then
 * a tap on another one swaps the two). Paper colours change the wrapping at once.
 *
 * The picture is `layoutBouquet` of the selection; prices come from the configurator document
 * and are computed again on the server when the order is created.
 *
 * `preview`: a signed-in admin looks at the page before it is public.
 */
export function BouquetBuilder({ config, preview = false }: { config: ConfiguratorConfig; preview?: boolean }) {
  const uid = useId();
  const { m, fmt, price, dateShort, locale } = useI18n();
  const t = m.configurator;
  const d = m.product.delivery;
  const papers = useMemo(() => activePapers(config), [config]);
  const flowers = useMemo(() => activeFlowers(config), [config]);
  const groups = useMemo(() => config.groups.filter((g) => flowers.some((f) => f.group === g.id)), [config.groups, flowers]);
  // German shows the names of the document (editable in the admin); other languages their translation.
  const nameOf = (f: Pick<ConfiguratorFlower, "id" | "name">) => (locale === "de" ? f.name : (t.names as Record<string, string | undefined>)[f.id] || f.name);
  const groupName = (g: { id: string; name: string }) => (locale === "de" ? g.name : (t.groups as Record<string, string | undefined>)[g.id] || g.name);
  const paperName = (p: { id: string; name: string }) => (locale === "de" ? p.name : (t.papers as Record<string, string | undefined>)[p.id] || p.name);

  const storedPaperId = useBouquet((s) => s.paperId);
  const stems = useBouquet((s) => s.stems);
  const order = useBouquet((s) => s.order);
  const spots = useBouquet((s) => s.spots);
  const canUndo = useBouquet((s) => s.history.length > 0);
  const store = useBouquet;
  // Nothing chosen yet: the first paper wraps the bouquet.
  const paperId = papers.some((p) => p.id === storedPaperId) ? storedPaperId : papers[0]?.id ?? "";

  const [view, setView] = useState<View>("build");
  const [group, setGroup] = useState(groups[0]?.id ?? "");
  const [picked, setPicked] = useState<string | null>(null);
  /** The tip "flowers can be moved" goes away once the customer has done it. */
  const [hasDragged, setHasDragged] = useState(false);
  const [floristNote, setFloristNote] = useState("");
  const [announce, setAnnounce] = useState("");
  const started = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  // The bouquet of this browser session comes back after mount (the server renders the empty builder).
  useEffect(() => {
    void Promise.resolve(useBouquet.persist.rehydrate()).then(() =>
      useBouquet.getState().prune(papers.map((p) => p.id), flowers.map((f) => ({ id: f.id, focal: f.role === "focal" }))));
  }, [papers, flowers]);

  // Phone: bring the stage right under the site header, so bouquet and shelf fill the screen like a game board.
  useEffect(() => {
    if (!window.matchMedia("(max-width: 1023px)").matches) return;
    const id = window.setTimeout(() => stageRef.current?.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" }), 350);
    return () => window.clearTimeout(id);
  }, []);

  const sel: BouquetSelection = useMemo(() => {
    // Only places of greenery and decoration that is in the bouquet – what the server accepts and draws.
    const placed = bouquetSpots({ paperId, stems, spots }, config);
    return { paperId, stems, order, ...(Object.keys(placed).length ? { spots: placed } : {}) };
  }, [config, paperId, stems, order, spots]);
  const paper = papers.find((p) => p.id === paperId) ?? null;
  const picture = useMemo(() => layoutBouquet(config, sel), [config, sel]);
  const totals = stemTotals(config, stems);
  const total = runningPrice(config, sel);
  const checked = paper ? checkBouquet(config, sel) : null;
  const missing = Math.max(0, config.minStems - totals.counted);
  const chosen = flowers.filter((f) => (stems[f.id] ?? 0) > 0);
  const countText = (n: number) => plural(locale, n, t.flowers.count);
  const paused = ordersPaused();
  const ready = missing === 0 && totals.counted > 0 && totals.counted <= config.maxStems;
  const flowerById = (id: string) => flowers.find((f) => f.id === id) ?? config.flowers.find((f) => f.id === id);

  const alt = paper
    ? chosen.length
      ? fmt(t.preview.alt, { paper: paperName(paper), list: chosen.map((f) => `${stems[f.id]} × ${nameOf(f)}`).join(", ") })
      : fmt(t.preview.altEmpty, { paper: paperName(paper) })
    : t.preview.label;

  /* ---------- the game ---------- */

  /** The flower travels from the shelf to its place in the bouquet. */
  const fly = (from: Element | null, key: string, image: string) => {
    if (!from || reducedMotion()) return;
    const start = from.getBoundingClientRect();
    // Two frames: React has rendered the new bloom and the browser has laid it out.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const target = stageRef.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`);
      if (!target) return;
      const end = target.getBoundingClientRect();
      const ghost = document.createElement("img");
      ghost.src = image;
      ghost.alt = "";
      Object.assign(ghost.style, { position: "fixed", left: `${start.left}px`, top: `${start.top}px`, width: `${start.width}px`, height: `${start.height}px`, zIndex: "70", pointerEvents: "none", willChange: "transform" });
      document.body.appendChild(ghost);
      target.style.opacity = "0";
      const dx = end.left + end.width / 2 - (start.left + start.width / 2), dy = end.top + end.height / 2 - (start.top + start.height / 2), s = end.width / start.width;
      const anim = ghost.animate(
        [
          { transform: "translate(0, 0) scale(1) rotate(0deg)" },
          { transform: `translate(${dx * 0.6}px, ${dy - 46}px) scale(${Math.max(s, 1) * 1.15}) rotate(-8deg)`, offset: 0.55 },
          { transform: `translate(${dx}px, ${dy}px) scale(${s}) rotate(0deg)` },
        ],
        { duration: 520, easing: "cubic-bezier(.3,.7,.35,1)" },
      );
      const land = () => {
        ghost.remove();
        target.style.opacity = "";
        target.animate([{ scale: "1.25" }, { scale: "0.94" }, { scale: "1" }], { duration: 260, easing: "ease-out" });
      };
      anim.onfinish = land;
      anim.oncancel = land;
    }));
  };

  const addFlower = (flower: ConfiguratorFlower, from: Element | null) => {
    if (!canAdd(config, stems, flower)) return;
    const key = `${flower.id}#${stems[flower.id] ?? 0}`;
    store.getState().add(flower.id, flower.role === "focal");
    setPicked(null);
    fly(from, key, flower.image);
    try { navigator.vibrate?.(8); } catch { /* not supported */ }
    if (!started.current) { started.current = true; track(events.configuratorStarted, { paper: paperId || "none" }); }
    track(events.configuratorFlowerAdded, { flower_id: flower.id, group: flower.group });
    setAnnounce(`${nameOf(flower)}: ${(stems[flower.id] ?? 0) + 1}. ${countText(totals.total + 1)}`);
  };
  const removeFlower = (flowerId: string, slot?: number, nth?: number) => {
    const f = flowerById(flowerId);
    store.getState().remove(flowerId, slot, nth);
    setPicked(null);
    if (f) setAnnounce(`${nameOf(f)}: ${Math.max(0, (stems[flowerId] ?? 1) - 1)}. ${countText(Math.max(0, totals.total - 1))}`);
  };

  const pickedItem = picked ? picture.items.find((it) => it.key === picked) ?? null : null;
  const pickedFlower = pickedItem ? flowerById(pickedItem.flowerId) : undefined;
  /** Tap a bloom: pick it up; with one picked up, a tap on another bloom swaps the two. */
  const onBloom = (it: BouquetItem) => {
    if (picked === it.key) { setPicked(null); return; }
    if (pickedItem && pickedItem.slot !== undefined && it.slot !== undefined) {
      store.getState().swap(pickedItem.slot, it.slot);
      setPicked(null);
      try { navigator.vibrate?.(6); } catch { /* not supported */ }
      return;
    }
    setPicked(it.key);
    const f = flowerById(it.flowerId);
    if (f) setAnnounce(fmt(t.game.picked, { name: nameOf(f) }));
  };
  /** Which stem of its flower an item is (`rose#2` → 2). */
  const nthOf = (it: BouquetItem) => Number(it.key.slice(it.key.lastIndexOf("#") + 1));
  /** A flower was dragged and dropped at `to` (stage units). */
  const onDrop = (it: BouquetItem, to: { x: number; y: number }) => {
    setHasDragged(true);
    if (leavesBouquet(picture, to)) { removeFlower(it.flowerId, it.slot, nthOf(it)); return; }
    const f = flowerById(it.flowerId);
    if (it.slot === undefined) {
      // Greenery, fillers, decoration: they stay where they are put.
      store.getState().place(it.key, spotAt(picture, to));
    } else {
      // A bloom of the dome changes places with the one it was dropped on.
      const target = nearestBloom(picture, to);
      setPicked(null);
      if (!target || target.slot === undefined || target.slot === it.slot) return;
      store.getState().swap(it.slot, target.slot);
    }
    try { navigator.vibrate?.(6); } catch { /* not supported */ }
    if (f) setAnnounce(fmt(t.game.moved, { name: nameOf(f) }));
  };
  const bloomLabel = (it: BouquetItem) => {
    const f = flowerById(it.flowerId);
    const name = f ? nameOf(f) : it.flowerId;
    return it.slot !== undefined ? fmt(t.game.bloom, { name, n: it.slot + 1 }) : fmt(t.game.extra, { name });
  };

  const go = (next: View) => {
    setView(next);
    setPicked(null);
    if (next === "done") track(events.configuratorCompleted, { stems: totals.total, flowers: chosen.length, value: total ?? 0 });
    // Move focus to the heading so keyboard and screen-reader users land in the new view.
    requestAnimationFrame(() => { headingRef.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" }); });
  };

  /* ---------- delivery (summary) ---------- */
  const ctx = useDeliveryContext();
  const delivery = useDeliveryCheck(CONFIGURATOR_PATH.slice(1));
  const { result, loading, check } = delivery;
  const deliveryError = deliveryErrorText(delivery, m.shop.postalCheck.errors);
  const [plz, setPlz] = useState("");
  const [date, setDate] = useState<ISODate | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const prefilled = useRef(false);
  const applyResult = (code: string, r: DeliveryCheckResult | null) => {
    setPlz(code);
    if (!r?.available || !r.days.length) { setDate(null); setCalendarOpen(false); return; }
    const remembered = ctx.preferredDate && r.days.some((x) => x.date === ctx.preferredDate) ? ctx.preferredDate : null;
    setDate(remembered ?? r.days[0].date);
  };
  const runCheck = (code: string) => check(code).then((r) => applyResult(code, r));
  useEffect(() => {
    if (view !== "done" || prefilled.current || !ctx.postalCode) return;
    prefilled.current = true;
    if (isValidAustrianPostalCode(ctx.postalCode)) void runCheck(ctx.postalCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the summary opens
  }, [view, ctx.postalCode]);
  const zone = result?.available ? result.zone : null;
  const days = result?.days ?? [];
  const today = result?.now?.date ?? null;
  const tomorrow = today ? addDays(today, 1) : null;
  const canToday = Boolean(zone && result?.sameDayToday && today);
  const canTomorrow = Boolean(tomorrow && days.some((x) => x.date === tomorrow));
  const chooseDate = (value: ISODate, close = true) => { setDate(value); ctx.setPreferredDate(value); if (close) setCalendarOpen(false); };

  /* ---------- cart ---------- */
  const addItem = useCart((s) => s.addItem);
  const openCart = useUi((s) => s.openCart);
  const addToCart = () => {
    if (paused || !paper || !checked?.ok) return;
    const note = floristNote.trim().slice(0, FLORIST_NOTE_MAX);
    const item = {
      productId: CONFIGURATOR_PRODUCT_ID, sizeId: "m" as const, quantity: 1, bouquet: sel, extras: [],
      ...(date && { deliveryDate: date }),
      ...(zone && result?.postalCode ? { postalCode: result.postalCode } : ctx.zone && ctx.postalCode ? { postalCode: ctx.postalCode } : {}),
      ...(note && { floristNote: note }),
      snapshot: {
        slug: CONFIGURATOR_PATH.slice(1), name: t.cart.name, tagline: fmt(t.summary.paperLine, { name: paperName(paper) }),
        image: bouquetPreviewUrl(sel), sizeLabel: countText(checked.stemCount), unitPrice: checked.total, sameDayCapable: config.sameDay,
      },
    };
    addItem(item);
    track(events.addToCart, { product_id: CONFIGURATOR_PRODUCT_ID, size: "m", quantity: 1, value: checked.total });
    setAnnounce(t.cart.added);
    openCart();
  };

  const canNext = view === "build" ? ready : Boolean(checked?.ok) && !paused;
  const progress = Math.min(1, totals.counted / Math.max(1, config.minStems));
  const status = totals.counted >= config.maxStems ? t.flowers.maxReached
    : ready ? t.game.ready
    : totals.counted > 0 ? plural(locale, missing, t.flowers.needMore)
    : t.game.tapHint;

  return (
    <div className={cn(view === "build" ? "pb-[16.5rem] lg:pb-28" : "pb-28")} data-testid="bouquet-builder">
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>

      {preview && <p className="mb-4 rounded-md border border-line bg-sage px-4 py-3 text-[13.5px] leading-relaxed text-sage-700" data-testid="configurator-preview-banner">{t.previewBanner}</p>}
      {total === null && <p className="mb-4 rounded-md border border-line bg-ivory-100 px-4 py-3 text-[13.5px] leading-relaxed text-ink-muted" role="status">{t.pricesMissing}</p>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-12">
        {/* ---------- Stage ---------- */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          {/* The room of the picture covers the whole frame (`scene="fill"` needs the size container). */}
          <div ref={stageRef} data-fab-avoid className="relative scroll-mt-[4.6rem] overflow-hidden rounded-2xl border border-line bg-gradient-to-b from-[#f1ebe1] to-[#e2d8c8] [container-type:inline-size]">
            {view === "build" ? (
              // Phone: as high as the screen allows between site header and shelf, so the whole bouquet is always in view.
              <BouquetPreview picture={picture} alt={t.game.stage} scene="fill" className="mx-auto w-[min(100%,calc(clamp(240px,calc(100dvh-21.2rem),560px)/1.336))] lg:w-full lg:max-w-[460px]" onItem={onBloom} onMove={onDrop} itemLabel={bloomLabel} selected={picked} />
            ) : (
              <BouquetPreview picture={picture} alt={alt} scene="fill" className="mx-auto w-full max-w-[250px] sm:max-w-[340px] lg:max-w-[460px]" />
            )}

            {view === "build" && totals.total === 0 && (
              <p className="pointer-events-none absolute inset-x-0 top-[34%] mx-auto w-fit max-w-[15rem] animate-fade-up rounded-2xl bg-white/92 px-4 py-2.5 text-center text-[13px] font-semibold leading-snug text-forest shadow-soft" data-testid="stage-hint">{t.game.tapHint}</p>
            )}
            {view === "build" && (
              <>
                <p className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1.5 text-[12.5px] font-semibold text-forest shadow-soft" data-testid="stem-count">
                  {countText(totals.counted)} <span className="font-normal text-ink-muted">· {fmt(t.flowers.range, { min: config.minStems, max: config.maxStems })}</span>
                </p>
                <div className="absolute right-3 top-3 flex flex-col gap-2">
                  <StageButton label={t.game.undo} onClick={() => { store.getState().undo(); setPicked(null); }} disabled={!canUndo}><Undo2 className="size-4" aria-hidden /></StageButton>
                  <StageButton label={t.game.shuffle} onClick={() => { store.getState().shuffle(); setPicked(null); }} disabled={order.length < 2}><Shuffle className="size-4" aria-hidden /></StageButton>
                  <StageButton label={t.flowers.clear} onClick={() => { store.getState().clear(); setPicked(null); }} disabled={totals.total === 0}><Trash2 className="size-4" aria-hidden /></StageButton>
                </div>
                {/* A picked-up bloom: what it is, and the way to take it out. */}
                {pickedItem && pickedFlower && (
                  <div className="absolute inset-x-3 bottom-3 flex animate-pop items-center gap-2 rounded-full bg-forest py-1.5 pl-4 pr-1.5 text-ivory shadow-lift" data-testid="picked-bar">
                    <p className="min-w-0 flex-1 truncate text-[13px]">
                      <span className="font-semibold">{nameOf(pickedFlower)}</span>
                      {pickedItem.slot === undefined ? <span className="text-ivory/75"> · {t.game.moveHint}</span> : order.length > 1 && <span className="text-ivory/75"> · {t.game.swapHint}</span>}
                    </p>
                    <button type="button" onClick={() => removeFlower(pickedItem.flowerId, pickedItem.slot, nthOf(pickedItem))} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-ivory px-3.5 text-[13px] font-semibold text-forest">
                      <Trash2 className="size-3.5" aria-hidden /> {t.game.removeOne}
                    </button>
                    <button type="button" onClick={() => setPicked(null)} aria-label={t.game.deselect} className="grid size-9 shrink-0 place-items-center rounded-full text-ivory/85 hover:text-ivory"><X className="size-4" aria-hidden /></button>
                  </div>
                )}
                {/* Tip, until it has been done once: every flower in the bouquet can be moved. */}
                {!pickedItem && !hasDragged && totals.total >= 2 && (
                  <p className="pointer-events-none absolute inset-x-0 bottom-3 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] animate-fade-up items-center gap-1.5 rounded-full bg-white/92 px-3.5 py-1.5 text-[12.5px] font-semibold text-forest shadow-soft" data-testid="drag-hint">
                    <Move className="size-3.5 shrink-0" aria-hidden /> <span className="truncate">{t.game.dragHint}</span>
                  </p>
                )}
              </>
            )}
          </div>

        </div>

        {/* ---------- Summary ---------- */}
        {view === "done" && paper && (
          <section aria-labelledby={`${uid}-h`} className="min-w-0" data-fab-avoid>
            <h2 id={`${uid}-h`} ref={headingRef} tabIndex={-1} className="display-3 text-ink outline-none">{t.summary.title}</h2>
            <dl className="mt-4 divide-y divide-line border-y border-line text-[14px]" data-testid="bouquet-summary">
              {chosen.map((f) => {
                const unit = tierPrice(config, f);
                return (
                  <div key={f.id} className="flex justify-between gap-3 py-2.5">
                    <dt className="text-ink"><span className="tabular-nums text-ink-muted">{stems[f.id]} × </span>{nameOf(f)}</dt>
                    <dd className="shrink-0 tabular-nums text-ink-muted">{unit === null ? "–" : price(unit * stems[f.id])}</dd>
                  </div>
                );
              })}
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-ink">{fmt(t.summary.paperLine, { name: paperName(paper) })}</dt>
                <dd className="shrink-0 tabular-nums text-ink-muted">{typeof paper.price !== "number" ? "–" : paper.price === 0 ? t.paper.included : price(paper.price)}</dd>
              </div>
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-ink">{t.summary.binding}</dt>
                <dd className="shrink-0 tabular-nums text-ink-muted">{typeof config.bindingFee !== "number" ? "–" : config.bindingFee === 0 ? t.paper.included : price(config.bindingFee)}</dd>
              </div>
              <div className="flex justify-between gap-3 py-3 text-[16px] font-semibold text-ink">
                <dt>{t.summary.total}</dt>
                <dd className="tabular-nums" data-testid="bouquet-total">{total === null ? "–" : price(total)}</dd>
              </div>
            </dl>
            <button type="button" onClick={() => go("build")} className="mt-2 text-[13px] text-forest underline underline-offset-4">{t.game.keepBinding}</button>

            <div className="mt-5 rounded-md bg-sage px-4 py-3 text-[13px] leading-relaxed text-sage-700">
              <p>{t.summary.note}</p>
              <p className="mt-1.5">{t.summary.substitute}</p>
            </div>

            <div className="mt-5">
              <label htmlFor={`${uid}-wish`} className="block text-[14px] font-semibold text-ink">{t.summary.wish}</label>
              <textarea id={`${uid}-wish`} value={floristNote} onChange={(e) => setFloristNote(e.target.value.slice(0, FLORIST_NOTE_MAX))} rows={2} placeholder={t.summary.wishPlaceholder}
                className="mt-2 w-full rounded-md border border-line-strong bg-white px-3 py-2.5 text-[15px] text-ink placeholder:text-ink-soft focus:border-forest focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-forest" />
            </div>

            {/* Delivery – same check as on a product page; date and window can also be chosen in the cart. */}
            <section aria-labelledby={`${uid}-delivery`} className="mt-6 rounded-md border border-line bg-white/50 p-4 sm:p-5">
              <h3 id={`${uid}-delivery`} className="font-serif text-[22px] text-ink">{d.title}</h3>
              <form onSubmit={(e) => { e.preventDefault(); void runCheck(plz); }} className="mt-3 flex gap-2" aria-label={d.formLabel}>
                <label htmlFor={`${uid}-plz`} className="sr-only">{d.postalCodeLabel}</label>
                <div className="relative min-w-0 flex-1">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-forest" aria-hidden />
                  <input id={`${uid}-plz`} inputMode="numeric" autoComplete="postal-code" pattern="[0-9]{4}" maxLength={4} value={plz}
                    onChange={(e) => setPlz(normalizePostalCode(e.target.value))} placeholder={d.postalCodePlaceholder} aria-describedby={`${uid}-plz-status`}
                    className="h-12 w-full rounded-md border border-line-strong bg-white pl-10 pr-3 text-[15px] tracking-[0.08em] text-ink placeholder:tracking-normal placeholder:text-ink-soft focus:border-forest focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-forest" />
                </div>
                <Button type="submit" variant="outline" size="md" loading={loading} className="h-12! shrink-0">{d.check}</Button>
              </form>
              <div id={`${uid}-plz-status`} aria-live="polite" className="mt-3 text-[13px]">
                {deliveryError && <p className="text-danger">{deliveryError}</p>}
                {!result && !deliveryError && <p className="inline-flex items-center gap-1.5 text-ink-muted"><CalendarDays className="size-3.5 text-ink-soft" aria-hidden /> {d.prompt}</p>}
                {result && !result.available && (
                  <p className="text-ink-muted"><span className="font-semibold text-ink">{fmt(d.notAvailable, { plz: result.postalCode })}</span> <Link href={routes.delivery} className="text-forest underline underline-offset-2">{d.deliveryLink}</Link></p>
                )}
                {zone && (
                  <>
                    <p className="flex items-center gap-2 text-[14px] font-semibold text-success">
                      <span className="inline-flex size-5 items-center justify-center rounded-full bg-success text-ivory"><Check className="size-3" strokeWidth={3} aria-hidden /></span>
                      {d.available}
                    </p>
                    <p className="mt-1 pl-7 text-ink-muted">{fmt(d.fee, { plz: result?.postalCode ?? plz, region: zone.region, fee: zone.fee === 0 ? d.free : price(zone.fee) })}</p>
                  </>
                )}
              </div>
              {zone && days.length > 0 && (
                <div className="mt-4">
                  <div role="group" aria-label={d.dateGroup} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {canToday && today && <DateOption on={date === today} onClick={() => chooseDate(today)} title={d.today} sub={fmt(d.orderUntil, { time: sameDayCutoffOn(zone, today) })} icon={<Clock className="size-3.5" aria-hidden />} />}
                    {canTomorrow && tomorrow && <DateOption on={date === tomorrow} onClick={() => chooseDate(tomorrow)} title={d.tomorrow} sub={dateShort(tomorrow)} />}
                    <DateOption on={calendarOpen || Boolean(date && date !== today && date !== tomorrow)} onClick={() => setCalendarOpen((o) => !o)} title={d.chooseDate}
                      sub={date && date !== today && date !== tomorrow ? dateShort(date) : d.openCalendar} icon={<CalendarDays className="size-3.5" aria-hidden />} />
                  </div>
                  {calendarOpen && today && <DeliveryCalendar className="mt-3 animate-fade-in" id={`${uid}-calendar`} days={days} today={today} value={date} onChange={(v) => chooseDate(v, false)} />}
                </div>
              )}
              {zone && days.length === 0 && <p className="mt-3 text-[13px] text-ink-muted">{d.noDays}</p>}
            </section>
            {paused && <p className="mt-4 rounded-md border border-line bg-ivory-100 px-4 py-3 text-[14px] leading-relaxed text-ink-muted" role="status">{m.checkout.paused.message}</p>}
          </section>
        )}

        {/* ---------- Shelf: on the phone a panel above the price bar (always in reach), on desktop beside the stage ---------- */}
        {view === "build" && (
          <section aria-labelledby={`${uid}-h`} data-testid="shelf" data-fab-lift
            className="fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 min-w-0 border-t border-line bg-ivory shadow-[0_-10px_30px_-20px_rgba(35,35,31,0.35)] lg:static lg:z-auto lg:border-0 lg:bg-transparent lg:shadow-none">
            <h2 id={`${uid}-h`} ref={headingRef} tabIndex={-1} className="sr-only outline-none lg:not-sr-only lg:font-serif lg:text-[2rem] lg:leading-tight lg:text-ink">{t.flowers.title}</h2>
            <p className="mt-1 hidden text-[14px] text-ink-muted lg:block">{t.game.tapHint} {t.game.dragLong}</p>
            {!config.greenCounts && <p className="mt-1 hidden text-[13px] text-ink-muted lg:block">{t.flowers.greenNote}</p>}
            <div role="group" aria-label={t.flowers.groups} className="flex gap-1.5 overflow-x-auto px-4 pt-2.5 [scrollbar-width:none] lg:mt-5 lg:flex-wrap lg:px-0 lg:pt-0">
              <button type="button" aria-pressed={group === PAPER_GROUP} data-testid="group-paper" onClick={() => setGroup(PAPER_GROUP)}
                className={cn("inline-flex h-9 shrink-0 items-center gap-2 rounded-full border pl-2 pr-3.5 text-[13px] font-semibold transition-colors", group === PAPER_GROUP ? "border-forest bg-forest text-ivory" : "border-line bg-white/80 text-ink hover:border-stone")}>
                <span className="size-5 rounded-full border border-black/15" style={{ backgroundColor: paper?.color }} aria-hidden />
                {t.paper.group}
              </button>
              {groups.map((g) => {
                const on = g.id === group;
                const n = flowers.filter((f) => f.group === g.id).reduce((sum, f) => sum + (stems[f.id] ?? 0), 0);
                return (
                  <button key={g.id} type="button" aria-pressed={on} data-testid={`group-${g.id}`} onClick={() => setGroup(g.id)}
                    className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors", on ? "border-forest bg-forest text-ivory" : "border-line bg-white/80 text-ink hover:border-stone")}>
                    {groupName(g)}
                    {n > 0 && <span className={cn("grid min-w-5 place-items-center rounded-full px-1 text-[11px] tabular-nums", on ? "bg-ivory text-forest" : "bg-forest text-ivory")}>{n}</span>}
                  </button>
                );
              })}
            </div>
            <ul aria-label={group === PAPER_GROUP ? t.paper.title : groupName(groups.find((g) => g.id === group) ?? { id: group, name: "" })}
              className="flex gap-1 overflow-x-auto px-3 pb-1.5 pt-2 [scrollbar-width:none] lg:mt-4 lg:grid lg:grid-cols-4 lg:gap-x-2 lg:gap-y-4 lg:overflow-visible lg:px-0 xl:grid-cols-5">
              {/* Paper: the wrapping changes colour at once. */}
              {group === PAPER_GROUP && papers.map((p) => {
                const on = p.id === paperId;
                return (
                  <li key={p.id} className="flex w-[84px] shrink-0 flex-col items-center text-center lg:w-full">
                    <button type="button" aria-pressed={on} aria-label={paperName(p)} data-testid={`paper-${p.id}`}
                      onClick={() => { store.getState().setPaper(p.id); setAnnounce(fmt(t.game.paper, { name: paperName(p) })); try { navigator.vibrate?.(6); } catch { /* not supported */ } }}
                      className={cn("grid size-[68px] place-items-center rounded-full border bg-white transition-all duration-200 active:scale-90 lg:size-[92px]", on ? "border-forest shadow-soft" : "border-line hover:border-stone")}>
                      <span className="grid size-[76%] place-items-center rounded-full border border-black/15" style={{ backgroundColor: p.color }}>
                        {on && <Check className="size-5 rounded-full bg-white/90 p-0.5 text-forest" strokeWidth={3} aria-hidden />}
                      </span>
                    </button>
                    <p className="mt-1 line-clamp-2 min-h-[2.2em] text-[11px] font-semibold leading-[1.1] text-ink lg:text-[12.5px]">{paperName(p)}</p>
                    <p className="text-[11px] tabular-nums text-ink-muted lg:text-[12px]">{typeof p.price !== "number" ? t.flowers.priceMissing : p.price === 0 ? t.paper.included : price(p.price)}</p>
                  </li>
                );
              })}
              {flowers.filter((f) => f.group === group).map((f) => {
                const n = stems[f.id] ?? 0;
                const unit = tierPrice(config, f);
                const addable = canAdd(config, stems, f);
                const name = nameOf(f);
                return (
                  <li key={f.id} data-testid={`flower-${f.id}`} className="relative flex w-[84px] shrink-0 flex-col items-center text-center lg:w-full">
                    <button type="button" disabled={!addable} aria-label={fmt(t.flowers.add, { name })}
                      onClick={(e) => addFlower(f, e.currentTarget.querySelector("img"))}
                      className={cn("group relative grid size-[68px] place-items-center rounded-full border bg-white transition-all duration-200 active:scale-90 disabled:opacity-40 lg:size-[92px]", n > 0 ? "border-forest shadow-soft" : "border-line hover:border-stone")}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- transparent cut-out */}
                      <img src={f.image} alt="" loading="lazy" decoding="async" draggable={false} className="pointer-events-none size-[86%] object-contain transition-transform duration-200 group-hover:scale-110" />
                    </button>
                    {n > 0 && (
                      <>
                        <span key={n} className="pointer-events-none absolute right-1 top-0 grid h-[22px] min-w-[22px] animate-pop place-items-center rounded-full bg-forest px-1 text-[11.5px] font-bold tabular-nums text-ivory ring-2 ring-ivory lg:right-3" aria-label={fmt(t.flowers.inBouquet, { count: n })}>{n}</span>
                        <button type="button" onClick={() => removeFlower(f.id)} aria-label={fmt(t.flowers.remove, { name })} data-testid={`remove-${f.id}`}
                          className="absolute left-0 top-[-4px] grid size-8 place-items-center rounded-full lg:left-2">
                          <span className="grid size-[22px] place-items-center rounded-full border border-line bg-white text-forest shadow-soft"><Minus className="size-3" aria-hidden /></span>
                        </button>
                      </>
                    )}
                    <p className="mt-1 line-clamp-2 min-h-[2.2em] text-[11px] font-semibold leading-[1.1] text-ink lg:text-[12.5px]">{name}</p>
                    <p className="text-[11px] tabular-nums text-ink-muted lg:text-[12px]">{unit === null ? t.flowers.priceMissing : price(unit)}</p>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>

      {/* ---------- Price bar ---------- */}
      <div data-fab-lift className="fixed inset-x-0 bottom-0 z-40 h-[calc(4.75rem+env(safe-area-inset-bottom))] border-t border-line bg-ivory">
        <div className="container-x flex h-[4.75rem] items-center gap-3">
          {view === "done" && (
            <button type="button" onClick={() => go("build")} aria-label={t.bar.back} className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-white/70 text-forest transition-colors hover:border-stone">
              <ArrowLeft className="size-4" aria-hidden />
            </button>
          )}
          <div className="min-w-0 flex-1">
            {view === "build" ? (
              <>
                <p className={cn("truncate text-[12px]", ready ? "font-semibold text-forest" : "text-ink-muted")} data-testid="bouquet-status">{status}</p>
                <div className="mt-1 h-1 w-full max-w-[220px] overflow-hidden rounded-full bg-line" aria-hidden><div className="h-full rounded-full bg-forest transition-[width] duration-500" style={{ width: `${progress * 100}%` }} /></div>
              </>
            ) : <p className="truncate text-[12px] text-ink-muted">{t.bar.plusDelivery}</p>}
            <p className="mt-1 text-[18px] font-semibold tabular-nums leading-tight text-ink" data-testid="bouquet-price">
              {total === null ? "–" : price(total)}
              <span className="ml-1.5 whitespace-nowrap text-[11.5px] font-normal text-ink-muted">{m.cart.vat[SMALL_BUSINESS ? "smallBusiness" : "standard"].short}</span>
            </p>
          </div>
          <Button type="button" size="lg" disabled={!canNext} onClick={() => (view === "done" ? addToCart() : go("done"))} icon={view === "done" ? <ShoppingBag className="size-4" aria-hidden /> : undefined} className="shrink-0 px-6! sm:px-8!" data-testid="bouquet-next">
            {view === "build" ? t.game.done : t.bar.addToCart}
          </Button>
        </div>
      </div>
    </div>
  );

}

function StageButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label}
      className="grid size-10 place-items-center rounded-full bg-white/90 text-forest shadow-soft transition-all active:scale-90 disabled:opacity-35">
      {children}
    </button>
  );
}

function DateOption({ on, onClick, title, sub, icon }: { on: boolean; onClick: () => void; title: string; sub: string; icon?: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={cn("flex min-h-[64px] min-w-0 flex-col justify-center rounded-md border px-3 py-2 text-left transition-all duration-300", on ? "border-forest bg-white shadow-soft" : "border-line bg-white/60 hover:border-stone")}>
      <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink">{icon}{title}</span>
      <span className="truncate text-[12px] text-ink-muted">{sub}</span>
    </button>
  );
}
