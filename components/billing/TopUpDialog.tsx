"use client";

// Dialog top-up global (S10). Dibuka dari mana saja lewat useUiStore().openTopUp(needed) — mis. saat kredit habis
// dan tombol AI diklik. Dipasang SEKALI di layout. Setelah bayar simulasi, "Lanjut" menutup dialog dan user mengulang aksinya.
import Link from "next/link";
import { useState } from "react";
import { Coins } from "lucide-react";
import { Modal } from "@/components/brand/Modal";
import { formatRupiah, packsNeeded, TOPUP } from "@/lib/credits";
import { useRupaStore } from "@/lib/store";
import { useUiStore } from "@/lib/ui-store";
import { CheckoutPanel } from "./CheckoutPanel";

export function TopUpDialog() {
  const open = useUiStore((s) => s.topUpOpen);
  const needed = useUiStore((s) => s.topUpNeeded);
  const close = useUiStore((s) => s.closeTopUp);
  return (
    <Modal open={open} onClose={close} title="Isi ulang kredit">
      {open && <Body needed={needed} onClose={close} />}
    </Modal>
  );
}

function Body({ needed, onClose }: { needed: number | null; onClose: () => void }) {
  // Saldo dibekukan saat dialog dibuka supaya jumlah paket & teks tidak berubah di tengah checkout.
  const [startCredits] = useState(() => useRupaStore.getState().credits);
  const [paid, setPaid] = useState(false);
  const packs = needed !== null ? packsNeeded(startCredits, needed) : 1;
  return (
    <div className="flex flex-col gap-4" data-testid="topup-dialog">
      {!paid && needed !== null && (
        <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <Coins className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            Kreditmu tidak cukup: aksi ini butuh <strong>{needed} kredit</strong>, sisa kreditmu <strong>{startCredits}</strong>. Edit manual tetap gratis tanpa batas.
          </span>
        </p>
      )}
      {!paid && (
        <p className="text-sm text-muted-foreground">
          Top-up {formatRupiah(TOPUP.price)} untuk {TOPUP.credits} kredit. Mau lebih hemat tiap bulan?{" "}
          <Link href="/pricing" onClick={onClose} className="font-medium underline underline-offset-2">
            Lihat paket
          </Link>
          .
        </p>
      )}
      <CheckoutPanel item={{ kind: "topup", packs }} onDone={onClose} onCancel={onClose} onPaid={() => setPaid(true)} />
    </div>
  );
}
