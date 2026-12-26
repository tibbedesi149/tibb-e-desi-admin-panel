import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  images: {
    // Photos uploaded in the admin panel are served from Supabase storage.
    remotePatterns: supabaseUrl
      ? [new URL("/storage/v1/object/public/store-images/**", supabaseUrl)]
      : [],
    // An uploaded photo never changes: a new one gets a new address.
    minimumCacheTTL: 2_678_400,
  },
  experimental: {
    // Room for a 4 MB photo upload.
    serverActions: { bodySizeLimit: "5mb" },
    // The browser keeps a page for a minute, so going back to it is instant.
    // Saving anything clears this, and FreshData refetches after a break.
    staleTimes: { dynamic: 60, static: 60 },
  },
};

export default nextConfig;
