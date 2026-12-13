import { toPlateKey } from "@/domain/validation";

/** Bentuk-bentuk kata kunci untuk mencocokkan nama, No HP, dan plat. */
export type SearchTerms = {
  /** Teks apa adanya (untuk nama, merek, email). */
  text: string;
  /** Kunci plat tanpa spasi, mis. "B1234". */
  plateKey: string;
  /** Variasi No HP ("0812…" dan "62812…"), kosong bila kata kunci bukan angka. */
  phones: string[];
};

/** Minimal digit agar kata kunci dianggap pencarian No HP. */
const MIN_PHONE_DIGITS = 3;

/**
 * Ubah kata kunci menjadi bentuk yang bisa dicocokkan ke tiap kolom.
 * No HP boleh diketik dengan spasi, strip, atau awalan +62/62/0.
 *
 * @example
 * toSearchTerms("0812-3456") // { text: "0812-3456", plateKey: "0812-3456", phones: ["08123456", "628123456"] }
 */
export function toSearchTerms(query: string): SearchTerms {
  const text = query.trim();
  const compact = text.replace(/[\s+-]/g, "");
  const phones: string[] = [];
  if (/^\d+$/.test(compact) && compact.length >= MIN_PHONE_DIGITS) {
    phones.push(compact);
    if (compact.startsWith("62")) phones.push(`0${compact.slice(2)}`);
    else if (compact.startsWith("0")) phones.push(`62${compact.slice(1)}`);
  }
  return { text, plateKey: toPlateKey(text), phones };
}
