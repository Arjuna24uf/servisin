import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

/** Browser Chromium bawaan container cloud (dipakai bila tersedia). */
const SYSTEM_CHROMIUM = "/opt/pw-browsers/chromium";

const PORT = 3100;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
    launchOptions: existsSync(SYSTEM_CHROMIUM) ? { executablePath: SYSTEM_CHROMIUM } : {},
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // Uji versi produksi (hasil `pnpm build`), bukan mode development.
    command: `pnpm start --port ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
