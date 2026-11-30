// RUPA — penjaga kredit untuk tombol AI (S10). Dipanggil di awal aksi AI: kredit cukup → true;
// kurang → membuka dialog top-up global dan mengembalikan false (aksi tidak jalan, tidak ada panggilan AI).
import { useRupaStore } from "./store";
import { useUiStore } from "./ui-store";

export function ensureCredits(cost: number): boolean {
  if (useRupaStore.getState().credits >= cost) return true;
  useUiStore.getState().openTopUp(cost);
  return false;
}
