import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "./PageHeader";

type ModulePlaceholderProps = {
  title: string;
  subtitle: string;
  illustration: string;
  /** Phase pengerjaan sesuai docs/ACCEPTANCE.md */
  phase: number;
  features: string[];
};

/**
 * Halaman sementara untuk modul yang dijadwalkan di phase berikutnya.
 * Jujur menyebut "belum tersedia", tanpa data atau tombol palsu.
 */
export function ModulePlaceholder({ title, subtitle, illustration, phase, features }: ModulePlaceholderProps) {
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      <Card>
        <EmptyState
          illustration={illustration}
          title={`Modul ini dibangun di Phase ${phase}`}
          description="Halaman dan hak aksesnya sudah siap. Fitur di bawah ini menyusul sesuai rencana pengerjaan."
          actions={
            <Link href="/beranda" className={buttonClasses("secondary")}>
              Kembali ke Beranda
            </Link>
          }
        />
        <ul className="mx-auto mb-4 grid max-w-xl gap-2 text-sm text-muted sm:grid-cols-2">
          {features.map((feature) => (
            <li key={feature} className="rounded-control bg-canvas px-3 py-2">
              {feature}
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
