import { expect, test, type Page } from "@playwright/test";

/**
 * Tes login & hak akses (PRD 12.1). Butuh database berisi data demo:
 * jalankan `pnpm db:seed` dulu. Password default seed lokal dipakai di sini.
 */

const ADMIN = { email: "admin@servisin.test", password: process.env.SEED_ADMIN_PASSWORD || "Servisin123" };
const KASIR = { email: "kasir@servisin.test", password: process.env.SEED_KASIR_PASSWORD || "Kasir12345" };

/**
 * Isi form login lalu tekan Masuk.
 */
async function login(page: Page, email: string, password: string): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Masuk" }).click();
}

test("belum login: halaman dalam dialihkan ke login", async ({ page }) => {
  await page.goto("/beranda");
  await expect(page).toHaveURL(/\/login\?next=%2Fberanda$/);
  await expect(page.getByRole("heading", { name: "Masuk ke SERVISIN" })).toBeVisible();
});

test("admin bisa login dan melihat dashboard lengkap", async ({ page }) => {
  await login(page, ADMIN.email, ADMIN.password);
  await expect(page).toHaveURL(/\/beranda$/);
  await expect(page.getByRole("heading", { name: "Selamat Datang, Raka" })).toBeVisible();
  await expect(page.getByText("Data demo")).toBeVisible();
  await expect(page.getByText("Omzet Hari Ini")).toBeVisible();
  await expect(page.getByText(/Diurutkan dengan Bubble Sort/)).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Menu utama" });
  await expect(nav.getByRole("link", { name: "Laporan" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Pengaturan" })).toBeVisible();

  await page.goto("/laporan");
  await expect(page.getByRole("heading", { name: "Laporan", exact: true })).toBeVisible();
});

test("kasir bisa login, menu admin tersembunyi, dan halaman admin ditolak server", async ({ page }) => {
  await login(page, KASIR.email, KASIR.password);
  await expect(page.getByRole("heading", { name: "Selamat Datang, Sinta" })).toBeVisible();
  await expect(page.getByText("Omzet Hari Ini")).toHaveCount(0);

  const nav = page.getByRole("navigation", { name: "Menu utama" });
  await expect(nav.getByRole("link", { name: "Laporan" })).toHaveCount(0);
  await expect(nav.getByRole("link", { name: "Pengaturan" })).toHaveCount(0);

  for (const path of ["/laporan", "/pengaturan"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/akses-ditolak$/);
    await expect(page.getByRole("heading", { name: "Akses ditolak" })).toBeVisible();
  }
});

test("password salah ditolak dengan pesan umum", async ({ page }) => {
  await login(page, ADMIN.email, "SalahBanget1");
  await expect(page.getByRole("alert").filter({ hasText: "Email atau password salah" })).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("email tidak terdaftar mendapat pesan yang sama (tidak membocorkan akun)", async ({ page }) => {
  await login(page, "tidakada@servisin.test", "Servisin123");
  await expect(page.getByRole("alert").filter({ hasText: "Email atau password salah" })).toBeVisible();
});

test("akun nonaktif tidak bisa masuk", async ({ page }) => {
  await login(page, "nonaktif@servisin.test", KASIR.password);
  await expect(page.getByRole("alert").filter({ hasText: "Akun tidak aktif" })).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("regex di browser: email salah format langsung ditandai", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("budi@");
  await page.getByLabel("Password", { exact: true }).click();
  await expect(page.getByText("Format email tidak valid")).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
});

test.describe("tanpa JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("regex di server tetap menolak input salah walau validasi browser dilewati", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("bukan-email");
    await page.getByLabel("Password", { exact: true }).fill("pendek");
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page.getByText("Format email tidak valid")).toBeVisible();
    await expect(page.getByText("Minimal 8 karakter, ada huruf besar, huruf kecil, dan angka")).toBeVisible();
  });
});

test("cookie sesi palsu tidak diterima", async ({ page, context }) => {
  await context.addCookies([{ name: "servisin_session", value: "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4Iiwicm9sZSI6IkFETUlOIn0.palsu", url: "http://localhost:3100" }]);
  await page.goto("/laporan");
  await expect(page).toHaveURL(/\/login/);
});

test("tujuan setelah login mengikuti ?next, dan logout menutup sesi", async ({ page }) => {
  await page.goto("/gudang");
  await expect(page).toHaveURL(/next=%2Fgudang/);
  await page.getByLabel("Email").fill(KASIR.email);
  await page.getByLabel("Password", { exact: true }).fill(KASIR.password);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(/\/gudang$/);

  await page.getByRole("button", { name: /Sinta Maharani/ }).click();
  await page.getByRole("menuitem", { name: "Keluar" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/beranda");
  await expect(page).toHaveURL(/\/login/);
});
