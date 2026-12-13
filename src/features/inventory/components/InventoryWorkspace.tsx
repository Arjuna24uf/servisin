"use client";

import {
  ArrowDownUp,
  History,
  Package,
  PackagePlus,
  Pencil,
  Plus,
  Search,
  TriangleAlert,
  Wrench,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition, type FormEvent } from "react";
import { AssetImage } from "@/components/AssetImage";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { TextField } from "@/components/ui/TextField";
import { useToast } from "@/components/ui/Toast";
import { formatRupiah } from "@/domain/money";
import { bubbleSort, type SortOrder } from "@/domain/sorting/bubbleSort";
import { validateField } from "@/domain/validation";
import { stockSeverity } from "@/features/dashboard/metrics";
import { cx } from "@/lib/cx";
import type { InventoryPageData, ServiceRow, SparepartRow, StockMovementRow } from "@/server/queries/inventory";
import {
  adjustStockAction,
  createServiceAction,
  createSparepartAction,
  updateServiceAction,
  updateSparepartAction,
} from "../actions";
import { sparepartAssetId } from "../sparepartImage";
import { validateServiceInput, validateSparepartInput, validateStockAdjustment, type StockAdjustmentMode } from "../validation";

type SortKey = "code" | "name" | "stock" | "sellingPrice";

const MOVEMENT_BADGE: Record<StockMovementRow["type"], { label: string; cls: string }> = {
  MASUK: { label: "Masuk", cls: "bg-success-soft text-success-strong" },
  PENYESUAIAN: { label: "Penyesuaian", cls: "bg-info-soft text-info-strong" },
  PENJUALAN: { label: "Penjualan", cls: "bg-orange-soft text-orange-strong" },
  PEMAKAIAN_WO: { label: "Pemakaian WO", cls: "bg-teal-soft text-teal-strong" },
  RETUR: { label: "Retur", cls: "bg-warning-soft text-warning-strong" },
};

/**
 * Form modal Tambah / Ubah Sparepart (validasi Regex kode SPR-NNN).
 */
