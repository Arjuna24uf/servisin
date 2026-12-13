import type { NextConfig } from "next";

/**
 * Cache Components sengaja dimatikan (lihat docs/ARCHITECTURE.md, K11):
 * semua halaman SERVISIN bergantung pada sesi login dan data operasional yang
 * selalu berubah, sehingga render per-request lebih sederhana dan tepat.
 */
const nextConfig: NextConfig = {
  ...(process.platform === "win32"
    ? {
        experimental: {
          // Hindari error IPC loopback TCP (EACCES) saat build Turbopack di Windows.
          turbopackPluginRuntimeStrategy: "forceWorkerThreads",
        },
      }
    : {}),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
