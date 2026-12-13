"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Building2, Save, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TextField } from "@/components/ui/TextField";
import { useToast } from "@/components/ui/Toast";
import { formatRupiah } from "@/domain/money";
import { cx } from "@/lib/cx";
import type { SettingsPageData } from "@/server/queries/settings";
import { updateWorkshopSettingAction } from "../actions";
import { validateWorkshopSetting } from "../validation";

/**
 * Ruang kerja Pengaturan Bengkel (khusus Admin — Phase 6).
 */
export function SettingsWorkspace({ data }: { data: SettingsPageData }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [pending, startTransition] = useTransition();

  const [name, setName] = useState(data.workshop.name);
  const [address, setAddress] = useState(data.workshop.address);
  const [phone, setPhone] = useState(data.workshop.phone);
  const [dailyTarget, setDailyTarget] = useState(String(data.workshop.dailyRevenueTarget));
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    try {
      validateWorkshopSetting({ name, address, phone, dailyRevenueTarget: dailyTarget });
    } catch (err) {
      setError((err as Error).message);
      return;
    }

    startTransition(async () => {
      const result = await updateWorkshopSettingAction({
        name,
        address,
        phone,
        dailyRevenueTarget: dailyTarget,
      });
      if (!result.ok) {
        setError(result.message);
        showToast(result.message, "error");
        return;
      }
      showToast(result.message, "success");
      router.refresh();
    });
  };

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-4 md:gap-5">
      {/* Header Pengaturan */}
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
              Pengaturan Bengkel
            </h1>
            {data.workshop.demoData && (
              <span className="rounded-full border border-orange/30 bg-orange-soft px-2.5 py-0.5 text-[11px] font-semibold text-orange-strong">
                Data demo
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm text-muted">
            Atur identitas bengkel di kop nota, target omzet harian, dan pantau daftar akun karyawan.
          </p>
        </div>
      </div>

      {/* 2 Kolom: Profil Bengkel & Daftar Karyawan */}
      <div className="grid items-start gap-4 lg:grid-cols-[1.1fr_1fr]">
        <Card className="p-4 sm:p-5">
          <div className="mb-4 flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-[10px] bg-teal-soft text-teal-strong">
              <Building2 className="size-4" aria-hidden />
            </span>
            <div>
              <h2 className="font-heading text-base font-extrabold text-ink">Profil Bengkel</h2>
              <p className="text-xs text-muted">Ditampilkan pada kop nota thermal 80mm & WhatsApp.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
            {error && (
              <p role="alert" className="rounded-control border border-danger/30 bg-danger-soft px-3 py-2 text-xs font-semibold text-danger-strong">
                {error}
              </p>
            )}

            <TextField
              id="setting-name"
              label="Nama Bengkel"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Contoh: Bengkel Servisin"
              required
            />

            <TextField
              id="setting-address"
              label="Alamat Lengkap"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="Contoh: Jl. Raya Pamulang No. 26, Tangerang"
              required
            />

            <TextField
              id="setting-phone"
              label="No. Telepon / WhatsApp Bengkel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="081234567890"
              hint="Format HP Indonesia diawali 08 atau 62 (10–13 digit)."
              required
            />

            <TextField
              id="setting-target"
              label="Target Omzet Harian (Rp)"
              value={dailyTarget}
              onChange={(event) => setDailyTarget(event.target.value)}
              inputMode="numeric"
              hint={`Target saat ini: ${formatRupiah(data.workshop.dailyRevenueTarget)}`}
            />

            <div className="pt-1">
              <Button
                type="submit"
                variant="primary"
                disabled={pending}
                icon={<Save className="size-4" aria-hidden />}
              >
                {pending ? "Menyimpan..." : "Simpan Perubahan"}
              </Button>
            </div>
          </form>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-[10px] bg-orange-soft text-orange-strong">
                <Users className="size-4" aria-hidden />
              </span>
              <div>
                <h2 className="font-heading text-base font-extrabold text-ink">Akun Karyawan</h2>
                <p className="text-xs text-muted">Hak akses dikontrol langsung di server (RBAC).</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-teal-soft px-2.5 py-0.5 text-[11px] font-bold text-teal-strong">
              <ShieldCheck className="size-3.5" aria-hidden />
              {data.staff.length} akun
            </span>
          </div>

          <ul className="divide-y divide-border/80">
            {data.staff.map((member) => (
              <li key={member.id} className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-0">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-ink">{member.name}</p>
                    <span
                      className={cx(
                        "rounded-full px-2 py-0.5 text-[10.5px] font-extrabold",
                        member.role === "ADMIN"
                          ? "bg-teal-soft text-teal-strong"
                          : "bg-info-soft text-info-strong",
                      )}
                    >
                      {member.role}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted">{member.email}</p>
                  <p className="mt-0.5 text-[11px] text-muted">Terakhir masuk: {member.lastLoginLabel}</p>
                </div>

                <span
                  className={cx(
                    "shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                    member.isActive
                      ? "bg-success-soft text-success-strong"
                      : "bg-danger-soft text-danger-strong",
                  )}
                >
                  {member.isActive ? "Aktif" : "Nonaktif"}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
