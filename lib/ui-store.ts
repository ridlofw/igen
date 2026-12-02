// IGEN — state UI sementara (tidak disimpan): dialog top-up & modal login demo global.
import { create } from "zustand";

type UiState = {
  topUpOpen: boolean;
  /** Kredit yang dibutuhkan aksi yang terhenti (untuk pesan di dialog); null = dibuka manual. */
  topUpNeeded: number | null;
  openTopUp: (needed?: number) => void;
  closeTopUp: () => void;
  loginOpen: boolean;
  openLogin: () => void;
  closeLogin: () => void;
};

export const useUiStore = create<UiState>()((set) => ({
  topUpOpen: false,
  topUpNeeded: null,
  openTopUp: (needed) => set({ topUpOpen: true, topUpNeeded: needed ?? null }),
  closeTopUp: () => set({ topUpOpen: false }),
  loginOpen: false,
  openLogin: () => set({ loginOpen: true }),
  closeLogin: () => set({ loginOpen: false }),
}));
