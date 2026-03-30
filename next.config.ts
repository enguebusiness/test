import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  reactCompiler: true,

  // Fix workspace root detection (package-lock.json dans le dossier parent)
  outputFileTracingRoot: path.join(__dirname),

  // sharp a des binaires natifs — ne pas bundler avec webpack
  serverExternalPackages: ["sharp"],

  experimental: {
    serverActions: { bodySizeLimit: "2mb" },
  },

  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.supabase.co" },
      { protocol: "https", hostname: "**.supabase.in" },
    ],
  },

  // Alias /admin/:path+ → /:path+ car le route group (admin) ne préfixe pas l'URL
  async rewrites() {
    return [
      { source: "/admin/:path+", destination: "/:path+" },
    ];
  },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
