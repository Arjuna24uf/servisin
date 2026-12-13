"use client";

import { ArrowLeft, CalendarCheck2, Car, Mail, MapPin, Pencil, Phone, Wrench } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { AssetImage } from "@/components/AssetImage";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { PlateNumber } from "@/components/ui/PlateNumber";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TextField } from "@/components/ui/TextField";
import { useToast } from "@/components/ui/Toast";
import { formatRupiah } from "@/domain/money";
import { formatPhoneNumber, validateField } from "@/domain/validation";
import { cx } from "@/lib/cx";
import type { VehicleDetail } from "@/server/queries/customers";
import { updateVehicleAction } from "../actions";
import { formatOdometer } from "../format";
import { SERVICE_INTERVAL_KM, SERVICE_INTERVAL_MONTHS, validateVehicleInput } from "../validation";
import { CustomerFormModal } from "./CustomerModals";

/** Data tampilan Detail Kendaraan yang sudah diformat tanggalnya di server (aman dari perbedaan zona waktu). */
export type SerializedVehicleDetail = Omit<VehicleDetail, "history" | "activeReminder"> & {
  history: (Omit<VehicleDetail["history"][number], "createdAt"> & { dateLabel: string })[];
  reminderText: string;
};

function EditVehicleFormBody({
  onClose,
  vehicle,
}: {
  onClose: () => void;
  vehicle: SerializedVehicleDetail;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [pending, startTransition] = useTransition();

  const [plateNumber, setPlateNumber] = useState(vehicle.plateNumber);
  const [brand, setBrand] = useState(vehicle.brand);
  const [model, setModel] = useState(vehicle.model);
  const [year, setYear] = useState(String(vehicle.year));
  const [color, setColor] = useState(vehicle.color ?? "");
  const [vin, setVin] = useState(vehicle.vin ?? "");
  const [lastOdometer, setLastOdometer] = useState(String(vehicle.lastOdometer));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const plateCheck = plateNumber.trim() ? validateField("plateNumber", plateNumber) : null;
  const vinCheck = vin.trim() ? validateField("vin", vin) : null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setErrors({});
    setFormError(null);

    try {
      validateVehicleInput({ plateNumber, brand, model, year, color, vin, lastOdometer });
    } catch (error) {
      const err = error as { message?: string; field?: string };
      if (err.field) setErrors({ [err.field]: err.message ?? "Isian tidak valid" });
      else setFormError(err.message ?? "Periksa kembali data kendaraan.");
      return;
    }

    startTransition(async () => {
      const result = await updateVehicleAction(vehicle.id, {
        plateNumber,
        brand,
        model,
        year,
        color,
        vin,
        lastOdometer,
      });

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
          label="Plat Nomor"
          value={plateNumber}
          onChange={(event) => {
            setPlateNumber(event.target.value.toUpperCase());
            setErrors((prev) => ({ ...prev, plateNumber: "" }));
          }}
          placeholder="B 1234 KJT"
          error={errors.plateNumber || (plateCheck && !plateCheck.valid ? plateCheck.message : undefined)}
          valid={Boolean(plateCheck?.valid)}
          required
        />
        <TextField
          label="KM Terakhir"
          inputMode="numeric"
          value={lastOdometer}
          onChange={(event) => {
            setLastOdometer(event.target.value.replace(/\D/g, ""));
            setErrors((prev) => ({ ...prev, lastOdometer: "" }));
          }}
          error={errors.lastOdometer}
          required
        />
        <TextField
          label="Merek"
          value={brand}
          onChange={(event) => setBrand(event.target.value)}
          error={errors.brand}
          required
        />
        <TextField
          label="Model"
          value={model}
          onChange={(event) => setModel(event.target.value)}
          error={errors.model}
          required
        />
        <TextField
          label="Tahun"
          inputMode="numeric"
          value={year}
          onChange={(event) => setYear(event.target.value.replace(/\D/g, "").slice(0, 4))}
          error={errors.year}
          required
        />
        <TextField
          label="Warna (Opsional)"
          value={color}
          onChange={(event) => setColor(event.target.value)}
          error={errors.color}
        />
        <TextField
          label="Nomor Rangka / VIN (Opsional)"
          value={vin}
          onChange={(event) => {
            setVin(event.target.value.toUpperCase().replace(/\s+/g, ""));
            setErrors((prev) => ({ ...prev, vin: "" }));
          }}
          placeholder="MHKM1BA3JKJ012345"
          error={errors.vin || (vinCheck && !vinCheck.valid ? vinCheck.message : undefined)}
          valid={Boolean(vinCheck?.valid)}
          className="sm:col-span-2"
        />
      </div>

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
 * Modal Ubah Data Kendaraan (validasi Regex Plat Nomor & VIN 17 karakter).
 */
function EditVehicleModal({
  open,
  onClose,
  vehicle,
}: {
  open: boolean;
  onClose: () => void;
  vehicle: SerializedVehicleDetail;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Ubah Data Kendaraan" wide>
      {open && <EditVehicleFormBody onClose={onClose} vehicle={vehicle} />}
    </Modal>
  );
}

/**
 * Tampilan halaman Detail Kendaraan mengikuti referensi Model A:
 * kartu identitas mobil + tab Riwayat Servis & Informasi Pemilik + kartu pengingat servis.
 */
export function VehicleDetailView({ vehicle }: { vehicle: SerializedVehicleDetail }) {
  const [activeTab, setActiveTab] = useState<"riwayat" | "pemilik">("riwayat");
  const [editVehicleOpen, setEditVehicleOpen] = useState(false);
  const [editOwnerOpen, setEditOwnerOpen] = useState(false);

  const waDigits = vehicle.owner.phone.startsWith("0") ? `62${vehicle.owner.phone.slice(1)}` : vehicle.owner.phone;

  return (
    <div className="mx-auto flex max-w-[1120px] flex-col gap-4 md:gap-5">
      {/* Header kembali */}
      <div className="flex items-center gap-2.5">
        <Link
          href="/pelanggan?tab=kendaraan"
          className="grid size-10 place-items-center rounded-control border border-border bg-surface text-ink transition-colors hover:border-teal hover:bg-teal-soft/50"
          aria-label="Kembali ke daftar kendaraan"
        >
          <ArrowLeft className="size-4.5" aria-hidden />
        </Link>
        <div>
          <h1 className="font-heading text-xl font-extrabold tracking-tight text-ink sm:text-2xl">Detail Kendaraan</h1>
          <p className="text-xs text-muted sm:text-sm">Identitas mobil, riwayat servis, dan jadwal pengingat berkala.</p>
        </div>
      </div>

      {/* Kartu Hero Identitas Kendaraan (Model A) */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-5">
            <div className="grid h-24 w-36 shrink-0 place-items-center rounded-[14px] border border-border/70 bg-canvas/80 p-2 sm:h-28 sm:w-44">
              <AssetImage id="vehicle-sedan-white" alt={`${vehicle.brand} ${vehicle.model}`} displayWidth={152} className="max-h-full max-w-full" />
            </div>
            <div>
              <PlateNumber value={vehicle.plateNumber} className="px-2.5 py-0.5 text-base sm:text-lg" />
              <h2 className="mt-2 font-heading text-xl font-extrabold text-ink sm:text-2xl">
                {vehicle.brand} {vehicle.model}
              </h2>
              <p className="mt-0.5 text-sm text-muted">
                Pemilik: <strong className="font-semibold text-ink">{vehicle.owner.name}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-border/80 pt-3 sm:flex-row sm:items-start sm:justify-between lg:min-w-[380px] lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
              <div>
                <dt className="text-xs text-muted">Tahun</dt>
                <dd className="tabular font-semibold text-ink">{vehicle.year}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Warna</dt>
                <dd className="font-semibold text-ink">{vehicle.color ?? "–"}</dd>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <dt className="text-xs text-muted">VIN</dt>
                <dd className="font-mono text-xs font-semibold break-all text-ink">{vehicle.vin ?? "Belum diisi"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">KM Terakhir</dt>
                <dd className="tabular font-bold text-ink">{formatOdometer(vehicle.lastOdometer)}</dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() => setEditVehicleOpen(true)}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 self-start rounded-control border border-orange/35 bg-orange-soft px-3.5 text-xs font-bold text-orange-strong transition-colors hover:bg-orange/20"
            >
              <Pencil className="size-3.5" aria-hidden />
              Ubah
            </button>
          </div>
        </div>
      </Card>

      {/* Tab Pill (Model A: Oranye aktif) */}
      <div role="tablist" aria-label="Detail kendaraan" className="flex items-center gap-2">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "riwayat"}
          onClick={() => setActiveTab("riwayat")}
          className={cx(
            "min-h-11 rounded-control px-4 text-sm font-bold transition-all",
            activeTab === "riwayat"
              ? "bg-linear-to-b from-[#f08b26] to-[#df7110] text-white shadow-[0_3px_10px_rgb(234_125_24/0.25)]"
              : "border border-border bg-surface text-muted hover:border-border-strong hover:text-ink",
          )}
        >
          Riwayat Servis ({vehicle.history.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "pemilik"}
          onClick={() => setActiveTab("pemilik")}
          className={cx(
            "min-h-11 rounded-control px-4 text-sm font-bold transition-all",
            activeTab === "pemilik"
              ? "bg-linear-to-b from-[#f08b26] to-[#df7110] text-white shadow-[0_3px_10px_rgb(234_125_24/0.25)]"
              : "border border-border bg-surface text-muted hover:border-border-strong hover:text-ink",
          )}
        >
          Informasi Pemilik
        </button>
      </div>

      {/* Isi Tab */}
      {activeTab === "riwayat" ? (
        <Card className="p-4 sm:p-5">
          {vehicle.history.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <span className="grid size-12 place-items-center rounded-full bg-teal-soft text-teal-strong">
                <Wrench className="size-5" aria-hidden />
              </span>
              <h3 className="font-heading text-base font-bold text-ink">Belum ada riwayat servis</h3>
              <p className="max-w-sm text-sm text-muted">Riwayat pekerjaan servis akan tampil otomatis di sini setelah Work Order dibuat.</p>
            </div>
          ) : (
            <ol className="relative flex flex-col divide-y divide-border/70">
              {vehicle.history.map((item) => (
                <li key={item.id} className="flex flex-col gap-2.5 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <div className="flex items-start gap-3">
                    <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-teal ring-4 ring-teal-soft" aria-hidden />
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-4">
                      <div className="min-w-[116px]">
                        <p className="text-sm font-bold text-ink">{item.dateLabel}</p>
                        <p className="tabular text-xs text-muted">KM: {formatOdometer(item.odometer)}</p>
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-[6px] border border-border bg-canvas px-2 py-0.5 font-mono text-[11px] font-semibold text-ink">
                            {item.code}
                          </span>
                          <StatusBadge status={item.column} />
                        </div>
                        <p className="mt-1 text-sm font-bold text-ink">{item.title}</p>
                        {item.summary && item.summary !== item.title && <p className="text-xs break-words text-muted">{item.summary}</p>}
                      </div>
                    </div>
                  </div>
                  <p className="tabular shrink-0 pl-5 font-heading text-base font-extrabold text-ink sm:pl-0 sm:text-right">
                    {formatRupiah(item.totalAmount)}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </Card>
      ) : (
        <Card className="p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex flex-col gap-2.5">
              <h3 className="font-heading text-lg font-extrabold text-ink">{vehicle.owner.name}</h3>
              <p className="flex items-center gap-2 text-sm text-ink">
                <Phone className="size-4 shrink-0 text-teal-strong" aria-hidden />
                <span>{formatPhoneNumber(vehicle.owner.phone)}</span>
              </p>
              <p className="flex items-center gap-2 text-sm text-ink">
                <Mail className="size-4 shrink-0 text-teal-strong" aria-hidden />
                <span>{vehicle.owner.email ?? "Email belum diisi"}</span>
              </p>
              <p className="flex items-start gap-2 text-sm text-ink">
                <MapPin className="mt-0.5 size-4 shrink-0 text-teal-strong" aria-hidden />
                <span>{vehicle.owner.address ?? "Alamat belum diisi"}</span>
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={`https://wa.me/${waDigits}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-control border border-success/40 bg-success-soft px-3.5 text-xs font-bold text-success-strong transition-colors hover:bg-success/20"
              >
                <Phone className="size-3.5" aria-hidden />
                Hubungi WhatsApp
              </a>
              <Button variant="secondary" size="sm" className="h-10" onClick={() => setEditOwnerOpen(true)} icon={<Pencil className="size-3.5" aria-hidden />}>
                Ubah Pemilik
              </Button>
            </div>
          </div>

          {vehicle.owner.otherVehicles.length > 0 && (
            <div className="mt-5 border-t border-border pt-4">
              <h4 className="mb-2.5 text-xs font-bold tracking-wide text-muted uppercase">Kendaraan Lain Milik {vehicle.owner.name}</h4>
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {vehicle.owner.otherVehicles.map((other) => (
                  <li key={other.id}>
                    <Link
                      href={`/pelanggan/kendaraan/${other.id}`}
                      className="flex items-center justify-between gap-3 rounded-control border border-border bg-canvas/50 p-3 transition-colors hover:border-teal hover:bg-surface"
                    >
                      <div className="flex items-center gap-2.5">
                        <Car className="size-4 shrink-0 text-teal-strong" aria-hidden />
                        <div>
                          <p className="text-sm font-bold text-ink">
                            {other.brand} {other.model}
                          </p>
                          <p className="text-xs text-muted">Tahun {other.year}</p>
                        </div>
                      </div>
                      <PlateNumber value={other.plateNumber} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      )}

      {/* Banner Hijau Pengingat Servis Berikutnya (Model A) */}
      <div className="flex items-start gap-3 rounded-card border border-[#b9e4cb] bg-[#e9f7ef] px-4 py-3.5 sm:items-center sm:px-5">
        <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-white text-teal-strong shadow-2xs">
          <CalendarCheck2 className="size-5" aria-hidden />
        </span>
        <div>
          <p className="font-heading text-sm font-extrabold text-primary">Pengingat Servis Berikutnya</p>
          <p className="mt-0.5 text-xs font-medium text-ink sm:text-sm">
            {vehicle.reminderText || `Rekomendasi berkala tiap +${formatOdometer(SERVICE_INTERVAL_KM)} atau ${SERVICE_INTERVAL_MONTHS} bulan.`}
          </p>
        </div>
      </div>

      <EditVehicleModal open={editVehicleOpen} onClose={() => setEditVehicleOpen(false)} vehicle={vehicle} />
      <CustomerFormModal open={editOwnerOpen} onClose={() => setEditOwnerOpen(false)} customer={vehicle.owner} />
    </div>
  );
}
