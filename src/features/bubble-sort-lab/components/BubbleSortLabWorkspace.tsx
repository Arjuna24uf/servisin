"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronRight,
  Code2,
  Pause,
  Play,
  Shuffle,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { bubbleSortSteps, type BubbleSortStep, type SortOrder } from "@/domain/sorting/bubbleSort";
import { cx } from "@/lib/cx";
import type { BubbleSortLabData, LabBarItem, LabDatasetKey } from "@/server/queries/bubbleSortLab";

const DATASET_OPTIONS: ReadonlyArray<{ key: LabDatasetKey; label: string }> = [
  { key: "terlaris", label: "Sparepart Terlaris" },
  { key: "stok", label: "Stok Sparepart" },
  { key: "harga", label: "Harga Sparepart" },
  { key: "km", label: "KM Kendaraan" },
];

const SOURCE_LINES: ReadonlyArray<{ no: number; code: string; role?: "loop" | "compare" | "swap" | "early" }> = [
  { no: 1, code: "export function* bubbleSortSteps<T>(data, getValue, order) {" },
  { no: 2, code: "  const items = [...data];" },
  { no: 3, code: "  for (let i = 0; i < items.length - 1; i++) {", role: "loop" },
  { no: 4, code: "    let swappedThisPass = false;" },
  { no: 5, code: "    for (let j = 0; j < items.length - 1 - i; j++) {" },
  { no: 6, code: "      const swapped = shouldSwap(getValue(items[j]), getValue(items[j + 1]), order);", role: "compare" },
  { no: 7, code: "      if (swapped) {", role: "swap" },
  { no: 8, code: "        [items[j], items[j + 1]] = [items[j + 1], items[j]]; // tukar", role: "swap" },
  { no: 9, code: "        swappedThisPass = true;", role: "swap" },
  { no: 10, code: "      }" },
  { no: 11, code: "      yield { snapshot: [...items], left: j, swapped, pass, comparisons, swaps };" },
  { no: 12, code: "    }" },
  { no: 13, code: "    if (!swappedThisPass) break; // berhenti dini bila sudah urut", role: "early" },
  { no: 14, code: "  }" },
  { no: 15, code: "}" },
];

/**
 * Hitung seluruh langkah Bubble Sort memakai generator asli `bubbleSortSteps`
 * dari `src/domain/sorting/bubbleSort.ts`.
 */
function buildAllSteps(
  initial: readonly LabBarItem[],
  order: SortOrder,
): { steps: BubbleSortStep<LabBarItem>[]; initialSnapshot: LabBarItem[] } {
  const gen = bubbleSortSteps(initial, (item) => item.value, order);
  const steps: BubbleSortStep<LabBarItem>[] = [];
  let next = gen.next();
  while (!next.done) {
    steps.push(next.value);
    next = gen.next();
  }
  return { steps, initialSnapshot: [...initial] };
}

/**
 * Acak urutan elemen dengan Fisher-Yates (memastikan urutan berubah).
 */
