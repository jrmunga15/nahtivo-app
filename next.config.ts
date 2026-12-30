import type { NextConfig } from "next";
import { defaultLocale } from "./src/lib/i18n/config";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseUrl
      ? [new URL("/storage/v1/object/public/photos/**", supabaseUrl)]
      : [],
    // Only for a Supabase running on this same computer during development.
    dangerouslyAllowLocalIP:
      supabaseUrl?.startsWith("http://127.0.0.1") ?? false,
  },
  async redirects() {
    // Unlike redirect() in a page, this keeps ?utm_source=... on the way.
    return [
      { source: "/", destination: `/${defaultLocale}`, permanent: false },
    ];
  },
};

export default nextConfig;
