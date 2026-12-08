import type { NextConfig } from "next";
import { headerRules } from "./src/lib/security/csp";

const dev = process.env.NODE_ENV !== "production";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return headerRules({ dev });
  },
};

export default nextConfig;
