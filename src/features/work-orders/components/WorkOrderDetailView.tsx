"use client";

import {
  ArrowLeft,
  ArrowRight,
  Car,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Pencil,
  Plus,
  Trash2,
  UserRound,
  Wallet,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { PlateNumber } from "@/components/ui/PlateNumber";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TextField } from "@/components/ui/TextField";
import { useToast } from "@/components/ui/Toast";
import { formatRupiah } from "@/domain/money";
import { formatPhoneNumber } from "@/domain/validation";
import { canTransition, STATUS_LABEL, type WorkStatus } from "@/domain/work-order/status";
import { formatOdometer } from "@/features/customers/format";
import { cx } from "@/lib/cx";
import type { WorkOrderDetailData } from "@/server/queries/workOrders";
import {
  addWorkOrderItemAction,
  removeWorkOrderItemAction,
  transitionWorkOrderStatusAction,
  updateWorkOrderInfoAction,
} from "../actions";
import { validateCreateWorkOrderInput, validateItemQuantity, validateStatusTransition } from "../validation";

/** Detail WO yang sudah diformat tanggalnya di server (aman dari beda zona waktu). */
export type SerializedWorkOrderDetail = Omit<WorkOrderDetailData, "createdAt" | "approvalAt" | "statusHistory"> & {
  createdAtLabel: string;
  approvalAtLabel: string | null;
  statusHistory: (Omit<WorkOrderDetailData["statusHistory"][number], "changedAt"> & { changedAtLabel: string })[];
};

const ALL_WORK_STATUSES: readonly WorkStatus[] = ["ANTRE", "TUNGGU_ACC", "DIKERJAKAN", "SELESAI", "DIBATALKAN"];

const APPROVAL_BADGE: Record<WorkOrderDetailData["approvalStatus"], { label: string; cls: string }> = {
  MENUNGGU: { label: "Menunggu ACC", cls: "bg-warning-soft text-warning-strong" },
  DISETUJUI: { label: "Disetujui Pelanggan", cls: "bg-success-soft text-success-strong" },
  DITOLAK: { label: "Ditolak / Batal", cls: "bg-danger-soft text-danger-strong" },
};

/**
 * Form modal Ubah Status WO (menampilkan hanya transisi sah dari status saat ini).
 */
function StatusTransitionForm({
  workOrderId,
  currentStatus,
  onClose,
}: {
  workOrderId: string;
  currentStatus: WorkStatus;
  onClose: () => void;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [pending, startTransition] = useTransition();

  const allowed = ALL_WORK_STATUSES.filter((status) => canTransition(currentStatus, status));
  const [nextStatus, setNextStatus] = useState<WorkStatus>(allowed[0] ?? currentStatus);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    try {
      validateStatusTransition(currentStatus, nextStatus, note);
    } catch (err) {
      setError((err as Error).message);
      return;
    }

    startTransition(async () => {
      const result = await transitionWorkOrderStatusAction(workOrderId, nextStatus, note);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      showToast(result.message, "success");
      onClose();
      router.refresh();
    });
  };

  if (allowed.length === 0) {
    return <p className="text-sm text-muted">Status Work Order ini sudah final dan tidak dapat diubah lagi.</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
      {error && (
        <p role="alert" className="rounded-control border border-danger/30 bg-danger-soft px-3 py-2 text-xs font-medium text-danger-strong">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-ink">Pilih Status Berikutnya</span>
        <div className="grid gap-2">
          {allowed.map((status) => {
            const selected = nextStatus === status;
            const isCancel = status === "DIBATALKAN";
            const label =
              currentStatus === "TUNGGU_ACC" && status === "DIKERJAKAN"
                ? "ACC Pelanggan & Mulai Dikerjakan"
                : status === "DIBATALKAN"
                  ? "Batalkan Work Order"
                  : `Pindah ke ${STATUS_LABEL[status]}`;
            return (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setNextStatus(status);
                  setError(null);
                }}
                className={cx(
                  "flex min-h-11 items-center justify-between rounded-control border px-3.5 text-left text-sm font-semibold transition-colors",
                  selected
                    ? isCancel
                      ? "border-danger bg-danger-soft text-danger-strong"
                      : "border-teal bg-teal-soft text-teal-strong"
                    : "border-border bg-surface text-ink hover:bg-canvas",
                )}
              >
                <span>{label}</span>
                {selected && <CheckCircle2 className="size-4 shrink-0" aria-hidden />}
              </button>
            );
          })}
        </div>
      </div>

      <TextField
        label={nextStatus === "DIBATALKAN" ? "Alasan Pembatalan (Wajib)" : "Catatan / Keterangan ACC (Opsional)"}
        value={note}
        onChange={(event) => {
          setNote(event.target.value);
          setError(null);
        }}
        placeholder={
          nextStatus === "DIBATALKAN"
            ? "Contoh: Pelanggan membatalkan servis karena biaya"
            : "Contoh: Pelanggan menyetujui estimasi via WhatsApp"
        }
        required={nextStatus === "DIBATALKAN"}
      />

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button variant="ghost" onClick={onClose} disabled={pending}>
          Batal
        </Button>
        <Button
          type="submit"
          variant={nextStatus === "DIBATALKAN" ? "danger" : "primary"}
          loading={pending}
          loadingText="Memperbarui..."
        >
          Simpan Status
        </Button>
      </div>
    </form>
  );
}

