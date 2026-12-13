/**
 * Inisial nama untuk avatar, mis. "Raka Aditya" -> "RA", "Joko" -> "JO".
 */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const initials = parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0];
  return initials.toUpperCase();
}
