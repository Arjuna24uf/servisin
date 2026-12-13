"use client";

import { ArrowRight, CheckCircle2, ClipboardList, Plus, Search, UserRound, Wallet, Wrench } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { TextField } from "@/components/ui/TextField";
import { useToast } from "@/components/ui/Toast";
import { formatRupiah } from "@/domain/money";
import { STATUS_LABEL, type KanbanColumn, type WorkStatus } from "@/domain/work-order/status";
import { cx } from "@/lib/cx";
import { getInitials } from "@/lib/initials";
import type {
  CatalogOptions,
  KanbanWorkOrderCard,
  MechanicOption,
  VehicleSelectOption,
} from "@/server/queries/workOrders";
import { createWorkOrderAction, transitionWorkOrderStatusAction } from "../actions";
import { validateCreateWorkOrderInput } from "../validation";

/** Gaya warna lembut tiap kolom Kanban mengikuti panel atas-tengah referensi Model A. */
const COLUMN_STYLE: Record<KanbanColumn, { bg: string; headerBg: string; dot: string; countText: string; cardAccent: string }> = {
  ANTRE: { bg: "bg-[#f1f4f5]", headerBg: "bg-[#e7ecee]", dot: "bg-ink/70", countText: "text-ink", cardAccent: "border-t-ink/40" },
  TUNGGU_ACC: { bg: "bg-[#fdf4e7]", headerBg: "bg-[#fae6c8]", dot: "bg-[#e57c16]", countText: "text-orange-strong", cardAccent: "border-t-[#ea7d18]" },
  DIKERJAKAN: { bg: "bg-[#ebf5fc]", headerBg: "bg-[#d5ebfa]", dot: "bg-[#2481c2]", countText: "text-info-strong", cardAccent: "border-t-[#2481c2]" },
  SELESAI: { bg: "bg-[#eaf7ef]", headerBg: "bg-[#d2f0de]", dot: "bg-[#1e9053]", countText: "text-success-strong", cardAccent: "border-t-[#1e9053]" },
  LUNAS: { bg: "bg-[#e6f3f3]", headerBg: "bg-[#cce7e7]", dot: "bg-primary", countText: "text-primary", cardAccent: "border-t-primary" },
};

const QUICK_NEXT_STEP: Partial<Record<KanbanColumn, { label: string; nextStatus: WorkStatus }>> = {
  ANTRE: { label: "Minta ACC", nextStatus: "TUNGGU_ACC" },
  TUNGGU_ACC: { label: "ACC & Kerjakan", nextStatus: "DIKERJAKAN" },
  DIKERJAKAN: { label: "Tandai Selesai", nextStatus: "SELESAI" },
};

const ACTIVE_COLUMNS: readonly KanbanColumn[] = ["ANTRE", "TUNGGU_ACC", "DIKERJAKAN", "SELESAI"];
const ALL_COLUMNS: readonly KanbanColumn[] = ["ANTRE", "TUNGGU_ACC", "DIKERJAKAN", "SELESAI", "LUNAS"];

/**
 * Isi form modal "+ Buat WO" (dipasang saat modal terbuka agar state selalu bersih).
 */
