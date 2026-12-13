"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  ClipboardList,
  Minus,
  Package,
  Plus,
  QrCode,
  Receipt,
  Search,
  ShoppingCart,
  Tag,
  Trash2,
  TriangleAlert,
  Wallet,
  X,
} from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { calculateTotal, formatRupiah, parseRupiahInput } from "@/domain/money";
import { validateField } from "@/domain/validation";
import { cx } from "@/lib/cx";
import type { CashierWorkspaceData } from "@/server/queries/cashier";
import {
  checkVoucherAction,
  processDirectSaleAction,
  processWorkOrderPaymentAction,
} from "../actions";
import type { CashierPaymentMethod } from "../validation";

type ActiveMode = "wo" | "direct" | "history";

type DirectCartItem = {
  sparepartId: string;
  code: string;
  name: string;
  unit: string;
  stock: number;
  unitPrice: number;
  quantity: number;
};

type AppliedVoucher = {
  code: string;
  discountType: "NOMINAL" | "PERSEN";
  discountValue: number;
  maxDiscount: number | null;
  minTransaction: number;
  discountAmount: number;
};

const QUICK_CASH_BASE = [50_000, 100_000, 500_000];

const METHOD_OPTIONS: ReadonlyArray<{ value: CashierPaymentMethod; label: string }> = [
  { value: "TUNAI", label: "Tunai" },
  { value: "TRANSFER", label: "Transfer" },
  { value: "QRIS", label: "QRIS" },
];

/**
 * Format bilangan bulat menjadi teks ribuan Indonesia (mis. 2000000 -> "2.000.000").
 */
function formatDots(value: number): string {
  return value.toLocaleString("id-ID");
}

/**
 * Ruang kerja Kasir / Transaksi mengikuti panel tengah-kiri referensi Model A.
 * Mendukung pembayaran Work Order, penjualan sparepart langsung, validasi voucher Regex,
 * perhitungan kembalian real-time, serta riwayat nota.
 */
