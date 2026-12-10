import type { NextConfig } from "next";

/**
 * Statický export pre GitHub Pages.
 * NEXT_PUBLIC_BASE_PATH nastaví GitHub Actions (napr. „/zapis-na-prax“), lokálne je prázdne.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
