const numberFormatter = new Intl.NumberFormat("id-ID");

/**
 * Kilometer untuk tampilan, mis. 102340 → "102.340 km".
 */
export function formatOdometer(kilometers: number): string {
  return `${numberFormatter.format(kilometers)} km`;
}
