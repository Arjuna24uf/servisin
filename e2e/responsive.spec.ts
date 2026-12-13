import { expect, test, type Page } from "@playwright/test";

/**
 * Cek tampilan di ukuran layar yang diminta (desktop ≥ 1280px, tablet
 * 768–1279px, HP < 768px) dan simpan screenshot ke design/screenshots/ untuk
 * diperiksa manusia.
 */

const VIEWPORTS = [
  { name: "desktop-1920", width: 1920, height: 1080, kind: "desktop" },
  { name: "desktop", width: 1440, height: 900, kind: "desktop" },
  { name: "laptop", width: 1280, height: 800, kind: "desktop" },
  { name: "tablet-landscape", width: 1024, height: 768, kind: "tablet" },
  { name: "tablet", width: 768, height: 1024, kind: "tablet" },
  { name: "mobile-besar", width: 430, height: 932, kind: "mobile" },
  { name: "mobile", width: 390, height: 844, kind: "mobile" },
  { name: "mobile-kecil", width: 360, height: 800, kind: "mobile" },
] as const;

type Viewport = (typeof VIEWPORTS)[number];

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
 * Pastikan tidak ada scroll ke samping, tidak ada teks terpotong "…", dan
 * semua gambar yang terlihat termuat serta memakai object-fit: contain.
 */
async function assertLayoutHealthy(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, "konten melebar keluar layar").toBeLessThanOrEqual(0);

  const clipped = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("main *")]
      .filter((el) => el.getClientRects().length > 0 && getComputedStyle(el).textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.textContent?.trim()),
  );
  expect(clipped, "ada teks yang terpotong").toEqual([]);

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

  const notContained = await page.evaluate(() =>
    [...document.images].filter((img) => img.getClientRects().length > 0 && getComputedStyle(img).objectFit !== "contain").map((img) => img.src),
  );
  expect(notContained, "gambar tanpa object-fit: contain").toEqual([]);
  await page.waitForTimeout(400);
}

/**
 * Ilustrasi mobil di sidebar tidak boleh menabrak menu.
 */
async function assertSidebarCarFits(page: Page): Promise<void> {
  const car = page.locator('aside img[src*="vehicle-sedan-silver"]');
  if (!(await car.isVisible())) return;
  const carBox = await car.boundingBox();
  const lastLink = await page.locator("aside nav li").last().boundingBox();
  expect(carBox && lastLink && carBox.y > lastLink.y + lastLink.height, "mobil sidebar menabrak menu").toBeTruthy();
}

/**
 * Cek navigasi sesuai jenis layar: sidebar penuh / ringkas / navigasi bawah.
 */
async function assertNavigationFor(page: Page, viewport: Viewport): Promise<void> {
  const sidebar = page.locator("aside");
  const bottomNav = page.locator("nav.fixed");
  if (viewport.kind === "mobile") {
    await expect(sidebar).toBeHidden();
    await expect(bottomNav).toBeVisible();
    // Semua tab navigasi bawah minimal 44px.
    const heights = await bottomNav.locator("a, button").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
    for (const height of heights) expect(height).toBeGreaterThanOrEqual(44);
    // Konten paling bawah tidak tertutup navigasi bawah.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const lastBlock = await page.locator("main > div > *").last().boundingBox();
    const navBox = await bottomNav.boundingBox();
    expect(lastBlock && navBox && lastBlock.y + lastBlock.height <= navBox.y, "konten tertutup navigasi bawah").toBeTruthy();
    await page.evaluate(() => window.scrollTo(0, 0));
  } else {
    await expect(sidebar).toBeVisible();
    await expect(bottomNav).toBeHidden();
    const firstLabel = sidebar.locator("nav li span").first();
    if (viewport.kind === "desktop") await expect(firstLabel).toBeVisible();
    else await expect(firstLabel).toBeHidden(); // tablet: hanya ikon
  }
}

