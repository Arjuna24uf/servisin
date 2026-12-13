import type { NextConfig } from "next";

/**
 * Cache Components sengaja dimatikan (lihat docs/ARCHITECTURE.md, K11):
 * semua halaman SERVISIN bergantung pada sesi login dan data operasional yang
 * selalu berubah, sehingga render per-request lebih sederhana dan tepat.
 */
const nextConfig: NextConfig = {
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
