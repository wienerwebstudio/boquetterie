"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

/**
 * Selection in "Strauß selbst binden". Kept for the browser session, so a reload on the phone
 * does not throw the bouquet away. Rehydrated by the page after mount (`skipHydration`), so
 * the first render matches the server's empty one.
 */
export interface BouquetState {
  paperId: string;
  stems: Record<string, number>;
  setPaper: (paperId: string) => void;
  setCount: (flowerId: string, count: number) => void;
  clearStems: () => void;
  /** Drops what the current config no longer offers (after rehydration). */
  prune: (paperIds: string[], flowerIds: string[]) => void;
}

export const useBouquet = create<BouquetState>()(
  persist(
    (set, get) => ({
      paperId: "",
      stems: {},
      setPaper: (paperId) => set({ paperId }),
      setCount: (flowerId, count) => {
        const stems = { ...get().stems };
        if (count <= 0) delete stems[flowerId]; else stems[flowerId] = count;
        set({ stems });
      },
      clearStems: () => set({ stems: {} }),
      prune: (paperIds, flowerIds) => {
        const { paperId, stems } = get();
        const kept = Object.fromEntries(Object.entries(stems).filter(([id, q]) => flowerIds.includes(id) && Number.isInteger(q) && q > 0 && q <= 40));
        const paper = paperIds.includes(paperId) ? paperId : paperIds.length === 1 ? paperIds[0] : "";
        if (paper !== paperId || Object.keys(kept).length !== Object.keys(stems).length) set({ paperId: paper, stems: kept });
      },
    }),
    {
      name: "blumora-bouquet",
      storage: createJSONStorage(() => sessionStorage),
      partialize: (s) => ({ paperId: s.paperId, stems: s.stems }),
      skipHydration: true,
    },
  ),
);
