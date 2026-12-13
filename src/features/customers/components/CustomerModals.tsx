"use client";

import { Car, Plus, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { TextField } from "@/components/ui/TextField";
import { useToast } from "@/components/ui/Toast";
import { formatPhoneNumber, validateField } from "@/domain/validation";
import { cx } from "@/lib/cx";
import type { CustomerOption, CustomerRow } from "@/server/queries/customers";
import { createCustomerAction, registerVehicleAction, updateCustomerAction } from "../actions";
import { validateCustomerInput, validateVehicleInput } from "../validation";

type CustomerFormModalProps = {
  open: boolean;
  onClose: () => void;
  /** Bila diisi, modal berjalan dalam mode Ubah Pelanggan. */
  customer?: Pick<CustomerRow, "id" | "name" | "phone" | "email" | "address"> | null;
};

function CustomerFormBody({
  onClose,
  customer,
}: {
  onClose: () => void;
  customer?: Pick<CustomerRow, "id" | "name" | "phone" | "email" | "address"> | null;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [pending, startTransition] = useTransition();

  const [name, setName] = useState(customer?.name ?? "");
  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [email, setEmail] = useState(customer?.email ?? "");
  const [address, setAddress] = useState(customer?.address ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const nameCheck = name.trim() ? validateField("personName", name) : null;
  const phoneCheck = phone.trim() ? validateField("phone", phone) : null;
  const emailCheck = email.trim() ? validateField("email", email) : null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setErrors({});
    setFormError(null);

    try {
      validateCustomerInput({ name, phone, email, address });
    } catch (error) {
      const err = error as { message?: string; field?: string };
      if (err.field) setErrors({ [err.field]: err.message ?? "Isian tidak valid" });
      else setFormError(err.message ?? "Periksa kembali isian kamu.");
      return;
    }

    startTransition(async () => {
      const result = customer
        ? await updateCustomerAction(customer.id, { name, phone, email, address })
        : await createCustomerAction({ name, phone, email, address });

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

      <TextField
        label="Nama Lengkap"
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          setErrors((prev) => ({ ...prev, personName: "", name: "" }));
        }}
        placeholder="Contoh: Budi Santoso"
        error={errors.personName || errors.name || (nameCheck && !nameCheck.valid ? nameCheck.message : undefined)}
        valid={Boolean(nameCheck?.valid)}
        required
      />

      <TextField
        label="Nomor HP / WhatsApp"
        type="tel"
        value={phone}
        onChange={(event) => {
          setPhone(event.target.value);
          setErrors((prev) => ({ ...prev, phone: "" }));
        }}
        placeholder="Contoh: 081234567890"
        error={errors.phone || (phoneCheck && !phoneCheck.valid ? phoneCheck.message : undefined)}
        valid={Boolean(phoneCheck?.valid)}
        required
      />

      <TextField
        label="Email (Opsional)"
        type="email"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          setErrors((prev) => ({ ...prev, email: "" }));
        }}
        placeholder="Contoh: budi@email.com"
        error={errors.email || (emailCheck && !emailCheck.valid ? emailCheck.message : undefined)}
        valid={Boolean(emailCheck?.valid)}
      />

      <TextField
        label="Alamat (Opsional)"
        value={address}
        onChange={(event) => {
          setAddress(event.target.value);
          setErrors((prev) => ({ ...prev, address: "" }));
        }}
        placeholder="Contoh: Jl. Raya Pamulang No. 26"
        error={errors.address}
      />

      <div className="mt-2 flex justify-end gap-2 border-t border-border pt-4">
        <Button variant="ghost" onClick={onClose} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" variant="primary" loading={pending} loadingText="Menyimpan...">
          {customer ? "Simpan Perubahan" : "Simpan Pelanggan"}
        </Button>
      </div>
    </form>
  );
}

/**
 * Modal tambah / ubah data pelanggan dengan umpan balik validasi Regex langsung.
 */
export function CustomerFormModal({ open, onClose, customer }: CustomerFormModalProps) {
  return (
    <Modal open={open} onClose={onClose} title={customer ? "Ubah Data Pelanggan" : "Tambah Pelanggan Baru"}>
      {open && <CustomerFormBody onClose={onClose} customer={customer} />}
    </Modal>
  );
}

type VehicleEntryModalProps = {
  open: boolean;
  onClose: () => void;
  customers: CustomerOption[];
};

