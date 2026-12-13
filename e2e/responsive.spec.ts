import { expect, test } from "@playwright/test";

/**
 * Cek tampilan di 3 ukuran layar (PRD Part 10) dan simpan screenshot ke
 * design/screenshots/ untuk diperiksa manusia.
 */

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 834, height: 1112 },
  { name: "mobile", width: 390, height: 844 },
] as const;

for (const viewport of VIEWPORTS) {
  test(`tampilan ${viewport.name} (${viewport.width}px)`, async ({ browser }) => {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 2 });
    const page = await context.newPage();

    await page.goto("/login");
    await page.screenshot({ path: `design/screenshots/login-${viewport.name}.png`, fullPage: true });

    await page.getByLabel("Email").fill("admin@servisin.test");
    await page.getByLabel("Password", { exact: true }).fill(process.env.SEED_ADMIN_PASSWORD || "Servisin123");
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page.getByRole("heading", { name: /Selamat Datang/ })).toBeVisible();
    await page.waitForLoadState("networkidle");

    // Tidak ada scroll horizontal (konten tidak melebar keluar layar).
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);

    // Gulir sampai bawah supaya gambar "lazy" ikut dimuat, lalu pastikan tidak ada gambar rusak.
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
            [...document.images].filter((img) => img.getClientRects().length > 0) // abaikan gambar tersembunyi (display: none)
              .filter((img) => !img.complete || img.naturalWidth === 0).length,
        ),
      )
      .toBe(0);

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
