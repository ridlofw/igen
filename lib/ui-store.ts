// RUPA — state UI sementara (tidak disimpan): dialog top-up global (S10).
import { create } from "zustand";

type UiState = {
  topUpOpen: boolean;
  /** Kredit yang dibutuhkan aksi yang terhenti (untuk pesan di dialog); null = dibuka manual. */
  topUpNeeded: number | null;
  openTopUp: (needed?: number) => void;
  closeTopUp: () => void;
};

export const useUiStore = create<UiState>()((set) => ({
  topUpOpen: false,
  topUpNeeded: null,
  openTopUp: (needed) => set({ topUpOpen: true, topUpNeeded: needed ?? null }),
  closeTopUp: () => set({ topUpOpen: false }),
}));
