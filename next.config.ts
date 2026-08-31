import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // e.g. RP_BASE_PATH=/hr to serve under a path on an existing domain
  basePath: process.env.RP_BASE_PATH || undefined,
};

export default nextConfig;
