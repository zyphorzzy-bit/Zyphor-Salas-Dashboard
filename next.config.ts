import type { NextConfig } from "next";

const repository = "Zyphor-Salas-Dashboard";
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: process.env.NODE_ENV === "production" ? `/${repository}` : "",
  assetPrefix: process.env.NODE_ENV === "production" ? `/${repository}/` : "",
  images: { unoptimized: true },
  poweredByHeader: false,
  reactStrictMode: true
};

export default nextConfig;