"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowLeft, CalendarDays, Check, Clock, MapPin, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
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
import { layoutBouquet } from "@/lib/bouquet-layout";
import {
  activeFlowers, activePapers, bouquetPreviewUrl, canAdd, checkBouquet, CONFIGURATOR_PATH, CONFIGURATOR_PRODUCT_ID,
  runningPrice, stemTotals, tierPrice,
} from "@/lib/configurator";
import { FLORIST_NOTE_MAX } from "@/lib/cart-helpers";
import { ordersPaused } from "@/lib/orders-paused";
import { routes } from "@/lib/urls";
import { cn } from "@/lib/format";
import { SMALL_BUSINESS } from "@/lib/vat";
import { events, track } from "@/components/analytics/track";

type Step = 0 | 1 | 2;

/**
 * "Strauß selbst binden": paper → flowers → summary. The picture is drawn live from the
 * selection (`layoutBouquet`); prices come from the configurator document and are computed
 * again on the server when the order is created.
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

  const [step, setStep] = useState<Step>(0);
  const storedPaperId = useBouquet((s) => s.paperId);
  const stems = useBouquet((s) => s.stems);
  const setPaperId = useBouquet((s) => s.setPaper);
  const setCount = useBouquet((s) => s.setCount);
  const clearStems = useBouquet((s) => s.clearStems);
  // With a single paper there is nothing to choose: it is preselected.
  const paperId = storedPaperId || (papers.length === 1 ? papers[0].id : "");
  const [group, setGroup] = useState(groups[0]?.id ?? "");
  const [floristNote, setFloristNote] = useState("");
  const [announce, setAnnounce] = useState("");
  const started = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The selection of this browser session comes back after mount (the server renders the empty builder).
  useEffect(() => {
    void Promise.resolve(useBouquet.persist.rehydrate()).then(() => useBouquet.getState().prune(papers.map((p) => p.id), flowers.map((f) => f.id)));
  }, [papers, flowers]);

  const sel: BouquetSelection = useMemo(() => ({ paperId, stems }), [paperId, stems]);
  const paper = papers.find((p) => p.id === paperId) ?? null;
  const layers = useMemo(() => layoutBouquet(config, { paperId: paperId || papers[0]?.id || "", stems }), [config, paperId, papers, stems]);
  const totals = stemTotals(config, stems);
  const total = runningPrice(config, sel);
  const checked = paper ? checkBouquet(config, sel) : null;
  const missing = Math.max(0, config.minStems - totals.counted);
  const chosen = flowers.filter((f) => (stems[f.id] ?? 0) > 0);
  const countText = (n: number) => plural(locale, n, t.flowers.count);
  const paused = ordersPaused();
  const pricesComplete = total !== null;

  const alt = paper
    ? chosen.length
      ? fmt(t.preview.alt, { paper: paperName(paper), list: chosen.map((f) => `${stems[f.id]} × ${nameOf(f)}`).join(", ") })
      : fmt(t.preview.altEmpty, { paper: paperName(paper) })
    : t.preview.label;

  const go = (next: Step) => {
    setStep(next);
    if (next === 2) track(events.configuratorCompleted, { stems: totals.total, flowers: chosen.length, value: total ?? 0 });
    // Move focus to the step heading so keyboard and screen-reader users land in the new step.
    requestAnimationFrame(() => { headingRef.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: "smooth" }); });
  };

  const change = (flower: ConfiguratorFlower, delta: 1 | -1) => {
    const before = stems[flower.id] ?? 0;
    if (delta === 1 && !canAdd(config, stems, flower)) return;
    const after = Math.max(0, before + delta);
    setCount(flower.id, after);
    if (delta === 1) {
      if (!started.current) { started.current = true; track(events.configuratorStarted, { paper: paperId || "none" }); }
      track(events.configuratorFlowerAdded, { flower_id: flower.id, group: flower.group });
    }
    setAnnounce(`${nameOf(flower)}: ${after}. ${countText(totals.total + delta)}`);
  };

  /* ---------- delivery (step 3) ---------- */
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
    if (step !== 2 || prefilled.current || !ctx.postalCode) return;
    prefilled.current = true;
    if (isValidAustrianPostalCode(ctx.postalCode)) void runCheck(ctx.postalCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the summary opens
  }, [step, ctx.postalCode]);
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

  const stepNames = [t.steps.paper, t.steps.flowers, t.steps.summary];
  const canNext = step === 0 ? Boolean(paper) : step === 1 ? missing === 0 && totals.counted > 0 && totals.counted <= config.maxStems : Boolean(checked?.ok) && !paused;
  const nextLabel = step === 0 ? t.bar.toFlowers : step === 1 ? t.bar.next : t.bar.addToCart;
  const barHint = step === 1 && missing > 0 && totals.counted > 0
    ? plural(locale, missing, t.flowers.needMore)
    : step === 2 ? t.bar.plusDelivery
    : totals.total > 0 ? fmt(t.bar.parts, { stems: countText(totals.total) }) : t.flowers.empty;

  return (
    <div className="pb-28" data-testid="bouquet-builder">
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>

      {preview && <p className="mb-5 rounded-md border border-line bg-sage px-4 py-3 text-[13.5px] leading-relaxed text-sage-700" data-testid="configurator-preview-banner">{t.previewBanner}</p>}
      {!pricesComplete && <p className="mb-5 rounded-md border border-line bg-ivory-100 px-4 py-3 text-[13.5px] leading-relaxed text-ink-muted" role="status">{t.pricesMissing}</p>}

      {/* ---------- Steps ---------- */}
      <ol aria-label={t.steps.label} className="mb-6 grid grid-cols-3 gap-2">
        {stepNames.map((name, i) => {
          const reachable = i < step;
          return (
            <li key={name} aria-current={i === step ? "step" : undefined} className={cn("border-t-2 pt-2 text-[11.5px] font-semibold uppercase tracking-[0.1em]", i === step ? "border-forest text-forest" : i < step ? "border-forest/50 text-forest/70" : "border-line text-ink-soft")}>
              {reachable ? <button type="button" onClick={() => go(i as Step)} className="uppercase tracking-[0.1em] underline-offset-4 hover:underline">{i + 1} {name}</button> : <span>{i + 1} {name}</span>}
            </li>
          );
        })}
      </ol>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-12">
        {/* ---------- Picture ---------- */}
        {/* While choosing flowers the picture stays in view: small beside the count on the phone, large in its own column on desktop. */}
        <div className={cn("lg:sticky lg:top-28 lg:self-start", step === 1 && "sticky top-[4.25rem] z-20 -mx-5 bg-ivory px-5 pb-2 pt-1 sm:mx-0 sm:px-0 lg:top-28 lg:bg-transparent lg:p-0")}>
          <div className={cn("relative overflow-hidden rounded-lg border border-line bg-gradient-to-b from-ivory-100 to-ivory-200", step === 1 && "flex h-[172px] items-center gap-4 pl-2 pr-4 lg:block lg:h-auto lg:px-0")}>
            <BouquetPreview layers={layers} alt={alt} className={cn(step === 1 ? "w-[156px] shrink-0 lg:mx-auto lg:w-full lg:max-w-[460px]" : "mx-auto w-full max-w-[210px] sm:max-w-[340px] lg:max-w-[460px]")} />
            {step === 1 && (
              <div className="min-w-0 lg:absolute lg:bottom-3 lg:left-3 lg:rounded-full lg:bg-white/85 lg:px-3.5 lg:py-1.5" data-testid="stem-count">
                <p className="font-serif text-[26px] leading-none text-ink lg:inline lg:font-sans lg:text-[12.5px] lg:font-semibold lg:text-forest">{countText(totals.counted)}</p>
                <p className="mt-1.5 text-[12.5px] text-ink-muted lg:ml-1.5 lg:mt-0 lg:inline lg:font-semibold lg:text-forest"><span className="hidden lg:inline">· </span>{fmt(t.flowers.range, { min: config.minStems, max: config.maxStems })}</p>
                {totals.counted >= config.maxStems
                  ? <p className="mt-2 text-[12.5px] font-semibold text-forest lg:hidden" role="status">{t.flowers.maxReached}</p>
                  : missing > 0 && totals.counted > 0 && <p className="mt-2 text-[12.5px] font-semibold text-burgundy lg:hidden">{plural(locale, missing, t.flowers.needMore)}</p>}
              </div>
            )}
          </div>
        </div>

        {/* ---------- Step content ---------- */}
        <div className="min-w-0" data-fab-avoid>
          {step === 0 && (
            <section aria-labelledby={`${uid}-h`}>
              <h2 id={`${uid}-h`} ref={headingRef} tabIndex={-1} className="display-3 text-ink outline-none">{t.paper.title}</h2>
              <div role="group" aria-label={t.paper.group} className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {papers.map((p) => {
                  const on = p.id === paperId;
                  return (
                    <button key={p.id} type="button" aria-pressed={on} data-testid={`paper-${p.id}`} onClick={() => setPaperId(p.id)}
                      className={cn("flex min-h-[72px] items-center gap-3 rounded-md border px-4 py-3 text-left transition-all duration-300", on ? "border-forest bg-white shadow-soft" : "border-line bg-white/60 hover:border-stone")}>
                      <span className="size-9 shrink-0 rounded-full border border-black/10" style={{ backgroundColor: p.swatch }} aria-hidden />
                      <span className="min-w-0">
                        <span className="block text-[14.5px] font-semibold text-ink">{paperName(p)}</span>
                        <span className="block text-[12.5px] text-ink-muted">{typeof p.price !== "number" ? t.flowers.priceMissing : p.price === 0 ? t.paper.included : price(p.price)}</span>
                      </span>
                      {on && <Check className="ml-auto size-4 shrink-0 text-forest" aria-hidden />}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {step === 1 && (
            <section aria-labelledby={`${uid}-h`}>
              <div className="flex items-baseline justify-between gap-3">
                <h2 id={`${uid}-h`} ref={headingRef} tabIndex={-1} className="display-3 text-ink outline-none">{t.flowers.title}</h2>
                {totals.total > 0 && (
                  <button type="button" onClick={clearStems} className="inline-flex shrink-0 items-center gap-1.5 text-[13px] text-ink-muted underline-offset-4 hover:text-danger hover:underline">
                    <Trash2 className="size-3.5" aria-hidden /> {t.flowers.clear}
                  </button>
                )}
              </div>
              {!config.greenCounts && <p className="mt-1 text-[13px] text-ink-muted">{t.flowers.greenNote}</p>}

              {/* Filter buttons, not tabs: one list, the chosen group decides what it shows. */}
              <div role="group" aria-label={t.flowers.groups} className="sticky top-[calc(4.25rem+184px)] z-10 -mx-5 mt-3 flex gap-2 overflow-x-auto bg-ivory px-5 pb-2.5 pt-1 [scrollbar-width:none] sm:mx-0 sm:px-0 lg:static lg:flex-wrap lg:bg-transparent">
                {groups.map((g) => {
                  const on = g.id === group;
                  const n = flowers.filter((f) => f.group === g.id).reduce((s, f) => s + (stems[f.id] ?? 0), 0);
                  return (
                    <button key={g.id} type="button" aria-pressed={on} data-testid={`group-${g.id}`} onClick={() => setGroup(g.id)}
                      className={cn("inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-[13.5px] font-semibold transition-colors", on ? "border-forest bg-forest text-ivory" : "border-line bg-white/70 text-ink hover:border-stone")}>
                      {groupName(g)}
                      {n > 0 && <span className={cn("grid min-w-5 place-items-center rounded-full px-1 text-[11px] tabular-nums", on ? "bg-ivory text-forest" : "bg-forest text-ivory")}>{n}</span>}
                    </button>
                  );
                })}
              </div>

              <ul aria-label={groupName(groups.find((g) => g.id === group) ?? { id: group, name: "" })} className="mt-3 grid grid-cols-2 gap-2.5 min-[420px]:grid-cols-3">
                {flowers.filter((f) => f.group === group).map((f) => {
                  const n = stems[f.id] ?? 0;
                  const unit = tierPrice(config, f);
                  const addable = canAdd(config, stems, f);
                  const name = nameOf(f);
                  return (
                    <li key={f.id} data-testid={`flower-${f.id}`} className={cn("relative flex flex-col rounded-md border bg-white/70 p-2 text-center transition-colors", n > 0 ? "border-forest bg-white" : "border-line")}>
                      <div className="relative h-[84px] overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element -- transparent cut-out, shown at its top (the bloom) */}
                        <img src={f.image} alt="" loading="lazy" decoding="async" className="absolute left-1/2 top-0 h-[180px] w-auto max-w-none -translate-x-1/2" />
                      </div>
                      <p className="mt-1.5 text-[12.5px] font-semibold leading-snug text-ink">{name}</p>
                      <p className="text-[12px] tabular-nums text-ink-muted">{unit === null ? t.flowers.priceMissing : fmt(t.flowers.perStem, { price: price(unit) })}</p>
                      <div className="mt-auto flex items-center justify-center gap-1.5 pt-1.5">
                        {n > 0 && (
                          <>
                            <button type="button" onClick={() => change(f, -1)} aria-label={fmt(t.flowers.remove, { name })} className="grid size-10 place-items-center rounded-full border border-line bg-ivory text-forest transition-colors hover:border-stone">
                              <Minus className="size-4" aria-hidden />
                            </button>
                            <span className="min-w-6 text-[14px] font-semibold tabular-nums text-ink" aria-label={fmt(t.flowers.inBouquet, { count: n })}>{n}</span>
                          </>
                        )}
                        <button type="button" onClick={() => change(f, 1)} disabled={!addable} aria-label={fmt(t.flowers.add, { name })} className="grid size-10 place-items-center rounded-full bg-forest text-ivory transition-colors hover:bg-forest-700 disabled:opacity-35">
                          <Plus className="size-4" aria-hidden />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {totals.counted >= config.maxStems && <p className="mt-3 hidden text-[13px] text-ink-muted lg:block" role="status">{t.flowers.maxReached}</p>}
            </section>
          )}

          {step === 2 && paper && (
            <section aria-labelledby={`${uid}-h`}>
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
              <button type="button" onClick={() => go(1)} className="mt-2 text-[13px] text-forest underline underline-offset-4">{t.summary.edit}</button>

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
        </div>
      </div>

      {/* ---------- Price bar ---------- */}
      <div data-fab-lift className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ivory/95 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-10px_30px_-20px_rgba(35,35,31,0.3)] backdrop-blur-md">
        <div className="container-x flex items-center gap-3">
          {step > 0 && (
            <button type="button" onClick={() => go((step - 1) as Step)} aria-label={t.bar.back} className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-white/70 text-forest transition-colors hover:border-stone">
              <ArrowLeft className="size-4" aria-hidden />
            </button>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] text-ink-muted">{barHint}</p>
            <p className="text-[18px] font-semibold tabular-nums leading-tight text-ink" data-testid="bouquet-price">
              {total === null ? "–" : price(total)}
              <span className="ml-1.5 whitespace-nowrap text-[11.5px] font-normal text-ink-muted">{m.cart.vat[SMALL_BUSINESS ? "smallBusiness" : "standard"].short}</span>
            </p>
          </div>
          <Button type="button" size="lg" disabled={!canNext} onClick={() => (step === 2 ? addToCart() : go((step + 1) as Step))} icon={step === 2 ? <ShoppingBag className="size-4" aria-hidden /> : undefined} className="shrink-0 px-5! sm:px-7!" data-testid="bouquet-next">
            {nextLabel}
          </Button>
        </div>
      </div>
    </div>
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
