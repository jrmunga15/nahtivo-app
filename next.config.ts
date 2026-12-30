import type { NextConfig } from "next";
import { defaultLocale } from "./src/lib/i18n/config";

const nextConfig: NextConfig = {
  async redirects() {
    // Unlike redirect() in a page, this keeps ?utm_source=... on the way.
    return [
      { source: "/", destination: `/${defaultLocale}`, permanent: false },
    ];
  },
};

export default nextConfig;
