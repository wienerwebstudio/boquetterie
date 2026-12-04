"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

/**
 * The bouquet being bound in "Strauß selbst binden". Kept for the browser session, so a reload
 * on the phone does not throw it away. Rehydrated by the page after mount (`skipHydration`), so
 * the first render matches the server's empty one.
 *
 * `order` = the blooms in the dome from the middle outwards (focal flowers, one entry per stem);
 * `stems` = how many of each flower, greenery and decoration included;
 * `spots` = greenery, fillers and decoration the customer moved by hand (`flowerId#n` → place).
 */
type Spots = Record<string, [number, number]>;
interface Snapshot { stems: Record<string, number>; order: string[]; spots: Spots }

/** `spots` after the `nth` stem of a flower left: its entry goes, the later stems of that flower move up. */
function withoutSpot(spots: Spots, flowerId: string, nth: number): Spots {
  const out: Spots = {};
  for (const [key, value] of Object.entries(spots)) {
    const at = key.lastIndexOf("#");
    const n = Number(key.slice(at + 1));
    if (key.slice(0, at) !== flowerId) out[key] = value;
    else if (n < nth) out[key] = value;
    else if (n > nth) out[`${flowerId}#${n - 1}`] = value;
  }
  return out;
}

export interface BouquetState extends Snapshot {
  paperId: string;
  /** Earlier states for "Rückgängig" (not persisted). */
  history: Snapshot[];
  setPaper: (paperId: string) => void;
  /** One more stem; `focal` blooms also take the next place in the dome. */
  add: (flowerId: string, focal: boolean) => void;
  /** Removes one stem: the bloom at `slot` or the `nth` stem of greenery/decoration; without either the last one of that flower. */
  remove: (flowerId: string, slot?: number, nth?: number) => void;
  swap: (a: number, b: number) => void;
  /** Greenery, a filler or decoration gets a place chosen by hand (`key` = `flowerId#n`). */
  place: (key: string, spot: [number, number]) => void;
  shuffle: () => void;
  clear: () => void;
  undo: () => void;
  /** Drops what the current config no longer offers (after rehydration). */
  prune: (paperIds: string[], flowers: { id: string; focal: boolean }[]) => void;
}

const MAX_HISTORY = 40;

export const useBouquet = create<BouquetState>()(
  persist(
    (set, get) => {
      const change = (next: Snapshot) => {
        const { stems, order, spots, history } = get();
        set({ ...next, history: [...history.slice(-MAX_HISTORY + 1), { stems, order, spots }] });
      };
      return {
        paperId: "",
        stems: {},
        order: [],
        spots: {},
        history: [],
        setPaper: (paperId) => set({ paperId }),
        add: (flowerId, focal) => {
          const { stems, order, spots } = get();
          change({ stems: { ...stems, [flowerId]: (stems[flowerId] ?? 0) + 1 }, order: focal ? [...order, flowerId] : order, spots });
        },
        remove: (flowerId, slot, nth) => {
          const { stems, order, spots } = get();
          const count = stems[flowerId];
          if (!count) return;
          const left = { ...stems };
          if (count <= 1) delete left[flowerId]; else left[flowerId]--;
          const at = slot !== undefined && order[slot] === flowerId ? slot : order.lastIndexOf(flowerId);
          const gone = nth !== undefined && nth >= 0 && nth < count ? nth : count - 1;
          change({ stems: left, order: at >= 0 ? order.filter((_, i) => i !== at) : order, spots: withoutSpot(spots, flowerId, gone) });
        },
        swap: (a, b) => {
          const { stems, order, spots } = get();
          if (a === b || !order[a] || !order[b]) return;
          const next = [...order];
          [next[a], next[b]] = [next[b], next[a]];
          change({ stems, order: next, spots });
        },
        place: (key, spot) => {
          const { stems, order, spots } = get();
          const at = key.lastIndexOf("#");
          if (at < 1 || !(Number(key.slice(at + 1)) < (stems[key.slice(0, at)] ?? 0))) return;
          if (spots[key]?.[0] === spot[0] && spots[key]?.[1] === spot[1]) return;
          change({ stems, order, spots: { ...spots, [key]: spot } });
        },
        shuffle: () => {
          const { stems, order, spots } = get();
          if (order.length < 2) return;
          const next = [...order];
          for (let i = next.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [next[i], next[j]] = [next[j], next[i]];
          }
          change({ stems, order: next, spots });
        },
        clear: () => { if (Object.keys(get().stems).length) change({ stems: {}, order: [], spots: {} }); },
        undo: () => {
          const { history } = get();
          const last = history.at(-1);
          if (last) set({ ...last, history: history.slice(0, -1) });
        },
        prune: (paperIds, flowers) => {
          const { paperId, stems, order } = get();
          const spots = get().spots && typeof get().spots === "object" ? get().spots : {};
          const known = new Map(flowers.map((f) => [f.id, f.focal]));
          const kept = Object.fromEntries(Object.entries(stems).filter(([id, q]) => known.has(id) && Number.isInteger(q) && q > 0 && q <= 40));
          // The arrangement must list exactly the focal stems; otherwise it is rebuilt flower by flower.
          const want: Record<string, number> = {};
          for (const [id, q] of Object.entries(kept)) if (known.get(id)) want[id] = q;
          const left = { ...want };
          let valid = Array.isArray(order);
          if (valid) for (const id of order) { if (!left[id]) { valid = false; break; } left[id]--; }
          if (valid) valid = Object.values(left).every((q) => q === 0);
          const nextOrder = valid ? order : Object.entries(want).flatMap(([id, q]) => Array<string>(q).fill(id));
          const paper = paperIds.includes(paperId) ? paperId : "";
          // Places only for stems that are still there and are not blooms of the dome.
          const keptSpots = Object.fromEntries(Object.entries(spots).filter(([key, v]) => {
            const at = key.lastIndexOf("#"), id = key.slice(0, at);
            return known.get(id) === false && Number(key.slice(at + 1)) < (kept[id] ?? 0) && Array.isArray(v) && v.length === 2 && v.every((n) => Number.isInteger(n) && n >= 0 && n < 62);
          }));
          const spotsChanged = Object.keys(keptSpots).length !== Object.keys(spots).length || spots !== get().spots;
          if (paper !== paperId || !valid || spotsChanged || Object.keys(kept).length !== Object.keys(stems).length) set({ paperId: paper, stems: kept, order: nextOrder, spots: keptSpots, history: [] });
        },
      };
    },
    {
      name: "blumora-bouquet",
      version: 2,
      storage: createJSONStorage(() => sessionStorage),
      partialize: (s) => ({ paperId: s.paperId, stems: s.stems, order: s.order, spots: s.spots }),
      skipHydration: true,
    },
  ),
);
