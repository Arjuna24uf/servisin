import { expect, test, type Page } from "@playwright/test";

/**
 * Halaman Pelanggan & Kendaraan (Phase 2a): tab, pencarian, urutan bubble sort.
 */

const ACCOUNTS = {
  admin: { email: "admin@servisin.test", password: process.env.SEED_ADMIN_PASSWORD || "Servisin123" },
  kasir: { email: "kasir@servisin.test", password: process.env.SEED_KASIR_PASSWORD || "Kasir12345" },
};

/**
 * Login lalu buka halaman tertentu.
 */
async function loginAndOpen(page: Page, role: keyof typeof ACCOUNTS, path: string): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email").fill(ACCOUNTS[role].email);
  await page.getByLabel("Password", { exact: true }).fill(ACCOUNTS[role].password);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page.getByRole("heading", { name: /Selamat Datang/ })).toBeVisible();
  await page.goto(path);
  await expect(page.getByRole("heading", { name: "Pelanggan & Kendaraan" })).toBeVisible();
}

/**
 * Teks kolom pertama tiap baris tabel desktop.
 */
async function firstColumn(page: Page): Promise<string[]> {
  return page.locator("table tbody tr td:first-child").allInnerTexts();
}

test("desktop: tabel pelanggan urut nama dengan bubble sort, bisa dibalik", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await loginAndOpen(page, "admin", "/pelanggan");

  const names = await firstColumn(page);
  expect(names.length).toBeGreaterThan(1);
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "id")));
  await expect(page.getByText(/diurutkan dengan Bubble Sort/)).toBeVisible();
  await expect(page.getByRole("columnheader", { name: /Nama/ })).toHaveAttribute("aria-sort", "ascending");

  await page.getByRole("columnheader", { name: /Nama/ }).getByRole("link").click();
  await expect(page).toHaveURL(/urut=nama&arah=desc/);
  await expect(page.getByRole("columnheader", { name: /Nama/ })).toHaveAttribute("aria-sort", "descending");
  expect(await firstColumn(page)).toEqual([...names].reverse());
});

test("desktop: tab kendaraan urut KM dari yang terbesar", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await loginAndOpen(page, "admin", "/pelanggan?tab=kendaraan");

  await page.getByRole("columnheader", { name: /KM Terakhir/ }).getByRole("link").click();
  await expect(page).toHaveURL(/tab=kendaraan&urut=km/);
  const kilometers = (await page.locator("table tbody tr td:nth-child(4)").allInnerTexts()).map((text) => Number(text.replace(/\D/g, "")));
  expect(kilometers.length).toBeGreaterThan(1);
  for (let index = 1; index < kilometers.length; index += 1) expect(kilometers[index - 1]).toBeGreaterThanOrEqual(kilometers[index]);
});

test("pencarian: nama, No HP dengan strip, plat dengan spasi, dan hasil kosong", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await loginAndOpen(page, "admin", "/pelanggan");
  const search = page.getByRole("searchbox", { name: "Cari pelanggan" });

  await search.fill("budi");
  await search.press("Enter");
  await expect(page).toHaveURL(/cari=budi/);
  expect(await firstColumn(page)).toEqual(["Budi Santoso"]);

  await search.fill("0812-3456-7805");
  await search.press("Enter");
  expect(await firstColumn(page)).toEqual(["Siti Rahmawati"]);

  // Pelanggan bisa dicari dari plat mobilnya.
  await search.fill("b 1234");
  await search.press("Enter");
  expect(await firstColumn(page)).toEqual(["Budi Santoso"]);

  await search.fill("tidakadaorangini");
  await search.press("Enter");
  await expect(page.getByRole("heading", { name: /Tidak ada yang cocok/ })).toBeVisible();
  await page.getByRole("link", { name: "Hapus pencarian" }).first().click();
  await expect(page).toHaveURL(/\/pelanggan$/);
});

test("HP: kartu + menu urut, pilih KM terakhir lalu balik arah", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await loginAndOpen(page, "kasir", "/pelanggan?tab=kendaraan");

  await expect(page.locator("table")).toBeHidden();
  await page.locator("summary", { hasText: "Urut:" }).click();
  await page.getByRole("link", { name: "KM terakhir" }).click();
  await expect(page).toHaveURL(/urut=km&arah=desc/);
  await page.getByRole("link", { name: /Arah urutan: terbesar dulu/ }).click();
  await expect(page).toHaveURL(/urut=km&arah=asc/);
  await expect(page.getByText(/Urut km terakhir terkecil dulu/)).toBeVisible();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("parameter URL yang aneh tidak merusak halaman", async ({ page }) => {
  await loginAndOpen(page, "admin", "/pelanggan?tab=hack&urut=DROP&arah=x&hal=-9");
  await expect(page.getByRole("link", { name: /Pelanggan/, exact: false }).first()).toBeVisible();
  await expect(page.getByText(/Urut nama A–Z/)).toBeVisible();
});