function CreateWorkOrderForm({
  onClose,
  vehicles,
  mechanics,
  catalog,
}: {
  onClose: () => void;
  vehicles: VehicleSelectOption[];
  mechanics: MechanicOption[];
  catalog: CatalogOptions;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [pending, startTransition] = useTransition();

  const [vehicleId, setVehicleId] = useState(vehicles[0]?.id ?? "");
  const [odometer, setOdometer] = useState(String(vehicles[0]?.lastOdometer ?? 0));
  const [mechanicId, setMechanicId] = useState("");
  const [initialServiceId, setInitialServiceId] = useState("");
  const [complaint, setComplaint] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const handleVehicleChange = (nextId: string) => {
    setVehicleId(nextId);
    const chosen = vehicles.find((item) => item.id === nextId);
    if (chosen) setOdometer(String(chosen.lastOdometer));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setErrors({});
    setFormError(null);

    try {
      validateCreateWorkOrderInput({ vehicleId, mechanicId, odometer, complaint, notes });
    } catch (error) {
      const err = error as { message?: string; field?: string };
      if (err.field) setErrors({ [err.field]: err.message ?? "Isian tidak valid" });
      else setFormError(err.message ?? "Periksa kembali isian Work Order.");
      return;
    }

    startTransition(async () => {
      const result = await createWorkOrderAction({
        vehicleId,
        mechanicId: mechanicId || null,
        odometer,
        complaint,
        notes: notes || null,
        initialServiceId: initialServiceId || null,
      });

      if (!result.ok) {
        if (result.field) setErrors({ [result.field]: result.message });
        else setFormError(result.message);
        return;
      }

      showToast(result.message, "success");
      onClose();
      if (result.data?.id) {
        router.push(`/work-order/${result.data.id}`);
      } else {
        router.refresh();
      }
    });
  };

  if (vehicles.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        <p className="text-sm text-muted">Belum ada data kendaraan. Catat mobil masuk terlebih dahulu sebelum membuat Work Order.</p>
        <Link href="/pelanggan?aksi=mobil-masuk" className="text-sm font-bold text-teal-strong hover:underline">
          Catat Mobil Masuk →
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2" noValidate>
      {formError && (
        <p role="alert" className="mb-1 rounded-control border border-danger/30 bg-danger-soft px-3 py-2 text-xs font-medium text-danger-strong">
          {formError}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="wo-kendaraan" className="text-sm font-semibold text-ink">
          Kendaraan
        </label>
        <select
          id="wo-kendaraan"
          value={vehicleId}
          onChange={(event) => handleVehicleChange(event.target.value)}
          className="h-11 rounded-control border border-border bg-surface px-3 text-sm text-ink outline-none focus:border-teal focus:ring-3 focus:ring-teal/20"
        >
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.plateNumber} — {v.brand} {v.model} ({v.ownerName})
            </option>
          ))}
        </select>
        {errors.vehicleId && <p className="text-xs text-danger-strong">{errors.vehicleId}</p>}
      </div>

      <div className="grid gap-x-3 sm:grid-cols-2">
        <TextField
          label="KM Saat Masuk"
          inputMode="numeric"
          value={odometer}
          onChange={(event) => {
            setOdometer(event.target.value.replace(/\D/g, ""));
            setErrors((prev) => ({ ...prev, odometer: "" }));
          }}
          placeholder="68000"
          error={errors.odometer}
          required
        />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="wo-mekanik" className="text-sm font-semibold text-ink">
            Mekanik (Opsional)
          </label>
          <select
            id="wo-mekanik"
            value={mechanicId}
            onChange={(event) => setMechanicId(event.target.value)}
            className="h-11 rounded-control border border-border bg-surface px-3 text-sm text-ink outline-none focus:border-teal focus:ring-3 focus:ring-teal/20"
          >
            <option value="">Belum ditugaskan</option>
            {mechanics.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="wo-jasa-awal" className="text-sm font-semibold text-ink">
          Paket / Jasa Awal (Opsional)
        </label>
        <select
          id="wo-jasa-awal"
          value={initialServiceId}
          onChange={(event) => setInitialServiceId(event.target.value)}
          className="h-11 rounded-control border border-border bg-surface px-3 text-sm text-ink outline-none focus:border-teal focus:ring-3 focus:ring-teal/20"
        >
          <option value="">Tambah nanti di Detail WO</option>
          {catalog.services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.code} · {s.name} ({formatRupiah(s.price)})
            </option>
          ))}
        </select>
      </div>

      <TextField
        label="Keluhan Pelanggan"
        value={complaint}
        onChange={(event) => {
          setComplaint(event.target.value);
          setErrors((prev) => ({ ...prev, complaint: "" }));
        }}
        placeholder="Contoh: Mesin bergetar, ganti oli & cek rem depan"
        error={errors.complaint}
        required
      />

      <TextField
        label="Catatan Tambahan (Opsional)"
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        placeholder="Contoh: Pelanggan minta dihubungi sebelum ganti sparepart"
        error={errors.notes}
      />

      <div className="mt-2 flex justify-end gap-2 border-t border-border pt-4">
        <Button variant="ghost" onClick={onClose} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" variant="primary" loading={pending} loadingText="Membuat WO..." icon={<ClipboardList className="size-4" aria-hidden />}>
          Buat Work Order
        </Button>
      </div>
    </form>
  );
}

/**
 * Satu kartu Work Order pada papan Kanban dengan aksi cepat 1-klik per tahap.
 */