export function CashierWorkspace({ data }: { data: CashierWorkspaceData }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [pendingPay, startPayTransition] = useTransition();
  const [pendingVoucher, startVoucherTransition] = useTransition();

  const initialMode: ActiveMode =
    data.preselectedWoId || data.payableWorkOrders.length > 0 ? "wo" : "direct";

  const [mode, setMode] = useState<ActiveMode>(initialMode);
  const [selectedWoId, setSelectedWoId] = useState<string>(
    data.preselectedWoId ?? data.payableWorkOrders[0]?.id ?? "",
  );
  const [woFilter, setWoFilter] = useState("");

  // State penjualan sparepart langsung
  const [directCart, setDirectCart] = useState<DirectCartItem[]>([]);
  const [selectedPartId, setSelectedPartId] = useState<string>(
    data.spareparts.find((part) => part.stock > 0)?.id ?? data.spareparts[0]?.id ?? "",
  );
  const [addQty, setAddQty] = useState("1");
  const [directCustomerId, setDirectCustomerId] = useState("");

  // State voucher & pembayaran
  const [voucherInput, setVoucherInput] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<AppliedVoucher | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<CashierPaymentMethod>("TUNAI");
  const [amountInput, setAmountInput] = useState("");
  const [referenceInput, setReferenceInput] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);

  const filteredWorkOrders = useMemo(() => {
    const q = woFilter.trim().toLowerCase();
    if (!q) return data.payableWorkOrders;
    return data.payableWorkOrders.filter(
      (wo) =>
        wo.code.toLowerCase().includes(q) ||
        wo.plateNumber.toLowerCase().includes(q) ||
        wo.customerName.toLowerCase().includes(q) ||
        wo.vehicleLabel.toLowerCase().includes(q),
    );
  }, [data.payableWorkOrders, woFilter]);

  const activeWo = useMemo(
    () => data.payableWorkOrders.find((wo) => wo.id === selectedWoId) ?? null,
    [data.payableWorkOrders, selectedWoId],
  );

  const subtotal = useMemo(() => {
    if (mode === "wo") return activeWo?.subtotal ?? 0;
    if (mode === "direct") {
      return directCart.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0);
    }
    return 0;
  }, [mode, activeWo, directCart]);

  // Hitung ulang diskon aktif bila subtotal berubah
  const effectiveDiscount = useMemo(() => {
    if (!appliedVoucher || subtotal < appliedVoucher.minTransaction) return 0;
    let amount =
      appliedVoucher.discountType === "NOMINAL"
        ? appliedVoucher.discountValue
        : Math.floor((subtotal * appliedVoucher.discountValue) / 100);
    if (appliedVoucher.discountType === "PERSEN" && appliedVoucher.maxDiscount != null) {
      amount = Math.min(amount, appliedVoucher.maxDiscount);
    }
    return Math.max(0, Math.min(amount, subtotal));
  }, [appliedVoucher, subtotal]);

  const voucherStillMeetsMin = !appliedVoucher || subtotal >= appliedVoucher.minTransaction;
  const total = calculateTotal(subtotal, effectiveDiscount);

  const parsedAmountReceived = useMemo(() => {
    if (paymentMethod !== "TUNAI") return total;
    if (!amountInput.trim()) return null;
    try {
      return parseRupiahInput(amountInput);
    } catch {
      return Number.NaN;
    }
  }, [paymentMethod, amountInput, total]);

  const changePreview = useMemo(() => {
    if (paymentMethod !== "TUNAI") return 0;
    if (parsedAmountReceived === null || Number.isNaN(parsedAmountReceived)) return null;
    return parsedAmountReceived - total;
  }, [paymentMethod, parsedAmountReceived, total]);

  const hasInsufficientStockWo = useMemo(() => {
    if (!activeWo) return false;
    return activeWo.items.some(
      (item) => item.type === "SPAREPART" && item.availableStock !== null && item.availableStock < item.quantity,
    );
  }, [activeWo]);

  const resetVoucherAndErrors = () => {
    setVoucherInput("");
    setAppliedVoucher(null);
    setVoucherError(null);
    setSubmitError(null);
  };

  const handleModeSwitch = (next: ActiveMode) => {
    setMode(next);
    setSubmitError(null);
    setVoucherInput("");
    setVoucherError(null);
    setAppliedVoucher(null);
    setAmountInput("");
    setReferenceInput("");
  };

  const handleSelectWo = (woId: string) => {
    setSelectedWoId(woId);
    resetVoucherAndErrors();
    setAmountInput("");
  };

  const handleAddDirectPart = () => {
    setSubmitError(null);
    const part = data.spareparts.find((item) => item.id === selectedPartId);
    if (!part) return;
    const qty = /^\d+$/.test(addQty.trim()) ? Number(addQty.trim()) : 0;
    if (qty < 1) {
      setSubmitError("Jumlah sparepart minimal 1.");
      return;
    }
    if (part.stock < 1) {
      setSubmitError(`Stok ${part.name} sedang habis (0).`);
      return;
    }

    setDirectCart((prev) => {
      const existing = prev.find((item) => item.sparepartId === part.id);
      if (existing) {
        return prev.map((item) =>
          item.sparepartId === part.id
            ? { ...item, quantity: item.quantity + qty }
            : item,
        );
      }
      return [
        ...prev,
        {
          sparepartId: part.id,
          code: part.code,
          name: part.name,
          unit: part.unit,
          stock: part.stock,
          unitPrice: part.sellingPrice,
          quantity: qty,
        },
      ];
    });
    setAddQty("1");
  };

  const handleUpdateDirectQty = (sparepartId: string, delta: number) => {
    setSubmitError(null);
    setDirectCart((prev) =>
      prev
        .map((item) =>
          item.sparepartId === sparepartId
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveDirectItem = (sparepartId: string) => {
    setSubmitError(null);
    setDirectCart((prev) => prev.filter((item) => item.sparepartId !== sparepartId));
  };

  const handleApplyVoucher = () => {
    setVoucherError(null);
    setSubmitError(null);
    const raw = voucherInput.trim();
    if (!raw) {
      setAppliedVoucher(null);
      return;
    }
    const regexCheck = validateField("voucherCode", raw);
    if (!regexCheck.valid) {
      setAppliedVoucher(null);
      setVoucherError(regexCheck.message);
      return;
    }
    if (subtotal <= 0) {
      setVoucherError("Pilih item transaksi terlebih dahulu sebelum memakai voucher.");
      return;
    }

    startVoucherTransition(async () => {
      const result = await checkVoucherAction(regexCheck.value, subtotal);
      if (!result.ok) {
        setAppliedVoucher(null);
        setVoucherError(result.message);
        return;
      }
      setVoucherInput(result.voucher.code);
      setAppliedVoucher(result.voucher);
      showToast(`Voucher ${result.voucher.code} diterapkan!`, "success");
    });
  };

  const handleClearVoucher = () => {
    setVoucherInput("");
    setAppliedVoucher(null);
    setVoucherError(null);
  };

  const handlePaySubmit = () => {
    setSubmitError(null);

    if (mode === "wo" && !activeWo) {
      setSubmitError("Pilih Work Order berstatus Selesai terlebih dahulu.");
      return;
    }
    if (mode === "direct" && directCart.length === 0) {
      setSubmitError("Tambahkan minimal 1 sparepart ke keranjang.");
      return;
    }
    if (paymentMethod === "TUNAI" && !amountInput.trim()) {
      setSubmitError("Masukkan nominal uang diterima terlebih dahulu.");
      return;
    }

    const voucherCodeToSend =
      appliedVoucher && voucherStillMeetsMin
        ? appliedVoucher.code
        : voucherInput.trim() || undefined;

    startPayTransition(async () => {
      const result =
        mode === "wo"
          ? await processWorkOrderPaymentAction({
              workOrderId: activeWo!.id,
              paymentMethod,
              amountReceived: paymentMethod === "TUNAI" ? amountInput : undefined,
              voucherCode: voucherCodeToSend,
              reference: paymentMethod === "TUNAI" ? undefined : referenceInput,
            })
          : await processDirectSaleAction({
              items: directCart.map((item) => ({
                sparepartId: item.sparepartId,
                quantity: item.quantity,
              })),
              customerId: directCustomerId || null,
              paymentMethod,
              amountReceived: paymentMethod === "TUNAI" ? amountInput : undefined,
              voucherCode: voucherCodeToSend,
              reference: paymentMethod === "TUNAI" ? undefined : referenceInput,
            });

      if (!result.ok) {
        setSubmitError(result.message);
        showToast(result.message, "error");
        return;
      }

      showToast(result.message, "success");
      router.push(`/kasir/nota/${result.transactionId}?baru=1`);
    });
  };

  const quickCashOptions = useMemo(() => {
    const roundedMillion = total > 500_000 ? Math.ceil(total / 500_000) * 500_000 : null;
    const vals = [...QUICK_CASH_BASE];
    if (roundedMillion && !vals.includes(roundedMillion)) {
      vals.push(roundedMillion);
    }
    return vals;
  }, [total]);

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-3.5 md:gap-4">
      {/* Header Transaksi Kasir (Model A) */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <Link
            href="/beranda"
            className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-control border border-border bg-surface text-ink transition-colors hover:border-teal hover:bg-teal-soft/50"
            aria-label="Kembali ke Beranda"
          >
            <ArrowLeft className="size-4.5" aria-hidden />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                Transaksi Kasir
              </h1>
              {data.demoData && (
                <span className="rounded-full border border-orange/30 bg-orange-soft px-2.5 py-0.5 text-[11px] font-semibold text-orange-strong">
                  Data demo
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm text-muted">
              Proses pembayaran servis atau pembelian sparepart.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleModeSwitch(mode === "history" ? "wo" : "history")}
          className={cx(
            "inline-flex h-10 items-center gap-2 self-start rounded-control border px-3.5 text-xs font-bold transition-colors sm:self-auto",
            mode === "history"
              ? "border-teal bg-teal-soft text-teal-strong"
              : "border-border bg-surface text-ink hover:border-teal hover:text-teal-strong",
          )}
        >
          <Receipt className="size-4" aria-hidden />
          Riwayat Nota ({data.recentTransactions.length})
        </button>
      </div>

      {/* Kartu Utama Kasir */}
      <Card className="p-4 sm:p-4.5">
        {/* Tab Mode Transaksi persis Model A */}
        <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-border pb-3">
          <button
            type="button"
            onClick={() => handleModeSwitch("wo")}
            className={cx(
              "inline-flex h-10 items-center gap-2 rounded-control px-4 text-sm font-bold transition-colors",
              mode === "wo"
                ? "bg-cta-orange text-white shadow-[0_2px_8px_rgb(234_125_24_/_0.30)]"
                : "border border-border bg-surface text-ink hover:bg-canvas",
            )}
          >
            <ClipboardList className="size-4" aria-hidden />
            Dari Work Order ({data.payableWorkOrders.length})
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch("direct")}
            className={cx(
              "inline-flex h-10 items-center gap-2 rounded-control px-4 text-sm font-bold transition-colors",
              mode === "direct"
                ? "bg-cta-orange text-white shadow-[0_2px_8px_rgb(234_125_24_/_0.30)]"
                : "border border-border bg-surface text-ink hover:bg-canvas",
            )}
          >
            <ShoppingCart className="size-4" aria-hidden />
            Penjualan Sparepart
          </button>
        </div>

        {/* MODE 3: RIWAYAT NOTA */}
        {mode === "history" ? (
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-heading text-base font-extrabold text-ink">
                Nota Transaksi Terbaru
              </h2>
              <Button variant="secondary" size="sm" onClick={() => handleModeSwitch("wo")}>
                Kembali ke Kasir
              </Button>
            </div>
            {data.recentTransactions.length === 0 ? (
              <p className="rounded-control border border-dashed border-border bg-canvas/50 px-4 py-8 text-center text-sm text-muted">
                Belum ada transaksi lunas yang tercatat.
              </p>
            ) : (
              <>
                <div className="-mx-4 hidden overflow-x-auto sm:-mx-5 md:block">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-y border-border bg-canvas/85 text-[11px] font-semibold tracking-wider text-muted uppercase">
                        <th className="py-2.5 pr-3 pl-5">No. Nota</th>
                        <th className="py-2.5 pr-3">Tanggal</th>
                        <th className="py-2.5 pr-3">Sumber</th>
                        <th className="py-2.5 pr-3">Pelanggan</th>
                        <th className="py-2.5 pr-3">Metode</th>
                        <th className="py-2.5 pr-3 text-right">Total</th>
                        <th className="py-2.5 pr-5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/80">
                      {data.recentTransactions.map((row) => (
                        <tr key={row.id} className="hover:bg-canvas/45">
                          <td className="py-3 pr-3 pl-5 font-mono text-xs font-bold text-teal-strong">
                            {row.invoiceNumber}
                          </td>
                          <td className="py-3 pr-3 text-xs text-muted">{row.createdAtLabel}</td>
                          <td className="py-3 pr-3 text-xs font-semibold text-ink">
                            {row.workOrderCode ? (
                              <span>
                                {row.workOrderCode}{" "}
                                <span className="text-muted">({row.plateNumber})</span>
                              </span>
                            ) : (
                              <span className="text-muted">Penjualan Langsung</span>
                            )}
                          </td>
                          <td className="py-3 pr-3 text-xs text-ink">{row.customerName}</td>
                          <td className="py-3 pr-3">
                            <span className="rounded-full bg-teal-soft px-2.5 py-0.5 text-[11px] font-bold text-teal-strong">
                              {row.method}
                            </span>
                          </td>
                          <td className="tabular py-3 pr-3 text-right font-bold text-ink">
                            {formatRupiah(row.total)}
                          </td>
                          <td className="py-3 pr-5 text-right">
                            <Link
                              href={`/kasir/nota/${row.id}`}
                              className={buttonClasses("secondary", "sm", "h-8 px-2.5 text-xs")}
                            >
                              Lihat Nota
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <ul className="flex flex-col gap-2.5 md:hidden">
                  {data.recentTransactions.map((row) => (
                    <li key={row.id} className="rounded-control border border-border bg-surface p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-xs font-bold text-teal-strong">{row.invoiceNumber}</p>
                          <p className="mt-0.5 text-sm font-bold text-ink">{row.customerName}</p>
                          <p className="text-xs text-muted">
                            {row.workOrderCode ? `${row.workOrderCode} • ${row.plateNumber}` : "Penjualan Langsung"}
                          </p>
                        </div>
                        <span className="rounded-full bg-teal-soft px-2 py-0.5 text-[11px] font-bold text-teal-strong">
                          {row.method}
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between border-t border-border/70 pt-2">
                        <span className="tabular text-sm font-extrabold text-ink">
                          {formatRupiah(row.total)}
                        </span>
                        <Link
                          href={`/kasir/nota/${row.id}`}
                          className={buttonClasses("secondary", "sm", "h-8 px-3 text-xs")}
                        >
                          Lihat Nota
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3.5">
            {submitError && (
              <p
                role="alert"
                className="flex items-center gap-2 rounded-control border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-sm font-semibold text-danger-strong"
              >
                <TriangleAlert className="size-4 shrink-0" aria-hidden />
                <span>{submitError}</span>
              </p>
            )}

            {/* AREA PILIH SUMBER TRANSAKSI */}
            {mode === "wo" ? (
              <div className="flex flex-col gap-3">
                {data.payableWorkOrders.length === 0 ? (
                  <div className="rounded-control border border-dashed border-border bg-canvas/60 px-4 py-7 text-center">
                    <p className="text-sm font-bold text-ink">
                      Tidak ada Work Order berstatus Selesai yang menunggu pembayaran.
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Selesaikan pekerjaan di papan Work Order terlebih dahulu, atau buat transaksi penjualan sparepart langsung.
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      <Link href="/work-order" className={buttonClasses("secondary", "sm")}>
                        Buka Papan Work Order
                      </Link>
                      <Button variant="primary" size="sm" onClick={() => handleModeSwitch("direct")}>
                        Penjualan Sparepart Langsung
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="grid gap-2.5 sm:grid-cols-[1fr_minmax(0,180px)]">
                      <div className="flex flex-col gap-1">
                        <label htmlFor="pilih-wo-kasir" className="text-xs font-bold text-ink">
                          Pilih Work Order Siap Bayar
                        </label>
                        <select
                          id="pilih-wo-kasir"
                          value={selectedWoId}
                          onChange={(event) => handleSelectWo(event.target.value)}
                          className="h-11 w-full rounded-control border border-border bg-surface px-3 text-sm font-semibold text-ink outline-none focus:border-teal"
                        >
                          {filteredWorkOrders.map((wo) => (
                            <option key={wo.id} value={wo.id}>
                              {wo.code} — {wo.plateNumber} ({wo.vehicleLabel}) • {wo.customerName}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label htmlFor="cari-wo-kasir" className="text-xs font-bold text-ink">
                          Filter Cepat
                        </label>
                        <div className="flex h-11 items-center gap-2 rounded-control border border-border bg-canvas/70 px-3 focus-within:border-teal focus-within:bg-surface">
                          <Search className="size-4 shrink-0 text-muted" aria-hidden />
                          <input
                            id="cari-wo-kasir"
                            type="search"
                            value={woFilter}
                            onChange={(event) => setWoFilter(event.target.value)}
                            placeholder="Plat / nama..."
                            className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-placeholder"
                          />
                        </div>
                      </div>
                    </div>

                    {activeWo && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-teal/20 bg-teal-soft/45 px-3.5 py-2.5 text-xs">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-ink">
                          <span>
                            <strong className="font-bold">{activeWo.plateNumber}</strong> • {activeWo.vehicleLabel}
                          </span>
                          <span>
                            Pemilik: <strong className="font-semibold">{activeWo.customerName}</strong>
                          </span>
                          <span>
                            KM: <strong className="tabular font-semibold">{activeWo.odometer.toLocaleString("id-ID")}</strong>
                          </span>
                          {activeWo.mechanicName && (
                            <span>
                              Mekanik: <strong className="font-semibold">{activeWo.mechanicName}</strong>
                            </span>
                          )}
                        </div>
                        <Link
                          href={`/work-order/${activeWo.id}`}
                          className="font-bold text-teal-strong hover:underline"
                        >
                          Lihat Detail WO
                        </Link>
                      </div>
                    )}

                    {hasInsufficientStockWo && (
                      <p className="flex items-center gap-2 rounded-control border border-danger/30 bg-danger-soft px-3 py-2 text-xs font-semibold text-danger-strong">
                        <TriangleAlert className="size-4 shrink-0" aria-hidden />
                        Ada sparepart yang stok gudangnya kurang dari kebutuhan WO ini. Tambah stok di Gudang atau sesuaikan item sebelum membayar.
                      </p>
                    )}

                    {/* Tabel Item Work Order */}
                    {activeWo && (
                      <>
                        <div className="hidden overflow-x-auto rounded-control border border-border md:block">
                          <table className="w-full text-left text-sm">
                            <thead>
                              <tr className="border-b border-border bg-canvas/85 text-[11px] font-semibold tracking-wider text-muted uppercase">
                                <th className="py-2.5 pr-3 pl-4">Item</th>
                                <th className="py-2.5 pr-3 text-center">Tipe</th>
                                <th className="py-2.5 pr-3 text-center">Qty</th>
                                <th className="py-2.5 pr-3 text-right">Harga</th>
                                <th className="py-2.5 pr-4 text-right">Subtotal</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border/80 bg-surface">
                              {activeWo.items.map((item) => {
                                const shortStock =
                                  item.type === "SPAREPART" &&
                                  item.availableStock !== null &&
                                  item.availableStock < item.quantity;
                                return (
                                  <tr key={item.id}>
                                    <td className="py-2 pr-3 pl-4 font-semibold text-ink">
                                      {item.name}
                                      {shortStock && (
                                        <span className="ml-2 rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-bold text-danger-strong">
                                          Stok tinggal {item.availableStock}
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-2 pr-3 text-center">
                                      <span
                                        className={cx(
                                          "rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                                          item.type === "JASA"
                                            ? "bg-info-soft text-info-strong"
                                            : "bg-teal-soft text-teal-strong",
                                        )}
                                      >
                                        {item.type === "JASA" ? "Jasa" : "Sparepart"}
                                      </span>
                                    </td>
                                    <td className="tabular py-2 pr-3 text-center font-bold text-ink">
                                      {item.quantity}
                                    </td>
                                    <td className="tabular py-2 pr-3 text-right text-muted">
                                      {formatRupiah(item.unitPrice)}
                                    </td>
                                    <td className="tabular py-2 pr-4 text-right font-bold text-ink">
                                      {formatRupiah(item.subtotal)}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        <ul className="flex flex-col gap-2 md:hidden">
                          {activeWo.items.map((item) => (
                            <li
                              key={item.id}
                              className="flex items-center justify-between gap-2 rounded-control border border-border bg-canvas/40 px-3 py-2.5"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-ink">{item.name}</p>
                                <p className="text-xs text-muted">
                                  {item.quantity} × {formatRupiah(item.unitPrice)}
                                </p>
                              </div>
                              <span className="tabular shrink-0 text-sm font-extrabold text-ink">
                                {formatRupiah(item.subtotal)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </>
                )}
              </div>
            ) : (
              /* MODE 2: PENJUALAN SPAREPART LANGSUNG */
              <div className="flex flex-col gap-3.5">
                <div className="grid gap-3 md:grid-cols-[1fr_240px]">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="pilih-sparepart-kasir" className="text-xs font-bold text-ink">
                      Tambah Sparepart ke Keranjang
                    </label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <select
                        id="pilih-sparepart-kasir"
                        value={selectedPartId}
                        onChange={(event) => setSelectedPartId(event.target.value)}
                        className="h-11 min-w-0 flex-1 rounded-control border border-border bg-surface px-3 text-sm text-ink outline-none focus:border-teal"
                      >
                        {data.spareparts.map((part) => (
                          <option key={part.id} value={part.id}>
                            {part.code} — {part.name} (Stok {part.stock}) • {formatRupiah(part.sellingPrice)}
                          </option>
                        ))}
                      </select>
                      <div className="flex items-center gap-2">
                        <input
                          aria-label="Jumlah sparepart"
                          type="number"
                          min={1}
                          max={999}
                          value={addQty}
                          onChange={(event) => setAddQty(event.target.value)}
                          className="tabular h-11 w-20 rounded-control border border-border bg-surface px-3 text-center text-sm font-bold text-ink outline-none focus:border-teal"
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          className="h-11 shrink-0"
                          onClick={handleAddDirectPart}
                          icon={<Plus className="size-4" aria-hidden />}
                        >
                          Tambah
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label htmlFor="pelanggan-kasir" className="text-xs font-bold text-ink">
                      Pelanggan (Opsional)
                    </label>
                    <select
                      id="pelanggan-kasir"
                      value={directCustomerId}
                      onChange={(event) => setDirectCustomerId(event.target.value)}
                      className="h-11 rounded-control border border-border bg-surface px-3 text-sm text-ink outline-none focus:border-teal"
                    >
                      <option value="">Pembeli Langsung (Umum)</option>
                      {data.customers.map((cust) => (
                        <option key={cust.id} value={cust.id}>
                          {cust.name} ({cust.phone})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {directCart.length === 0 ? (
                  <div className="flex flex-col items-center gap-1.5 rounded-control border border-dashed border-border bg-canvas/50 px-4 py-8 text-center">
                    <Package className="size-7 text-muted" aria-hidden />
                    <p className="text-sm font-bold text-ink">Keranjang masih kosong</p>
                    <p className="text-xs text-muted">
                      Pilih sparepart di atas lalu klik Tambah untuk memulai transaksi penjualan langsung.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="hidden overflow-x-auto rounded-control border border-border md:block">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-border bg-canvas/85 text-[11px] font-semibold tracking-wider text-muted uppercase">
                            <th className="py-2.5 pr-3 pl-4">Item</th>
                            <th className="py-2.5 pr-3 text-center">Qty</th>
                            <th className="py-2.5 pr-3 text-right">Harga</th>
                            <th className="py-2.5 pr-3 text-right">Subtotal</th>
                            <th className="py-2.5 pr-4 text-right">Hapus</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/80 bg-surface">
                          {directCart.map((item) => (
                            <tr key={item.sparepartId}>
                              <td className="py-2.5 pr-3 pl-4">
                                <p className="font-semibold text-ink">{item.name}</p>
                                <p className="text-[11px] text-muted">
                                  {item.code} • Stok gudang: {item.stock} {item.unit}
                                </p>
                              </td>
                              <td className="py-2.5 pr-3">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    aria-label={`Kurangi ${item.name}`}
                                    onClick={() => handleUpdateDirectQty(item.sparepartId, -1)}
                                    className="grid size-7 place-items-center rounded-md border border-border bg-canvas text-ink hover:border-teal"
                                  >
                                    <Minus className="size-3.5" aria-hidden />
                                  </button>
                                  <span className="tabular min-w-8 text-center font-bold text-ink">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`Tambah ${item.name}`}
                                    onClick={() => handleUpdateDirectQty(item.sparepartId, 1)}
                                    className="grid size-7 place-items-center rounded-md border border-border bg-canvas text-ink hover:border-teal"
                                  >
                                    <Plus className="size-3.5" aria-hidden />
                                  </button>
                                </div>
                              </td>
                              <td className="tabular py-2.5 pr-3 text-right text-muted">
                                {formatRupiah(item.unitPrice)}
                              </td>
                              <td className="tabular py-2.5 pr-3 text-right font-bold text-ink">
                                {formatRupiah(item.unitPrice * item.quantity)}
                              </td>
                              <td className="py-2.5 pr-4 text-right">
                                <button
                                  type="button"
                                  aria-label={`Hapus ${item.name}`}
                                  onClick={() => handleRemoveDirectItem(item.sparepartId)}
                                  className="inline-grid size-8 place-items-center rounded-md text-danger hover:bg-danger-soft"
                                >
                                  <Trash2 className="size-4" aria-hidden />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <ul className="flex flex-col gap-2 md:hidden">
                      {directCart.map((item) => (
                        <li key={item.sparepartId} className="rounded-control border border-border bg-canvas/40 p-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-bold text-ink">{item.name}</p>
                              <p className="text-xs text-muted">
                                {formatRupiah(item.unitPrice)} • Stok {item.stock}
                              </p>
                            </div>
                            <button
                              type="button"
                              aria-label={`Hapus ${item.name}`}
                              onClick={() => handleRemoveDirectItem(item.sparepartId)}
                              className="inline-grid size-8 place-items-center rounded-md text-danger hover:bg-danger-soft"
                            >
                              <Trash2 className="size-4" aria-hidden />
                            </button>
                          </div>
                          <div className="mt-2.5 flex items-center justify-between border-t border-border/70 pt-2">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleUpdateDirectQty(item.sparepartId, -1)}
                                className="grid size-8 place-items-center rounded-md border border-border bg-surface text-ink"
                              >
                                <Minus className="size-3.5" aria-hidden />
                              </button>
                              <span className="tabular min-w-6 text-center text-sm font-bold text-ink">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleUpdateDirectQty(item.sparepartId, 1)}
                                className="grid size-8 place-items-center rounded-md border border-border bg-surface text-ink"
                              >
                                <Plus className="size-3.5" aria-hidden />
                              </button>
                            </div>
                            <span className="tabular text-sm font-extrabold text-ink">
                              {formatRupiah(item.unitPrice * item.quantity)}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}

            {/* VOUCHER & RINGKASAN SUBTOTAL / TOTAL (2 KOLOM MODEL A) */}
            <div className="grid gap-3.5 border-t border-border pt-3.5 lg:grid-cols-[1.1fr_1fr] lg:items-start">
              {/* Kolom Kiri: Voucher */}
              <div className="flex flex-col gap-2">
                <label htmlFor="kode-voucher" className="flex items-center gap-1.5 text-xs font-bold text-ink">
                  <Tag className="size-3.5 text-teal-strong" aria-hidden />
                  Voucher Diskon
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="kode-voucher"
                    type="text"
                    value={voucherInput}
                    onChange={(event) => {
                      setVoucherInput(event.target.value.toUpperCase());
                      setVoucherError(null);
                    }}
                    placeholder="Contoh: HEMAT10"
                    className="h-11 min-w-0 flex-1 rounded-control border border-border bg-surface px-3 font-mono text-sm font-bold tracking-wide text-ink uppercase outline-none focus:border-teal"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    className="h-11 shrink-0"
                    disabled={pendingVoucher}
                    onClick={handleApplyVoucher}
                  >
                    {pendingVoucher ? "Mengecek..." : "Pakai"}
                  </Button>
                  {appliedVoucher && (
                    <button
                      type="button"
                      onClick={handleClearVoucher}
                      aria-label="Hapus voucher"
                      className="grid size-11 shrink-0 place-items-center rounded-control border border-border bg-surface text-muted hover:text-danger"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  )}
                </div>

                {voucherError && (
                  <p role="alert" className="text-xs font-semibold text-danger-strong">
                    {voucherError}
                  </p>
                )}

                {appliedVoucher && voucherStillMeetsMin && (
                  <p className="flex items-center gap-1.5 text-xs font-bold text-success-strong">
                    <CheckCircle2 className="size-4 shrink-0" aria-hidden />
                    Voucher {appliedVoucher.code} aktif (
                    {appliedVoucher.discountType === "PERSEN"
                      ? `Diskon ${appliedVoucher.discountValue}%`
                      : `Potongan ${formatRupiah(appliedVoucher.discountValue)}`}
                    )
                  </p>
                )}

                {appliedVoucher && !voucherStillMeetsMin && (
                  <p className="text-xs font-semibold text-warning-strong">
                    Voucher {appliedVoucher.code} butuh minimal transaksi {formatRupiah(appliedVoucher.minTransaction)}.
                  </p>
                )}

                {data.activeVouchers.length > 0 && !appliedVoucher && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] text-muted">
                    <span>Promo aktif:</span>
                    {data.activeVouchers.map((v) => (
                      <button
                        key={v.code}
                        type="button"
                        onClick={() => {
                          setVoucherInput(v.code);
                          setVoucherError(null);
                        }}
                        className="rounded-full border border-teal/25 bg-teal-soft/60 px-2 py-0.5 font-mono font-bold text-teal-strong hover:bg-teal-soft"
                      >
                        {v.code} (min. {formatRupiah(v.minTransaction)})
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Kolom Kanan: Ringkasan Subtotal / Diskon / Total */}
              <div className="rounded-control border border-border bg-canvas/55 p-3.5 sm:p-4">
                <div className="flex items-center justify-between text-sm text-muted">
                  <span>Subtotal</span>
                  <span className="tabular font-semibold text-ink">{formatRupiah(subtotal)}</span>
                </div>
                {effectiveDiscount > 0 && (
                  <div className="mt-1.5 flex items-center justify-between text-sm text-success-strong">
                    <span>
                      Diskon{" "}
                      {appliedVoucher?.discountType === "PERSEN"
                        ? `(${appliedVoucher.discountValue}%)`
                        : `(${appliedVoucher?.code})`}
                    </span>
                    <span className="tabular font-bold">- {formatRupiah(effectiveDiscount)}</span>
                  </div>
                )}
                <div className="mt-3 flex items-baseline justify-between border-t border-border pt-3">
                  <span className="font-heading text-base font-extrabold text-ink">Total</span>
                  <span className="tabular font-heading text-2xl font-extrabold tracking-tight text-ink">
                    {formatRupiah(total)}
                  </span>
                </div>
              </div>
            </div>

            {/* PEMBAYARAN & KEMBALIAN (2 KOLOM BAWAH MODEL A) */}
            <div className="grid gap-3.5 border-t border-border pt-3.5 lg:grid-cols-[1.15fr_1fr] lg:items-end">
              {/* Kolom Kiri: Metode Bayar + Uang Diterima + Chip Cepat */}
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-ink">Metode Bayar</span>
                  <div className="grid grid-cols-3 gap-2">
                    {METHOD_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(opt.value);
                          setSubmitError(null);
                        }}
                        className={cx(
                          "inline-flex h-10 items-center justify-center gap-1.5 rounded-control border text-xs font-bold transition-colors sm:text-sm",
                          paymentMethod === opt.value
                            ? "border-teal bg-teal-soft text-teal-strong"
                            : "border-border bg-surface text-muted hover:text-ink",
                        )}
                      >
                        {opt.value === "TUNAI" && <Banknote className="size-4" aria-hidden />}
                        {opt.value === "QRIS" && <QrCode className="size-4" aria-hidden />}
                        {opt.value === "TRANSFER" && <Wallet className="size-4" aria-hidden />}
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {paymentMethod === "TUNAI" ? (
                  <div className="flex flex-col gap-2">
                    <label htmlFor="uang-diterima" className="text-xs font-bold text-ink">
                      Uang Diterima
                    </label>
                    <div className="flex h-11 items-center gap-2 rounded-control border border-border bg-surface px-3 focus-within:border-teal">
                      <span className="text-sm font-bold text-muted">Rp</span>
                      <input
                        id="uang-diterima"
                        type="text"
                        inputMode="numeric"
                        value={amountInput}
                        onChange={(event) => {
                          setAmountInput(event.target.value);
                          setSubmitError(null);
                        }}
                        placeholder="0"
                        className="tabular min-w-0 flex-1 bg-transparent text-base font-extrabold text-ink outline-none placeholder:text-placeholder"
                      />
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAmountInput(formatDots(total))}
                        className="h-8 rounded-control border border-teal/35 bg-teal-soft/70 px-2.5 text-xs font-bold text-teal-strong hover:bg-teal-soft"
                      >
                        Uang Pas
                      </button>
                      {quickCashOptions.map((nominal) => (
                        <button
                          key={nominal}
                          type="button"
                          onClick={() => setAmountInput(formatDots(nominal))}
                          className="tabular h-8 rounded-control border border-border bg-surface px-2.5 text-xs font-semibold text-ink hover:border-teal hover:text-teal-strong"
                        >
                          {formatDots(nominal)}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="referensi-bayar" className="text-xs font-bold text-ink">
                      No. Referensi {paymentMethod === "QRIS" ? "QRIS" : "Transfer"} (Opsional)
                    </label>
                    <input
                      id="referensi-bayar"
                      type="text"
                      value={referenceInput}
                      onChange={(event) => setReferenceInput(event.target.value)}
                      placeholder={paymentMethod === "QRIS" ? "Mis. QRIS-982341" : "Mis. TRF-BCA-20261213"}
                      className="h-11 rounded-control border border-border bg-surface px-3 font-mono text-sm text-ink outline-none focus:border-teal"
                    />
                    <p className="text-xs text-muted">
                      Nominal dibayar otomatis sebesar <strong className="text-ink">{formatRupiah(total)}</strong>.
                    </p>
                  </div>
                )}
              </div>

              {/* Kolom Kanan: Box Kembalian + Tombol Orange Bayar Sekarang */}
              <div className="flex flex-col gap-3">
                <div
                  className={cx(
                    "flex items-center justify-between rounded-control border px-4 py-3",
                    changePreview !== null && changePreview < 0
                      ? "border-danger/35 bg-danger-soft text-danger-strong"
                      : "border-[#c4ead4] bg-[#eaf8f0] text-success-strong",
                  )}
                >
                  <span className="text-sm font-bold">
                    {changePreview !== null && changePreview < 0 ? "Uang Kurang" : "Kembalian"}
                  </span>
                  <span className="tabular font-heading text-lg font-extrabold">
                    {changePreview === null
                      ? formatRupiah(0)
                      : changePreview < 0
                        ? formatRupiah(Math.abs(changePreview))
                        : formatRupiah(changePreview)}
                  </span>
                </div>

                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  className="h-12 w-full text-base"
                  disabled={pendingPay || subtotal <= 0}
                  onClick={handlePaySubmit}
                  icon={<Wallet className="size-4.5" aria-hidden />}
                >
                  {pendingPay ? "Memproses Pembayaran..." : "Bayar Sekarang"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