function VehicleEntryBody({ onClose, customers }: { onClose: () => void; customers: CustomerOption[] }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [pending, startTransition] = useTransition();

  const [mode, setMode] = useState<"existing" | "new">(customers.length > 0 ? "existing" : "new");
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? "");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");

  const [plateNumber, setPlateNumber] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [color, setColor] = useState("");
  const [vin, setVin] = useState("");
  const [lastOdometer, setLastOdometer] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const plateCheck = plateNumber.trim() ? validateField("plateNumber", plateNumber) : null;
  const vinCheck = vin.trim() ? validateField("vin", vin) : null;
  const nameCheck = customerName.trim() ? validateField("personName", customerName) : null;
  const phoneCheck = customerPhone.trim() ? validateField("phone", customerPhone) : null;
  const emailCheck = customerEmail.trim() ? validateField("email", customerEmail) : null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setErrors({});
    setFormError(null);

    try {
      if (mode === "new") {
        validateCustomerInput({ name: customerName, phone: customerPhone, email: customerEmail });
      } else if (!customerId) {
        setErrors({ customerId: "Pilih pemilik kendaraan terlebih dahulu." });
        return;
      }
      validateVehicleInput({ plateNumber, brand, model, year, color, vin, lastOdometer });
    } catch (error) {
      const err = error as { message?: string; field?: string };
      if (err.field) setErrors({ [err.field]: err.message ?? "Isian tidak valid" });
      else setFormError(err.message ?? "Periksa kembali isian kendaraan.");
      return;
    }

    startTransition(async () => {
      const vehicle = { plateNumber, brand, model, year, color, vin, lastOdometer };
      const result = await registerVehicleAction(
        mode === "new"
          ? { mode: "new", customer: { name: customerName, phone: customerPhone, email: customerEmail }, vehicle }
          : { mode: "existing", customerId, vehicle },
      );

      if (!result.ok) {
        if (result.field) setErrors({ [result.field]: result.message });
        else setFormError(result.message);
        return;
      }

      showToast(result.message, "success");
      onClose();
      if (result.data?.vehicleId) {
        router.push(`/pelanggan/kendaraan/${result.data.vehicleId}`);
      } else {
        router.refresh();
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2" noValidate>
      {formError && (
        <p role="alert" className="mb-2 rounded-control border border-danger/30 bg-danger-soft px-3 py-2 text-xs font-medium text-danger-strong">
          {formError}
        </p>
      )}

      {/* Pilihan pemilik: pelanggan lama atau baru */}
      <div className="mb-2 flex flex-col gap-2 rounded-control border border-border bg-canvas/70 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold tracking-wide text-muted uppercase">Data Pemilik</span>
          <div className="inline-flex rounded-[8px] border border-border bg-surface p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMode("existing")}
              disabled={customers.length === 0}
              className={cx(
                "rounded-[6px] px-2.5 py-1 transition-colors disabled:opacity-40",
                mode === "existing" ? "bg-teal-strong text-white" : "text-muted hover:text-ink",
              )}
            >
              Pelanggan Lama
            </button>
            <button
              type="button"
              onClick={() => setMode("new")}
              className={cx(
                "rounded-[6px] px-2.5 py-1 transition-colors",
                mode === "new" ? "bg-teal-strong text-white" : "text-muted hover:text-ink",
              )}
            >
              Pelanggan Baru
            </button>
          </div>
        </div>

        {mode === "existing" ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="pilih-pemilik" className="text-sm font-semibold text-ink">
              Pilih Pelanggan
            </label>
            <select
              id="pilih-pemilik"
              value={customerId}
              onChange={(event) => {
                setCustomerId(event.target.value);
                setErrors((prev) => ({ ...prev, customerId: "" }));
              }}
              className="h-11 rounded-control border border-border bg-surface px-3 text-sm text-ink outline-none focus:border-teal focus:ring-3 focus:ring-teal/20"
            >
              {customers.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} — {formatPhoneNumber(item.phone)}
                </option>
              ))}
            </select>
            {errors.customerId && <p className="text-xs text-danger-strong">{errors.customerId}</p>}
          </div>
        ) : (
          <div className="grid gap-x-3 sm:grid-cols-2">
            <TextField
              label="Nama Pemilik"
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder="Contoh: Raka Pratama"
              error={errors.personName || (nameCheck && !nameCheck.valid ? nameCheck.message : undefined)}
              valid={Boolean(nameCheck?.valid)}
              required
            />
            <TextField
              label="Nomor HP"
              type="tel"
              value={customerPhone}
              onChange={(event) => setCustomerPhone(event.target.value)}
              placeholder="081234567890"
              error={errors.phone || (phoneCheck && !phoneCheck.valid ? phoneCheck.message : undefined)}
              valid={Boolean(phoneCheck?.valid)}
              required
            />
            <TextField
              label="Email (Opsional)"
              type="email"
              value={customerEmail}
              onChange={(event) => setCustomerEmail(event.target.value)}
              placeholder="raka@email.com"
              error={errors.email || (emailCheck && !emailCheck.valid ? emailCheck.message : undefined)}
              valid={Boolean(emailCheck?.valid)}
              className="sm:col-span-2"
            />
          </div>
        )}
      </div>

      {/* Data kendaraan */}
      <span className="text-xs font-bold tracking-wide text-muted uppercase">Data Kendaraan</span>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <TextField
          label="Plat Nomor"
          value={plateNumber}
          onChange={(event) => {
            setPlateNumber(event.target.value.toUpperCase());
            setErrors((prev) => ({ ...prev, plateNumber: "" }));
          }}
          placeholder="Contoh: B 1234 KJT"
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
          placeholder="Contoh: 45200"
          error={errors.lastOdometer}
          required
        />
        <TextField
          label="Merek"
          value={brand}
          onChange={(event) => {
            setBrand(event.target.value);
            setErrors((prev) => ({ ...prev, brand: "" }));
          }}
          placeholder="Contoh: Toyota"
          error={errors.brand}
          required
        />
        <TextField
          label="Model"
          value={model}
          onChange={(event) => {
            setModel(event.target.value);
            setErrors((prev) => ({ ...prev, model: "" }));
          }}
          placeholder="Contoh: Avanza"
          error={errors.model}
          required
        />
        <TextField
          label="Tahun"
          inputMode="numeric"
          value={year}
          onChange={(event) => {
            setYear(event.target.value.replace(/\D/g, "").slice(0, 4));
            setErrors((prev) => ({ ...prev, year: "" }));
          }}
          placeholder="2020"
          error={errors.year}
          required
        />
        <TextField
          label="Warna (Opsional)"
          value={color}
          onChange={(event) => setColor(event.target.value)}
          placeholder="Contoh: Putih"
          error={errors.color}
        />
        <TextField
          label="Nomor Rangka / VIN (Opsional, 17 karakter)"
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
        <Button type="submit" variant="primary" loading={pending} loadingText="Menyimpan..." icon={<Car className="size-4" aria-hidden />}>
          Simpan Mobil Masuk
        </Button>
      </div>
    </form>
  );
}