function WorkOrderCard({ card }: { card: KanbanWorkOrderCard }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [pending, startTransition] = useTransition();

  const accent = COLUMN_STYLE[card.column].cardAccent;
  const quickAction = QUICK_NEXT_STEP[card.column];

  const handleQuickAdvance = () => {
    if (!quickAction) return;
    startTransition(async () => {
      const result = await transitionWorkOrderStatusAction(card.id, quickAction.nextStatus);
      if (!result.ok) {
        showToast(result.message, "error");
        return;
      }
      showToast(result.message, "success");
      router.refresh();
    });
  };

  return (
    <article
      className={cx(
        "group flex flex-col overflow-hidden rounded-[12px] border border-border/80 border-t-[3px] bg-surface shadow-[0_2px_6px_rgb(13_59_64/0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-teal/55 hover:shadow-[var(--shadow-card-hover)]",
        accent,
      )}
    >
      <Link href={`/work-order/${card.id}`} className="block p-3.5 pb-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-bold text-muted">{card.code}</span>
          {card.mechanicName ? (
            <span
              title={`Mekanik: ${card.mechanicName}`}
              className="grid size-6 shrink-0 place-items-center rounded-full bg-teal-soft text-[10px] font-bold text-teal-strong ring-1 ring-teal/15"
            >
              {getInitials(card.mechanicName)}
            </span>
          ) : (
            <span
              title="Mekanik belum ditugaskan"
              className="grid size-6 shrink-0 place-items-center rounded-full border border-dashed border-border-strong text-muted"
            >
              <UserRound className="size-3" aria-hidden />
            </span>
          )}
        </div>

        <p className="mt-1.5 font-heading text-[15px] font-extrabold tracking-tight text-ink group-hover:text-teal-strong">
          {card.plateNumber}
        </p>
        <p className="text-xs font-semibold text-ink/85">{card.vehicleName}</p>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{card.summary}</p>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs">
          <span className="truncate text-muted">{card.customerName}</span>
          <span className="tabular shrink-0 font-bold text-ink">{formatRupiah(card.estimatedTotal)}</span>
        </div>
      </Link>

      {quickAction && (
        <div className="border-t border-border/60 bg-canvas/55 px-3 py-2">
          <button
            type="button"
            disabled={pending}
            onClick={handleQuickAdvance}
            className="flex w-full items-center justify-between rounded-[8px] px-2 py-1 text-[11.5px] font-bold text-teal-strong transition-colors hover:bg-teal-soft/80 disabled:opacity-50"
          >
            <span>{pending ? "Memproses..." : quickAction.label}</span>
            <ArrowRight className="size-3.5" aria-hidden />
          </button>
        </div>
      )}

      {card.column === "SELESAI" && (
        <div className="border-t border-border/60 bg-[#eef9f2] px-3 py-2">
          <Link
            href={`/kasir?wo=${card.id}`}
            className="flex w-full items-center justify-between rounded-[8px] px-2 py-1 text-[11.5px] font-extrabold text-success-strong transition-colors hover:bg-success-soft"
          >
            <span className="inline-flex items-center gap-1.5">
              <Wallet className="size-3.5" aria-hidden />
              Bayar di Kasir
            </span>
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      )}
    </article>
  );
}

/**
 * Papan Kanban Work Order interaktif: pencarian, filter mekanik, 4 kolom aktif
 * (+ opsi kolom Lunas), tab mobile responsif, dan modal "+ Buat WO".
 */