/**
 * Form modal Tambah Item Pekerjaan (Jasa atau Sparepart) dengan cek stok ketat.
 */
function AddItemForm({
  workOrderId,
  catalog,
  onClose,
}: {
  workOrderId: string;
  catalog: SerializedWorkOrderDetail["catalog"];
  onClose: () => void;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [pending, startTransition] = useTransition();

  const [type, setType] = useState<"JASA" | "SPAREPART">("SPAREPART");
  const [catalogId, setCatalogId] = useState(catalog.spareparts[0]?.id ?? catalog.services[0]?.id ?? "");
  const [quantity, setQuantity] = useState("1");
  const [error, setError] = useState<string | null>(null);

  const handleTypeSwitch = (nextType: "JASA" | "SPAREPART") => {
    setType(nextType);
    setError(null);
    setCatalogId(nextType === "JASA" ? (catalog.services[0]?.id ?? "") : (catalog.spareparts[0]?.id ?? ""));
  };

  const selectedPart = type === "SPAREPART" ? catalog.spareparts.find((p) => p.id === catalogId) : null;
  const selectedService = type === "JASA" ? catalog.services.find((s) => s.id === catalogId) : null;
  const unitPrice = selectedPart?.sellingPrice ?? selectedService?.price ?? 0;
  const qtyNum = /^\d+$/.test(quantity) ? Number(quantity) : 0;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    try {
      validateItemQuantity(quantity);
    } catch (err) {
      setError((err as Error).message);
      return;
    }

    startTransition(async () => {
      const result = await addWorkOrderItemAction(workOrderId, { type, catalogId, quantity });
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

      <div className="inline-flex w-fit rounded-control border border-border bg-canvas p-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => handleTypeSwitch("SPAREPART")}
          className={cx("rounded-[8px] px-3 py-1.5 transition-colors", type === "SPAREPART" ? "bg-teal-strong text-white" : "text-muted hover:text-ink")}
        >
          Sparepart ({catalog.spareparts.length})
        </button>
        <button
          type="button"
          onClick={() => handleTypeSwitch("JASA")}
          className={cx("rounded-[8px] px-3 py-1.5 transition-colors", type === "JASA" ? "bg-teal-strong text-white" : "text-muted hover:text-ink")}
        >
          Jasa Servis ({catalog.services.length})
        </button>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="wo-item-katalog" className="text-sm font-semibold text-ink">
          {type === "SPAREPART" ? "Pilih Sparepart" : "Pilih Jasa Servis"}
        </label>
        <select
          id="wo-item-katalog"
          value={catalogId}
          onChange={(event) => {
            setCatalogId(event.target.value);
            setError(null);
          }}
          className="h-11 rounded-control border border-border bg-surface px-3 text-sm text-ink outline-none focus:border-teal focus:ring-3 focus:ring-teal/20"
        >
          {type === "SPAREPART"
            ? catalog.spareparts.map((part) => (
                <option key={part.id} value={part.id}>
                  {part.code} · {part.name} — {formatRupiah(part.sellingPrice)} (Stok: {part.stock} {part.unit})
                </option>
              ))
            : catalog.services.map((svc) => (
                <option key={svc.id} value={svc.id}>
                  {svc.code} · {svc.name} — {formatRupiah(svc.price)}
                </option>
              ))}
        </select>
      </div>

      <TextField
        label="Jumlah (Qty)"
        inputMode="numeric"
        value={quantity}
        onChange={(event) => {
          setQuantity(event.target.value.replace(/\D/g, "").slice(0, 2));
          setError(null);
        }}
        hint={selectedPart ? `Stok tersedia di gudang: ${selectedPart.stock} ${selectedPart.unit}` : undefined}
        required
      />

      <div className="flex items-center justify-between rounded-control border border-border bg-canvas/70 px-3.5 py-2.5 text-sm">
        <span className="text-muted">Perkiraan Subtotal</span>
        <strong className="tabular font-heading text-base font-extrabold text-ink">{formatRupiah(unitPrice * qtyNum)}</strong>
      </div>

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button variant="ghost" onClick={onClose} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" variant="primary" loading={pending} loadingText="Menambahkan...">
          Tambah ke WO
        </Button>
      </div>
    </form>
  );
}

/**
 * Form modal Ubah Informasi WO (Mekanik, Keluhan, KM, Catatan).
 */
function EditWorkOrderInfoForm({
  wo,
  onClose,
}: {
  wo: SerializedWorkOrderDetail;
  onClose: () => void;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [pending, startTransition] = useTransition();

  const [mechanicId, setMechanicId] = useState(wo.mechanic?.id ?? "");
  const [odometer, setOdometer] = useState(String(wo.odometer));
  const [complaint, setComplaint] = useState(wo.complaint);
  const [notes, setNotes] = useState(wo.notes ?? "");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    try {
      validateCreateWorkOrderInput({ vehicleId: wo.vehicle.id, mechanicId, odometer, complaint, notes });
    } catch (err) {
      setError((err as Error).message);
      return;
    }

    startTransition(async () => {
      const result = await updateWorkOrderInfoAction(wo.id, { mechanicId: mechanicId || null, odometer, complaint, notes });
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
    <form onSubmit={handleSubmit} className="flex flex-col gap-2" noValidate>
      {error && (
        <p role="alert" className="rounded-control border border-danger/30 bg-danger-soft px-3 py-2 text-xs font-medium text-danger-strong">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="edit-wo-mekanik" className="text-sm font-semibold text-ink">
          Mekanik Penanggung Jawab
        </label>
        <select
          id="edit-wo-mekanik"
          value={mechanicId}
          onChange={(event) => setMechanicId(event.target.value)}
          className="h-11 rounded-control border border-border bg-surface px-3 text-sm text-ink outline-none focus:border-teal"
        >
          <option value="">Belum ditugaskan</option>
          {wo.mechanics.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>

      <TextField
        label="KM Saat Masuk"
        inputMode="numeric"
        value={odometer}
        onChange={(event) => setOdometer(event.target.value.replace(/\D/g, ""))}
        required
      />
      <TextField label="Keluhan" value={complaint} onChange={(event) => setComplaint(event.target.value)} required />
      <TextField label="Catatan Bengkel" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Catatan pengerjaan / catatan pelanggan" />

      <div className="mt-2 flex justify-end gap-2 border-t border-border pt-4">
        <Button variant="ghost" onClick={onClose} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" variant="primary" loading={pending} loadingText="Menyimpan...">
          Simpan Perubahan
        </Button>
      </div>
    </form>
  );
}

/**
 * Halaman Detail Work Order mengikuti panel atas-kanan referensi Model A.
 */
export function WorkOrderDetailView({ wo }: { wo: SerializedWorkOrderDetail }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"items" | "history" | "notes">("items");
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [addItemOpen, setAddItemOpen] = useState(false);
  const [editInfoOpen, setEditInfoOpen] = useState(false);

  const isEditable = wo.paymentStatus !== "LUNAS" && wo.workStatus !== "SELESAI" && wo.workStatus !== "DIBATALKAN";
  const hasTransitions = ALL_WORK_STATUSES.some((status) => canTransition(wo.workStatus, status)) && wo.paymentStatus !== "LUNAS";
  const readyForCashier = wo.workStatus === "SELESAI" && wo.paymentStatus === "BELUM_BAYAR";
  const approval = APPROVAL_BADGE[wo.approvalStatus];

  const handleRemoveItem = async (itemId: string) => {
    setRemovingId(itemId);
    const result = await removeWorkOrderItemAction(wo.id, itemId);
    setRemovingId(null);
    if (!result.ok) {
      showToast(result.message, "error");
      return;
    }
    showToast(result.message, "success");
    router.refresh();
  };

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-4 md:gap-5">
      {/* Header Detail WO (Model A) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <Link
            href="/work-order"
            className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-control border border-border bg-surface text-ink transition-colors hover:border-teal hover:bg-teal-soft/50"
            aria-label="Kembali ke papan Work Order"
          >
            <ArrowLeft className="size-4.5" aria-hidden />
          </Link>
          <div>
            <p className="text-xs font-semibold tracking-wide text-muted uppercase">Detail Work Order</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-xl font-extrabold tracking-tight text-ink sm:text-2xl">{wo.code}</h1>
              <StatusBadge status={wo.column} />
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
              <Clock className="size-3.5" aria-hidden />
              Tanggal Masuk: <strong className="font-semibold text-ink">{wo.createdAtLabel}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isEditable && (
            <Button variant="secondary" size="sm" className="h-10" onClick={() => setEditInfoOpen(true)} icon={<Pencil className="size-3.5" aria-hidden />}>
              Ubah
            </Button>
          )}
          {hasTransitions && (
            <Button variant="primary" size="sm" className="h-10" onClick={() => setStatusModalOpen(true)}>
              Ubah Status
            </Button>
          )}
          {readyForCashier && (
            <Link href={`/kasir?wo=${wo.id}`} className={buttonClasses("primary", "sm", "h-10")}>
              <Wallet className="size-4" aria-hidden /> Lanjut ke Kasir
            </Link>
          )}
          {wo.transactionId && (
            <Link href={`/kasir/nota/${wo.transactionId}`} className={buttonClasses("secondary", "sm", "h-10")}>
              <Wallet className="size-4" aria-hidden /> Lihat Nota
            </Link>
          )}
        </div>
      </div>

      {/* 2 Kartu Ringkasan: Informasi Kendaraan & Detail Pekerjaan (Model A) */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-heading text-sm font-extrabold text-ink">
              <Car className="size-4 text-teal-strong" aria-hidden />
              Informasi Kendaraan
            </h2>
            <Link href={`/pelanggan/kendaraan/${wo.vehicle.id}`} className="text-xs font-semibold text-teal-strong hover:underline">
              Detail Kendaraan →
            </Link>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <PlateNumber value={wo.vehicle.plateNumber} className="px-2 py-0.5 text-sm" />
              <p className="mt-1.5 font-heading text-base font-extrabold text-ink">
                {wo.vehicle.brand} {wo.vehicle.model}
              </p>
              <p className="tabular text-xs text-muted">
                Tahun {wo.vehicle.year} · KM Masuk {formatOdometer(wo.odometer)}
              </p>
            </div>
            <div className="rounded-control border border-border/70 bg-canvas/60 px-3 py-2 text-xs sm:text-right">
              <p className="text-muted">Pemilik</p>
              <p className="mt-0.5 font-bold text-ink">{wo.customer.name}</p>
              <p className="tabular text-muted">{formatPhoneNumber(wo.customer.phone)}</p>
            </div>
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-heading text-sm font-extrabold text-ink">
              <Wrench className="size-4 text-teal-strong" aria-hidden />
              Detail Pekerjaan
            </h2>
            <span className={cx("rounded-full px-2.5 py-0.5 text-[11px] font-bold", approval.cls)}>{approval.label}</span>
          </div>
          <dl className="grid gap-2.5 text-sm sm:grid-cols-2">
            <div className="sm:col-span-2">
              <dt className="text-xs text-muted">Keluhan</dt>
              <dd className="mt-0.5 font-medium text-ink">{wo.complaint}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Mekanik</dt>
              <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-ink">
                <UserRound className="size-3.5 text-muted" aria-hidden />
                {wo.mechanic ? wo.mechanic.name : <span className="font-normal text-muted italic">Belum ditugaskan</span>}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Estimasi Biaya</dt>
              <dd className="tabular mt-0.5 font-heading text-lg font-extrabold text-primary">{formatRupiah(wo.estimatedTotal)}</dd>
            </div>
          </dl>
        </Card>
      </div>

      {/* 3 Tab Model A: Item Pekerjaan | Riwayat Status | Catatan */}
      <Card className="p-4 sm:p-5">
        <div className="mb-4 flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div role="tablist" aria-label="Bagian Detail Work Order" className="flex flex-wrap items-center gap-2">
            {(
              [
                ["items", `Item Pekerjaan (${wo.items.length})`],
                ["history", `Riwayat Status (${wo.statusHistory.length})`],
                ["notes", "Catatan"],
              ] as const
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                role="tab"
                aria-selected={activeTab === tabId}
                onClick={() => setActiveTab(tabId)}
                className={cx(
                  "min-h-10 rounded-control px-3.5 text-xs font-bold transition-all sm:text-sm",
                  activeTab === tabId
                    ? "bg-linear-to-b from-[#f08b26] to-[#df7110] text-white shadow-[0_2px_8px_rgb(234_125_24/0.25)]"
                    : "border border-border bg-surface text-muted hover:text-ink",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {activeTab === "items" && isEditable && (
            <Button variant="secondary" size="sm" className="h-10 self-start sm:self-auto" onClick={() => setAddItemOpen(true)} icon={<Plus className="size-4" aria-hidden />}>
              Tambah Item
            </Button>
          )}
        </div>

        {/* Tab 1: Item Pekerjaan */}
        {activeTab === "items" && (
          <>
            {wo.items.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-8 text-center">
                <ClipboardList className="size-8 text-placeholder" aria-hidden />
                <p className="text-sm font-semibold text-ink">Belum ada item jasa atau sparepart</p>
                <p className="text-xs text-muted">Tambahkan item pekerjaan untuk menyusun estimasi biaya servis.</p>
              </div>
            ) : (
              <>
                <div className="-mx-4 hidden overflow-x-auto sm:-mx-5 md:block">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-y border-border bg-canvas/85 text-[11px] font-semibold tracking-wider text-muted uppercase">
                        <th className="w-12 py-2.5 pr-2 pl-5">No</th>
                        <th className="py-2.5 pr-3">Item</th>
                        <th className="w-28 py-2.5 pr-3">Tipe</th>
                        <th className="w-16 py-2.5 pr-3 text-right">Qty</th>
                        <th className="w-32 py-2.5 pr-3 text-right">Harga</th>
                        <th className="w-36 py-2.5 pr-5 text-right">Subtotal</th>
                        {isEditable && <th className="w-14 py-2.5 pr-5 text-right">Hapus</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {wo.items.map((item, idx) => (
                        <tr key={item.id} className="hover:bg-canvas/50">
                          <td className="tabular py-3 pr-2 pl-5 text-muted">{idx + 1}</td>
                          <td className="py-3 pr-3 font-semibold text-ink">{item.name}</td>
                          <td className="py-3 pr-3">
                            <span
                              className={cx(
                                "inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold",
                                item.type === "JASA" ? "bg-teal-soft text-teal-strong" : "bg-neutral-soft text-ink",
                              )}
                            >
                              {item.type === "JASA" ? "Jasa" : "Sparepart"}
                            </span>
                          </td>
                          <td className="tabular py-3 pr-3 text-right font-semibold text-ink">{item.quantity}</td>
                          <td className="tabular py-3 pr-3 text-right text-muted">{formatRupiah(item.unitPrice)}</td>
                          <td className="tabular py-3 pr-5 text-right font-bold text-ink">{formatRupiah(item.subtotal)}</td>
                          {isEditable && (
                            <td className="py-3 pr-5 text-right">
                              <button
                                type="button"
                                disabled={removingId === item.id}
                                onClick={() => handleRemoveItem(item.id)}
                                aria-label={`Hapus ${item.name}`}
                                className="inline-grid size-8 place-items-center rounded-control text-muted transition-colors hover:bg-danger-soft hover:text-danger-strong disabled:opacity-40"
                              >
                                <Trash2 className="size-4" aria-hidden />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Kartu Item untuk HP (< md) */}
                <ul className="flex flex-col gap-2.5 md:hidden">
                  {wo.items.map((item) => (
                    <li key={item.id} className="flex items-start justify-between gap-3 rounded-control border border-border bg-canvas/40 p-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-ink">{item.name}</p>
                        <p className="tabular mt-0.5 text-xs text-muted">
                          {item.type === "JASA" ? "Jasa" : "Sparepart"} · {item.quantity} × {formatRupiah(item.unitPrice)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="tabular text-sm font-extrabold text-ink">{formatRupiah(item.subtotal)}</span>
                        {isEditable && (
                          <button
                            type="button"
                            disabled={removingId === item.id}
                            onClick={() => handleRemoveItem(item.id)}
                            aria-label={`Hapus ${item.name}`}
                            className="grid size-8 place-items-center rounded-control text-muted hover:bg-danger-soft hover:text-danger-strong"
                          >
                            <Trash2 className="size-4" aria-hidden />
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <span className="text-sm font-semibold text-muted">Total Estimasi Pekerjaan</span>
                  <span className="tabular font-heading text-xl font-extrabold text-primary">{formatRupiah(wo.estimatedTotal)}</span>
                </div>
              </>
            )}
          </>
        )}

        {/* Tab 2: Riwayat Status */}
        {activeTab === "history" && (
          <ol className="flex flex-col divide-y divide-border/70">
            {wo.statusHistory.map((entry) => (
              <li key={entry.id} className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {entry.fromStatus ? (
                      <>
                        <StatusBadge status={entry.fromStatus} />
                        <ArrowRight className="size-3.5 text-muted" aria-hidden />
                      </>
                    ) : null}
                    <StatusBadge status={entry.toStatus} />
                  </div>
                  {entry.note && <p className="text-sm text-ink">{entry.note}</p>}
                  <p className="text-xs text-muted">Oleh: {entry.changedByName}</p>
                </div>
                <span className="tabular shrink-0 text-xs font-medium text-muted">{entry.changedAtLabel}</span>
              </li>
            ))}
          </ol>
        )}

        {/* Tab 3: Catatan */}
        {activeTab === "notes" && (
          <div className="flex flex-col gap-3 text-sm">
            <div className="rounded-control border border-border bg-canvas/50 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-bold text-muted uppercase">
                <FileText className="size-3.5" aria-hidden /> Catatan Bengkel
              </p>
              <p className="mt-1.5 text-ink">{wo.notes ?? "Belum ada catatan tambahan."}</p>
            </div>
            {wo.approvalNote && (
              <div className="rounded-control border border-success/30 bg-success-soft/60 p-3.5">
                <p className="text-xs font-bold text-success-strong uppercase">
                  Catatan ACC Pelanggan {wo.approvalAtLabel ? `(${wo.approvalAtLabel})` : ""}
                </p>
                <p className="mt-1 text-ink">{wo.approvalNote}</p>
              </div>
            )}
            {wo.cancelReason && (
              <div className="rounded-control border border-danger/30 bg-danger-soft/70 p-3.5">
                <p className="text-xs font-bold text-danger-strong uppercase">Alasan Pembatalan</p>
                <p className="mt-1 text-ink">{wo.cancelReason}</p>
              </div>
            )}
          </div>
        )}
      </Card>

      <Modal open={statusModalOpen} onClose={() => setStatusModalOpen(false)} title={`Ubah Status ${wo.code}`}>
        {statusModalOpen && <StatusTransitionForm workOrderId={wo.id} currentStatus={wo.workStatus} onClose={() => setStatusModalOpen(false)} />}
      </Modal>

      <Modal open={addItemOpen} onClose={() => setAddItemOpen(false)} title="Tambah Item Pekerjaan">
        {addItemOpen && <AddItemForm workOrderId={wo.id} catalog={wo.catalog} onClose={() => setAddItemOpen(false)} />}
      </Modal>

      <Modal open={editInfoOpen} onClose={() => setEditInfoOpen(false)} title={`Ubah Informasi ${wo.code}`}>
        {editInfoOpen && <EditWorkOrderInfoForm wo={wo} onClose={() => setEditInfoOpen(false)} />}
      </Modal>
    </div>
  );
}
