import type { NextConfig } from "next";
import { headerRules } from "./src/lib/security/csp";

const dev = process.env.NODE_ENV !== "production";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  async redirects() {
    return [
      { source: "/writing", destination: "/publications", permanent: true },
      { source: "/team", destination: "/publications/team", permanent: true },
      { source: "/write-for-us", destination: "/publications/contribute", permanent: true },
      { source: "/magazine", destination: "/collections", permanent: true },
      { source: "/gallery", destination: "/publications/creative/gallery", permanent: true },
    ];
  },
  async headers() {
    return headerRules({ dev });
  },
};

export default nextConfig;