export function WorkOrderBoard({
  initialCards,
  mechanics,
  vehicles,
  catalog,
}: {
  initialCards: KanbanWorkOrderCard[];
  mechanics: MechanicOption[];
  vehicles: VehicleSelectOption[];
  catalog: CatalogOptions;
}) {
  const [query, setQuery] = useState("");
  const [mechanicId, setMechanicId] = useState("");
  const [showPaid, setShowPaid] = useState(false);
  const [mobileColumn, setMobileColumn] = useState<KanbanColumn>("ANTRE");
  const [createOpen, setCreateOpen] = useState(false);

  const filteredCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qPlate = q.replace(/\s+/g, "");
    return initialCards.filter((card) => {
      if (mechanicId && card.mechanicId !== mechanicId) return false;
      if (!q) return true;
      return (
        card.code.toLowerCase().includes(q) ||
        card.plateNumber.toLowerCase().replace(/\s+/g, "").includes(qPlate) ||
        card.vehicleName.toLowerCase().includes(q) ||
        card.customerName.toLowerCase().includes(q) ||
        card.summary.toLowerCase().includes(q)
      );
    });
  }, [initialCards, query, mechanicId]);

  const byColumn = useMemo(() => {
    const map: Record<KanbanColumn, KanbanWorkOrderCard[]> = {
      ANTRE: [],
      TUNGGU_ACC: [],
      DIKERJAKAN: [],
      SELESAI: [],
      LUNAS: [],
    };
    for (const card of filteredCards) map[card.column].push(card);
    return map;
  }, [filteredCards]);

  const visibleColumns = showPaid ? ALL_COLUMNS : ACTIVE_COLUMNS;

  return (
    <>
      {/* Toolbar pencarian, filter mekanik, toggle Lunas, dan tombol + Buat WO */}
      <div className="flex flex-col gap-3 rounded-card border border-border/80 bg-surface p-3.5 shadow-card sm:p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-control border border-border bg-canvas/70 px-3 focus-within:border-teal focus-within:bg-surface lg:max-w-sm">
            <Search className="size-4 shrink-0 text-muted" aria-hidden />
            <label htmlFor="cari-wo" className="sr-only">
              Cari plat, WO, atau pelanggan
            </label>
            <input
              id="cari-wo"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari plat / WO / pelanggan..."
              className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-placeholder"
            />
          </div>

          <select
            aria-label="Filter mekanik"
            value={mechanicId}
            onChange={(event) => setMechanicId(event.target.value)}
            className="h-11 rounded-control border border-border bg-surface px-3 text-sm font-medium text-ink outline-none focus:border-teal sm:w-48"
          >
            <option value="">Semua Mekanik</option>
            {mechanics.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowPaid((v) => !v)}
            aria-pressed={showPaid}
            className={cx(
              "hidden h-11 items-center justify-center gap-1.5 rounded-control border px-3 text-xs font-semibold whitespace-nowrap transition-colors lg:inline-flex",
              showPaid ? "border-primary bg-teal-soft text-primary" : "border-border bg-surface text-muted hover:text-ink",
            )}
          >
            <CheckCircle2 className="size-4" aria-hidden />
            Lunas ({byColumn.LUNAS.length})
          </button>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => setCreateOpen(true)}
          icon={<Plus className="size-4.5" strokeWidth={2.5} aria-hidden />}
          className="w-full whitespace-nowrap lg:w-auto"
        >
          Buat WO
        </Button>
      </div>

      {/* Mode Mobile & Tablet Sempit (< lg): Pill status wrap utuh tanpa terpotong */}
      <div className="flex flex-col gap-3 lg:hidden">
        <div role="tablist" aria-label="Kolom status Work Order" className="flex flex-wrap gap-2">
          {ALL_COLUMNS.map((col) => {
            const active = mobileColumn === col;
            const style = COLUMN_STYLE[col];
            return (
              <button
                key={col}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMobileColumn(col)}
                className={cx(
                  "flex min-h-11 items-center gap-2 rounded-control border px-3 text-xs font-bold whitespace-nowrap transition-colors",
                  active ? "border-teal bg-teal-strong text-white shadow-xs" : "border-border bg-surface text-ink hover:bg-canvas",
                )}
              >
                <span className={cx("size-2 shrink-0 rounded-full", active ? "bg-white" : style.dot)} aria-hidden />
                <span>{STATUS_LABEL[col]}</span>
                <span className={cx("tabular rounded-full px-1.5 py-0.5 text-[11px]", active ? "bg-white/20 text-white" : "bg-canvas text-muted")}>
                  {byColumn[col].length}
                </span>
              </button>
            );
          })}
        </div>

        <div className={cx("rounded-card p-3", COLUMN_STYLE[mobileColumn].bg)}>
          {byColumn[mobileColumn].length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">Tidak ada Work Order di status {STATUS_LABEL[mobileColumn]}.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {byColumn[mobileColumn].map((card) => (
                <WorkOrderCard key={card.id} card={card} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mode Desktop (≥ 1024px): Papan Kanban multi-kolom persis referensi Model A */}
      <div className={cx("hidden gap-3.5 lg:grid xl:gap-4", showPaid ? "lg:grid-cols-5" : "lg:grid-cols-4")}>
        {visibleColumns.map((col) => {
          const style = COLUMN_STYLE[col];
          const items = byColumn[col];
          return (
            <section key={col} aria-label={`Kolom ${STATUS_LABEL[col]}`} className={cx("flex min-h-[460px] flex-col rounded-card p-3", style.bg)}>
              <header className={cx("mb-3 flex items-center justify-between rounded-[10px] px-3 py-2", style.headerBg)}>
                <div className="flex items-center gap-2">
                  <span className={cx("size-2.5 rounded-full", style.dot)} aria-hidden />
                  <h2 className="font-heading text-sm font-extrabold text-ink">{STATUS_LABEL[col]}</h2>
                </div>
                <span className={cx("tabular rounded-full bg-surface/85 px-2 py-0.5 text-xs font-extrabold", style.countText)}>
                  {items.length}
                </span>
              </header>

              {items.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-1.5 rounded-[12px] border border-dashed border-border-strong/70 bg-surface/40 px-3 py-8 text-center">
                  <Wrench className="size-5 text-placeholder" aria-hidden />
                  <p className="text-xs font-medium text-muted">Belum ada WO</p>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {items.map((card) => (
                    <WorkOrderCard key={card.id} card={card} />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Buat Work Order Baru" wide>
        {createOpen && (
          <CreateWorkOrderForm
            onClose={() => setCreateOpen(false)}
            vehicles={vehicles}
            mechanics={mechanics}
            catalog={catalog}
          />
        )}
      </Modal>
    </>
  );
}
