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
    remotePatterns: [],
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
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=()",
          },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob:",
              "font-src 'self' data:",
              "connect-src 'self' https://api.sumup.com https://api.resend.com",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