function SparepartFormBody({
  onClose,
  sparepart,
  defaultCode,
}: {
  onClose: () => void;
  sparepart?: SparepartRow | null;
  defaultCode: string;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [pending, startTransition] = useTransition();

  const [code, setCode] = useState(sparepart?.code ?? defaultCode);
  const [name, setName] = useState(sparepart?.name ?? "");
  const [category, setCategory] = useState(sparepart?.category ?? "Oli");
  const [unit, setUnit] = useState(sparepart?.unit ?? "pcs");
  const [stock, setStock] = useState(String(sparepart?.stock ?? 0));
  const [minStock, setMinStock] = useState(String(sparepart?.minStock ?? 5));
  const [purchasePrice, setPurchasePrice] = useState(String(sparepart?.purchasePrice ?? 0));
  const [sellingPrice, setSellingPrice] = useState(String(sparepart?.sellingPrice ?? 0));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const codeCheck = code.trim() ? validateField("sparepartCode", code) : null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setErrors({});
    setFormError(null);

    try {
      validateSparepartInput(
        { code, name, category, unit, stock, minStock, purchasePrice, sellingPrice },
        !sparepart,
      );
    } catch (error) {
      const err = error as { message?: string; field?: string };
      if (err.field) setErrors({ [err.field]: err.message ?? "Isian tidak valid" });
      else setFormError(err.message ?? "Periksa kembali data sparepart.");
      return;
    }

    startTransition(async () => {
      const payload = { code, name, category, unit, stock, minStock, purchasePrice, sellingPrice };
      const result = sparepart ? await updateSparepartAction(sparepart.id, payload) : await createSparepartAction(payload);
      if (!result.ok) {
        if (result.field) setErrors({ [result.field]: result.message });
        else setFormError(result.message);
        return;
      }
      showToast(result.message, "success");
      onClose();
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-1" noValidate>
      {formError && (
        <p role="alert" className="mb-3 rounded-control border border-danger/30 bg-danger-soft px-3 py-2 text-xs font-medium text-danger-strong">
          {formError}
        </p>
      )}

      <div className="grid gap-x-3 sm:grid-cols-2">
        <TextField
          label="Kode Sparepart"
          value={code}
          onChange={(event) => {
            setCode(event.target.value.toUpperCase());
            setErrors((prev) => ({ ...prev, sparepartCode: "", code: "" }));
          }}
          placeholder="SPR-015"
          error={errors.sparepartCode || errors.code || (codeCheck && !codeCheck.valid ? codeCheck.message : undefined)}
          valid={Boolean(codeCheck?.valid)}
          required
        />
        <TextField
          label="Kategori"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          placeholder="Oli / Filter / Rem"
          error={errors.category}
          required
        />
        <TextField
          label="Nama Sparepart"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Contoh: Filter Oli Avanza"
          error={errors.name}
          className="sm:col-span-2"
          required
        />
        <TextField
          label="Satuan"
          value={unit}
          onChange={(event) => setUnit(event.target.value)}
          placeholder="pcs / liter / set"
          error={errors.unit}
          required
        />
        <TextField
          label="Stok Minimum"
          inputMode="numeric"
          value={minStock}
          onChange={(event) => setMinStock(event.target.value.replace(/\D/g, ""))}
          error={errors.minStock}
          required
        />
        {!sparepart && (
          <TextField
            label="Stok Awal"
            inputMode="numeric"
            value={stock}
            onChange={(event) => setStock(event.target.value.replace(/\D/g, ""))}
            error={errors.stock}
            className="sm:col-span-2"
            required
          />
        )}
        <TextField
          label="Harga Beli / Modal (Rp)"
          inputMode="numeric"
          value={purchasePrice}
          onChange={(event) => setPurchasePrice(event.target.value.replace(/\D/g, ""))}
          error={errors.purchasePrice}
          required
        />
        <TextField
          label="Harga Jual (Rp)"
          inputMode="numeric"
          value={sellingPrice}
          onChange={(event) => setSellingPrice(event.target.value.replace(/\D/g, ""))}
          error={errors.sellingPrice}
          required
        />
      </div>

      <div className="mt-2 flex justify-end gap-2 border-t border-border pt-4">
        <Button variant="ghost" onClick={onClose} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" variant="primary" loading={pending} loadingText="Menyimpan...">
          {sparepart ? "Simpan Perubahan" : "Simpan Sparepart"}
        </Button>
      </div>
    </form>
  );
}

/**
 * Form modal Mutasi Stok (Tambah Stok Masuk / Penyesuaian Opname / Retur).
 */
function AdjustStockFormBody({
  sparepart,
  onClose,
}: {
  sparepart: SparepartRow;
  onClose: () => void;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [pending, startTransition] = useTransition();

  const [mode, setMode] = useState<StockAdjustmentMode>("MASUK");
  const [quantity, setQuantity] = useState("5");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    try {
      validateStockAdjustment(sparepart.name, sparepart.stock, mode, quantity, note);
    } catch (err) {
      setError((err as Error).message);
      return;
    }

    startTransition(async () => {
      const result = await adjustStockAction(sparepart.id, { mode, quantity, note, reference });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      showToast(result.message, "success");
      onClose();
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
      {error && (
        <p role="alert" className="rounded-control border border-danger/30 bg-danger-soft px-3 py-2 text-xs font-medium text-danger-strong">
          {error}
        </p>
      )}

      <div className="rounded-control border border-border bg-canvas/70 p-3 text-sm">
        <p className="font-bold text-ink">
          {sparepart.code} · {sparepart.name}
        </p>
        <p className="tabular mt-0.5 text-xs text-muted">
          Stok saat ini: <strong className="font-bold text-ink">{sparepart.stock}</strong> {sparepart.unit} (min. {sparepart.minStock})
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 text-xs font-bold">
        {(
          [
            ["MASUK", "Stok Masuk"],
            ["PENYESUAIAN", "Penyesuaian"],
            ["RETUR", "Retur"],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setError(null);
            }}
            className={cx(
              "min-h-10 rounded-control border px-2 transition-colors",
              mode === m ? "border-teal bg-teal-strong text-white" : "border-border bg-surface text-muted hover:text-ink",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <TextField
        label={mode === "PENYESUAIAN" ? "Selisih Stok (+ tambah / - kurang)" : "Jumlah Masuk"}
        value={quantity}
        onChange={(event) => {
          const val = mode === "PENYESUAIAN" ? event.target.value.replace(/[^0-9-]/g, "") : event.target.value.replace(/\D/g, "");
          setQuantity(val);
          setError(null);
        }}
        placeholder={mode === "PENYESUAIAN" ? "Contoh: -2 atau 5" : "Contoh: 10"}
        hint={mode === "PENYESUAIAN" ? "Stok akhir tidak boleh kurang dari 0." : undefined}
        required
      />

      <TextField
        label="No. Referensi / Nota Supplier (Opsional)"
        value={reference}
        onChange={(event) => setReference(event.target.value)}
        placeholder="Contoh: PO-202612-01"
      />

      <TextField
        label={mode === "PENYESUAIAN" ? "Alasan Penyesuaian (Wajib)" : "Keterangan (Opsional)"}
        value={note}
        onChange={(event) => {
          setNote(event.target.value);
          setError(null);
        }}
        placeholder={mode === "PENYESUAIAN" ? "Contoh: Koreksi hasil stok opname bulanan" : "Contoh: Restok dari distributor"}
        required={mode === "PENYESUAIAN"}
      />

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button variant="ghost" onClick={onClose} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" variant="primary" loading={pending} loadingText="Menyimpan...">
          Simpan Mutasi Stok
        </Button>
      </div>
    </form>
  );
}

/**
 * Form modal Tambah / Ubah Jasa Servis (validasi Regex kode JSA-NNN).
 */
function ServiceFormBody({
  onClose,
  service,
  defaultCode,
}: {
  onClose: () => void;
  service?: ServiceRow | null;
  defaultCode: string;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [pending, startTransition] = useTransition();

  const [code, setCode] = useState(service?.code ?? defaultCode);
  const [name, setName] = useState(service?.name ?? "");
  const [price, setPrice] = useState(String(service?.price ?? 0));
  const [estimatedMinutes, setEstimatedMinutes] = useState(String(service?.estimatedMinutes ?? 60));
  const [description, setDescription] = useState(service?.description ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const codeCheck = code.trim() ? validateField("serviceCode", code) : null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setErrors({});
    setFormError(null);

    try {
      validateServiceInput({ code, name, price, estimatedMinutes, description });
    } catch (error) {
      const err = error as { message?: string; field?: string };
      if (err.field) setErrors({ [err.field]: err.message ?? "Isian tidak valid" });
      else setFormError(err.message ?? "Periksa kembali data jasa.");
      return;
    }

    startTransition(async () => {
      const payload = { code, name, price, estimatedMinutes, description };
      const result = service ? await updateServiceAction(service.id, payload) : await createServiceAction(payload);
      if (!result.ok) {
        if (result.field) setErrors({ [result.field]: result.message });
        else setFormError(result.message);
        return;
      }
      showToast(result.message, "success");
      onClose();
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-1" noValidate>
      {formError && (
        <p role="alert" className="mb-3 rounded-control border border-danger/30 bg-danger-soft px-3 py-2 text-xs font-medium text-danger-strong">
          {formError}
        </p>
      )}
      <div className="grid gap-x-3 sm:grid-cols-2">
        <TextField
          label="Kode Jasa"
          value={code}
          onChange={(event) => {
            setCode(event.target.value.toUpperCase());
            setErrors((prev) => ({ ...prev, serviceCode: "", code: "" }));
          }}
          placeholder="JSA-009"
          error={errors.serviceCode || errors.code || (codeCheck && !codeCheck.valid ? codeCheck.message : undefined)}
          valid={Boolean(codeCheck?.valid)}
          required
        />
        <TextField
          label="Estimasi (Menit)"
          inputMode="numeric"
          value={estimatedMinutes}
          onChange={(event) => setEstimatedMinutes(event.target.value.replace(/\D/g, ""))}
          error={errors.estimatedMinutes}
          required
        />
        <TextField
          label="Nama Jasa"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Contoh: Ganti Oli & Tune Up"
          error={errors.name}
          className="sm:col-span-2"
          required
        />
        <TextField
          label="Tarif Jasa (Rp)"
          inputMode="numeric"
          value={price}
          onChange={(event) => setPrice(event.target.value.replace(/\D/g, ""))}
          error={errors.price}
          className="sm:col-span-2"
          required
        />
        <TextField
          label="Deskripsi (Opsional)"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Ringkasan cakupan jasa servis"
          error={errors.description}
          className="sm:col-span-2"
        />
      </div>
      <div className="mt-2 flex justify-end gap-2 border-t border-border pt-4">
        <Button variant="ghost" onClick={onClose} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" variant="primary" loading={pending} loadingText="Menyimpan...">
          {service ? "Simpan Perubahan" : "Simpan Jasa"}
        </Button>
      </div>
    </form>
  );
}

/**
 * Badge stok warna lembut khas Model A (hijau aman, amber menipis, merah kritis).
 */
function StockPill({ stock, minStock }: { stock: number; minStock: number }) {
  const isLow = stock <= minStock;
  const critical = isLow && stockSeverity(stock, minStock) === "kritis";
  return (
    <span
      className={cx(
        "tabular inline-flex min-w-9 items-center justify-center rounded-full px-2.5 py-0.5 text-xs font-extrabold",
        critical ? "bg-[#fde8e8] text-[#b92e2e]" : isLow ? "bg-[#fef0e2] text-[#b34d08]" : "bg-[#e5f6ec] text-[#177e45]",
      )}
    >
      {stock}
    </span>
  );
}

/**
 * Ruang kerja Gudang (Sparepart, Jasa, dan Riwayat Stok) mengikuti panel kiri-bawah Model A.
 */
export function InventoryWorkspace({ data }: { data: InventoryPageData }) {
  const [activeTab, setActiveTab] = useState<"sparepart" | "jasa" | "riwayat">("sparepart");
  const [query, setQuery] = useState("");
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("code");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");

  const [addSparepartOpen, setAddSparepartOpen] = useState(false);
  const [editingSparepart, setEditingSparepart] = useState<SparepartRow | null>(null);
  const [adjustingSparepart, setAdjustingSparepart] = useState<SparepartRow | null>(null);
  const [addServiceOpen, setAddServiceOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceRow | null>(null);

  const lowStockCount = useMemo(
    () => data.spareparts.filter((item) => item.stock <= item.minStock).length,
    [data.spareparts],
  );

  const sortedSpareparts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = data.spareparts.filter((item) => {
      if (onlyLowStock && item.stock > item.minStock) return false;
      if (!q) return true;
      return item.code.toLowerCase().includes(q) || item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    });
    return bubbleSort(filtered, (item) => item[sortKey], sortOrder);
  }, [data.spareparts, query, onlyLowStock, sortKey, sortOrder]);

  const sortedServices = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = data.services.filter((item) => {
      if (!q) return true;
      return item.code.toLowerCase().includes(q) || item.name.toLowerCase().includes(q);
    });
    return bubbleSort(filtered, (item) => (sortKey === "sellingPrice" ? item.price : sortKey === "name" ? item.name : item.code), sortOrder);
  }, [data.services, query, sortKey, sortOrder]);

  return (
    <Card className="p-4 sm:p-5">
      {/* Baris Tab Oranye Model A + Tombol Tambah (Admin) */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Kategori Gudang" className="flex flex-wrap items-center gap-2">
          {(
            [
              ["sparepart", `Sparepart (${data.spareparts.length})`, Package],
              ["jasa", `Jasa (${data.services.length})`, Wrench],
              ["riwayat", "Riwayat Stok", History],
            ] as const
          ).map(([tabId, label, Icon]) => (
            <button
              key={tabId}
              type="button"
              role="tab"
              aria-selected={activeTab === tabId}
              onClick={() => setActiveTab(tabId)}
              className={cx(
                "inline-flex min-h-10 items-center gap-1.5 rounded-control px-3.5 text-xs font-bold transition-all sm:text-sm",
                activeTab === tabId
                  ? "bg-linear-to-b from-[#f08b26] to-[#df7110] text-white shadow-[0_2px_8px_rgb(234_125_24/0.26)]"
                  : "border border-border bg-surface text-muted hover:text-ink",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </button>
          ))}
        </div>

        {data.isAdmin && activeTab !== "riwayat" && (
          <Button
            variant="primary"
            size="sm"
            className="h-10 self-start sm:self-auto"
            onClick={() => (activeTab === "jasa" ? setAddServiceOpen(true) : setAddSparepartOpen(true))}
            icon={<Plus className="size-4" strokeWidth={2.5} aria-hidden />}
          >
            {activeTab === "jasa" ? "Tambah Jasa" : "Tambah Sparepart"}
          </Button>
        )}
      </div>

      {/* Filter & Kontrol Urut Bubble Sort */}
      {activeTab !== "riwayat" && (
        <div className="mb-4 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="flex h-11 shrink-0 min-w-0 items-center gap-2 rounded-control border border-border bg-canvas/70 px-3 focus-within:border-teal focus-within:bg-surface sm:flex-1 lg:max-w-md">
              <Search className="size-4 shrink-0 text-muted" aria-hidden />
              <label htmlFor="cari-gudang" className="sr-only">
                Cari kode atau nama
              </label>
              <input
                id="cari-gudang"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={activeTab === "sparepart" ? "Cari kode atau nama sparepart..." : "Cari kode atau nama jasa..."}
                className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-placeholder"
              />
            </div>

            {activeTab === "sparepart" && (
              <button
                type="button"
                onClick={() => setOnlyLowStock((v) => !v)}
                aria-pressed={onlyLowStock}
                className={cx(
                  "inline-flex h-11 items-center justify-center gap-1.5 rounded-control border px-3 text-xs font-bold whitespace-nowrap transition-colors",
                  onlyLowStock ? "border-danger/40 bg-danger-soft text-danger-strong" : "border-border bg-surface text-muted hover:text-ink",
                )}
              >
                <TriangleAlert className="size-4" aria-hidden />
                Stok Menipis ({lowStockCount})
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Urutkan berdasarkan"
              value={sortKey}
              onChange={(event) => setSortKey(event.target.value as SortKey)}
              className="h-11 rounded-control border border-border bg-surface px-3 text-xs font-semibold text-ink outline-none focus:border-teal sm:text-sm"
            >
              <option value="code">Urut: Kode</option>
              <option value="name">Urut: Nama</option>
              {activeTab === "sparepart" && <option value="stock">Urut: Stok</option>}
              <option value="sellingPrice">Urut: Harga</option>
            </select>
            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))}
              className="inline-flex h-11 items-center gap-1.5 rounded-control border border-border bg-surface px-3 text-xs font-semibold text-ink hover:bg-canvas"
              title="Balik arah urutan"
            >
              <ArrowDownUp className="size-4 text-teal-strong" aria-hidden />
              {sortOrder === "asc" ? "A–Z / Kecil" : "Z–A / Besar"}
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: SPAREPART */}
      {activeTab === "sparepart" && (
        <>
          <div className="-mx-4 hidden overflow-x-auto sm:-mx-5 lg:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-y border-border bg-canvas/85 text-[11px] font-semibold tracking-wider text-muted uppercase">
                  <th className="py-2.5 pr-3 pl-5">Kode</th>
                  <th className="py-2.5 pr-3">Nama Sparepart</th>
                  <th className="py-2.5 pr-3">Kategori</th>
                  <th className="py-2.5 pr-3 text-center">Stok</th>
                  <th className="py-2.5 pr-3 text-center">Min</th>
                  {data.isAdmin && <th className="py-2.5 pr-3 text-right">Harga Beli</th>}
                  <th className="py-2.5 pr-5 text-right">Harga Jual</th>
                  {data.isAdmin && <th className="py-2.5 pr-5 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {sortedSpareparts.result.map((item) => (
                  <tr key={item.id} className="hover:bg-teal-soft/20">
                    <td className="py-3 pr-3 pl-5 font-mono text-xs font-bold text-ink">{item.code}</td>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2.5">
                        <span className="grid size-9 shrink-0 place-items-center rounded-[8px] border border-border/60 bg-canvas/70 p-1">
                          <AssetImage id={sparepartAssetId(item.name, item.category)} alt="" displayWidth={26} />
                        </span>
                        <span className="font-semibold text-ink">{item.name}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-3 text-muted">{item.category}</td>
                    <td className="py-3 pr-3 text-center">
                      <StockPill stock={item.stock} minStock={item.minStock} />
                    </td>
                    <td className="tabular py-3 pr-3 text-center text-muted">{item.minStock}</td>
                    {data.isAdmin && (
                      <td className="tabular py-3 pr-3 text-right text-muted">
                        {item.purchasePrice !== null ? formatRupiah(item.purchasePrice) : "–"}
                      </td>
                    )}
                    <td className="tabular py-3 pr-5 text-right font-bold text-ink">{formatRupiah(item.sellingPrice)}</td>
                    {data.isAdmin && (
                      <td className="py-3 pr-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setAdjustingSparepart(item)}
                            className="inline-flex h-8 items-center gap-1 rounded-control border border-teal/40 bg-teal-soft/60 px-2.5 text-xs font-bold text-teal-strong hover:bg-teal-soft"
                          >
                            <PackagePlus className="size-3.5" aria-hidden /> Stok
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingSparepart(item)}
                            className="inline-flex h-8 items-center gap-1 rounded-control border border-border bg-surface px-2.5 text-xs font-semibold text-ink hover:border-teal"
                          >
                            <Pencil className="size-3" aria-hidden /> Ubah
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Kartu Mobile & Tablet (< lg) */}
          <ul className="grid gap-3 md:grid-cols-2 lg:hidden">
            {sortedSpareparts.result.map((item) => (
              <li key={item.id} className="flex flex-col gap-3 rounded-control border border-border bg-canvas/35 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-10 shrink-0 place-items-center rounded-[10px] border border-border/60 bg-surface p-1">
                      <AssetImage id={sparepartAssetId(item.name, item.category)} alt="" displayWidth={28} />
                    </span>
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-bold text-muted">{item.code}</p>
                      <p className="text-sm font-bold break-words text-ink">{item.name}</p>
                      <p className="text-xs text-muted">{item.category}</p>
                    </div>
                  </div>
                  <StockPill stock={item.stock} minStock={item.minStock} />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-xs">
                  <span className="tabular text-muted">
                    Min. {item.minStock} {item.unit}
                  </span>
                  <strong className="tabular text-sm font-extrabold text-ink">{formatRupiah(item.sellingPrice)}</strong>
                </div>

                {data.isAdmin && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAdjustingSparepart(item)}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-control border border-teal/40 bg-teal-soft/60 text-xs font-bold text-teal-strong"
                    >
                      <PackagePlus className="size-3.5" aria-hidden /> Mutasi Stok
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingSparepart(item)}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-control border border-border bg-surface text-xs font-semibold text-ink"
                    >
                      <Pencil className="size-3" aria-hidden /> Ubah
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted">
            <span>
              Menampilkan <strong className="tabular text-ink">{sortedSpareparts.result.length}</strong> dari {data.spareparts.length} sparepart
            </span>
            <span className="flex items-center gap-1.5">
              <ArrowDownUp className="size-3.5 text-teal-strong" aria-hidden />
              Diurutkan dengan Bubble Sort ({sortedSpareparts.comparisons} perbandingan, {sortedSpareparts.swaps} pertukaran)
            </span>
          </div>
        </>
      )}

      {/* TAB 2: JASA */}
      {activeTab === "jasa" && (
        <>
          <div className="-mx-4 hidden overflow-x-auto sm:-mx-5 lg:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-y border-border bg-canvas/85 text-[11px] font-semibold tracking-wider text-muted uppercase">
                  <th className="py-2.5 pr-3 pl-5">Kode</th>
                  <th className="py-2.5 pr-3">Nama Jasa</th>
                  <th className="py-2.5 pr-3">Estimasi</th>
                  <th className="py-2.5 pr-5 text-right">Tarif Jasa</th>
                  {data.isAdmin && <th className="py-2.5 pr-5 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {sortedServices.result.map((svc) => (
                  <tr key={svc.id} className="hover:bg-teal-soft/20">
                    <td className="py-3 pr-3 pl-5 font-mono text-xs font-bold text-ink">{svc.code}</td>
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-ink">{svc.name}</p>
                      {svc.description && <p className="text-xs text-muted">{svc.description}</p>}
                    </td>
                    <td className="tabular py-3 pr-3 text-muted">{svc.estimatedMinutes} menit</td>
                    <td className="tabular py-3 pr-5 text-right font-bold text-ink">{formatRupiah(svc.price)}</td>
                    {data.isAdmin && (
                      <td className="py-3 pr-5 text-right">
                        <button
                          type="button"
                          onClick={() => setEditingService(svc)}
                          className="inline-flex h-8 items-center gap-1 rounded-control border border-border bg-surface px-2.5 text-xs font-semibold text-ink hover:border-teal"
                        >
                          <Pencil className="size-3" aria-hidden /> Ubah
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="grid gap-3 md:grid-cols-2 lg:hidden">
            {sortedServices.result.map((svc) => (
              <li key={svc.id} className="flex flex-col gap-2 rounded-control border border-border bg-canvas/35 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[11px] font-bold text-muted">{svc.code}</p>
                    <p className="text-sm font-bold text-ink">{svc.name}</p>
                  </div>
                  <strong className="tabular text-sm font-extrabold text-primary">{formatRupiah(svc.price)}</strong>
                </div>
                <div className="flex items-center justify-between border-t border-border/70 pt-2 text-xs text-muted">
                  <span>Estimasi {svc.estimatedMinutes} menit</span>
                  {data.isAdmin && (
                    <button type="button" onClick={() => setEditingService(svc)} className="font-semibold text-teal-strong hover:underline">
                      Ubah
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* TAB 3: RIWAYAT STOK */}
      {activeTab === "riwayat" && (
        <div className="flex flex-col gap-2.5">
          {data.movements.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">Belum ada catatan mutasi stok.</p>
          ) : (
            <ol className="divide-y divide-border/70">
              {data.movements.map((mov) => {
                const badge = MOVEMENT_BADGE[mov.type];
                const isPositive = mov.quantity > 0;
                return (
                  <li key={mov.id} className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-ink">{mov.sparepartCode}</span>
                        <span className="text-sm font-semibold text-ink">{mov.sparepartName}</span>
                        <span className={cx("rounded-full px-2 py-0.5 text-[11px] font-bold", badge.cls)}>{badge.label}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted">
                        {mov.description ?? "Mutasi stok"} {mov.reference ? `· Ref: ${mov.reference}` : ""} · Oleh {mov.userName}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 sm:text-right">
                      <span className={cx("tabular text-sm font-extrabold", isPositive ? "text-success-strong" : "text-danger-strong")}>
                        {isPositive ? `+${mov.quantity}` : mov.quantity} {mov.unit}
                      </span>
                      <span className="tabular rounded-control bg-canvas px-2 py-0.5 text-xs font-semibold text-ink">
                        Akhir: {mov.stockAfter}
                      </span>
                      <span className="tabular hidden text-xs text-muted md:inline">{mov.dateLabel}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      )}

      {/* Modals Admin */}
      <Modal open={addSparepartOpen} onClose={() => setAddSparepartOpen(false)} title="Tambah Sparepart Baru" wide>
        {addSparepartOpen && <SparepartFormBody onClose={() => setAddSparepartOpen(false)} defaultCode={data.nextSparepartCode} />}
      </Modal>
      <Modal open={Boolean(editingSparepart)} onClose={() => setEditingSparepart(null)} title="Ubah Data Sparepart" wide>
        {editingSparepart && <SparepartFormBody onClose={() => setEditingSparepart(null)} sparepart={editingSparepart} defaultCode={editingSparepart.code} />}
      </Modal>
      <Modal open={Boolean(adjustingSparepart)} onClose={() => setAdjustingSparepart(null)} title="Mutasi & Penyesuaian Stok">
        {adjustingSparepart && <AdjustStockFormBody sparepart={adjustingSparepart} onClose={() => setAdjustingSparepart(null)} />}
      </Modal>
      <Modal open={addServiceOpen} onClose={() => setAddServiceOpen(false)} title="Tambah Jasa Servis Baru">
        {addServiceOpen && <ServiceFormBody onClose={() => setAddServiceOpen(false)} defaultCode={data.nextServiceCode} />}
      </Modal>
      <Modal open={Boolean(editingService)} onClose={() => setEditingService(null)} title="Ubah Data Jasa Servis">
        {editingService && <ServiceFormBody onClose={() => setEditingService(null)} service={editingService} defaultCode={editingService.code} />}
      </Modal>
    </Card>
  );
}