/**
 * Modal "+ Mobil Masuk": catat kendaraan baru untuk pelanggan lama atau buat
 * pelanggan + kendaraan sekaligus dengan validasi Regex real-time (plat, HP, VIN).
 */
export function VehicleEntryModal({ open, onClose, customers }: VehicleEntryModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Catat Mobil Masuk" wide>
      {open && <VehicleEntryBody onClose={onClose} customers={customers} />}
    </Modal>
  );
}

/**
 * Tombol aksi di header halaman Pelanggan & Kendaraan: "+ Mobil Masuk" & "+ Pelanggan".
 * Otomatis membuka modal Mobil Masuk bila URL mengandung `?aksi=mobil-masuk`.
 */
export function CustomerActionsBar({ customers, autoOpenVehicle }: { customers: CustomerOption[]; autoOpenVehicle: boolean }) {
  const [customerOpen, setCustomerOpen] = useState(false);
  const [vehicleOpen, setVehicleOpen] = useState(autoOpenVehicle);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="md" onClick={() => setCustomerOpen(true)} icon={<UserPlus className="size-4" aria-hidden />}>
          Tambah Pelanggan
        </Button>
        <Button variant="primary" size="md" onClick={() => setVehicleOpen(true)} icon={<Plus className="size-4" strokeWidth={2.5} aria-hidden />}>
          Mobil Masuk
        </Button>
      </div>

      <CustomerFormModal open={customerOpen} onClose={() => setCustomerOpen(false)} />
      <VehicleEntryModal open={vehicleOpen} onClose={() => setVehicleOpen(false)} customers={customers} />
    </>
  );
}

/**
 * Tombol "Ubah" kecil untuk membuka modal edit pelanggan dari baris tabel / kartu.
 */
export function EditCustomerButton({ customer }: { customer: Pick<CustomerRow, "id" | "name" | "phone" | "email" | "address"> }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-9 items-center rounded-control border border-border bg-surface px-2.5 text-xs font-semibold text-ink transition-colors hover:border-teal hover:bg-teal-soft/50 hover:text-teal-strong"
      >
        Ubah
      </button>
      <CustomerFormModal open={open} onClose={() => setOpen(false)} customer={customer} />
    </>
  );
}