for (const viewport of VIEWPORTS) {
  test(`tampilan ${viewport.name} (${viewport.width}×${viewport.height})`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 2 });
    const page = await context.newPage();

    await page.goto("/login");
    await assertLayoutHealthy(page);
    await page.screenshot({ path: `design/screenshots/login-${viewport.name}.png` });

    await login(page, "admin");
    await assertLayoutHealthy(page);
    await assertSidebarCarFits(page);
    await assertNavigationFor(page, viewport);
    // Satu foto seukuran layar (seperti yang dilihat pengguna) + satu foto seluruh halaman.
    await page.screenshot({ path: `design/screenshots/beranda-${viewport.name}-layar.png` });
    await page.screenshot({ path: `design/screenshots/beranda-${viewport.name}.png`, fullPage: true });

    // Halaman Pelanggan & Kendaraan, kedua tab.
    for (const [tab, path] of [
      ["pelanggan", "/pelanggan"],
      ["kendaraan", "/pelanggan?tab=kendaraan"],
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: "Pelanggan & Kendaraan" })).toBeVisible();
      await assertLayoutHealthy(page);
      await assertNavigationFor(page, viewport);
      await page.screenshot({ path: `design/screenshots/${tab}-${viewport.name}-layar.png` });
    }
    await context.close();
  });
}

test("HP admin: menu Lainnya berisi Gudang, Laporan, Lab, Pengaturan", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await page.goto("/login");
  await login(page, "admin");

  await page.getByRole("button", { name: "Lainnya" }).click();
  const sheet = page.getByRole("dialog", { name: "Menu lainnya" });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("link")).toHaveText(["Gudang", "Laporan", "Lab Bubble Sort", "Pengaturan"]);
  await page.screenshot({ path: "design/screenshots/menu-lainnya-mobile.png" });

  await sheet.getByRole("link", { name: "Gudang" }).click();
  await expect(page).toHaveURL(/\/gudang$/);
  await expect(sheet).toHaveCount(0);

  // Tombol Esc menutup lembar.
  await page.getByRole("button", { name: "Lainnya" }).click();
  await expect(page.getByRole("dialog", { name: "Menu lainnya" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Menu lainnya" })).toHaveCount(0);
  await context.close();
});

test("HP kasir: Lainnya tanpa Laporan & Pengaturan, dan server tetap menolak", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await page.goto("/login");
  await login(page, "kasir");
  await assertLayoutHealthy(page);
  await page.screenshot({ path: "design/screenshots/beranda-kasir-mobile-layar.png" });
  await page.screenshot({ path: "design/screenshots/beranda-kasir-mobile.png", fullPage: true });

  await page.getByRole("button", { name: "Lainnya" }).click();
  await expect(page.getByRole("dialog", { name: "Menu lainnya" }).getByRole("link")).toHaveText(["Gudang", "Lab Bubble Sort"]);
  await page.keyboard.press("Escape");

  // Menyembunyikan menu bukan pengaman: buka URL langsung tetap ditolak server.
  await page.goto("/laporan");
  await expect(page.getByRole("heading", { name: "Akses ditolak" })).toBeVisible();
  await context.close();
});

test("desktop kasir: tanpa omzet, KPI kasir lengkap", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await page.goto("/login");
  await login(page, "kasir");
  await assertLayoutHealthy(page);
  const kpi = page.getByRole("region", { name: "Ringkasan angka" });
  await expect(kpi.getByRole("heading")).toHaveText(["Transaksi Hari Ini", "WO Siap Dibayar", "Mobil di Bengkel", "Selesai Hari Ini"]);
  await expect(page.getByText(/Omzet/)).toHaveCount(0);
  await page.screenshot({ path: "design/screenshots/beranda-kasir-desktop-layar.png" });
  await page.screenshot({ path: "design/screenshots/beranda-kasir-desktop.png", fullPage: true });
  await context.close();
});
