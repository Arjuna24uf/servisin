import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * Interaksi di Beranda: tooltip grafik omzet dan pemilih tanggal.
 */

const ADMIN = { email: "admin@servisin.test", password: process.env.SEED_ADMIN_PASSWORD || "Servisin123" };

/**
 * Login sebagai admin dan tunggu Beranda tampil.
 */
async function loginAdmin(page: Page): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email").fill(ADMIN.email);
  await page.getByLabel("Password", { exact: true }).fill(ADMIN.password);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page.getByRole("heading", { name: /Selamat Datang/ })).toBeVisible();
  await page.waitForLoadState("networkidle");
}

/**
 * Kotak posisi elemen (gagal bila elemen tidak terlihat).
 */
async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  expect(box, "elemen harus terlihat").not.toBeNull();
  return box!;
}

/** Benar bila dua kotak bertumpuk. */
function overlaps(a: { x: number; y: number; width: number; height: number }, b: typeof a): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

for (const viewport of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "HP", width: 360, height: 800 },
]) {
  test(`tooltip grafik omzet tetap di dalam grafik dan tidak menutupi angka (${viewport.name})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await loginAdmin(page);

    const chart = page.locator("figure").first();
    const chartBox = await boxOf(chart);
    const valueBox = await boxOf(page.getByText(/^Rp[\d.]+$/).first());
    const points = chart.getByRole("img");
    await expect(points).toHaveCount(7);

    for (let index = 0; index < 7; index += 1) {
      await points.nth(index).hover();
      const tooltip = page.getByRole("tooltip");
      await expect(tooltip).toContainText("Rp");
      const tipBox = await boxOf(tooltip);
      expect(tipBox.x).toBeGreaterThanOrEqual(chartBox.x - 1);
      expect(tipBox.y).toBeGreaterThanOrEqual(chartBox.y - 1);
      expect(tipBox.x + tipBox.width).toBeLessThanOrEqual(chartBox.x + chartBox.width + 1);
      expect(tipBox.y + tipBox.height).toBeLessThanOrEqual(chartBox.y + chartBox.height + 1);
      expect(overlaps(tipBox, valueBox), "tooltip menutupi angka omzet").toBe(false);
    }

    await page.mouse.move(1, viewport.height - 1);
    await expect(page.getByRole("tooltip")).toHaveCount(0);
  });
}

test("pemilih tanggal menampilkan data tanggal lain lalu kembali ke hari ini", async ({ page }) => {
  await loginAdmin(page);
  const input = page.getByLabel("Pilih tanggal data Beranda");
  const today = await input.inputValue();
  const yesterday = new Date(`${today}T00:00:00Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const yesterdayIso = yesterday.toISOString().slice(0, 10);

  await input.fill(yesterdayIso);
  await expect(page).toHaveURL(new RegExp(`tanggal=${yesterdayIso}`));
  await expect(page.getByText("Melihat data tanggal sebelumnya.")).toBeVisible();
  await expect(page.getByText(/mengikuti tanggal/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Omzet", exact: true })).toBeVisible();

  await input.fill(today);
  await expect(page).not.toHaveURL(/tanggal=/);
  await expect(page.getByText("Pantau operasional bengkel hari ini.")).toBeVisible();

  // Tanggal masa depan di URL tidak boleh dipakai: kembali ke hari ini.
  await page.goto("/beranda?tanggal=2099-01-01");
  await expect(input).toHaveValue(today);
});
