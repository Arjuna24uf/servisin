"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpDown,
  BarChart3,
  Car,
  ClipboardList,
  Package,
  Plus,
  Search,
  Settings,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { cx } from "@/lib/cx";
import type { GlobalSearchItem } from "@/app/api/cari/route";
import type { Role } from "@/server/auth/roles";

type QuickAction = {
  id: string;
  label: string;
  hint: string;
  href: string;
  icon: "car" | "wo" | "kasir" | "gudang" | "lab" | "laporan" | "pengaturan";
  adminOnly?: boolean;
};

const QUICK_ACTIONS: ReadonlyArray<QuickAction> = [
  { id: "act-mobil", label: "Catat Mobil Masuk", hint: "Daftar kendaraan & pelanggan baru", href: "/pelanggan?aksi=mobil-masuk", icon: "car" },
  { id: "act-wo", label: "Papan Work Order", hint: "Pantau antrean & kanban servis", href: "/work-order", icon: "wo" },
  { id: "act-kasir", label: "Buka Transaksi Kasir", hint: "Bayar WO atau jual sparepart", href: "/kasir", icon: "kasir" },
  { id: "act-gudang", label: "Gudang Sparepart & Jasa", hint: "Cek stok menipis & katalog", href: "/gudang", icon: "gudang" },
  { id: "act-lab", label: "Lab Bubble Sort", hint: "Visualisasi algoritma langkah demi langkah", href: "/lab-bubble-sort", icon: "lab" },
  { id: "act-laporan", label: "Laporan & Ekspor CSV", hint: "Grafik omzet & peringkat terlaris", href: "/laporan", icon: "laporan", adminOnly: true },
  { id: "act-pengaturan", label: "Pengaturan Bengkel", hint: "Profil nota & target harian", href: "/pengaturan", icon: "pengaturan", adminOnly: true },
];

function QuickIcon({ kind }: { kind: QuickAction["icon"] }) {
  switch (kind) {
    case "car":
      return <Plus className="size-4 text-cta-orange" aria-hidden />;
    case "wo":
      return <ClipboardList className="size-4 text-teal-strong" aria-hidden />;
    case "kasir":
      return <Wallet className="size-4 text-success-strong" aria-hidden />;
    case "gudang":
      return <Package className="size-4 text-teal-strong" aria-hidden />;
    case "lab":
      return <ArrowUpDown className="size-4 text-info-strong" aria-hidden />;
    case "laporan":
      return <BarChart3 className="size-4 text-teal-strong" aria-hidden />;
    case "pengaturan":
      return <Settings className="size-4 text-muted" aria-hidden />;
  }
}

function ResultIcon({ group }: { group: GlobalSearchItem["group"] }) {
  switch (group) {
    case "Work Order":
      return <ClipboardList className="size-4 text-teal-strong" aria-hidden />;
    case "Kendaraan":
      return <Car className="size-4 text-cta-orange" aria-hidden />;
    case "Pelanggan":
      return <Users className="size-4 text-info-strong" aria-hidden />;
    case "Sparepart":
      return <Package className="size-4 text-success-strong" aria-hidden />;
  }
}

/**
 * Command Palette interaktif (Ctrl + K) untuk mencari plat, WO, pelanggan,
 * sparepart, serta melompat cepat ke aksi utama bengkel.
 */
