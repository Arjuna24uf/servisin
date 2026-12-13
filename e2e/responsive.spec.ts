import { expect, test, type Page } from "@playwright/test";

/**
 * Cek tampilan di berbagai ukuran layar (PRD Part 10) dan simpan screenshot ke
 * design/screenshots/ untuk diperiksa manusia.
 */

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "laptop", width: 1280, height: 800 },
  { name: "laptop-kecil", width: 1024, height: 768 },
  { name: "tablet", width: 834, height: 1112 },
  { name: "mobile", width: 390, height: 844 },
  { name: "mobile-kecil", width: 360, height: 740 },
] as const;

const ACCOUNTS = {
  admin: { email: "admin@servisin.test", password: process.env.SEED_ADMIN_PASSWORD || "Servisin123" },
  kasir: { email: "kasir@servisin.test", password: process.env.SEED_KASIR_PASSWORD || "Kasir12345" },
};

/**
 * Login lewat form.
 */
async function login(page: Page, role: keyof typeof ACCOUNTS): Promise<void> {
  await page.getByLabel("Email").fill(ACCOUNTS[role].email);
  await page.getByLabel("Password", { exact: true }).fill(ACCOUNTS[role].password);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page.getByRole("heading", { name: /Selamat Datang/ })).toBeVisible();
  await page.waitForLoadState("networkidle");
}

/**
 * Pastikan tidak ada scroll ke samping dan semua gambar yang terlihat termuat.
 */
async function assertLayoutHealthy(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, "konten melebar keluar layar").toBeLessThanOrEqual(0);

  // Gulir sampai bawah supaya gambar "lazy" ikut dimuat.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    window.scrollTo(0, 0);
  });
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          [...document.images]
            .filter((img) => img.getClientRects().length > 0) // abaikan gambar tersembunyi (display: none)
            .filter((img) => !img.complete || img.naturalWidth === 0).length,
      ),
    )
    .toBe(0);
  // Tunggu animasi masuk selesai sebelum screenshot.
  await page.waitForTimeout(900);
}

/**
 * Ilustrasi mobil di sidebar tidak boleh menabrak menu. Di layar pendek
 * (tinggi < 760px) mobil memang disembunyikan.
 */
async function assertSidebarCarFits(page: Page): Promise<void> {
  const car = page.locator('aside img[src*="vehicle-sedan-silver"]');
  if (!(await car.isVisible())) return;
  const carBox = await car.boundingBox();
  const lastLink = await page.locator("aside nav li").last().boundingBox();
  expect(carBox && lastLink && carBox.y > lastLink.y + lastLink.height, "mobil sidebar menabrak menu").toBeTruthy();
}

for (const viewport of VIEWPORTS) {
  test(`tampilan ${viewport.name} (${viewport.width}px)`, async ({ browser }) => {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 2 });
    const page = await context.newPage();

    await page.goto("/login");
    await assertLayoutHealthy(page);
    await page.screenshot({ path: `design/screenshots/login-${viewport.name}.png`, fullPage: true });

    await login(page, "admin");
    await assertLayoutHealthy(page);
    await assertSidebarCarFits(page);
    // Satu foto seukuran layar (seperti yang dilihat pengguna) + satu foto seluruh halaman.
    await page.screenshot({ path: `design/screenshots/beranda-${viewport.name}-layar.png` });
    await page.screenshot({ path: `design/screenshots/beranda-${viewport.name}.png`, fullPage: true });

    if (viewport.name === "mobile") {
      await page.getByRole("button", { name: "Buka menu" }).click();
      await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
      await page.screenshot({ path: "design/screenshots/menu-mobile.png" });
      await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Gudang (Sparepart & Jasa)" }).click();
      await expect(page).toHaveURL(/\/gudang$/);
      await expect(page.getByRole("dialog", { name: "Menu" })).toHaveCount(0);
    }
    await context.close();
  });
}

for (const viewport of [VIEWPORTS[0], VIEWPORTS[4]]) {
  test(`beranda kasir ${viewport.name}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 2 });
    const page = await context.newPage();
    await page.goto("/login");
    await login(page, "kasir");
    await assertLayoutHealthy(page);
    await page.screenshot({ path: `design/screenshots/beranda-kasir-${viewport.name}-layar.png` });
    await page.screenshot({ path: `design/screenshots/beranda-kasir-${viewport.name}.png`, fullPage: true });
    await context.close();
  });
}
