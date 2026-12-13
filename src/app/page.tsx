/**
 * Halaman sementara Phase 0: pratinjau token desain Model A.
 * Akan diganti halaman login/beranda di Phase 1.
 */

/** Satu contoh warna beserta kegunaannya. */
type Swatch = { name: string; hex: string; className: string; note: string };

const SWATCHES: Swatch[] = [
  { name: "primary", hex: "#0D5960", className: "bg-primary", note: "Sidebar & elemen utama" },
  { name: "teal", hex: "#128C8C", className: "bg-teal", note: "Aksen sekunder" },
  { name: "navy", hex: "#17313C", className: "bg-navy", note: "Judul & teks" },
  { name: "orange", hex: "#F28C28", className: "bg-orange", note: "Highlight" },
  { name: "orange-strong", hex: "#B5550A", className: "bg-orange-strong", note: "Tombol bertulisan putih" },
  { name: "success", hex: "#219653", className: "bg-success", note: "Berhasil / lunas" },
  { name: "warning", hex: "#E9A23B", className: "bg-warning", note: "Menunggu" },
  { name: "danger", hex: "#D94848", className: "bg-danger", note: "Error / stok habis" },
  { name: "info", hex: "#368CCB", className: "bg-info", note: "Informasi" },
];

export default function FoundationPreviewPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12">
      <p className="font-mono text-sm text-muted">PHASE 0 · FONDASI</p>
      <h1 className="mt-2 font-heading text-4xl font-extrabold text-ink">SERVISIN</h1>
      <p className="mt-2 max-w-xl text-muted">
        Kelola bengkel lebih mudah, cepat, dan terstruktur. Halaman ini hanya
        pratinjau warna dan font Model A sebelum modul aplikasi dibangun.
      </p>

      <section aria-labelledby="judul-warna" className="mt-10">
        <h2 id="judul-warna" className="font-heading text-xl font-bold">Warna</h2>
        <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {SWATCHES.map((swatch) => (
            <li key={swatch.name} className="overflow-hidden rounded-card bg-surface shadow-card">
              <div className={`h-16 ${swatch.className}`} />
              <div className="p-3">
                <p className="font-semibold">{swatch.name}</p>
                <p className="font-mono text-sm text-muted">{swatch.hex}</p>
                <p className="text-sm text-muted">{swatch.note}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="judul-font" className="mt-10 rounded-card bg-surface p-6 shadow-card">
        <h2 id="judul-font" className="font-heading text-xl font-bold">Font</h2>
        <p className="mt-4 font-heading text-2xl font-bold">Plus Jakarta Sans — judul halaman</p>
        <p className="mt-2">Inter — teks, tabel, dan form yang mudah dibaca.</p>
        <p className="tabular mt-3 inline-block rounded-control border-2 border-ink px-3 py-1 font-mono text-xl font-bold tracking-wider">
          B 1234 KJT
        </p>
        <p className="tabular mt-2 font-mono">Total Rp1.876.500 · WO-20261213-001</p>
      </section>

      <div className="mt-10 flex flex-wrap gap-3">
        <button type="button" className="min-h-11 rounded-control bg-orange-strong px-5 font-semibold text-white">
          Tombol utama
        </button>
        <button type="button" className="min-h-11 rounded-control border border-primary px-5 font-semibold text-primary">
          Tombol kedua
        </button>
      </div>
    </main>
  );
}
