/**
 * Bubble sort — implementasi manual (ketentuan tugas Algoritma & Pemrograman II).
 *
 * Cara kerja: bandingkan dua elemen yang bersebelahan, tukar bila urutannya
 * salah, ulangi sampai tidak ada lagi penukaran. Setiap satu putaran selesai,
 * elemen "terberat" sudah berada di posisi akhirnya (ujung kanan).
 *
 * Kompleksitas: O(n²) perbandingan pada kasus terburuk, O(n) bila data sudah
 * urut (berkat berhenti dini). Cukup untuk data bengkel berukuran puluhan
 * hingga ratusan baris.
 *
 * Catatan: modul ini sengaja TIDAK memakai Array.prototype.sort().
 */

/** Arah pengurutan. */
export type SortOrder = "asc" | "desc";

/** Nilai yang bisa dibandingkan. */
export type SortValue = number | string | Date;

/** Hasil pengurutan lengkap beserta statistiknya. */
export type BubbleSortResult<T> = {
  /** Salinan data yang sudah urut (data asli tidak diubah). */
  result: T[];
  /** Jumlah perbandingan dua elemen. */
  comparisons: number;
  /** Jumlah penukaran posisi. */
  swaps: number;
  /** Jumlah putaran luar yang dijalankan. */
  passes: number;
};

/** Satu langkah perbandingan, dipakai halaman Lab Bubble Sort. */
export type BubbleSortStep<T> = {
  /** Kondisi data SETELAH langkah ini. */
  snapshot: T[];
  /** Indeks kiri yang dibandingkan (kanannya = left + 1). */
  left: number;
  /** Apakah kedua elemen ditukar. */
  swapped: boolean;
  /** Putaran ke- (mulai dari 1). */
  pass: number;
  /** Indeks pertama yang sudah pasti di posisi akhir. */
  sortedFrom: number;
  comparisons: number;
  swaps: number;
};

/**
 * Bandingkan dua nilai. Teks dibandingkan tanpa membedakan huruf besar/kecil
 * dan memakai aturan bahasa Indonesia.
 *
 * @returns angka negatif bila a < b, 0 bila sama, positif bila a > b
 */
export function compareValues(a: SortValue, b: SortValue): number {
  if (typeof a === "string" && typeof b === "string") {
    return a.localeCompare(b, "id", { sensitivity: "base", numeric: true });
  }
  const left = a instanceof Date ? a.getTime() : (a as number);
  const right = b instanceof Date ? b.getTime() : (b as number);
  return left - right;
}

/**
 * Tentukan apakah dua elemen bersebelahan perlu ditukar.
 *
 * @param left  nilai elemen kiri
 * @param right nilai elemen kanan
 * @param order arah pengurutan
 */
export function shouldSwap(left: SortValue, right: SortValue, order: SortOrder): boolean {
  const difference = compareValues(left, right);
  return order === "asc" ? difference > 0 : difference < 0;
}

/**
 * Jalankan bubble sort langkah demi langkah (generator).
 * Setiap `yield` mewakili satu perbandingan, sehingga UI bisa menampilkan
 * prosesnya satu per satu.
 *
 * @param data     daftar yang akan diurutkan (tidak diubah)
 * @param getValue fungsi pengambil nilai pembanding dari tiap elemen
 * @param order    "asc" (kecil → besar) atau "desc" (besar → kecil)
 */
export function* bubbleSortSteps<T>(
  data: readonly T[],
  getValue: (item: T) => SortValue,
  order: SortOrder = "asc",
): Generator<BubbleSortStep<T>, BubbleSortResult<T>> {
  const items = [...data];
  let comparisons = 0;
  let swaps = 0;
  let passes = 0;

  for (let i = 0; i < items.length - 1; i++) {
    passes++;
    let swappedThisPass = false;

    for (let j = 0; j < items.length - 1 - i; j++) {
      comparisons++;
      const swapped = shouldSwap(getValue(items[j]), getValue(items[j + 1]), order);
      if (swapped) {
        [items[j], items[j + 1]] = [items[j + 1], items[j]];
        swaps++;
        swappedThisPass = true;
      }
      yield {
        snapshot: [...items],
        left: j,
        swapped,
        pass: passes,
        sortedFrom: items.length - i,
        comparisons,
        swaps,
      };
    }

    // Berhenti dini: satu putaran tanpa penukaran berarti data sudah urut.
    if (!swappedThisPass) break;
  }

  return { result: items, comparisons, swaps, passes };
}

/**
 * Urutkan data dengan bubble sort dan kembalikan hasil beserta statistiknya.
 *
 * @example
 * bubbleSort(spareparts, (s) => s.sold, "desc").result // terlaris di atas
 */
export function bubbleSort<T>(
  data: readonly T[],
  getValue: (item: T) => SortValue,
  order: SortOrder = "asc",
): BubbleSortResult<T> {
  const steps = bubbleSortSteps(data, getValue, order);
  let next = steps.next();
  while (!next.done) next = steps.next();
  return next.value;
}

/**
 * Versi ringkas: kembalikan hanya daftar yang sudah urut.
 *
 * @example
 * sortBy(customers, (c) => c.name) // A → Z
 */
export function sortBy<T>(
  data: readonly T[],
  getValue: (item: T) => SortValue,
  order: SortOrder = "asc",
): T[] {
  return bubbleSort(data, getValue, order).result;
}
