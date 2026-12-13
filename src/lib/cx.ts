/**
 * Gabungkan nama class CSS, abaikan nilai kosong/false.
 *
 * @example cx("px-4", isActive && "bg-primary") // "px-4 bg-primary" atau "px-4"
 */
export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}