export function CommandPalette({
  open,
  role,
  onClose,
}: {
  open: boolean;
  role: Role;
  onClose: () => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GlobalSearchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(0);

  const visibleActions = useMemo(
    () =>
      QUICK_ACTIONS.filter((act) => {
        if (act.adminOnly && role !== "ADMIN") return false;
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return act.label.toLowerCase().includes(q) || act.hint.toLowerCase().includes(q);
      }),
    [role, query],
  );

  // Fokus otomatis saat modal terbuka
  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  // Debounced fetch ke /api/cari
  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/cari?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const json = (await res.json()) as { items?: GlobalSearchItem[] };
        setResults(json.items ?? []);
        setSelectedIdx(0);
      } catch {
        // Abaikan abort
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [open, query]);

  const effectiveResults = useMemo(
    () => (query.trim().length < 2 ? [] : results),
    [query, results],
  );

  const flatEntries = useMemo(
    () => [
      ...effectiveResults.map((item) => ({ key: item.id, href: item.href })),
      ...visibleActions.map((act) => ({ key: act.id, href: act.href })),
    ],
    [effectiveResults, visibleActions],
  );

  const navigate = (href: string) => {
    onClose();
    router.push(href);
  };

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (flatEntries.length === 0) return;
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setSelectedIdx((prev) => (prev + 1) % flatEntries.length);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setSelectedIdx((prev) => (prev - 1 + flatEntries.length) % flatEntries.length);
      } else if (event.key === "Enter") {
        const target = flatEntries[selectedIdx];
        if (target) {
          event.preventDefault();
          onClose();
          router.push(target.href);
        }
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, flatEntries, selectedIdx, onClose, router]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian cepat SERVISIN"
      className="fixed inset-0 z-50 flex items-start justify-center bg-navy/45 p-4 pt-[10vh] backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="animate-panel-rise w-full max-w-xl overflow-hidden rounded-card border border-border bg-surface shadow-[0_24px_60px_-12px_rgb(13_59_64/0.35)]">
        {/* Baris input */}
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <Search className="size-4.5 shrink-0 text-teal-strong" aria-hidden />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelectedIdx(0);
            }}
            placeholder="Ketik plat nomor (mis. B 1234), kode WO, nama pelanggan, atau aksi..."
            className="min-w-0 flex-1 bg-transparent text-sm font-medium text-ink outline-none placeholder:text-placeholder"
          />
          {loading && (
            <span className="text-[11px] font-semibold text-teal-strong">Mencari...</span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pencarian cepat"
            className="grid size-8 shrink-0 place-items-center rounded-md text-muted hover:bg-canvas hover:text-ink"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        {/* Daftar hasil & aksi cepat */}
        <div className="max-h-[60vh] overflow-y-auto p-2.5">
          {effectiveResults.length > 0 && (
            <div className="mb-2.5">
              <p className="px-2.5 py-1 text-[11px] font-bold tracking-wider text-muted uppercase">
                Hasil Pencarian ({effectiveResults.length})
              </p>
              <ul className="mt-1 flex flex-col gap-0.5">
                {effectiveResults.map((item, idx) => {
                  const active = selectedIdx === idx;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onMouseEnter={() => setSelectedIdx(idx)}
                        onClick={() => navigate(item.href)}
                        className={cx(
                          "flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-left transition-colors",
                          active ? "bg-teal-soft/80 text-ink" : "hover:bg-canvas",
                        )}
                      >
                        <span className="grid size-8 shrink-0 place-items-center rounded-[8px] border border-border/80 bg-surface">
                          <ResultIcon group={item.group} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-ink">{item.title}</p>
                          <p className="truncate text-xs text-muted">{item.subtitle}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-[10.5px] font-bold text-muted ring-1 ring-border">
                          {item.badge ?? item.group}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {query.trim().length >= 2 && !loading && effectiveResults.length === 0 && (
            <p className="px-3 py-3 text-center text-xs text-muted">
              Tidak ditemukan data yang cocok untuk &ldquo;{query.trim()}&rdquo;.
            </p>
          )}

          {visibleActions.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[11px] font-bold tracking-wider text-muted uppercase">
                Aksi Cepat
              </p>
              <ul className="mt-1 flex flex-col gap-0.5">
                {visibleActions.map((act, idx) => {
                  const flatIndex = effectiveResults.length + idx;
                  const active = selectedIdx === flatIndex;
                  return (
                    <li key={act.id}>
                      <button
                        type="button"
                        onMouseEnter={() => setSelectedIdx(flatIndex)}
                        onClick={() => navigate(act.href)}
                        className={cx(
                          "flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-left transition-colors",
                          active ? "bg-teal-soft/80 text-ink" : "hover:bg-canvas",
                        )}
                      >
                        <span className="grid size-8 shrink-0 place-items-center rounded-[8px] border border-border/80 bg-surface">
                          <QuickIcon kind={act.icon} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-ink">{act.label}</p>
                          <p className="text-xs text-muted">{act.hint}</p>
                        </div>
                        <ArrowRight className="size-3.5 shrink-0 text-muted" aria-hidden />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* Footer petunjuk keyboard */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-canvas/70 px-4 py-2 text-[11px] text-muted">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-sans font-semibold text-ink">↑↓</kbd>{" "}
              navigasi
            </span>
            <span>
              <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-sans font-semibold text-ink">Enter</kbd>{" "}
              buka
            </span>
          </div>
          <span>
            <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-sans font-semibold text-ink">Esc</kbd>{" "}
            tutup
          </span>
        </div>
      </div>
    </div>
  );
}