function shuffleItems(items: readonly LabBarItem[]): LabBarItem[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Ruang kerja Lab Bubble Sort mengikuti panel kanan-bawah referensi Model A.
 * Menjalankan implementasi manual `bubbleSortSteps` secara visual langkah demi langkah.
 */
export function BubbleSortLabWorkspace({ data }: { data: BubbleSortLabData }) {
  const [datasetKey, setDatasetKey] = useState<LabDatasetKey>("terlaris");
  const [order, setOrder] = useState<SortOrder>("desc");
  const [speedLevel, setSpeedLevel] = useState<number>(3); // 1 (lambat) .. 5 (cepat)
  const [workingItems, setWorkingItems] = useState<LabBarItem[]>(() => data.datasets.terlaris.items);
  const [stepIndex, setStepIndex] = useState<number>(-1); // -1 = sebelum mulai
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [showCode, setShowCode] = useState<boolean>(true);

  const { steps, initialSnapshot } = useMemo(
    () => buildAllSteps(workingItems, order),
    [workingItems, order],
  );

  const isFinished = steps.length === 0 || stepIndex >= steps.length - 1;
  const currentStep = stepIndex >= 0 ? steps[Math.min(stepIndex, steps.length - 1)] : null;
  const displayedItems = currentStep ? currentStep.snapshot : initialSnapshot;

  // Sebelum ditukar, lihat snapshot langkah sebelumnya agar penjelasan "Membandingkan A dan B" akurat!
  const prevSnapshot = stepIndex > 0 ? steps[stepIndex - 1].snapshot : initialSnapshot;

  const delayMs = useMemo(() => {
    const delays = [1200, 850, 550, 320, 160];
    return delays[Math.max(0, Math.min(4, speedLevel - 1))];
  }, [speedLevel]);

  useEffect(() => {
    if (!isPlaying) return;
    if (isFinished) return;
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => {
        const nextIdx = prev + 1;
        if (nextIdx >= steps.length - 1) {
          setIsPlaying(false);
        }
        return Math.min(nextIdx, steps.length - 1);
      });
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, isFinished, delayMs, steps.length, stepIndex]);

  const handleDatasetChange = (nextKey: LabDatasetKey) => {
    setIsPlaying(false);
    setDatasetKey(nextKey);
    setWorkingItems(data.datasets[nextKey].items);
    setStepIndex(-1);
  };

  const handleOrderChange = (nextOrder: SortOrder) => {
    setIsPlaying(false);
    setOrder(nextOrder);
    setStepIndex(-1);
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (isFinished) {
      setStepIndex(-1);
    }
    setIsPlaying(true);
  };

  const handleNextStep = () => {
    setIsPlaying(false);
    setStepIndex((prev) => {
      if (steps.length === 0) return -1;
      return Math.min(prev + 1, steps.length - 1);
    });
  };

  const handleShuffle = () => {
    setIsPlaying(false);
    setWorkingItems((prev) => shuffleItems(prev));
    setStepIndex(-1);
  };

  const maxValue = useMemo(
    () => Math.max(...displayedItems.map((item) => item.value), 1),
    [displayedItems],
  );

  // Teks penjelasan langkah aktif (gaya Model A)
  const stepExplanation = useMemo(() => {
    if (!currentStep) {
      return `Siap mengurutkan ${displayedItems.length} data ${data.datasets[datasetKey].title} (${order === "desc" ? "besar ke kecil" : "kecil ke besar"}). Klik Putar Otomatis atau Langkah Berikut.`;
    }
    const leftBefore = prevSnapshot[currentStep.left];
    const rightBefore = prevSnapshot[currentStep.left + 1];
    if (!leftBefore || !rightBefore) {
      return "Pengurutan selesai.";
    }
    const cmpSymbol =
      leftBefore.value > rightBefore.value ? ">" : leftBefore.value < rightBefore.value ? "<" : "=";
    const actionText = currentStep.swapped ? "ditukar posisinya." : "tidak ditukar.";
    const doneSuffix = isFinished ? " — Semua data sudah terurut!" : "";
    return `Membandingkan ${leftBefore.label} (${leftBefore.value}) dan ${rightBefore.label} (${rightBefore.value}) → ${leftBefore.value} ${cmpSymbol} ${rightBefore.value}, ${actionText}${doneSuffix}`;
  }, [currentStep, prevSnapshot, displayedItems.length, data.datasets, datasetKey, order, isFinished]);

  const activeCodeRole = !currentStep
    ? null
    : isFinished
      ? "early"
      : currentStep.swapped
        ? "swap"
        : "compare";

  return (
    <div className="mx-auto flex max-w-[1320px] flex-col gap-4 md:gap-5">
      {/* Header Lab Bubble Sort */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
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
                Lab Bubble Sort
              </h1>
              {data.demoData && (
                <span className="rounded-full border border-orange/30 bg-orange-soft px-2.5 py-0.5 text-[11px] font-semibold text-orange-strong">
                  Data demo
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm text-muted">
              Visualisasi dan simulasi pengurutan data bengkel dengan Bubble Sort manual.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="h-10 shrink-0 self-start whitespace-nowrap sm:self-auto"
          onClick={() => setShowCode((v) => !v)}
          icon={<Code2 className="size-4" aria-hidden />}
        >
          {showCode ? "Sembunyikan Kode" : "Lihat Kode Sumber"}
        </Button>
      </div>

      {/* Konten Utama 2 Kolom: Kontrol Kiri + Visualisasi Kanan (Model A) */}
      <div className="grid items-start gap-4 lg:grid-cols-[270px_minmax(0,1fr)]">
        {/* Panel Kontrol Kiri */}
        <Card className="flex min-w-0 flex-col gap-4 p-4 sm:p-5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="lab-dataset" className="text-xs font-bold text-ink">
              Dataset
            </label>
            <select
              id="lab-dataset"
              value={datasetKey}
              onChange={(event) => handleDatasetChange(event.target.value as LabDatasetKey)}
              className="h-10 rounded-control border border-border bg-surface px-3 text-sm font-semibold text-ink outline-none focus:border-teal"
            >
              {DATASET_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="lab-order" className="text-xs font-bold text-ink">
              Urutan
            </label>
            <select
              id="lab-order"
              value={order}
              onChange={(event) => handleOrderChange(event.target.value as SortOrder)}
              className="h-10 rounded-control border border-border bg-surface px-3 text-sm font-semibold text-ink outline-none focus:border-teal"
            >
              <option value="desc">Menurun (Besar → Kecil)</option>
              <option value="asc">Menaik (Kecil → Besar)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="lab-speed" className="font-bold text-ink">
                Kecepatan
              </label>
              <span className="tabular font-semibold text-teal-strong">{delayMs} ms</span>
            </div>
            <input
              id="lab-speed"
              type="range"
              min={1}
              max={5}
              step={1}
              value={speedLevel}
              onChange={(event) => setSpeedLevel(Number(event.target.value))}
              className="h-2 w-full cursor-pointer accent-cta-orange"
            />
            <div className="flex justify-between text-[11px] text-muted">
              <span>Lambat</span>
              <span>Cepat</span>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <Button
              type="button"
              variant="primary"
              className="h-11 w-full justify-center"
              onClick={handleTogglePlay}
              icon={isPlaying ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
            >
              {isPlaying ? "Jeda Simulasi" : isFinished ? "Putar Ulang" : "Putar Otomatis"}
            </Button>

            <Button
              type="button"
              variant="secondary"
              className="h-10 w-full justify-center"
              disabled={isFinished && steps.length > 0}
              onClick={handleNextStep}
              icon={<ChevronRight className="size-4" aria-hidden />}
            >
              Langkah Berikut
            </Button>

            <Button
              type="button"
              variant="secondary"
              className="h-10 w-full justify-center"
              onClick={handleShuffle}
              icon={<Shuffle className="size-4" aria-hidden />}
            >
              Acak Ulang
            </Button>
          </div>
        </Card>

        {/* Panggung Visualisasi Kanan */}
        <div className="flex min-w-0 flex-col gap-4">
          {/* 3 Kartu Penghitung Langsung (Model A) */}
          <div className="grid grid-cols-3 gap-3">
            <Card className="p-3.5 text-center sm:p-4">
              <p className="text-xs font-semibold text-muted">Putaran</p>
              <p className="tabular mt-1 font-heading text-2xl font-extrabold text-success-strong sm:text-3xl">
                {currentStep?.pass ?? 0}
              </p>
            </Card>
            <Card className="p-3.5 text-center sm:p-4">
              <p className="text-xs font-semibold text-muted">Perbandingan</p>
              <p className="tabular mt-1 font-heading text-2xl font-extrabold text-ink sm:text-3xl">
                {currentStep?.comparisons ?? 0}
              </p>
            </Card>
            <Card className="p-3.5 text-center sm:p-4">
              <p className="text-xs font-semibold text-muted">Penukaran</p>
              <p className="tabular mt-1 font-heading text-2xl font-extrabold text-cta-orange sm:text-3xl">
                {currentStep?.swaps ?? 0}
              </p>
            </Card>
          </div>

          {/* Grafik Batang Animasi Bubble Sort */}
          <Card className="p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-heading text-sm font-extrabold text-ink">
                {data.datasets[datasetKey].title}
              </span>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-cta-orange" aria-hidden /> Dibandingkan / Tukar
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-teal-strong" aria-hidden /> Posisi Terkunci
                </span>
              </div>
            </div>

            <div
              role="img"
              aria-label={`Visualisasi batang ${data.datasets[datasetKey].title}`}
              className="grid h-[268px] items-end gap-2.5 pt-9 sm:gap-4"
              style={{ gridTemplateColumns: `repeat(${displayedItems.length}, minmax(0, 1fr))` }}
            >
              {displayedItems.map((item, idx) => {
                const heightPct = Math.max(16, Math.round((item.value / maxValue) * 100));
                const isCompared =
                  currentStep !== null &&
                  !isFinished &&
                  (idx === currentStep.left || idx === currentStep.left + 1);
                const isLocked =
                  isFinished || (currentStep !== null && idx >= currentStep.sortedFrom);

                const barColor = isCompared
                  ? currentStep.swapped
                    ? "bg-linear-to-t from-[#d9690c] to-[#f89e3c] shadow-[0_8px_18px_-4px_rgb(234_125_24_/_0.55)] animate-swap-pop"
                    : "bg-linear-to-t from-[#d98a1c] to-[#f2bd57]"
                  : isLocked
                    ? "bg-linear-to-t from-[#095556] to-[#138c84]"
                    : "bg-linear-to-t from-[#188980] to-[#34b8aa]";

                return (
                  <div key={item.id} className="relative flex h-full flex-col items-center justify-end gap-1.5">
                    {isCompared && idx === currentStep.left && (
                      <span
                        className={cx(
                          "pointer-events-none absolute -top-7 left-1/2 z-10 -translate-x-1/2 rounded-full px-2 py-0.5 text-[10px] font-extrabold whitespace-nowrap shadow-xs",
                          currentStep.swapped
                            ? "bg-cta-orange text-white"
                            : "bg-warning-soft text-warning-strong ring-1 ring-warning/40",
                        )}
                      >
                        {currentStep.swapped ? "Tukar ⇄" : "Tetap ✓"}
                      </span>
                    )}
                    <span
                      className={cx(
                        "tabular text-xs font-extrabold sm:text-sm",
                        isCompared ? "text-orange-strong" : "text-ink",
                      )}
                    >
                      {item.value}
                    </span>
                    <div className="flex w-full flex-1 items-end justify-center">
                      <div
                        className={cx(
                          "w-full max-w-[78px] rounded-t-[10px] transition-all duration-300",
                          barColor,
                        )}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="min-h-8 text-center text-[11px] leading-tight font-semibold text-muted">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Kotak Langkah Saat Ini (Model A) */}
            <div className="mt-4 flex items-start gap-2.5 rounded-control border border-[#c3e9d3] bg-[#eaf8f0] px-3.5 py-3">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-success-strong" aria-hidden />
              <div>
                <p className="text-xs font-extrabold text-success-strong">Langkah Saat Ini</p>
                <p className="mt-0.5 text-xs leading-relaxed font-medium text-ink sm:text-sm">
                  {stepExplanation}
                </p>
              </div>
            </div>
          </Card>

          {/* Panel Kode Sumber Manual Bubble Sort */}
          {showCode && (
            <Card className="w-full min-w-0 overflow-hidden p-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-canvas/80 px-4 py-2.5">
                <span className="font-mono text-xs font-bold text-ink">
                  src/domain/sorting/bubbleSort.ts
                </span>
                <span className="rounded-full bg-teal-soft px-2.5 py-0.5 text-[11px] font-bold text-teal-strong">
                  O(n²) terburuk · O(n) sudah urut
                </span>
              </div>
              <pre className="w-full max-w-full overflow-x-auto bg-[#0b272b] px-4 py-3 font-mono text-[11.5px] leading-relaxed text-[#d7ecec]">
                {SOURCE_LINES.map((line) => {
                  const highlighted = activeCodeRole !== null && line.role === activeCodeRole;
                  return (
                    <div
                      key={line.no}
                      className={cx(
                        "-mx-4 flex gap-3 px-4 py-0.5 transition-colors",
                        highlighted && "bg-cta-orange/25 text-white",
                      )}
                    >
                      <span className="tabular w-5 shrink-0 select-none text-right text-white/40">
                        {line.no}
                      </span>
                      <code className="whitespace-pre">{line.code}</code>
                    </div>
                  );
                })}
              </pre>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
